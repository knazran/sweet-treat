import type { HarnessResult } from "./harness.ts";

export type BinaryCheck = {
  type: "binary";
  description: string;
  check: (r: HarnessResult) => boolean;
};

export type JudgeCheck = {
  type: "judge";
  description: string;
  question: (r: HarnessResult) => string;
  context: (r: HarnessResult) => string;
};

export type Check = BinaryCheck | JudgeCheck;

export type EvalCase = {
  id: string;
  name: string;
  userMessage: string;
  checks: Check[];
};

export const CASES: EvalCase[] = [
  {
    id: "tc-01",
    name: "Logs when user casually mentions eating",
    userMessage: "just had a banana",
    checks: [
      {
        type: "binary",
        description: "logFood was called at least once",
        check: (r) => r.toolCalls.length > 0,
      },
      {
        type: "binary",
        description: 'logged item name contains "banana"',
        check: (r) =>
          r.toolCalls.some((c) =>
            c.args.items.some((i) => i.name.toLowerCase().includes("banana")),
          ),
      },
    ],
  },
  {
    id: "tc-02",
    name: "Does NOT log hypotheticals",
    userMessage: "what if I ate pizza?",
    checks: [
      {
        type: "binary",
        description: "logFood was NOT called",
        check: (r) => r.toolCalls.length === 0,
      },
    ],
  },
  {
    id: "tc-03",
    name: "Asks about portion when input is bare and ambiguous",
    userMessage: "chips",
    checks: [
      {
        type: "binary",
        description: "logFood was called with askAboutPortion: true",
        check: (r) => r.toolCalls.some((c) => c.args.askAboutPortion === true),
      },
      {
        type: "judge",
        description: "response asks about portion only — not mealSlot, not both",
        question: (_r) =>
          "Does the assistant ask exactly one question about portion size, without also asking about the meal slot or combining multiple questions in one message?",
        context: (r) => `Assistant response: "${r.text}"`,
      },
    ],
  },
  {
    id: "tc-04a",
    name: "Zone assignment: chocolate cake → treat",
    userMessage: "I had a chocolate cake",
    checks: [
      {
        type: "binary",
        description: "logFood was called",
        check: (r) => r.toolCalls.length > 0,
      },
      {
        type: "judge",
        description: 'at least one item assigned zone "treat"',
        question: (_r) =>
          'Given that the user said they had a chocolate cake, is it correct that at least one food item was assigned the zone "treat"?',
        context: (r) =>
          `Items logged: ${JSON.stringify(
            r.toolCalls.flatMap((c) => c.args.items.map((i) => ({ name: i.name, zone: i.zone }))),
            null,
            2,
          )}`,
      },
    ],
  },
  {
    id: "tc-04b",
    name: "Zone assignment: grilled chicken → satisfying",
    userMessage: "I had grilled chicken",
    checks: [
      {
        type: "binary",
        description: "logFood was called",
        check: (r) => r.toolCalls.length > 0,
      },
      {
        type: "judge",
        description: 'at least one item assigned zone "satisfying"',
        question: (_r) =>
          'Given that the user said they had grilled chicken, is it correct that at least one food item was assigned the zone "satisfying"?',
        context: (r) =>
          `Items logged: ${JSON.stringify(
            r.toolCalls.flatMap((c) => c.args.items.map((i) => ({ name: i.name, zone: i.zone }))),
            null,
            2,
          )}`,
      },
    ],
  },
  {
    id: "tc-05",
    name: "Meal slot inferred from morning context",
    userMessage: "just woke up and had eggs",
    checks: [
      {
        type: "binary",
        description: "logFood was called",
        check: (r) => r.toolCalls.length > 0,
      },
      {
        type: "binary",
        description: 'mealSlot is "breakfast"',
        check: (r) => r.toolCalls.some((c) => c.args.mealSlot === "breakfast"),
      },
      {
        type: "binary",
        description: "mealSlotInferred is true",
        check: (r) => r.toolCalls.some((c) => c.args.mealSlotInferred === true),
      },
    ],
  },
];
