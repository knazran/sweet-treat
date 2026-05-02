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
          className="relative group rounded-lg border border-kumo-line bg-kumo-control overflow-hidden"
        >
          <img
            src={att.preview}
            alt={att.file.name}
            className="h-16 w-16 object-cover"
          />
          <button
            type="button"
            onClick={() => onRemove(att.id)}
            className="absolute top-0.5 right-0.5 rounded-full bg-kumo-contrast/80 text-kumo-inverse p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            aria-label={`Remove ${att.file.name}`}
          >
            <XIcon size={10} />
          </button>
        </div>
      ))}
    </div>
  );
}
