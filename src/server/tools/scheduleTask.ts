import { tool } from "ai";
import { scheduleSchema } from "agents/schedule";
import type { AgentContext } from "./types";

export function makeScheduleTaskTool(agent: AgentContext) {
  return tool({
    description:
      "Schedule a task to be executed at a later time. Use this when the user asks to be reminded or wants something done later.",
    inputSchema: scheduleSchema,
    execute: async ({ when, description }) => {
      if (when.type === "no-schedule") return "Not a valid schedule input";
      const input =
        when.type === "scheduled"
          ? when.date
          : when.type === "delayed"
            ? when.delayInSeconds
            : when.type === "cron"
              ? when.cron
              : null;
      if (!input) return "Invalid schedule type";
      try {
        agent.schedule(input, "executeTask", description, { idempotent: true });
        return `Task scheduled: "${description}" (${when.type}: ${input})`;
      } catch (error) {
        return `Error scheduling task: ${error}`;
      }
    }
  });
}
