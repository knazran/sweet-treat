import type { AgentContext } from "./types";
import { buildLogFoodTool } from "./logFood";
import { buildCheckCaloriesTool } from "./checkCalories";

export function buildTools(agent: AgentContext) {
  return {
    logFood: buildLogFoodTool(agent),
    checkCalories: buildCheckCaloriesTool(agent),
  };
}
