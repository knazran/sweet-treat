import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "./types";

function getMealsRemainingSlots(hour: number): string[] {
  if (hour < 10) return ["breakfast", "lunch", "dinner"];
  if (hour < 14) return ["lunch", "dinner"];
  if (hour < 20) return ["dinner"];
  return ["snack"];
}

export function buildCheckCaloriesTool(agent: AgentContext) {
  return tool({
    description:
      "Check whether the user is on track with their calorie intake for the day. " +
      "Call this when the user asks if they are doing okay today, on track, or can have a treat without naming a specific food.",
    inputSchema: z.object({}),
    execute: async () => {
      const now = new Date();
      const todayMidnightUtc = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
      );
      const currentHour = now.getUTCHours();

      type CalorieRow = { calorie_low: number; calorie_high: number };
      const items = agent.sql<CalorieRow>`
        SELECT fi.calorie_low, fi.calorie_high
        FROM food_items fi
        JOIN food_log fl ON fi.log_id = fl.id
        WHERE fl.timestamp >= ${todayMidnightUtc}
      `;

      const nothingLoggedYet = items.length === 0;

      const consumed = items.reduce(
        (sum, row) => sum + (row.calorie_low + row.calorie_high) / 2,
        0
      );

      type MealSlotRow = { meal_slot: string };
      const loggedSlots = new Set(
        agent.sql<MealSlotRow>`
          SELECT DISTINCT meal_slot
          FROM food_log
          WHERE timestamp >= ${todayMidnightUtc}
        `.map((r) => r.meal_slot)
      );

      const possibleSlots = getMealsRemainingSlots(currentHour);
      const mealsRemaining = possibleSlots.filter(
        (slot) => !loggedSlots.has(slot)
      ).length;

      const MEAL_BUDGET: Record<string, number> = { breakfast: 400, lunch: 600, dinner: 600 };
      const expectedByNow = ["breakfast", "lunch", "dinner"]
        .filter((slot) => loggedSlots.has(slot))
        .reduce((sum, slot) => sum + MEAL_BUDGET[slot], 0);

      let signal: "on_track" | "slow_down";
      if (nothingLoggedYet) {
        signal = "on_track";
      } else if (currentHour >= 20) {
        // After dinner time — too late to act meaningfully
        signal = "on_track";
      } else if (consumed > expectedByNow && mealsRemaining >= 1) {
        signal = "slow_down";
      } else {
        signal = "on_track";
      }

      return { signal, mealsRemaining, nothingLoggedYet };
    },
  });
}
