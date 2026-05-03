import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "./types";

export function buildGetCalorieSummaryTool(agent: AgentContext) {
  return tool({
    description:
      "Return a full itemized calorie breakdown for today, grouped by meal slot. " +
      "Call this ONLY when the user explicitly asks for calorie numbers — e.g. 'how many calories have I had?', 'what's my total today?', 'give me a breakdown'. " +
      "Never call this proactively.",
    inputSchema: z.object({}),
    execute: async () => {
      const now = new Date();
      const todayMidnightUtc = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
      );

      type SummaryRow = {
        meal_slot: string;
        name: string;
        portion_description: string;
        calorie_low: number;
        calorie_high: number;
        position: number;
      };

      const rows = agent.sql<SummaryRow>`
        SELECT fl.meal_slot, fi.name, fi.portion_description, fi.calorie_low, fi.calorie_high, fi.position
        FROM food_items fi
        JOIN food_log fl ON fi.log_id = fl.id
        WHERE fl.timestamp >= ${todayMidnightUtc}
        ORDER BY fl.meal_slot, fi.position
      `;

      if (rows.length === 0) {
        return { nothingLoggedYet: true, total: 0, meals: [] };
      }

      const mealMap = new Map<string, { subtotal: number; items: { name: string; portion: string; calories: number }[] }>();

      for (const row of rows) {
        const calories = Math.round((row.calorie_low + row.calorie_high) / 2);
        if (!mealMap.has(row.meal_slot)) {
          mealMap.set(row.meal_slot, { subtotal: 0, items: [] });
        }
        const meal = mealMap.get(row.meal_slot)!;
        meal.subtotal += calories;
        meal.items.push({ name: row.name, portion: row.portion_description, calories });
      }

      const SLOT_ORDER = ["breakfast", "lunch", "dinner", "snack"];
      const meals = SLOT_ORDER
        .filter((slot) => mealMap.has(slot))
        .map((slot) => ({ slot, ...mealMap.get(slot)! }));

      const total = meals.reduce((sum, meal) => sum + meal.subtotal, 0);

      return { nothingLoggedYet: false, total, meals };
    },
  });
}
