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
        borderTop: "1px solid var(--treat-border)",
        backgroundColor: "var(--treat-bg)"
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

        {/* Notepad-spine input container */}
        <div
          className="treat-input-wrap treat-input-focus"
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 10,
            borderRadius: "3px 16px 16px 3px",
            border: "1.5px solid var(--treat-border)",
            backgroundColor: "var(--treat-card)",
            padding: "10px 10px 10px 18px",
            boxShadow: "3px 4px 0 rgba(60,45,30,0.06), 0 1px 8px rgba(60,45,30,0.04)",
            transition: "border-color 0.15s, box-shadow 0.15s"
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
              color: "var(--treat-sage)",
              cursor: (!connected || isStreaming) ? "default" : "pointer",
              opacity: (!connected || isStreaming) ? 0.4 : 1,
              transition: "color 0.15s, background-color 0.15s",
              marginBottom: 2
            }}
            onMouseEnter={(e) => {
              if (connected && !isStreaming) {
                (e.currentTarget as HTMLButtonElement).style.color = "var(--treat-text-strong)";
                (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--treat-surface)";
              }
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "var(--treat-sage)";
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
            }}
          >
            <PaperclipIcon size={17} />
          </button>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            className="treat-textarea"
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
              fontFamily: "var(--treat-font-body)",
              fontSize: 16,
              fontStyle: input ? "normal" : "italic",
              lineHeight: 1.55,
              color: "var(--treat-text)",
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
                border: "1.5px solid var(--treat-border)",
                backgroundColor: "var(--treat-surface)",
                color: "var(--treat-text-strong)",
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
              className="treat-send-btn"
              style={{
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 36,
                height: 36,
                borderRadius: canSend ? "6px 14px 14px 6px" : "50%",
                border: "none",
                backgroundColor: canSend ? "var(--treat-primary)" : "var(--treat-border)",
                color: canSend ? "#FFFFFF" : "var(--treat-text-muted)",
                cursor: canSend ? "pointer" : "default",
                transition: "background-color 0.15s, border-radius 0.2s",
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
