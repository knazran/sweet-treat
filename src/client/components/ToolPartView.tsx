import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { GearIcon, CheckCircleIcon, XCircleIcon } from "@phosphor-icons/react";
import { LogFoodConfirmCard } from "./LogFoodConfirmCard";
import type { z } from "zod";
import type { LogFoodSchema } from "../../server/tools/logFood";

interface ToolPartViewProps {
  part: UIMessage["parts"][number];
  addToolApprovalResponse: (response: {
    id: string;
    approved: boolean;
  }) => void;
}

const toolCard: React.CSSProperties = {
  maxWidth: "85%",
  padding: "10px 14px",
  borderRadius: "8px",
  border: "0.5px solid var(--kami-border)",
  backgroundColor: "var(--kami-warm-sand)",
  fontFamily: "var(--kami-font-body)",
  fontSize: 13,
  color: "var(--kami-near-black)"
};

const toolRow: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 6
};

const badge: React.CSSProperties = {
  display: "inline-block",
  padding: "1px 7px",
  borderRadius: 10,
  fontSize: 11,
  fontWeight: 500,
  backgroundColor: "var(--kami-tag-bg)",
  color: "var(--kami-brand)"
};

const pre: React.CSSProperties = {
  marginTop: 8,
  padding: "8px 10px",
  borderRadius: 8,
  backgroundColor: "var(--kami-ivory)",
  border: "1px solid var(--kami-border)",
  fontSize: 11,
  fontFamily: "var(--kami-font-mono)",
  color: "var(--kami-stone)",
  whiteSpace: "pre-wrap",
  overflowX: "auto",
  maxHeight: 160
};

export function ToolPartView({
  part,
  addToolApprovalResponse
}: ToolPartViewProps) {
  if (!isToolUIPart(part)) return null;
  const toolName = getToolName(part);

  if (part.state === "output-available") {
    return (
      <div className="flex justify-start">
        <div style={toolCard}>
          <div style={toolRow}>
            <GearIcon size={13} style={{ color: "var(--kami-stone)", flexShrink: 0 }} />
            <span style={{ fontWeight: 500, color: "var(--kami-dark-warm)" }}>{toolName}</span>
            <span style={badge}>Done</span>
          </div>
          <pre style={pre}>{JSON.stringify(part.output, null, 2)}</pre>
        </div>
      </div>
    );
  }

  if ("approval" in part && part.state === "approval-requested") {
    const approvalId = (part.approval as { id?: string })?.id ?? "";

    if (toolName === "logFood") {
      return (
        <LogFoodConfirmCard
          input={part.input as z.infer<typeof LogFoodSchema>}
          approvalId={approvalId}
          addToolApprovalResponse={addToolApprovalResponse}
        />
      );
    }

    return (
      <div className="flex justify-start">
        <div
          style={{
            ...toolCard,
            border: "0.5px solid var(--kami-border)",
            backgroundColor: "var(--kami-ivory)"
          }}
        >
          <div style={{ ...toolRow, marginBottom: 6 }}>
            <GearIcon size={13} style={{ color: "var(--kami-stone)", flexShrink: 0 }} />
            <span style={{ fontWeight: 500, color: "var(--kami-dark-warm)" }}>
              Approval needed: {toolName}
            </span>
          </div>
          <pre style={pre}>{JSON.stringify(part.input, null, 2)}</pre>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button
              type="button"
              onClick={() =>
                approvalId &&
                addToolApprovalResponse({ id: approvalId, approved: true })
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                padding: "5px 12px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: "var(--kami-brand)",
                color: "#faf9f5",
                fontFamily: "var(--kami-font-body)",
                fontSize: 12,
                fontWeight: 500,
                cursor: "pointer",
                boxShadow: "0 0 0 1px var(--kami-border)"
              }}
            >
              <CheckCircleIcon size={13} />
              Approve
            </button>
            <button
              type="button"
              onClick={() =>
                approvalId &&
                addToolApprovalResponse({ id: approvalId, approved: false })
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                padding: "5px 12px",
                borderRadius: "8px",
                border: "1px solid var(--kami-border)",
                backgroundColor: "var(--kami-warm-sand)",
                color: "var(--kami-dark-warm)",
                fontFamily: "var(--kami-font-body)",
                fontSize: 12,
                fontWeight: 500,
                cursor: "pointer"
              }}
            >
              <XCircleIcon size={13} />
              Reject
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (
    part.state === "output-denied" ||
    ("approval" in part &&
      (part.approval as { approved?: boolean })?.approved === false)
  ) {
    return (
      <div className="flex justify-start">
        <div style={toolCard}>
          <div style={toolRow}>
            <XCircleIcon size={13} style={{ color: "var(--kami-danger)", flexShrink: 0 }} />
            <span style={{ fontWeight: 500, color: "var(--kami-dark-warm)" }}>{toolName}</span>
            <span style={{ ...badge, backgroundColor: "rgba(220,38,38,0.08)", color: "var(--kami-danger)" }}>
              Rejected
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (part.state === "input-available" || part.state === "input-streaming") {
    return (
      <div className="flex justify-start">
        <div style={toolCard}>
          <div style={toolRow}>
            <GearIcon
              size={13}
              style={{ color: "var(--kami-stone)", flexShrink: 0, animation: "spin 1s linear infinite" }}
            />
            <span style={{ color: "var(--kami-stone)" }}>Running {toolName}…</span>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
