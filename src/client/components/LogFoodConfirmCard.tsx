import { CheckCircleIcon, XCircleIcon } from "@phosphor-icons/react";
import type { z } from "zod";
import type { LogFoodSchema } from "../../server/tools/logFood";

interface LogFoodConfirmCardProps {
  input: z.infer<typeof LogFoodSchema>;
  approvalId: string;
  addToolApprovalResponse: (r: { id: string; approved: boolean }) => void;
}

const MEAL_LABELS: Record<string, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

const card: React.CSSProperties = {
  maxWidth: "85%",
  padding: "14px 16px",
  borderRadius: "4px 16px 16px 16px",
  border: "1.5px solid var(--treat-caramel)",
  backgroundColor: "rgba(200,149,108,0.07)",
  fontFamily: "var(--treat-font-body)",
  fontSize: 13,
  color: "var(--treat-text)"
};

const mealLabel: React.CSSProperties = {
  fontFamily: "var(--treat-font-script)",
  fontSize: "17px",
  fontWeight: 600,
  color: "var(--treat-text-strong)",
  marginBottom: 10
};

const itemRow: React.CSSProperties = {
  display: "flex",
  alignItems: "baseline",
  gap: 6,
  marginBottom: 4
};

const itemName: React.CSSProperties = {
  fontWeight: 500,
  color: "var(--treat-text-strong)"
};

const itemPortion: React.CSSProperties = {
  color: "var(--treat-text-muted)",
  fontSize: 12
};

const btnRow: React.CSSProperties = {
  display: "flex",
  gap: 8,
  marginTop: 14
};

const primaryBtn: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 5,
  padding: "6px 14px",
  borderRadius: "4px 12px 12px 4px",
  border: "none",
  backgroundColor: "var(--treat-primary)",
  color: "#FFFFFF",
  fontFamily: "var(--treat-font-body)",
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer"
};

const secondaryBtn: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 5,
  padding: "6px 14px",
  borderRadius: "4px 12px 12px 4px",
  border: "1px solid var(--treat-sage-light)",
  backgroundColor: "var(--treat-card)",
  color: "var(--treat-text)",
  fontFamily: "var(--treat-font-body)",
  fontSize: 12,
  fontWeight: 500,
  cursor: "pointer"
};

export function LogFoodConfirmCard({
  input,
  approvalId,
  addToolApprovalResponse
}: LogFoodConfirmCardProps) {
  const label = MEAL_LABELS[input.mealSlot] ?? input.mealSlot;

  return (
    <div className="flex justify-start">
      <div style={card}>
        <div style={mealLabel}>Logging for {label}</div>
        <div>
          {input.items.map((item, i) => (
            <div key={`${item.name}-${i}`} style={itemRow}>
              <span style={itemName}>{item.name}</span>
              <span style={{ color: "var(--treat-text-muted)" }}>—</span>
              <span style={itemPortion}>{item.portion.description}</span>
            </div>
          ))}
        </div>
        <div style={btnRow}>
          <button
            type="button"
            style={primaryBtn}
            onClick={() => approvalId && addToolApprovalResponse({ id: approvalId, approved: true })}
          >
            <CheckCircleIcon size={13} />
            Log it
          </button>
          <button
            type="button"
            style={secondaryBtn}
            onClick={() => approvalId && addToolApprovalResponse({ id: approvalId, approved: false })}
          >
            <XCircleIcon size={13} />
            Not quite
          </button>
        </div>
      </div>
    </div>
  );
}
