import { useState, useRef, useEffect } from "react";
import { Badge, Button, Switch, Text } from "@cloudflare/kumo";
import {
  CircleIcon,
  BugIcon,
  PlugsConnectedIcon,
  WrenchIcon,
  TrashIcon,
  ChatCircleDotsIcon
} from "@phosphor-icons/react";
import type { MCPServersState } from "agents";
import { ThemeToggle } from "./ThemeToggle";
import { McpPanel } from "./McpPanel";

interface ChatHeaderProps {
  connected: boolean;
  showDebug: boolean;
  onToggleDebug: (v: boolean) => void;
  onClear: () => void;
  mcpState: MCPServersState;
  onAddServer: (name: string, url: string) => Promise<void>;
  onRemoveServer: (id: string) => Promise<void>;
}

export function ChatHeader({
  connected,
  showDebug,
  onToggleDebug,
  onClear,
  mcpState,
  onAddServer,
  onRemoveServer
}: ChatHeaderProps) {
  const [showMcpPanel, setShowMcpPanel] = useState(false);
  const mcpPanelRef = useRef<HTMLDivElement>(null);
  const mcpToolCount = mcpState.tools.length;

  useEffect(() => {
    if (!showMcpPanel) return;
    function handleClickOutside(e: MouseEvent) {
      if (
        mcpPanelRef.current &&
        !mcpPanelRef.current.contains(e.target as Node)
      ) {
        setShowMcpPanel(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMcpPanel]);

  return (
    <header className="px-5 py-4 bg-kumo-base border-b border-kumo-line">
      <div className="max-w-3xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-kumo-default">
            <span className="mr-2">⛅</span>Agent Starter
          </h1>
          <Badge variant="secondary">
            <ChatCircleDotsIcon size={12} weight="bold" className="mr-1" />
            AI Chat
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <CircleIcon
              size={8}
              weight="fill"
              className={connected ? "text-kumo-success" : "text-kumo-danger"}
            />
            <Text size="xs" variant="secondary">
              {connected ? "Connected" : "Disconnected"}
            </Text>
          </div>
          <div className="flex items-center gap-1.5">
            <BugIcon size={14} className="text-kumo-inactive" />
            <Switch
              checked={showDebug}
              onCheckedChange={onToggleDebug}
              size="sm"
              aria-label="Toggle debug mode"
            />
          </div>
          <ThemeToggle />
          <div className="relative" ref={mcpPanelRef}>
            <Button
              variant="secondary"
              icon={<PlugsConnectedIcon size={16} />}
              onClick={() => setShowMcpPanel(!showMcpPanel)}
            >
              MCP
              {mcpToolCount > 0 && (
                <Badge variant="primary" className="ml-1.5">
                  <WrenchIcon size={10} className="mr-0.5" />
                  {mcpToolCount}
                </Badge>
              )}
            </Button>
            {showMcpPanel && (
              <div className="absolute right-0 top-full mt-2 w-96 z-50">
                <McpPanel
                  mcpState={mcpState}
                  onAddServer={onAddServer}
                  onRemoveServer={onRemoveServer}
                  onClose={() => setShowMcpPanel(false)}
                />
              </div>
            )}
          </div>
          <Button
            variant="secondary"
            icon={<TrashIcon size={16} />}
            onClick={onClear}
          >
            Clear
          </Button>
        </div>
      </div>
    </header>
  );
}
