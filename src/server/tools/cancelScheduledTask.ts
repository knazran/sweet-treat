import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "./types";

export function makeCancelScheduledTaskTool(agent: AgentContext) {
  return tool({
    description: "Cancel a scheduled task by its ID",
    inputSchema: z.object({
      taskId: z.string().describe("The ID of the task to cancel")
    }),
    execute: async ({ taskId }) => {
      try {
        agent.cancelSchedule(taskId);
        return `Task ${taskId} cancelled.`;
      } catch (error) {
        return `Error cancelling task: ${error}`;
      }
    }
  });
}
