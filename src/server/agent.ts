import { createWorkersAI } from "workers-ai-provider";
import { callable, type Schedule } from "agents";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import {
  convertToModelMessages,
  pruneMessages,
  stepCountIs,
  streamText
} from "ai";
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

  async onChatMessage(_onFinish: unknown, options?: OnChatMessageOptions) {
    const mcpTools = this.mcp.getAITools();
    const workersai = createWorkersAI({ binding: this.env.AI });

    const result = streamText({
      model: workersai("@cf/moonshotai/kimi-k2.6", {
        sessionAffinity: this.sessionAffinity
      }),
      system: SYSTEM_PROMPT,
      messages: pruneMessages({
        messages: inlineDataUrls(await convertToModelMessages(this.messages)),
        toolCalls: "before-last-2-messages"
      }),
      tools: {
        ...mcpTools,
        ...buildTools(this)
      },
      stopWhen: stepCountIs(5),
      abortSignal: options?.abortSignal
    });

    return result.toUIMessageStreamResponse();
  }

  async executeTask(description: string, _task: Schedule<string>) {
    console.log(`Executing scheduled task: ${description}`);
    this.broadcast(
      JSON.stringify({
        type: "scheduled-task",
        description,
        timestamp: new Date().toISOString()
      })
    );
  }
}
