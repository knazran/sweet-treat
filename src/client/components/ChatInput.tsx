import { useRef } from "react";
import { Button, InputArea } from "@cloudflare/kumo";
import {
  PaperPlaneRightIcon,
  StopIcon,
  PaperclipIcon
} from "@phosphor-icons/react";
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

  return (
    <div className="border-t border-kumo-line bg-kumo-base">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend();
        }}
        className="max-w-3xl mx-auto px-5 py-4"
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

        <div className="flex items-end gap-3 rounded-xl border border-kumo-line bg-kumo-base p-3 shadow-sm focus-within:ring-2 focus-within:ring-kumo-ring focus-within:border-transparent transition-shadow">
          <Button
            type="button"
            variant="ghost"
            shape="square"
            aria-label="Attach images"
            icon={<PaperclipIcon size={18} />}
            onClick={() => fileInputRef.current?.click()}
            disabled={!connected || isStreaming}
            className="mb-0.5"
          />
          <InputArea
            ref={textareaRef}
            value={input}
            onValueChange={onInputChange}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            onInput={(e) => {
              const el = e.currentTarget;
              el.style.height = "auto";
              el.style.height = `${el.scrollHeight}px`;
            }}
            onPaste={onPaste}
            placeholder={
              attachments.length > 0
                ? "Add a message or send images..."
                : "Send a message..."
            }
            disabled={!connected || isStreaming}
            rows={1}
            className="flex-1 ring-0! focus:ring-0! shadow-none! bg-transparent! outline-none! resize-none max-h-40"
          />
          {isStreaming ? (
            <Button
              type="button"
              variant="secondary"
              shape="square"
              aria-label="Stop generation"
              icon={<StopIcon size={18} />}
              onClick={onStop}
              className="mb-0.5"
            />
          ) : (
            <Button
              type="submit"
              variant="primary"
              shape="square"
              aria-label="Send message"
              disabled={
                (!input.trim() && attachments.length === 0) || !connected
              }
              icon={<PaperPlaneRightIcon size={18} />}
              className="mb-0.5"
            />
          )}
        </div>
      </form>
    </div>
  );
}
