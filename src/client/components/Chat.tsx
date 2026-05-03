import { useState, useCallback } from "react";
import { useAgent } from "agents/react";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import type { MCPServersState } from "agents";
import { useKumoToastManager } from "@cloudflare/kumo/components/toast";
import { ImageIcon as PhosphorImageIcon } from "@phosphor-icons/react";
import type { ChatAgent } from "../../server/agent";
import {
  createAttachment,
  fileToDataUri,
  type Attachment
} from "../utils/attachment";
import { ChatHeader } from "./ChatHeader";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";

export function Chat() {
  const [connected, setConnected] = useState(false);
  const [input, setInput] = useState("");
  const [showDebug, setShowDebug] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [mcpState, setMcpState] = useState<MCPServersState>({
    prompts: [],
    resources: [],
    servers: {},
    tools: []
  });
  const toasts = useKumoToastManager();

  const agent = useAgent<ChatAgent>({
    agent: "ChatAgent",
    onOpen: useCallback(() => setConnected(true), []),
    onClose: useCallback(() => setConnected(false), []),
    onError: useCallback(
      (error: Event) => console.error("WebSocket error:", error),
      []
    ),
    onMcpUpdate: useCallback(
      (state: MCPServersState) => setMcpState(state),
      []
    ),
    onMessage: useCallback(
      (message: MessageEvent) => {
        try {
          const data = JSON.parse(String(message.data));
          if (data.type === "scheduled-task") {
            toasts.add({
              title: "Scheduled task completed",
              description: data.description,
              timeout: 0
            });
          }
        } catch {
          // not our event
        }
      },
      [toasts]
    )
  });

  const handleAddServer = useCallback(
    async (name: string, url: string) => {
      try {
        await agent.stub.addServer(name, url);
      } catch (e) {
        console.error("Failed to add MCP server:", e);
      }
    },
    [agent]
  );

  const handleRemoveServer = useCallback(
    async (serverId: string) => {
      try {
        await agent.stub.removeServer(serverId);
      } catch (e) {
        console.error("Failed to remove MCP server:", e);
      }
    },
    [agent]
  );

  const {
    messages,
    sendMessage,
    clearHistory,
    addToolApprovalResponse,
    stop,
    status
  } = useAgentChat({
    agent,
    onToolCall: async (event) => {
      if (
        "addToolOutput" in event &&
        event.toolCall.toolName === "getUserTimezone"
      ) {
        event.addToolOutput({
          toolCallId: event.toolCall.toolCallId,
          output: {
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            localTime: new Date().toLocaleTimeString()
          }
        });
      }
    }
  });

  const isStreaming = status === "streaming" || status === "submitted";

  const handleClearToday = useCallback(async () => {
    try {
      await agent.stub.clearToday();
      sendMessage({ role: "user", parts: [{ type: "text", text: "New day! Fresh start." }] });
    } catch (e) {
      console.error("Failed to clear today's log:", e);
    }
  }, [agent, sendMessage]);

  const addFiles = useCallback((files: FileList | File[]) => {
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) return;
    setAttachments((prev) => [...prev, ...images.map(createAttachment)]);
  }, []);

  const removeAttachment = useCallback((id: string) => {
    setAttachments((prev) => {
      const att = prev.find((a) => a.id === id);
      if (att) URL.revokeObjectURL(att.preview);
      return prev.filter((a) => a.id !== id);
    });
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes("Files")) setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget === e.target) setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
    },
    [addFiles]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of items) {
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        addFiles(files);
      }
    },
    [addFiles]
  );

  const send = useCallback(async () => {
    const text = input.trim();
    if ((!text && attachments.length === 0) || isStreaming) return;
    setInput("");

    const parts: Array<
      | { type: "text"; text: string }
      | { type: "file"; mediaType: string; url: string }
    > = [];
    if (text) parts.push({ type: "text", text });

    for (const att of attachments) {
      const dataUri = await fileToDataUri(att.file);
      parts.push({ type: "file", mediaType: att.mediaType, url: dataUri });
    }

    for (const att of attachments) URL.revokeObjectURL(att.preview);
    setAttachments([]);
    sendMessage({ role: "user", parts });
  }, [input, attachments, isStreaming, sendMessage]);

  return (
    <div
      className="flex flex-col relative"
      style={{ height: "100dvh", backgroundColor: "var(--kami-parchment)" }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isDragging && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center m-2 pointer-events-none"
          style={{
            backgroundColor: "rgba(255,250,245,0.85)",
            backdropFilter: "blur(6px)",
            border: "2px dashed var(--kami-border)",
            borderRadius: 16
          }}
        >
          <div className="flex flex-col items-center gap-2" style={{ color: "var(--kami-dark-warm)" }}>
            <PhosphorImageIcon size={36} />
            <span style={{ fontFamily: "var(--kami-font-body)", fontSize: 15, fontWeight: 500 }}>
              drop images here
            </span>
          </div>
        </div>
      )}
      <ChatHeader
        connected={connected}
        showDebug={showDebug}
        onToggleDebug={setShowDebug}
        onClear={clearHistory}
        onClearToday={handleClearToday}
        mcpState={mcpState}
        onAddServer={handleAddServer}
        onRemoveServer={handleRemoveServer}
      />
      <MessageList
        messages={messages}
        isStreaming={isStreaming}
        showDebug={showDebug}
        addToolApprovalResponse={addToolApprovalResponse}
        onSendPrompt={(text) =>
          sendMessage({ role: "user", parts: [{ type: "text", text }] })
        }
      />
      <ChatInput
        input={input}
        onInputChange={setInput}
        onSend={send}
        onStop={stop}
        onPaste={handlePaste}
        onFilesPicked={addFiles}
        attachments={attachments}
        onRemoveAttachment={removeAttachment}
        connected={connected}
        isStreaming={isStreaming}
      />
    </div>
  );
}
