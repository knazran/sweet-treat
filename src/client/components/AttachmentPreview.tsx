import { XIcon } from "@phosphor-icons/react";
import type { Attachment } from "../utils/attachment";

interface AttachmentPreviewProps {
  attachments: Attachment[];
  onRemove: (id: string) => void;
}

export function AttachmentPreview({
  attachments,
  onRemove
}: AttachmentPreviewProps) {
  if (attachments.length === 0) return null;
  return (
    <div className="flex gap-2 mb-2 flex-wrap">
      {attachments.map((att) => (
        <div
          key={att.id}
          className="relative group overflow-hidden"
          style={{
            borderRadius: 10,
            border: "1px solid var(--treat-border)",
            backgroundColor: "var(--treat-surface)"
          }}
        >
          <img
            src={att.preview}
            alt={att.file.name}
            className="h-16 w-16 object-cover"
          />
          <button
            type="button"
            onClick={() => onRemove(att.id)}
            aria-label={`Remove ${att.file.name}`}
            className="absolute top-0.5 right-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 18,
              height: 18,
              borderRadius: "50%",
              border: "none",
              backgroundColor: "rgba(42, 38, 34, 0.72)",
              color: "#FFFEF9",
              cursor: "pointer",
              padding: 0
            }}
          >
            <XIcon size={10} />
          </button>
        </div>
      ))}
    </div>
  );
}
