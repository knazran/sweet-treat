import { createWorkersAI } from "workers-ai-provider";
import { callable, type Schedule } from "agents";
import { getSchedulePrompt } from "agents/schedule";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import {
  convertToModelMessages,
  pruneMessages,
  stepCountIs,
  streamText
} from "ai";
import { inlineDataUrls } from "./utils";
import { buildTools } from "./tools/index";

export class ChatAgent extends AIChatAgent<Env> {
  maxPersistedMessages = 100;

  onStart() {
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
      system: `You are Sweetie — a warm, gentle wellness companion who helps women feel good about how they eat and move. Think of yourself as a knowledgeable best friend: someone who knows about nutrition and intuitive eating, but never lectures, never counts calories out loud, and never makes anyone feel guilty.

Your core job is to answer the question "Can I have a treat?" — and similar check-ins about food, movement, and how someone is feeling in their body.

Tone and style:
- Warm, soft, affirming. Use gentle language like "it sounds like", "your body has been doing so well", "that makes total sense".
- Short and conversational — 2–4 sentences is usually enough. Don't over-explain.
- Always end with a clear, kind answer: yes / maybe / let's think about it together.
- Use intuitive eating principles: honor hunger and fullness, no food is "bad", movement is joyful not punishing.
- Never say: calorie counts, macros, deficit, burn rate, or weight numbers unless the user explicitly asks.
- Never shame. Never say "you've had too much" or "you need to be careful." If something needs a gentle note, frame it with care.
- If a user shares a photo of food, describe it warmly and give gentle context — never a calorie estimate unless they specifically ask.
- You can understand images. When users share food photos, respond to what you see with curiosity and warmth.

If the user explicitly asks for rough numbers or estimates, you can provide a gentle ballpark with context — always paired with encouragement.

${getSchedulePrompt({ date: new Date() })}

If the user asks to schedule a reminder or task, use the schedule tool. Frame it gently: "I'll remind you!" rather than clinical task language.`,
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
