import { createWorkersAI } from "workers-ai-provider";
import { createGateway } from "@ai-sdk/gateway";
import { callable, type Schedule } from "agents";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import { convertToModelMessages, pruneMessages, stepCountIs, streamText } from "ai";
import { inlineDataUrls } from "./utils";
import { buildTools } from "./tools/index";
import { SYSTEM_PROMPT } from "./prompts/system";

export class ChatAgent extends AIChatAgent<Env> {
  maxPersistedMessages = 100;

  onStart() {
    this.sql`
      CREATE TABLE IF NOT EXISTS food_log (
        id TEXT PRIMARY KEY,
        timestamp INTEGER NOT NULL,
        raw_input TEXT,
        meal_slot TEXT NOT NULL,
        meal_slot_inferred INTEGER NOT NULL,
        needs_confirmation INTEGER NOT NULL
      )
    `;
    this.sql`CREATE INDEX IF NOT EXISTS idx_food_log_timestamp ON food_log(timestamp)`;

    this.sql`
      CREATE TABLE IF NOT EXISTS food_items (
        id TEXT PRIMARY KEY,
        log_id TEXT NOT NULL,
        name TEXT NOT NULL,
        portion_description TEXT NOT NULL,
        portion_inferred INTEGER NOT NULL,
        calorie_low INTEGER NOT NULL,
        calorie_high INTEGER NOT NULL,
        zone TEXT NOT NULL,
        position INTEGER NOT NULL,
        FOREIGN KEY (log_id) REFERENCES food_log(id) ON DELETE CASCADE
      )
    `;
    this.sql`CREATE INDEX IF NOT EXISTS idx_food_items_log_id ON food_items(log_id)`;
    this.sql`CREATE INDEX IF NOT EXISTS idx_food_items_zone ON food_items(zone)`;

    this.mcp.configureOAuthCallback({
      customHandler: (result) => {
        if (result.authSuccess) {
          return new Response("<script>window.close();</script>", {
            headers: { "content-type": "text/html" },
            status: 200
          });
        }
        return new Response(
          `Authentication Failed: ${result.authError || "Unknown error"}`,
          { headers: { "content-type": "text/plain" }, status: 400 }
        );
      }
    });
  }

  @callable()
  async addServer(name: string, url: string) {
    return await this.addMcpServer(name, url);
  }

  @callable()
  async removeServer(serverId: string) {
    await this.removeMcpServer(serverId);
  }

  @callable()
  async clearToday() {
    const todayMidnightUtc = Date.UTC(
      new Date().getUTCFullYear(),
      new Date().getUTCMonth(),
      new Date().getUTCDate()
    );
    this.sql`DELETE FROM food_items WHERE log_id IN (SELECT id FROM food_log WHERE timestamp >= ${todayMidnightUtc})`;
    this.sql`DELETE FROM food_log WHERE timestamp >= ${todayMidnightUtc}`;
    await this.saveMessages((msgs) => [
      ...msgs,
      {
        id: crypto.randomUUID(),
        role: "assistant" as const,
        parts: [{ type: "text" as const, text: "Fresh start! Today's food log has been cleared. Ready when you are ✦" }],
      },
    ]);
  }

  async onChatMessage(_onFinish: unknown, options?: OnChatMessageOptions) {
    const mcpTools = this.mcp.getAITools();

    const model =
      this.env.AI_PROVIDER === "gateway"
        ? createGateway({ apiKey: this.env.VERCEL_AI_GATEWAY_KEY })("openai/gpt-5.4-mini")
        : createWorkersAI({ binding: this.env.AI })("@cf/openai/gpt-5.4-mini", {
            sessionAffinity: this.sessionAffinity
          });

    const result = streamText({
      model,
      system: SYSTEM_PROMPT,
      messages: pruneMessages({
        messages: inlineDataUrls(await convertToModelMessages(this.messages)),
        toolCalls: "before-last-2-messages"
      }),
      tools: { ...mcpTools, ...buildTools(this) },
      stopWhen: stepCountIs(5),
      abortSignal: options?.abortSignal
    });

    return result.toUIMessageStreamResponse();
  }
}
