import { useRef, useState } from "react";
import { FileText, ChevronRight } from "lucide-react";

const FILTERS = ["All", "Safe", "Medium Risk", "High Risk"];

// ── Filter predicate ──────────────────────────────────────────────────────────
function matchesFilter(txn, filter) {
  if (filter === "Safe")        return txn.fraudScore <= 40;
  if (filter === "Medium Risk") return txn.fraudScore > 40 && txn.fraudScore <= 65;
  if (filter === "High Risk")   return txn.fraudScore > 65;
  return true; // "All"
}

// ── Styling helpers ───────────────────────────────────────────────────────────
function riskColor(score) {
  if (score <= 40) return "#22c55e";
  if (score <= 65) return "#eab308";
  return "#ef4444";
}

function riskLabel(score) {
  if (score <= 40) return "LOW";
  if (score <= 65) return "MEDIUM";
  return "HIGH";
}

function riskTooltip(score) {
  if (score <= 40) return "Low Risk — Normal activity";
  if (score <= 65) return "Medium Risk — Monitor closely";
  return "High Risk — Immediate review required";
}

function typeLabel(type) {
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// ── Skeleton rows ─────────────────────────────────────────────────────────────
function SkeletonRow() {
  const widths = ["w-20", "w-32", "w-20", "w-24", "w-24", "w-20", "w-16", "w-10"];
  return (
    <tr style={{ borderBottom: "1px solid #1f2937" }}>
      {widths.map((w, i) => (
        <td key={i} className="px-4 py-3">
          <div className={`skeleton h-4 ${w} rounded`} />
        </td>
      ))}
    </tr>
  );
}

// ── HoverRow — tracks hover state to show arrow affordance ───────────────────
function HoverRow({ txn, isNew, onRowClick, onGenerateSAR, riskColor, riskLabel, riskTooltip, typeLabel }) {
  const [hovered, setHovered] = useState(false);
  return (
    <tr
      className={isNew ? "row-flash" : ""}
      onClick={() => onRowClick?.(txn)}
      style={{
        borderBottom: "1px solid #1f2937",
        transition: "background 0.15s",
        cursor: onRowClick ? "pointer" : "default",
        background: hovered ? "rgba(255,255,255,0.035)" : "transparent",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* TXN ID */}
      <td className="px-4 py-3 font-mono text-xs" style={{ color: "#00b4d8" }}>{txn.id}</td>
      {/* Merchant */}
      <td className="px-4 py-3 font-medium" style={{ color: "#f9fafb" }}>{txn.merchant}</td>
      {/* Amount */}
      <td className="px-4 py-3 font-semibold tabular-nums" style={{ color: "#f9fafb" }}>
        ₹{txn.amount.toLocaleString("en-IN")}
      </td>
      {/* Location */}
      <td className="px-4 py-3 text-xs" style={{ color: "#9ca3af" }}>{txn.location}</td>
      {/* Type badge */}
      <td className="px-4 py-3">
        <span className="px-2 py-0.5 rounded text-xs font-medium"
          style={{ background: "rgba(0,180,216,0.1)", color: "#00b4d8" }}>
          {typeLabel(txn.type)}
        </span>
      </td>
      {/* Risk Score + tooltip */}
      <td className="px-4 py-3">
        <div className="tooltip-wrap">
          <span className="px-2.5 py-1 rounded-full text-xs font-bold cursor-default"
            style={{
              background: `${riskColor(txn.fraudScore)}1a`,
              color: riskColor(txn.fraudScore),
              border: `1px solid ${riskColor(txn.fraudScore)}40`,
            }}>
            {riskLabel(txn.fraudScore)} · {txn.fraudScore}
          </span>
          <span className="tooltip-box">{riskTooltip(txn.fraudScore)}</span>
        </div>
      </td>
      {/* Status */}
      <td className="px-4 py-3">
        {txn.isFlagged ? (
          <span className="badge-blink px-2.5 py-1 rounded-full text-xs font-bold"
            style={{ background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}>
            FLAGGED
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold"
            style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.25)" }}>
            SAFE
          </span>
        )}
      </td>
      {/* Action — stopPropagation prevents drawer open */}
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        {txn.isFlagged && (
          <button
            onClick={() => onGenerateSAR(txn)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all duration-200"
            style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#ef4444" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(239,68,68,0.2)"; e.currentTarget.style.boxShadow = "0 0 12px rgba(239,68,68,0.2)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(239,68,68,0.1)"; e.currentTarget.style.boxShadow = "none"; }}
          >
            <FileText size={11} /> SAR
          </button>
        )}
      </td>
      {/* Hover arrow — appears on hover */}
      <td className="px-2 py-3" style={{ width: "20px" }}>
        <ChevronRight
          size={14}
          style={{
            color: "#4b5563",
            opacity: hovered ? 1 : 0,
            transform: hovered ? "translateX(2px)" : "translateX(-4px)",
            transition: "opacity 0.15s, transform 0.15s",
          }}
        />
      </td>
    </tr>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function TransactionTable({
  transactions = [],
  onGenerateSAR,
  onRowClick,
  filter,
  onFilterChange,
  loading = false,
}) {
  const prevIds = useRef(new Set());

  const filtered = transactions.filter((t) => matchesFilter(t, filter));

  // Track new rows for flash animation
  const isNew = (id) => !prevIds.current.has(id);
  transactions.forEach((t) => prevIds.current.add(t.id));

  const HEADERS = ["TXN ID", "Merchant", "Amount", "Location", "Type", "Risk Score", "Status", "Action", ""];

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ background: "#111827", border: "1px solid #1f2937" }}
    >
      {/* Header row */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between">
        <h2 className="text-base font-bold" style={{ color: "#f9fafb" }}>
          Transaction Monitor
        </h2>
        {/* Filter pills */}
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => onFilterChange(f)}
              className="px-3 py-1 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer"
              style={{
                background: filter === f ? "rgba(0,180,216,0.15)" : "transparent",
                border:     filter === f ? "1px solid rgba(0,180,216,0.5)" : "1px solid #1f2937",
                color:      filter === f ? "#00b4d8" : "#6b7280",
              }}
              onMouseEnter={(e) => { if (filter !== f) e.currentTarget.style.borderColor = "#374151"; }}
              onMouseLeave={(e) => { if (filter !== f) e.currentTarget.style.borderColor = "#1f2937"; }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable table */}
      <div style={{ overflowY: "auto", maxHeight: "420px" }}>
        <table className="w-full text-sm" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #1f2937" }}>
              {HEADERS.map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider"
                  style={{
                    color: "#6b7280",
                    position: "sticky",
                    top: 0,
                    background: "#111827",
                    zIndex: 1,
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Skeleton rows while loading */}
            {loading && transactions.length === 0
              ? Array.from({ length: 7 }, (_, i) => <SkeletonRow key={i} />)
              : filtered.map((txn) => (
                  <HoverRow
                    key={txn.id}
                    txn={txn}
                    isNew={isNew(txn.id)}
                    onRowClick={onRowClick}
                    onGenerateSAR={onGenerateSAR}
                    riskColor={riskColor}
                    riskLabel={riskLabel}
                    riskTooltip={riskTooltip}
                    typeLabel={typeLabel}
                  />
                ))}
          </tbody>
        </table>

        {/* Empty state — only when not loading and filter returns nothing */}
        {!loading && filtered.length === 0 && (
          <div
            className="flex flex-col items-center justify-center py-14 gap-2"
            style={{ color: "#6b7280" }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <p className="text-sm">No transactions match this filter.</p>
            <p className="text-xs" style={{ color: "#4b5563" }}>Try switching to "All" to see every transaction.</p>
          </div>
        )}
      </div>
    </div>
  );
}
