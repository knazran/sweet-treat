import type { AgentContext } from "./types";
import { buildLogFoodTool } from "./logFood";

export function buildTools(agent: AgentContext) {
  return {
    logFood: buildLogFoodTool(agent),
  };
}
