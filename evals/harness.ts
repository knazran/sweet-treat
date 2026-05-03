import { z } from "zod";
import { generateText, tool } from "ai";
import { createGateway } from "@ai-sdk/gateway";
import { SYSTEM_PROMPT } from "../src/server/prompts/system.ts";
import { LogFoodSchema } from "../src/server/tools/logFood.ts";

const useGateway = process.env.AI_PROVIDER === "gateway";
const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const GATEWAY_KEY = process.env.VERCEL_AI_GATEWAY_KEY;

if (useGateway) {
  if (!GATEWAY_KEY) throw new Error("VERCEL_AI_GATEWAY_KEY must be set when AI_PROVIDER=gateway");
} else {
  if (!ACCOUNT_ID || !API_TOKEN) throw new Error("CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN must be set");
}

export type LogFoodCapture = {
  args: z.infer<typeof LogFoodSchema>;
  callId: string;
};

export type HarnessResult = {
  text: string;
  toolCalls: LogFoodCapture[];
  stepCount: number;
};

type Message = Record<string, unknown>;

type CfResponse = {
  choices: Array<{
    message: {
      role: string;
      content: string | null;
      tool_calls?: Array<{
        id: string;
        type: string;
        function: { name: string; arguments: string };
      }>;
    };
    finish_reason: string;
  }>;
};

const CF_URL = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/ai/v1/chat/completions`;

const logFoodToolDef = {
  type: "function",
  function: {
    name: "logFood",
    description:
      "Call this whenever the user reports eating or drinking something. " +
      "If askAboutPortion is true, do NOT persist — instead ask one gentle question about the portion, then call this tool again with the answer.",
    parameters: z.toJSONSchema(LogFoodSchema),
  },
};

async function cfAI(messages: Message[], tools: unknown[]): Promise<CfResponse> {
  const res = await fetch(CF_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: "@cf/moonshotai/kimi-k2.6", messages, tools }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Cloudflare AI error ${res.status}: ${body}`);
  }

  return res.json() as Promise<CfResponse>;
}

async function runCaseCF(userMessage: string): Promise<HarnessResult> {
  const capturedCalls: LogFoodCapture[] = [];
  const messages: Message[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userMessage },
  ];

  let finalText = "";

  for (let step = 0; step < 5; step++) {
    const res = await cfAI(messages, [logFoodToolDef]);
    const choice = res.choices[0];
    const msg = choice.message;

    messages.push(msg as Message);

    if (choice.finish_reason !== "tool_calls" || !msg.tool_calls?.length) {
      finalText = msg.content ?? "";
      break;
    }

    for (const tc of msg.tool_calls) {
      let args: z.infer<typeof LogFoodSchema>;
      try {
        const raw = JSON.parse(tc.function.arguments);
        const parsed = LogFoodSchema.safeParse(raw);
        if (!parsed.success) {
          throw new Error(`Schema validation failed: ${parsed.error.message}`);
        }
        args = parsed.data;
      } catch (e) {
        throw new Error(`Failed to parse tool arguments: ${(e as Error).message}`);
      }

      capturedCalls.push({ args, callId: tc.id });

      const result = args.askAboutPortion
        ? { logged: false, action: "ask_portion" }
        : { logged: true, id: "eval-stub", itemNames: args.items.map((i) => i.name), mealSlot: args.mealSlot };

      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify(result),
      });
    }
  }

  return { text: finalText, toolCalls: capturedCalls, stepCount: messages.length };
}

async function runCaseGateway(userMessage: string): Promise<HarnessResult> {
  const gateway = createGateway({ apiKey: GATEWAY_KEY });
  const capturedCalls: LogFoodCapture[] = [];

  const logFoodTool = tool({
    description:
      "Call this whenever the user reports eating or drinking something. " +
      "If askAboutPortion is true, do NOT persist — instead ask one gentle question about the portion, then call this tool again with the answer.",
    parameters: LogFoodSchema,
  });

  const { text, steps } = await generateText({
    model: gateway("moonshotai/kimi-k2.6"),
    system: SYSTEM_PROMPT,
    prompt: userMessage,
    tools: { logFood: logFoodTool },
    maxSteps: 5,
  });

  for (const step of steps) {
    for (const tc of step.toolCalls) {
      if (tc.toolName === "logFood") {
        const parsed = LogFoodSchema.safeParse(tc.args);
        if (!parsed.success) throw new Error(`Schema validation failed: ${parsed.error.message}`);
        capturedCalls.push({ args: parsed.data, callId: tc.toolCallId });
      }
    }
  }

  return { text, toolCalls: capturedCalls, stepCount: steps.length };
}

export async function runCase(userMessage: string): Promise<HarnessResult> {
  return useGateway ? runCaseGateway(userMessage) : runCaseCF(userMessage);
}
