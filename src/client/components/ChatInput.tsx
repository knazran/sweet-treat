import { useRef } from "react";
import { PaperPlaneRightIcon, StopIcon, PaperclipIcon } from "@phosphor-icons/react";
import type { Attachment } from "../utils/attachment";
import { AttachmentPreview } from "./AttachmentPreview";

interface ChatInputProps {
  input: string;
  onInputChange: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onFilesPicked: (files: FileList) => void;
  attachments: Attachment[];
  onRemoveAttachment: (id: string) => void;
  connected: boolean;
  isStreaming: boolean;
}

export function ChatInput({
  input,
  onInputChange,
  onSend,
  onStop,
  onPaste,
  onFilesPicked,
  attachments,
  onRemoveAttachment,
  connected,
  isStreaming
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canSend = (input.trim() || attachments.length > 0) && connected && !isStreaming;

  return (
    <div
      style={{
        borderTop: "1px solid var(--kami-border)",
        backgroundColor: "var(--kami-parchment)"
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend();
        }}
        style={{ maxWidth: 680, margin: "0 auto", padding: "12px 20px 16px" }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) onFilesPicked(e.target.files);
            e.target.value = "";
          }}
        />

        <AttachmentPreview
          attachments={attachments}
          onRemove={onRemoveAttachment}
        />

        {/* Input container */}
        <div style={{ position: "relative" }}>
          {/* Washi tape strip peeking over the top-left of the input */}
          <div style={{
            position: "absolute",
            top: -7,
            left: 24,
            width: 52,
            height: 14,
            borderRadius: 1,
            background: [
              "repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(255,255,255,0.2) 3px, rgba(255,255,255,0.2) 4px)",
              "linear-gradient(to bottom, rgba(242,168,184,0.65), rgba(242,168,184,0.65))"
            ].join(", "),
            transform: "rotate(-1.5deg)",
            pointerEvents: "none",
            zIndex: 1
          }} />
        <div
          className="kami-input-focus"
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 10,
            borderRadius: "12px",
            border: "1px solid var(--kami-border)",
            backgroundColor: "var(--kami-ivory)",
            padding: "10px 10px 10px 18px",
            boxShadow: "0 4px 24px rgba(0,0,0,0.05)"
          }}
        >
          {/* Attach button */}
          <button
            type="button"
            aria-label="Attach images"
            onClick={() => fileInputRef.current?.click()}
            disabled={!connected || isStreaming}
            style={{
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: "50%",
              border: "none",
              backgroundColor: "transparent",
              color: "var(--kami-stone)",
              cursor: (!connected || isStreaming) ? "default" : "pointer",
              opacity: (!connected || isStreaming) ? 0.4 : 1,
              transition: "color 0.15s, background-color 0.15s",
              marginBottom: 2
            }}
            onMouseEnter={(e) => {
              if (connected && !isStreaming) {
                (e.currentTarget as HTMLButtonElement).style.color = "var(--kami-dark-warm)";
                (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--kami-warm-sand)";
              }
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "var(--kami-stone)";
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
            }}
          >
            <PaperclipIcon size={17} />
          </button>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            className="kami-textarea"
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            onInput={(e) => {
              const el = e.currentTarget;
              el.style.height = "auto";
              el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
            }}
            onPaste={onPaste}
            placeholder={
              attachments.length > 0
                ? "add a note or send images..."
                : "tell me about your day..."
            }
            disabled={!connected || isStreaming}
            rows={1}
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              resize: "none",
              backgroundColor: "transparent",
              fontFamily: "var(--kami-font-body)",
              fontSize: 16,
              fontStyle: "normal",
              lineHeight: 1.5,
              color: "var(--kami-near-black)",
              maxHeight: 160,
              overflowY: "auto",
              paddingTop: 6,
              paddingBottom: 6
            }}
          />

          {/* Send / Stop button */}
          {isStreaming ? (
            <button
              type="button"
              aria-label="Stop generation"
              onClick={onStop}
              style={{
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 36,
                height: 36,
                borderRadius: "8px",
                border: "1px solid var(--kami-border)",
                backgroundColor: "var(--kami-warm-sand)",
                color: "var(--kami-dark-warm)",
                cursor: "pointer",
                marginBottom: 2
              }}
            >
              <StopIcon size={16} />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Send message"
              disabled={!canSend}
              className="kami-send-btn"
              style={{
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 36,
                height: 36,
                borderRadius: "8px",
                border: "none",
                backgroundColor: canSend ? "var(--kami-brand)" : "var(--kami-warm-sand)",
                color: canSend ? "#faf9f5" : "var(--kami-stone)",
                cursor: canSend ? "pointer" : "default",
                marginBottom: 2
              }}
            >
              <PaperPlaneRightIcon size={16} />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
