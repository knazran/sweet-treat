import { useState, useRef, useEffect } from "react";
import { TrashIcon } from "@phosphor-icons/react";
import type { MCPServersState } from "agents";
import { McpPanel } from "./McpPanel";
import { ThemeToggle } from "./ThemeToggle";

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
  const [clearPending, setClearPending] = useState(false);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearBtnRef = useRef<HTMLButtonElement>(null);
  const mcpPanelRef = useRef<HTMLDivElement>(null);

  const handleClear = () => {
    if (!clearPending) {
      setClearPending(true);
      clearBtnRef.current?.classList.add("treat-clear-shake");
      clearBtnRef.current?.addEventListener("animationend", () => {
        clearBtnRef.current?.classList.remove("treat-clear-shake");
      }, { once: true });
      clearTimerRef.current = setTimeout(() => setClearPending(false), 2200);
    } else {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      setClearPending(false);
      onClear();
    }
  };
  const showDevTools = new URLSearchParams(window.location.search).has("debug");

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
    <header
      style={{
        backgroundColor: "var(--treat-bg)",
        borderBottom: "1px solid var(--treat-border)"
      }}
      className="px-5 py-3"
    >
      <div className="max-w-3xl mx-auto flex items-center justify-between">
        {/* Brand */}
        <div className="flex flex-col">
          <h1
            style={{
              fontFamily: "var(--treat-font-script)",
              color: "var(--treat-text-strong)",
              fontSize: "1.6rem",
              fontWeight: 600,
              lineHeight: 1.1,
              margin: 0
            }}
          >
            Can I Have A Treat?
          </h1>
          <span
            style={{
              fontFamily: "var(--treat-font-body)",
              color: "var(--treat-text-muted)",
              fontSize: "11px",
              letterSpacing: "0.04em"
            }}
          >
            your gentle guide ✦
          </span>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {/* Connection dot — subtle, always visible */}
          <span
            title={connected ? "Connected" : "Disconnected"}
            style={{
              display: "inline-block",
              width: 7,
              height: 7,
              borderRadius: "50%",
              backgroundColor: connected ? "#74A12E" : "#C47B6B",
              flexShrink: 0
            }}
          />

          {/* Clear button — two-tap confirmation */}
          <button
            ref={clearBtnRef}
            type="button"
            aria-label={clearPending ? "Tap again to confirm clear" : "Clear conversation"}
            title={clearPending ? "Tap again to confirm" : "Clear conversation"}
            onClick={handleClear}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: 8,
              border: `1px solid ${clearPending ? "var(--treat-gentle-no)" : "var(--treat-border)"}`,
              backgroundColor: clearPending ? "rgba(196,123,107,0.1)" : "transparent",
              color: clearPending ? "var(--treat-gentle-no)" : "var(--treat-text-muted)",
              cursor: "pointer",
              transition: "background-color 0.2s, color 0.2s, border-color 0.2s"
            }}
            onMouseEnter={(e) => {
              if (!clearPending) {
                (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--treat-surface)";
                (e.currentTarget as HTMLButtonElement).style.color = "var(--treat-text-strong)";
              }
            }}
            onMouseLeave={(e) => {
              if (!clearPending) {
                (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                (e.currentTarget as HTMLButtonElement).style.color = "var(--treat-text-muted)";
              }
            }}
          >
            <TrashIcon size={15} />
          </button>

          {/* Dev tools — only shown when ?debug in URL */}
          {showDevTools && (
            <>
              <ThemeToggle />
              <div className="relative" ref={mcpPanelRef}>
                <button
                  type="button"
                  onClick={() => setShowMcpPanel(!showMcpPanel)}
                  style={{
                    fontSize: 11,
                    padding: "3px 8px",
                    borderRadius: 6,
                    border: "1px solid var(--treat-border)",
                    backgroundColor: "transparent",
                    color: "var(--treat-text-muted)",
                    cursor: "pointer"
                  }}
                >
                  MCP {mcpState.tools.length > 0 ? `(${mcpState.tools.length})` : ""}
                </button>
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
              <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--treat-text-muted)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={showDebug}
                  onChange={(e) => onToggleDebug(e.target.checked)}
                />
                debug
              </label>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
