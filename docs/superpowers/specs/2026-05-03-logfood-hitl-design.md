# Design: Human-in-the-Loop for Food Logging

**Date:** 2026-05-03
**Status:** Approved

---

## Context

The `logFood` tool currently writes to the database silently. Users have no visibility into what's being logged or opportunity to correct it before it's saved. This design adds a confirmation step — a friendly card showing what Nami is about to log — that the user must approve before the DB write happens. On rejection, Nami asks what's wrong and re-attempts with corrected input.

---

## Approach

Use the AI SDK v6 `needsApproval` gate on the `logFood` tool. This pauses tool execution on the server and emits an `approval-requested` state to the client before `execute` ever runs. The DB write only happens after the user taps "Log it". On rejection the SDK sends `output-denied` back to the agent, which Nami sees as a signal to ask one open follow-up question.

---

## Changes

### 1. `src/server/tools/logFood.ts`

Add `needsApproval: () => true` to the `tool()` call in `buildLogFoodTool`.

```ts
export function buildLogFoodTool(agent: AgentContext) {
  return tool({
    description: "...",
    inputSchema: LogFoodSchema,
    needsApproval: () => true,   // ← add this
    execute: async (input) => { ... }
  });
}
```

No other changes to the tool's schema or execute body.

### 2. `src/server/prompts/system.ts`

Add a short paragraph to the logging section:

> If `logFood` is rejected by the user, ask one open question: "What would you like to change about that?" Then call `logFood` again with their correction.

### 3. `src/client/components/LogFoodConfirmCard.tsx` (new file)

Renders the structured `logFood` input as a user-facing confirmation card.

**Props:**
```ts
interface LogFoodConfirmCardProps {
  input: z.infer<typeof LogFoodSchema>;
  approvalId: string;
  addToolApprovalResponse: (r: { id: string; approved: boolean }) => void;
}
```

**Visual layout:**
```
┌─────────────────────────────────────────┐
│  🍽  Logging for Lunch                  │
│                                         │
│  • Chicken rice  —  one plate           │
│  • Teh tarik  —  one cup                │
│                                         │
│  [  Log it ✓  ]    [  Not quite  ]      │
└─────────────────────────────────────────┘
```

- Meal slot shown as a capitalised label at the top (e.g. "Logging for Lunch")
- Each item on its own line: `{name}  —  {portion.description}`
- Portion description shown in muted text
- "Log it" button: primary caramel colour, check icon
- "Not quite" button: secondary, sage-bordered, softer than a hard Reject

Styled consistently with the existing `toolCard` / Nami journal aesthetic in [ToolPartView.tsx](src/client/components/ToolPartView.tsx) using the existing CSS variables (`--treat-*`).

### 4. `src/client/components/ToolPartView.tsx`

In the `approval-requested` branch, check `toolName === "logFood"`. If so, render `<LogFoodConfirmCard>` instead of the generic JSON dump + generic Approve/Reject buttons.

```tsx
if ("approval" in part && part.state === "approval-requested") {
  if (toolName === "logFood") {
    return (
      <LogFoodConfirmCard
        input={part.input as z.infer<typeof LogFoodSchema>}
        approvalId={(part.approval as { id: string }).id}
        addToolApprovalResponse={addToolApprovalResponse}
      />
    );
  }
  // existing generic approval UI for other tools
  ...
}
```

---

## Data Flow

```
User: "chicken rice and teh tarik"
  → Agent calls logFood (needsApproval: true)
  → Client receives approval-requested state
  → LogFoodConfirmCard renders with meal slot + items
  → User taps "Log it"
  → addToolApprovalResponse({ approved: true })
  → Agent execute() runs → DB write → logged: true
  → Nami responds naturally

User taps "Not quite"
  → addToolApprovalResponse({ approved: false })
  → Agent receives output-denied
  → Nami: "What would you like to change about that?"
  → User corrects → Agent calls logFood again with correction
  → Confirmation card appears again
```

---

## Files to Create / Modify

| File | Action |
|------|--------|
| `src/server/tools/logFood.ts` | Add `needsApproval: () => true` |
| `src/server/prompts/system.ts` | Add rejection follow-up instruction |
| `src/client/components/LogFoodConfirmCard.tsx` | Create new component |
| `src/client/components/ToolPartView.tsx` | Route `logFood` approval to new card |

---

## Verification

1. Send "chicken rice and teh tarik" — confirmation card should appear showing "Logging for Lunch" with two items listed
2. Tap "Log it" — card disappears, Nami responds naturally, DB row exists in `food_log`
3. Tap "Not quite" — Nami asks "What would you like to change about that?"
4. Correct the meal (e.g. "actually it was dinner") — new confirmation card appears with updated slot
5. Approve — DB write succeeds with corrected data
