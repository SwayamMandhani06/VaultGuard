import { useEffect, useRef } from "react";
import { X, CheckCircle, XCircle, ShieldAlert, User, MapPin, Store, Clock, ArrowRight } from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────

const RISK_META = {
  CRITICAL: { bg: "rgba(239,68,68,0.15)", text: "#f87171", border: "rgba(239,68,68,0.3)", bar: "#ef4444" },
  HIGH:     { bg: "rgba(251,146,60,0.15)", text: "#fb923c", border: "rgba(251,146,60,0.3)", bar: "#f97316" },
  MEDIUM:   { bg: "rgba(234,179,8,0.15)",  text: "#facc15", border: "rgba(234,179,8,0.3)",  bar: "#eab308" },
};

function riskLevel(score) {
  return score >= 85 ? "CRITICAL" : score >= 70 ? "HIGH" : "MEDIUM";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function RiskBadge({ level }) {
  const c = RISK_META[level] ?? RISK_META.MEDIUM;
  return (
    <span style={{
      padding: "3px 10px", borderRadius: "20px", fontSize: "11px",
      fontWeight: 700, letterSpacing: "0.06em",
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
    }}>
      {level}
    </span>
  );
}

function DetailRow({ icon: Icon, label, value, mono = false }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
      <span style={{ fontSize: "10px", color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.07em" }}>
        {label}
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        {Icon && <Icon size={13} color="#4b5563" />}
        <span style={{
          fontSize: "13px", color: "#e5e7eb",
          fontFamily: mono ? "monospace" : "inherit",
        }}>
          {value}
        </span>
      </div>
    </div>
  );
}

function PCABar({ label, value }) {
  // Map PCA range roughly [-5, 5] → [0, 100]%
  const pct = Math.min(100, Math.max(0, ((value + 5) / 10) * 100));
  // Positive → cyan (normal), near-zero negative → orange (mild), strongly negative → red (anomalous)
  const color = value >= 0 ? "#06b6d4" : value >= -1 ? "#f97316" : "#ef4444";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: "11px", color: "#6b7280" }}>{label}</span>
        <span style={{ fontSize: "11px", color, fontFamily: "monospace", fontWeight: 600 }}>{value}</span>
      </div>
      <div style={{ height: "5px", borderRadius: "4px", background: "#1f2937", overflow: "hidden" }}>
        <div style={{
          height: "100%", width: `${pct}%`, borderRadius: "4px",
          background: `linear-gradient(90deg, ${color}99, ${color})`,
          transition: "width 0.6s cubic-bezier(0.4,0,0.2,1)",
        }} />
      </div>
    </div>
  );
}

