import { useRef, useEffect } from "react";
import { isToolUIPart, type UIMessage } from "ai";
import { BrainIcon, CaretDownIcon } from "@phosphor-icons/react";
import { Streamdown } from "streamdown";
import { code } from "@streamdown/code";
import { ToolPartView } from "./ToolPartView";

interface MessageListProps {
  messages: UIMessage[];
  isStreaming: boolean;
  showDebug: boolean;
  addToolApprovalResponse: (response: {
    id: string;
    approved: boolean;
  }) => void;
  onSendPrompt: (text: string) => void;
}

const SUGGESTED_PROMPTS = [
  "I had a big lunch 🌿",
  "can I have a treat today? ✨",
  "I went to pilates 🍃",
  "I've been pretty good today 🌸"
];

const CHIP_ROTATIONS = [-0.6, 0.4, -0.3, 0.5];

export function MessageList({
  messages,
  isStreaming,
  showDebug,
  addToolApprovalResponse,
  onSendPrompt
}: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto">
      <div
        className="mx-auto px-5 py-6 space-y-3"
        style={{ maxWidth: 680 }}
      >
        {/* ── Welcome / empty state ─── */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-7 text-center px-4">

            {/* Tilted journal card */}
            <div style={{ position: "relative" }}>
              <div
                style={{
                  position: "relative",
                  display: "inline-block",
                  padding: "28px 36px 22px",
                  background: "var(--treat-card)",
                  border: "1px solid var(--treat-border)",
                  borderRadius: "4px 20px 20px 4px",
                  boxShadow: "3px 4px 0 rgba(60,45,30,0.08), 0 1px 10px rgba(60,45,30,0.05)",
                  transform: "rotate(-0.5deg)",
                  maxWidth: 320
                }}
              >
                {/* Pink ribbon tab */}
                <div style={{
                  position: "absolute",
                  top: -10,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: 56,
                  height: 10,
                  background: "var(--treat-blush)",
                  borderRadius: "4px 4px 0 0",
                  opacity: 0.85
                }} />
                <h2
                  style={{
                    fontFamily: "var(--treat-font-script)",
                    fontSize: "2.5rem",
                    fontWeight: 600,
                    color: "var(--treat-text-strong)",
                    margin: "0 0 6px",
                    lineHeight: 1.1
                  }}
                >
                  Can I Have A Treat?
                </h2>
                <p
                  style={{
                    fontFamily: "var(--treat-font-body)",
                    fontSize: "13px",
                    color: "var(--treat-text-muted)",
                    margin: 0,
                    letterSpacing: "0.05em"
                  }}
                >
                  your gentle guide ✦
                </p>
              </div>
            </div>

            {/* Post-it prompt chips */}
            <div className="flex flex-col items-center gap-2.5 w-full max-w-xs">
              {SUGGESTED_PROMPTS.map((prompt, idx) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => onSendPrompt(prompt)}
                  className="treat-chip w-full text-left"
                  style={{
                    "--chip-rot": `${CHIP_ROTATIONS[idx % CHIP_ROTATIONS.length]}deg`,
                    fontFamily: "var(--treat-font-script)",
                    fontSize: "17px",
                    fontWeight: 500,
                    color: "var(--treat-text-strong)",
                    background: "var(--treat-card)",
                    border: "1.5px solid var(--treat-border)",
                    borderRadius: "3px 14px 14px 3px",
                    padding: "10px 22px",
                    cursor: isStreaming ? "default" : "pointer",
                    opacity: isStreaming ? 0.5 : 1,
                    boxShadow: "2px 3px 0 rgba(60,45,30,0.07)"
                  } as React.CSSProperties}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Messages ─── */}
        {messages.map((message: UIMessage, index: number) => {
          const isUser = message.role === "user";
          const isLastAssistant =
            message.role === "assistant" && index === messages.length - 1;

          return (
            <div key={message.id} className="space-y-2">
              {showDebug && (
                <pre
                  style={{
                    fontSize: 11,
                    backgroundColor: "var(--treat-surface)",
                    border: "1px solid var(--treat-border)",
                    borderRadius: 8,
                    padding: 12,
                    overflow: "auto",
                    maxHeight: 256,
                    color: "var(--treat-text-muted)"
                  }}
                >
                  {JSON.stringify(message, null, 2)}
                </pre>
              )}

              {message.parts.filter(isToolUIPart).map((part) => (
                <ToolPartView
                  key={part.toolCallId}
                  part={part}
                  addToolApprovalResponse={addToolApprovalResponse}
                />
              ))}

              {/* Reasoning display */}
              {message.parts
                .filter(
                  (part) =>
                    part.type === "reasoning" &&
                    (part as { text?: string }).text?.trim()
                )
                .map((part, i) => {
                  const reasoning = part as {
                    type: "reasoning";
                    text: string;
                    state?: "streaming" | "done";
                  };
                  const isDone = reasoning.state === "done" || !isStreaming;
                  return (
                    <div key={i} className="flex justify-start">
                      <details
                        className="treat-bubble"
                        style={{ maxWidth: "80%", width: "100%" }}
                        open={!isDone}
                      >
                        <summary
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            cursor: "pointer",
                            padding: "8px 12px",
                            borderRadius: 10,
                            backgroundColor: "rgba(212,200,228,0.35)",
                            border: "1px solid rgba(212,200,228,0.7)",
                            fontSize: 13,
                            userSelect: "none",
                            fontFamily: "var(--treat-font-body)",
                            color: "var(--treat-text)"
                          }}
                        >
                          <BrainIcon size={14} style={{ color: "#9B72CF" }} />
                          <span style={{ fontWeight: 500 }}>Thinking</span>
                          {isDone ? (
                            <span style={{ fontSize: 11, color: "var(--treat-primary)", marginLeft: 4 }}>done</span>
                          ) : (
                            <span style={{ fontSize: 11, color: "var(--treat-sage)", marginLeft: 4 }}>...</span>
                          )}
                          <CaretDownIcon
                            size={13}
                            style={{ marginLeft: "auto", color: "var(--treat-text-muted)" }}
                          />
                        </summary>
                        <pre
                          style={{
                            marginTop: 8,
                            padding: "10px 12px",
                            borderRadius: 10,
                            backgroundColor: "var(--treat-surface)",
                            border: "1px solid var(--treat-border)",
                            fontSize: 12,
                            fontFamily: "var(--treat-font-body)",
                            color: "var(--treat-text)",
                            whiteSpace: "pre-wrap",
                            overflow: "auto",
                            maxHeight: 256
                          }}
                        >
                          {reasoning.text}
                        </pre>
                      </details>
                    </div>
                  );
                })}

              {/* Image attachments */}
              {message.parts
                .filter(
                  (part): part is Extract<typeof part, { type: "file" }> =>
                    part.type === "file" &&
                    (part as { mediaType?: string }).mediaType?.startsWith(
                      "image/"
                    ) === true
                )
                .map((part, i) => (
                  <div
                    key={`file-${i}`}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <img
                      src={part.url}
                      alt="Attachment"
                      style={{
                        maxHeight: 256,
                        borderRadius: 16,
                        border: "1px solid var(--treat-border)",
                        objectFit: "contain"
                      }}
                    />
                  </div>
                ))}

              {/* Text bubbles */}
              {message.parts
                .filter((part) => part.type === "text")
                .map((part, i) => {
                  const text = (part as { type: "text"; text: string }).text;
                  if (!text) return null;

                  if (isUser) {
                    return (
                      <div key={i} className="flex justify-end">
                        <div
                          className="treat-bubble"
                          style={{
                            maxWidth: "75%",
                            padding: "11px 16px",
                            borderRadius: "20px 6px 20px 20px",
                            backgroundColor: "var(--treat-primary)",
                            color: "#FFFFFF",
                            fontFamily: "var(--treat-font-body)",
                            fontSize: 15,
                            lineHeight: 1.6,
                            wordBreak: "break-word"
                          }}
                        >
                          {text}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={i} className="flex flex-col items-start">
                      {/* "sweetie says ✦" handwritten label — once per message */}
                      {i === 0 && (
                        <span
                          style={{
                            fontFamily: "var(--treat-font-script)",
                            fontSize: "14px",
                            color: "var(--treat-sage)",
                            marginBottom: 3,
                            marginLeft: 6,
                            opacity: 0.9
                          }}
                        >
                          sweetie says ✦
                        </span>
                      )}
                      <div
                        className="treat-bubble"
                        style={{
                          maxWidth: "80%",
                          borderRadius: "4px 20px 20px 20px",
                          border: "1px solid var(--treat-sage-light)",
                          background: "rgba(244, 239, 230, 0.95)",
                          backdropFilter: "blur(6px)",
                          WebkitBackdropFilter: "blur(6px)",
                          padding: "12px 16px",
                          transform: "rotate(-0.3deg)"
                        }}
                      >
                        <Streamdown
                          className="treat-streamdown sd-theme"
                          plugins={{ code }}
                          controls={false}
                          isAnimating={isLastAssistant && isStreaming}
                        >
                          {text}
                        </Streamdown>
                      </div>
                    </div>
                  );
                })}
            </div>
          );
        })}

        {/* Typing indicator */}
        {isStreaming &&
          messages.length > 0 &&
          messages[messages.length - 1]?.role === "user" && (
            <div className="flex flex-col items-start">
              <span
                style={{
                  fontFamily: "var(--treat-font-script)",
                  fontSize: "14px",
                  color: "var(--treat-sage)",
                  marginBottom: 3,
                  marginLeft: 6,
                  opacity: 0.9
                }}
              >
                sweetie says ✦
              </span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "12px 16px",
                  borderRadius: "4px 20px 20px 20px",
                  border: "1px solid var(--treat-sage-light)",
                  background: "rgba(244, 239, 230, 0.95)",
                  transform: "rotate(-0.3deg)"
                }}
              >
                <span className="treat-typing-dot" />
                <span className="treat-typing-dot" />
                <span className="treat-typing-dot" />
              </div>
            </div>
          )}

        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
