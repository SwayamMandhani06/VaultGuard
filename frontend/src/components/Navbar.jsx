import { useEffect, useState, useCallback } from "react";
import { useRef } from "react";
import { ShieldCheck, Radio, LayoutDashboard, FileText, RotateCcw } from "lucide-react";

const TABS = [
  { id: "dashboard",   label: "Dashboard",   Icon: LayoutDashboard },
  { id: "sar-history", label: "SAR Reports", Icon: FileText },
];

/**
 * Navbar
 * Props:
 *   onSimulateFraud – () => void
 *   onReset         – () => void  — clears demo state
 *   activeTab       – "dashboard" | "sar-history"
 *   onTabChange     – (tabId) => void
 *   sarCount        – number of generated SARs (drives notification dot)
 */
export default function Navbar({
  onSimulateFraud,
  onReset,
  activeTab,
  onTabChange,
  sarCount = 0,
}) {
  const [time, setTime] = useState(new Date());
  const [shaking, setShaking] = useState(false);
  // pulse the SAR dot when sarCount increases
  const prevSarCount = useRef(sarCount);
  const [sarDotPulse, setSarDotPulse] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (sarCount > prevSarCount.current) {
      setSarDotPulse(true);
      setTimeout(() => setSarDotPulse(false), 1200);
    }
    prevSarCount.current = sarCount;
  }, [sarCount]);

  const fmt = (n) => String(n).padStart(2, "0");
  const clock = `${fmt(time.getHours())}:${fmt(time.getMinutes())}:${fmt(time.getSeconds())}`;

  const handleSimulate = useCallback(() => {
    onSimulateFraud();
    setShaking(true);
    setTimeout(() => setShaking(false), 500);
  }, [onSimulateFraud]);

  return (
    <nav
      style={{ borderBottom: "1px solid #1f2937", background: "rgba(3,7,18,0.95)" }}
      className="sticky top-0 z-50 backdrop-blur-md px-6 py-0 flex items-center justify-between no-print"
    >
      {/* ── Left: Brand + Tabs ── */}
      <div className="flex items-center gap-0">
        {/* Brand */}
        <div className="flex items-center gap-3 py-4 pr-8">
          <div
            className="flex items-center justify-center w-10 h-10 rounded-lg"
            style={{ background: "rgba(0,180,216,0.12)", border: "1px solid rgba(0,180,216,0.3)" }}
          >
            <ShieldCheck size={22} style={{ color: "#00b4d8" }} />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight" style={{ color: "#00b4d8" }}>
              VaultGuard
            </span>
            <p className="text-xs leading-none mt-0.5" style={{ color: "#6b7280" }}>
              AI Fraud Intelligence
            </p>
          </div>
        </div>

        {/* ── Pill-style tab buttons ── */}
        <div
          style={{
            display: "flex",
            gap: "6px",
            padding: "6px",
            background: "rgba(255,255,255,0.04)",
            borderRadius: "10px",
            border: "1px solid #1f2937",
          }}
        >
          {TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            const hasDot = id === "sar-history" && sarCount > 0;
            return (
              <button
                key={id}
                onClick={() => onTabChange?.(id)}
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  gap: "7px",
                  padding: "7px 16px",
                  borderRadius: "7px",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: 600,
                  letterSpacing: "0.01em",
                  transition: "all 0.18s ease",
                  background: active
                    ? "linear-gradient(135deg, rgba(6,182,212,0.22), rgba(6,182,212,0.12))"
                    : "transparent",
                  color: active ? "#06b6d4" : "#6b7280",
                  boxShadow: active ? "inset 0 0 0 1px rgba(6,182,212,0.35)" : "none",
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                    e.currentTarget.style.color = "#9ca3af";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.color = "#6b7280";
                  }
                }}
              >
                <Icon size={14} />
                {label}

                {/* Notification dot */}
                {hasDot && (
                  <span
                    style={{
                      position: "absolute",
                      top: "5px",
                      right: "6px",
                      width: "7px",
                      height: "7px",
                      borderRadius: "50%",
                      background: "#ef4444",
                      border: "1.5px solid rgba(3,7,18,0.95)",
                      animation: sarDotPulse ? "dotPulse 0.6s ease" : "none",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Right: Clock + LIVE + Reset + Simulate ── */}
      <div className="flex items-center gap-3 py-4">
        {/* Clock */}
        <div
          className="px-4 py-2 rounded-lg font-mono text-sm font-semibold"
          style={{
            background: "#111827",
            border: "1px solid #1f2937",
            color: "#f9fafb",
            letterSpacing: "0.08em",
          }}
        >
          {clock}
        </div>

        {/* LIVE badge */}
        <div
          className="live-badge-pulse flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider"
          style={{
            background: "rgba(34,197,94,0.1)",
            border: "1px solid rgba(34,197,94,0.3)",
            color: "#22c55e",
          }}
        >
          <Radio size={12} className="live-dot" style={{ color: "#22c55e" }} />
          LIVE
        </div>

        {/* Reset Demo — small muted button */}
        <button
          onClick={onReset}
          title="Reset demo state (clears feedback, SARs, search)"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            padding: "6px 10px",
            borderRadius: "8px",
            border: "1px solid #1f2937",
            background: "transparent",
            color: "#4b5563",
            fontSize: "12px",
            fontWeight: 500,
            cursor: "pointer",
            transition: "all 0.15s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "#374151";
            e.currentTarget.style.color = "#9ca3af";
            e.currentTarget.style.background = "rgba(255,255,255,0.04)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "#1f2937";
            e.currentTarget.style.color = "#4b5563";
            e.currentTarget.style.background = "transparent";
          }}
        >
          <RotateCcw size={12} />
          Reset
        </button>

        {/* Simulate Fraud */}
        <button
          id="simulate-fraud-btn"
          onClick={handleSimulate}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-all duration-200${shaking ? " btn-shake" : ""}`}
          style={{
            background: "transparent",
            border: "1px solid #ef4444",
            color: "#ef4444",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(239,68,68,0.1)";
            e.currentTarget.style.boxShadow = "0 0 16px rgba(239,68,68,0.2)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.boxShadow = "none";
          }}
        >
          ⚡ Simulate Fraud
        </button>
      </div>

      <style>{`
        @keyframes dotPulse {
          0%   { transform: scale(1);   opacity: 1; }
          50%  { transform: scale(1.8); opacity: 0.6; }
          100% { transform: scale(1);   opacity: 1; }
        }
      `}</style>
    </nav>
  );
}