function LinkedCard({ txn, onClick }) {
  const lvl = riskLevel(txn.fraudScore);
  const c = RISK_META[lvl];
  return (
    <button
      onClick={() => onClick(txn)}
      style={{
        width: "100%", textAlign: "left", background: "#111827",
        border: "1px solid #1f2937", borderRadius: "8px",
        padding: "10px 12px", cursor: "pointer",
        transition: "border-color 0.2s, background 0.2s",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#374151"; e.currentTarget.style.background = "#1a2234"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#1f2937"; e.currentTarget.style.background = "#111827"; }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 }}>
        <span style={{ fontFamily: "monospace", fontSize: "12px", color: "#06b6d4" }}>{txn.id}</span>
        <span style={{ fontSize: "11px", color: "#6b7280", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {txn.merchant}
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
        <span style={{ fontSize: "12px", color: "#e5e7eb" }}>
          ₹{txn.amount.toLocaleString("en-IN")}
        </span>
        <span style={{
          padding: "2px 6px", borderRadius: "12px", fontSize: "10px",
          fontWeight: 700, background: c.bg, color: c.text, border: `1px solid ${c.border}`,
        }}>
          {lvl}
        </span>
        <ArrowRight size={12} color="#4b5563" />
      </div>
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

/**
 * TransactionDrawer
 * Slides in from the right. Shows full details, PCA bars, analyst actions,
 * linked transactions, and SAR generation.
 *
 * Props:
 *   transaction        – the selected transaction object
 *   linkedTransactions – array of related transactions (up to 5)
 *   onClose            – () => void
 *   onGenerateSAR      – (transaction) => void
 *   onFeedback         – (transactionId, "confirmed"|"false_positive") => void
 *   onSelectLinked     – (transaction) => void  — navigate to linked txn
 */
export default function TransactionDrawer({
  transaction,
  linkedTransactions = [],
  onClose,
  onGenerateSAR,
  onFeedback,
  onSelectLinked,
}) {
  const drawerRef = useRef(null);

  // Close on Escape
  useEffect(() => {
    function onKey(e) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Animate-in on mount
  useEffect(() => {
    const el = drawerRef.current;
    if (!el) return;
    el.style.transform = "translateX(100%)";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.transform = "translateX(0)";
      });
    });
  }, [transaction?.id]);

  if (!transaction) return null;

  const lvl = riskLevel(transaction.fraudScore);
  const riskColor = RISK_META[lvl];

  const formattedAmount = `₹${transaction.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
  const formattedTime = new Date(transaction.timestamp).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
  const formattedType = transaction.type?.replace(/_/g, " ") ?? "—";

  // Animated score bar
  const scoreBarWidth = `${transaction.fraudScore}%`;

  return (
    <>
      {/* ── Dim overlay ── */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 40,
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(2px)",
          animation: "fadeIn 0.2s ease",
        }}
      />

      {/* ── Drawer panel ── */}
      <div
        ref={drawerRef}
        style={{
          position: "fixed", top: 0, right: 0, bottom: 0,
          width: "400px", zIndex: 50,
          background: "#0d1117",
          borderLeft: "1px solid #1f2937",
          display: "flex", flexDirection: "column",
          overflowY: "auto",
          transition: "transform 0.3s cubic-bezier(0.4,0,0.2,1)",
          boxShadow: "-8px 0 32px rgba(0,0,0,0.5)",
        }}
      >

        {/* ══ A. HEADER ══ */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "16px 20px",
          borderBottom: "1px solid #1f2937",
          position: "sticky", top: 0, background: "#0d1117", zIndex: 10,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <ShieldAlert size={18} color={riskColor.text} />
            <span style={{ fontFamily: "monospace", fontSize: "15px", fontWeight: 700, color: "#f9fafb" }}>
              {transaction.id}
            </span>
            <RiskBadge level={lvl} />
          </div>
          <button
            onClick={onClose}
            title="Close"
            style={{
              background: "none", border: "none", cursor: "pointer",
              color: "#6b7280", padding: "4px", borderRadius: "6px",
              display: "flex", alignItems: "center",
              transition: "color 0.15s, background 0.15s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "#f9fafb"; e.currentTarget.style.background = "#1f2937"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "#6b7280"; e.currentTarget.style.background = "none"; }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0" }}>

          {/* ══ B. TRANSACTION DETAILS ══ */}
          <Section title="Transaction Details">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <DetailRow label="Amount" value={formattedAmount} />
              <DetailRow icon={Store} label="Merchant" value={transaction.merchant} />
              <DetailRow icon={MapPin} label="Location" value={transaction.location} />
              <DetailRow label="Type" value={formattedType} />
              <DetailRow icon={User} label="User ID" value={transaction.userId} mono />
              <DetailRow icon={Clock} label="Timestamp" value={formattedTime} />
            </div>

            {/* Ground-truth badge */}
            <div style={{ marginTop: "12px" }}>
              {transaction.isRealFraud ? (
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: "6px",
                  padding: "4px 12px", borderRadius: "20px",
                  background: "rgba(239,68,68,0.12)", color: "#f87171",
                  border: "1px solid rgba(239,68,68,0.25)", fontSize: "12px", fontWeight: 600,
                }}>
                  <CheckCircle size={13} /> Confirmed Fraud (Dataset)
                </span>
              ) : (
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: "6px",
                  padding: "4px 12px", borderRadius: "20px",
                  background: "rgba(34,197,94,0.1)", color: "#4ade80",
                  border: "1px solid rgba(34,197,94,0.2)", fontSize: "12px", fontWeight: 600,
                }}>
                  <CheckCircle size={13} /> Legitimate (Dataset)
                </span>
              )}
            </div>
          </Section>

          {/* ══ C. FRAUD SCORE ══ */}
          <Section title="Fraud Analysis">
            {/* Big score */}
            <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "12px" }}>
              <span style={{ fontSize: "48px", fontWeight: 800, color: riskColor.text, lineHeight: 1 }}>
                {transaction.fraudScore}
              </span>
              <span style={{ fontSize: "20px", color: "#4b5563", fontWeight: 500 }}>/100</span>
              <span style={{
                marginLeft: "6px", fontSize: "12px", fontWeight: 700, letterSpacing: "0.05em",
                color: riskColor.text,
              }}>
                {lvl}
              </span>
            </div>

            {/* Score bar */}
            <div style={{ height: "8px", borderRadius: "8px", background: "#1f2937", overflow: "hidden", marginBottom: "16px" }}>
              <div style={{
                height: "100%",
                width: scoreBarWidth,
                borderRadius: "8px",
                background: `linear-gradient(90deg, ${riskColor.bar}88, ${riskColor.bar})`,
                transition: "width 0.8s cubic-bezier(0.4,0,0.2,1)",
              }} />
            </div>

            {/* PCA feature bars */}
            {transaction.v1 !== undefined && (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div
                  style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "2px" }}
                  title="PCA features from original dataset — indicate anomalous transaction patterns. Cyan = normal range, Orange/Red = anomalous."
                >
                  <span style={{ fontSize: "11px", color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                    PCA Features
                  </span>
                  <span
                    style={{
                      fontSize: "10px", color: "#374151", border: "1px solid #1f2937",
                      borderRadius: "50%", width: "14px", height: "14px",
                      display: "inline-flex", alignItems: "center", justifyContent: "center",
                      cursor: "help", flexShrink: 0,
                    }}
                    title="PCA features from original dataset — indicate anomalous transaction patterns. Cyan = normal range, Orange/Red = anomalous."
                  >
                    ?
                  </span>
                </div>
                <PCABar label="V1" value={transaction.v1} />
                <PCABar label="V2" value={transaction.v2} />
                <PCABar label="V3" value={transaction.v3} />
              </div>
            )}

            {/* Fraud reason pill */}
            {transaction.fraudReason && (
              <div style={{ marginTop: "12px" }}>
                <span style={{ fontSize: "11px", color: "#6b7280" }}>Trigger: </span>
                <span style={{
                  fontSize: "11px", padding: "2px 8px", borderRadius: "4px",
                  background: "rgba(239,68,68,0.1)", color: "#f87171",
                  border: "1px solid rgba(239,68,68,0.2)",
                }}>
                  {transaction.fraudReason}
                </span>
              </div>
            )}
          </Section>

          {/* ══ D. ANALYST ACTIONS ══ */}
          {transaction.isFlagged && (
            <Section title="Analyst Actions">
              {transaction.analystVerified ? (
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: "6px",
                  padding: "6px 14px", borderRadius: "8px",
                  background: "rgba(34,197,94,0.1)", color: "#4ade80",
                  border: "1px solid rgba(34,197,94,0.2)", fontSize: "13px", fontWeight: 600,
                }}>
                  <CheckCircle size={15} /> Reviewed
                </span>
              ) : (
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    onClick={() => onFeedback(transaction.id, "confirmed")}
                    style={{
                      flex: 1, padding: "9px 0", borderRadius: "8px",
                      border: "none", cursor: "pointer", fontWeight: 600, fontSize: "13px",
                      background: "linear-gradient(135deg,#dc2626,#b91c1c)",
                      color: "#fff",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                      transition: "opacity 0.2s",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.85")}
                    onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                  >
                    <CheckCircle size={14} /> Confirm Fraud
                  </button>
                  <button
                    onClick={() => onFeedback(transaction.id, "false_positive")}
                    style={{
                      flex: 1, padding: "9px 0", borderRadius: "8px",
                      border: "1px solid #374151", cursor: "pointer",
                      fontWeight: 600, fontSize: "13px",
                      background: "transparent", color: "#9ca3af",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "#1f2937"; e.currentTarget.style.color = "#f9fafb"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#9ca3af"; }}
                  >
                    <XCircle size={14} /> False Positive
                  </button>
                </div>
              )}
            </Section>
          )}

          {/* ══ E. LINKED TRANSACTIONS ══ */}
          {linkedTransactions.length > 0 && (
            <Section title={`Linked Transactions (${linkedTransactions.length})`}>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {linkedTransactions.map((lt) => (
                  <LinkedCard
                    key={lt.id}
                    txn={lt}
                    onClick={(t) => onSelectLinked && onSelectLinked(t)}
                  />
                ))}
              </div>
            </Section>
          )}

          {/* ══ F. GENERATE SAR ══ */}
          <div style={{ padding: "16px 20px", marginTop: "auto" }}>
            <button
              onClick={() => onGenerateSAR(transaction)}
              disabled={!transaction.isFlagged}
              style={{
                width: "100%", padding: "12px 0",
                borderRadius: "10px", border: "none",
                fontWeight: 700, fontSize: "14px",
                cursor: transaction.isFlagged ? "pointer" : "not-allowed",
                background: transaction.isFlagged
                  ? "linear-gradient(135deg,#dc2626,#b91c1c)"
                  : "#1f2937",
                color: transaction.isFlagged ? "#fff" : "#4b5563",
                letterSpacing: "0.03em",
                transition: "opacity 0.2s, transform 0.15s",
                boxShadow: transaction.isFlagged ? "0 4px 16px rgba(220,38,38,0.3)" : "none",
              }}
              onMouseEnter={(e) => {
                if (transaction.isFlagged) {
                  e.currentTarget.style.opacity = "0.9";
                  e.currentTarget.style.transform = "translateY(-1px)";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = "1";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              {transaction.isFlagged ? "⚡ Generate SAR Report" : "Not flagged — SAR unavailable"}
            </button>
            {!transaction.isFlagged && (
              <p style={{ textAlign: "center", fontSize: "11px", color: "#4b5563", marginTop: "6px" }}>
                Only flagged transactions can generate SARs
              </p>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
      `}</style>
    </>
  );
}

// ── Section wrapper ────────────────────────────────────────────────────────────
function Section({ title, children }) {
  return (
    <div style={{ padding: "16px 20px", borderBottom: "1px solid #1f2937" }}>
      <p style={{
        margin: "0 0 12px 0", fontSize: "11px", fontWeight: 700,
        color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.08em",
      }}>
        {title}
      </p>
      {children}
    </div>
  );
}
