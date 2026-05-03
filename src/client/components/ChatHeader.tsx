import { useState, useRef, useEffect } from "react";
import { TrashIcon, ArrowClockwiseIcon } from "@phosphor-icons/react";
import type { MCPServersState } from "agents";
import { McpPanel } from "./McpPanel";
import { ThemeToggle } from "./ThemeToggle";

interface ChatHeaderProps {
  connected: boolean;
  showDebug: boolean;
  onToggleDebug: (v: boolean) => void;
  onClear: () => void;
  onClearToday: () => Promise<void>;
  mcpState: MCPServersState;
  onAddServer: (name: string, url: string) => Promise<void>;
  onRemoveServer: (id: string) => Promise<void>;
}

export function ChatHeader({
  connected,
  showDebug,
  onToggleDebug,
  onClear,
  onClearToday,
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
      clearBtnRef.current?.classList.add("kami-clear-shake");
      clearBtnRef.current?.addEventListener("animationend", () => {
        clearBtnRef.current?.classList.remove("kami-clear-shake");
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
      className="kami-header-torn px-5 py-3"
      style={{
        backgroundColor: "var(--kami-parchment)",
        borderBottom: "1px solid var(--kami-border)"
      }}
    >
      <div className="max-w-3xl mx-auto flex items-center justify-between">
        {/* Brand */}
        <div className="flex flex-col">
          <h1
            style={{
              fontFamily: "var(--kami-font-serif)",
              color: "var(--kami-near-black)",
              fontSize: "1.6rem",
              fontWeight: 500,
              lineHeight: 1.1,
              margin: 0
            }}
          >
            Can I Have A Treat?
          </h1>
          {/* Ink scribble underline */}
          <svg
            viewBox="0 0 200 8"
            width="200"
            height="8"
            aria-hidden="true"
            style={{ display: "block", margin: "2px 0 0", opacity: 0.45 }}
          >
            <path
              d="M2,6 C20,2 40,8 60,4 C80,0 100,7 120,4 C140,1 160,7 198,3"
              fill="none"
              stroke="var(--kami-brand)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span
            style={{
              fontFamily: "var(--kami-font-body)",
              color: "var(--kami-stone)",
              fontSize: "11px",
              letterSpacing: "0.04em",
              marginTop: 3
            }}
          >
            your little treat guide 🌿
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
              backgroundColor: connected ? "var(--kami-brand)" : "var(--kami-danger)",
              flexShrink: 0
            }}
          />

          {/* Clear today's food log — for testing */}
          <button
            type="button"
            aria-label="Clear today's food log"
            title="Clear today's food log"
            onClick={onClearToday}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: 8,
              border: "1px solid var(--kami-border)",
              backgroundColor: "transparent",
              color: "var(--kami-stone)",
              cursor: "pointer",
              transition: "background-color 0.2s, color 0.2s"
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--kami-warm-sand)";
              (e.currentTarget as HTMLButtonElement).style.color = "var(--kami-dark-warm)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
              (e.currentTarget as HTMLButtonElement).style.color = "var(--kami-stone)";
            }}
          >
            <ArrowClockwiseIcon size={15} />
          </button>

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
              border: `1px solid ${clearPending ? "var(--kami-danger)" : "var(--kami-border)"}`,
              backgroundColor: clearPending ? "rgba(220,38,38,0.08)" : "transparent",
              color: clearPending ? "var(--kami-danger)" : "var(--kami-stone)",
              cursor: "pointer",
              transition: "background-color 0.2s, color 0.2s, border-color 0.2s"
            }}
            onMouseEnter={(e) => {
              if (!clearPending) {
                (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--kami-warm-sand)";
                (e.currentTarget as HTMLButtonElement).style.color = "var(--kami-dark-warm)";
              }
            }}
            onMouseLeave={(e) => {
              if (!clearPending) {
                (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                (e.currentTarget as HTMLButtonElement).style.color = "var(--kami-stone)";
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
                    border: "1px solid var(--kami-border)",
                    backgroundColor: "transparent",
                    color: "var(--kami-stone)",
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
              <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "var(--kami-stone)", cursor: "pointer" }}>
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
