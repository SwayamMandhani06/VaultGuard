import { FileText } from "lucide-react";

const RISK_COLORS = {
  CRITICAL: { bg: "rgba(239,68,68,0.15)", text: "#f87171", border: "rgba(239,68,68,0.3)" },
  HIGH:     { bg: "rgba(251,146,60,0.15)", text: "#fb923c", border: "rgba(251,146,60,0.3)" },
  MEDIUM:   { bg: "rgba(234,179,8,0.15)",  text: "#facc15", border: "rgba(234,179,8,0.3)"  },
};

function RiskBadge({ level }) {
  const c = RISK_COLORS[level] ?? RISK_COLORS.MEDIUM;
  return (
    <span
      style={{
        padding: "2px 8px",
        borderRadius: "20px",
        fontSize: "10px",
        fontWeight: 700,
        letterSpacing: "0.06em",
        background: c.bg,
        color: c.text,
        border: `1px solid ${c.border}`,
      }}
    >
      {level}
    </span>
  );
}

/**
 * SARHistoryTab
 * Renders a scrollable list of previously generated SARs.
 *
 * Props:
 *   sarHistory  – array of SAR objects { id, transactionId, riskLevel, narrative, timestamp }
 *   onViewSAR   – (sar) => void — opens SARModal with the given narrative
 */
export default function SARHistoryTab({ sarHistory = [], onViewSAR }) {
  const sorted = [...sarHistory].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );

  // ── Empty state ──
  if (sorted.length === 0) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
          padding: "60px 24px",
          color: "#4b5563",
        }}
      >
        <FileText size={40} strokeWidth={1.2} />
        <p style={{ margin: 0, fontSize: "14px" }}>No SARs generated yet</p>
        <p style={{ margin: 0, fontSize: "12px", color: "#374151" }}>
          Generate a SAR from any flagged transaction to see it here.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "4px 0" }}>
      {sorted.map((sar) => (
        <div
          key={sar.id}
          style={{
            background: "#111827",
            border: "1px solid #1f2937",
            borderRadius: "10px",
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            transition: "border-color 0.2s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#374151")}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#1f2937")}
        >
          {/* Left: meta */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#06b6d4",
                }}
              >
                {sar.id}
              </span>
              <RiskBadge level={sar.riskLevel} />
            </div>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "12px", color: "#6b7280" }}>
                TXN:{" "}
                <span style={{ color: "#9ca3af", fontFamily: "monospace" }}>
                  {sar.transactionId}
                </span>
              </span>
              <span style={{ fontSize: "12px", color: "#4b5563" }}>
                {new Date(sar.timestamp).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          </div>

          {/* Right: View button */}
          <button
            onClick={() => onViewSAR(sar)}
            style={{
              flexShrink: 0,
              padding: "6px 14px",
              borderRadius: "6px",
              border: "1px solid #374151",
              background: "transparent",
              color: "#d1d5db",
              fontSize: "12px",
              fontWeight: 500,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#1f2937";
              e.currentTarget.style.borderColor = "#4b5563";
              e.currentTarget.style.color = "#f9fafb";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.borderColor = "#374151";
              e.currentTarget.style.color = "#d1d5db";
            }}
          >
            View
          </button>
        </div>
      ))}
    </div>
  );
}
