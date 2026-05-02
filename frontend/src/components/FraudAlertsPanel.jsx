import { CheckCircle, FileText } from "lucide-react";

const REASON_LABELS = {
  high_amount: "High Amount",
  unusual_location: "Unusual Location",
  suspicious_merchant: "Suspicious Merchant",
  velocity_spike: "Velocity Spike",
};

const REASON_COLORS = {
  high_amount: "#eab308",
  unusual_location: "#00b4d8",
  suspicious_merchant: "#a855f7",
  velocity_spike: "#ef4444",
};

/** Deterministically picks a colour for free-text reason strings */
function pickReasonColor(reason = "") {
  if (!reason) return "#6b7280";
  const r = reason.toLowerCase();
  if (r.includes("foreign") || r.includes("location")) return "#00b4d8";
  if (r.includes("crypto") || r.includes("wire") || r.includes("type")) return "#a855f7";
  if (r.includes("amount") || r.includes("high")) return "#eab308";
  if (r.includes("fraud") || r.includes("pattern")) return "#ef4444";
  return "#6b7280";
}

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export default function FraudAlertsPanel({ transactions = [], onGenerateSAR, onRowClick }) {
  const flagged = transactions.filter((t) => t.isFlagged);

  if (flagged.length === 0) {
    return (
      <div className="rounded-xl p-8 flex flex-col items-center justify-center gap-4 h-full"
        style={{ background: "#111827", border: "1px solid #1f2937", minHeight: "240px" }}>
        <div className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)" }}>
          <CheckCircle size={32} style={{ color: "#22c55e" }} />
        </div>
        <div className="text-center">
          <p className="text-base font-bold" style={{ color: "#22c55e" }}>All Clear</p>
          <p className="text-sm mt-1" style={{ color: "#6b7280" }}>No Active Alerts</p>
          <p className="text-xs mt-2" style={{ color: "#4b5563" }}>All monitored transactions appear normal.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: "#111827", border: "1px solid #1f2937" }}>
      <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid #1f2937" }}>
        <h2 className="text-base font-bold" style={{ color: "#f9fafb" }}>Fraud Alerts</h2>
        <span className="px-2.5 py-1 rounded-full text-xs font-bold"
          style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}>
          {flagged.length} Active
        </span>
      </div>

      <div style={{ overflowY: "auto", maxHeight: "520px" }} className="flex flex-col gap-2 p-3">
        {flagged.map((txn, idx) => {
          // Support both old snake_case keys and new free-text reason strings from dataset
          const reasonLabel = REASON_LABELS[txn.fraudReason] ?? txn.fraudReason ?? "Unknown";
          const reasonColor = REASON_COLORS[txn.fraudReason] ?? pickReasonColor(txn.fraudReason);
          const delay = `${Math.min(idx, 6) * 55}ms`;

          return (
            <div key={txn.id} 
              onClick={() => onRowClick?.(txn)}
              className="alert-card alert-slide-in rounded-lg p-4 flex flex-col gap-3 cursor-pointer hover:brightness-110 transition-all"
              style={{ background: "#0d1117", border: "1px solid #1f2937", borderLeftWidth: "3px", borderLeftColor: "#ef4444", animationDelay: delay }}>
              <div className="flex items-start justify-between">
                <span className="font-mono text-xs font-bold" style={{ color: "#00b4d8" }}>{txn.id}</span>
                <span className="text-xs" style={{ color: "#6b7280" }}>{timeAgo(txn.timestamp)}</span>
              </div>
              <div>
                <p className="font-semibold text-sm" style={{ color: "#f9fafb" }}>{txn.merchant}</p>
                <p className="text-xs mt-0.5" style={{ color: "#9ca3af" }}>
                  ₹{txn.amount.toLocaleString("en-IN")} · {txn.location}
                </p>
              </div>
              {txn.fraudReason && (
                <span className="self-start px-2.5 py-1 rounded-full text-xs font-semibold"
                  style={{ background: `${reasonColor}18`, border: `1px solid ${reasonColor}50`, color: reasonColor }}>
                  {reasonLabel}
                </span>
              )}
              <div className="flex items-center gap-3">
                <div className="flex-1 flex flex-col gap-1">
                  <div className="flex justify-between text-xs" style={{ color: "#6b7280" }}>
                    <span>Risk</span>
                    <span style={{ color: "#ef4444", fontWeight: 700 }}>{txn.fraudScore}/100</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "#1f2937" }}>
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${txn.fraudScore}%`, background: "linear-gradient(90deg, #eab308, #ef4444)" }} />
                  </div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); onGenerateSAR(txn); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all duration-200 shrink-0"
                  style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444" }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(239,68,68,0.2)"; e.currentTarget.style.boxShadow = "0 0 12px rgba(239,68,68,0.2)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(239,68,68,0.1)"; e.currentTarget.style.boxShadow = "none"; }}>
                  <FileText size={11} /> SAR
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
