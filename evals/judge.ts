import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export type JudgeResult = {
  verdict: boolean;
  reason: string;
};

function judgePrompt(question: string, context: string): string {
  return `You are a strict evaluator. Your response MUST start with exactly the word YES or NO (nothing before it, no punctuation after it on that line), then a newline, then one sentence of reasoning.

Question: ${question}

Evidence:
${context}`;
}

function parseJudgeText(text: string): JudgeResult {
  const lines = text.trim().split("\n");
  const firstWord = lines[0].trim().replace(/[^a-zA-Z]/g, "").toUpperCase();
  const verdict = firstWord === "YES";
  const reason = lines.slice(1).join(" ").trim() || text;
  return { verdict, reason };
}

export async function judge(question: string, context: string): Promise<JudgeResult> {
  const message = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 256,
    messages: [{ role: "user", content: judgePrompt(question, context) }],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";
  return parseJudgeText(text);
}
