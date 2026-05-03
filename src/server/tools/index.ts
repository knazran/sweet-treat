import type { AgentContext } from "./types";
import { buildLogFoodTool } from "./logFood";
import { buildCheckCaloriesTool } from "./checkCalories";
import { buildGetCalorieSummaryTool } from "./getCalorieSummary";

export function buildTools(agent: AgentContext) {
  return {
    logFood: buildLogFoodTool(agent),
    checkCalories: buildCheckCaloriesTool(agent),
    getCalorieSummary: buildGetCalorieSummaryTool(agent),
  };
}
