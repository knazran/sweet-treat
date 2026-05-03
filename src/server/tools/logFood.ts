import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "./types";

export const FoodItemSchema = z.object({
  name: z.string()
    .describe("Food or drink as the user would name it. Keep their words where reasonable — 'latte' not 'espresso beverage with milk'."),
  portion: z.object({
    description: z.string()
      .describe("Portion in user's words or your inference, e.g. 'small', 'one cup', 'a plate', 'a handful', 'medium'."),
    inferred: z.boolean()
      .describe("True if you guessed the portion. False if user specified it."),
  }),
  calorieRange: z.object({
    low: z.number().int(),
    high: z.number().int(),
  }).describe("Estimated calorie range. Spans 30-50% (e.g. 180-240). Bias slightly high for treats, slightly low for whole foods."),
  zone: z.enum(["light", "satisfying", "treat"])
    .describe(
      "light = under ~150 kcal, mostly water/fiber/protein (plain water, black coffee, broth, raw veg). " +
      "satisfying = balanced fuel (a full meal, protein shake, unsweetened drink). " +
      "treat = eaten/drunk primarily for pleasure or sweetness (desserts, sweetened drinks like teh tarik, bubble tea, soft drinks, juice, pastries)."
    ),
});

export const LogFoodSchema = z.object({
  items: z.array(FoodItemSchema).min(1)
    .describe("One entry per distinct food or drink the user described."),
  mealSlot: z.enum(["breakfast", "lunch", "dinner", "snack"])
    .describe(
      "Always pick the most likely slot — never omit. " +
      "Use time-of-day cues if available. Otherwise: heavy/savoury meal → lunch or dinner, light/sweet food → snack, morning staples (toast, eggs, cereal, coffee) → breakfast. When truly ambiguous between lunch and dinner, pick lunch."
    ),
  mealSlotInferred: z.boolean()
    .describe("True if you inferred from time or food type. False if user explicitly named the meal."),
  askAboutPortion: z.boolean()
    .describe(
      "True ONLY if at least one item has a portion that is genuinely unknowable — no food-type default exists and the user gave zero size cues. " +
      "Examples that do NOT need asking: 'chicken rice' (one plate), 'teh tarik' (one cup), 'a coffee' (one cup), 'some nuts' (small handful). " +
      "Examples that DO need asking: 'chips' alone with no quantity, 'pizza' with no slice count or size."
    ),
});

export function buildLogFoodTool(agent: AgentContext) {
  return tool({
    description:
      "Call this whenever the user reports eating or drinking something. " +
      "If askAboutPortion is true, do NOT persist — instead ask one gentle question about the portion, then call this tool again with the answer.",
    inputSchema: LogFoodSchema,
    needsApproval: ({ askAboutPortion }: { askAboutPortion: boolean }) => !askAboutPortion,
    execute: async (input: z.infer<typeof LogFoodSchema>) => {
      if (input.askAboutPortion) {
        return { logged: false, action: "ask_portion" };
      }

      const logId = crypto.randomUUID();
      const now = Date.now();
      const mealSlotInferred = input.mealSlotInferred ? 1 : 0;

      agent.sql`
        INSERT INTO food_log (id, timestamp, raw_input, meal_slot, meal_slot_inferred, needs_confirmation)
        VALUES (${logId}, ${now}, ${null}, ${input.mealSlot}, ${mealSlotInferred}, ${0})
      `;

      input.items.forEach((item: z.infer<typeof FoodItemSchema>, position: number) => {
        const itemId = crypto.randomUUID();
        const portionInferred = item.portion.inferred ? 1 : 0;

        agent.sql`
          INSERT INTO food_items (id, log_id, name, portion_description, portion_inferred, calorie_low, calorie_high, zone, position)
          VALUES (${itemId}, ${logId}, ${item.name}, ${item.portion.description}, ${portionInferred}, ${item.calorieRange.low}, ${item.calorieRange.high}, ${item.zone}, ${position})
        `;
      });

      return {
        logged: true,
        id: logId,
        itemNames: input.items.map((i: z.infer<typeof FoodItemSchema>) => i.name),
        mealSlot: input.mealSlot,
      };
    },
  });
}
