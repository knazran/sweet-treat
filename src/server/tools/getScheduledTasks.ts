import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "./types";

export function makeGetScheduledTasksTool(agent: AgentContext) {
  return tool({
    description: "List all tasks that have been scheduled",
    inputSchema: z.object({}),
    execute: async () => {
      const tasks = agent.getSchedules();
      return tasks.length > 0 ? tasks : "No scheduled tasks found.";
    }
  });
}
