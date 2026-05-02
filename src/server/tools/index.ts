import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "./types";

const stub = tool({
  description: "Placeholder tool — no functionality implemented yet.",
  inputSchema: z.object({
    message: z.string().describe("Any input; it will be echoed back."),
  }),
  execute: async ({ message }) => {
    return { echo: message };
  },
});

export function buildTools(_agent: AgentContext) {
  return { stub };
}
