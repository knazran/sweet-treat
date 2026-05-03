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

const WASHI_COLORS = [
  "var(--kami-washi-rose)",
  "var(--kami-washi-sage)",
  "var(--kami-washi-sand)",
  "var(--kami-blush)"
];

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
    <div className="flex-1 min-h-0 overflow-y-auto">
      <div
        className="mx-auto px-5 py-6 space-y-3"
        style={{ maxWidth: 680 }}
      >
        {/* ── Welcome / empty state ─── */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-7 text-center px-4">

            {/* Kami ivory card with washi tape accents */}
            <div style={{ position: "relative" }}>
              <div
                style={{
                  position: "relative",
                  display: "inline-block",
                  padding: "28px 36px 22px",
                  background: "var(--kami-ivory)",
                  border: "1.5px dashed var(--kami-border)",
                  borderRadius: "8px",
                  boxShadow: "0 4px 28px rgba(196, 114, 138, 0.08)",
                  maxWidth: 320
                }}
              >
                {/* Rose washi tape strip — top left */}
                <div className="kami-washi-rose" />
                {/* Sage washi tape strip — top right */}
                <div className="kami-washi-sage" />

                <h2
                  style={{
                    fontFamily: "var(--kami-font-serif)",
                    fontSize: "2.5rem",
                    fontWeight: 500,
                    color: "var(--kami-near-black)",
                    margin: "0 0 4px",
                    lineHeight: 1.1
                  }}
                >
                  Can I Have A Treat?
                </h2>
                {/* Ink scribble underline */}
                <svg
                  viewBox="0 0 240 8"
                  width="240"
                  height="8"
                  aria-hidden="true"
                  style={{ display: "block", margin: "0 0 8px", opacity: 0.4 }}
                >
                  <path
                    d="M2,6 C24,2 48,8 72,4 C96,0 120,7 144,4 C168,1 192,7 238,3"
                    fill="none"
                    stroke="var(--kami-brand)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                <p
                  style={{
                    fontFamily: "var(--kami-font-body)",
                    fontSize: "13px",
                    color: "var(--kami-brand)",
                    opacity: 0.7,
                    margin: 0,
                    letterSpacing: "0.05em"
                  }}
                >
                  your gentle guide
                </p>
              </div>
            </div>

            {/* Prompt chips with washi tape */}
            <div className="flex flex-col items-center gap-2.5 w-full max-w-xs">
              {SUGGESTED_PROMPTS.map((prompt, idx) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => onSendPrompt(prompt)}
                  className="kami-chip w-full text-left"
                  style={{
                    fontFamily: "var(--kami-font-body)",
                    fontSize: "15px",
                    fontWeight: 500,
                    color: "var(--kami-dark-warm)",
                    background: "var(--kami-ivory)",
                    border: "1px solid var(--kami-border-soft)",
                    borderRadius: "12px",
                    padding: "10px 22px",
                    cursor: isStreaming ? "default" : "pointer",
                    opacity: isStreaming ? 0.5 : 1
                  } as React.CSSProperties}
                >
                  {/* Per-chip washi tape strip */}
                  <div
                    className="kami-chip-tape"
                    style={{ backgroundColor: WASHI_COLORS[idx % WASHI_COLORS.length] }}
                  />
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
                    backgroundColor: "var(--kami-warm-sand)",
                    border: "1px solid var(--kami-border)",
                    borderRadius: 8,
                    padding: 12,
                    overflow: "auto",
                    maxHeight: 256,
                    color: "var(--kami-stone)"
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
                        className="kami-bubble"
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
                            borderRadius: 8,
                            backgroundColor: "var(--kami-warm-sand)",
                            border: "1px solid var(--kami-border)",
                            fontSize: 13,
                            userSelect: "none",
                            fontFamily: "var(--kami-font-body)",
                            color: "var(--kami-near-black)"
                          }}
                        >
                          <BrainIcon size={14} style={{ color: "var(--kami-stone)" }} />
                          <span style={{ fontWeight: 500 }}>Thinking</span>
                          {isDone ? (
                            <span style={{ fontSize: 11, color: "var(--kami-brand)", marginLeft: 4 }}>done</span>
                          ) : (
                            <span style={{ fontSize: 11, color: "var(--kami-stone)", marginLeft: 4 }}>...</span>
                          )}
                          <CaretDownIcon
                            size={13}
                            style={{ marginLeft: "auto", color: "var(--kami-stone)" }}
                          />
                        </summary>
                        <pre
                          style={{
                            marginTop: 8,
                            padding: "10px 12px",
                            borderRadius: 8,
                            backgroundColor: "var(--kami-warm-sand)",
                            border: "1px solid var(--kami-border)",
                            fontSize: 12,
                            fontFamily: "var(--kami-font-body)",
                            color: "var(--kami-near-black)",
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
                        borderRadius: 8,
                        border: "1px solid var(--kami-border)",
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
                          className="kami-bubble"
                          style={{
                            maxWidth: "75%",
                            padding: "11px 16px",
                            borderRadius: "20px 6px 20px 20px",
                            backgroundColor: "var(--kami-brand)",
                            color: "#faf9f5",
                            fontFamily: "var(--kami-font-body)",
                            fontSize: 15,
                            lineHeight: 1.5,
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
                      {i === 0 && (
                        <span
                          style={{
                            fontFamily: "var(--kami-font-accent)",
                            fontSize: "13px",
                            fontWeight: 700,
                            color: "var(--kami-brand)",
                            marginBottom: 3,
                            marginLeft: 6,
                            opacity: 0.8,
                            letterSpacing: "0.03em"
                          }}
                        >
                          nami ·
                        </span>
                      )}
                      <div
                        className="kami-bubble kami-bubble-assistant"
                        style={{
                          maxWidth: "80%",
                          borderRadius: "4px 16px 16px 16px",
                          border: "0.5px solid var(--kami-border)",
                          background: "var(--kami-ivory)",
                          padding: "12px 16px"
                        }}
                      >
                        <Streamdown
                          className="kami-streamdown sd-theme"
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
                  fontFamily: "var(--kami-font-serif)",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "var(--kami-stone)",
                  marginBottom: 3,
                  marginLeft: 6,
                  opacity: 0.9
                }}
              >
                nami ·
              </span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "12px 16px",
                  borderRadius: "4px 16px 16px 16px",
                  border: "0.5px solid var(--kami-border)",
                  background: "var(--kami-warm-sand)"
                }}
              >
                <span className="kami-typing-dot" />
                <span className="kami-typing-dot" />
                <span className="kami-typing-dot" />
              </div>
            </div>
          )}

        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
