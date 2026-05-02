import { X, Download, ShieldAlert, AlertCircle } from "lucide-react";

function riskColor(score) {
  if (score >= 85) return "#ef4444";
  if (score >= 70) return "#eab308";
  return "#00b4d8";
}

function riskLabel(score) {
  if (score >= 85) return "CRITICAL";
  if (score >= 70) return "HIGH";
  return "MEDIUM";
}

export default function SARModal({ transaction, narrative, loading, onClose, onDownload }) {
  if (!transaction) return null;

  const level = riskLabel(transaction.fraudScore);
  const levelColor = riskColor(transaction.fraudScore);

  // Detect if narrative is a fallback/error message
  const isErrorNarrative =
    narrative &&
    !loading &&
    (narrative.startsWith("Unable to connect") ||
      narrative.startsWith("AI service") ||
      narrative.startsWith("Report generation failed"));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(6px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Print styles: only #sar-print-area is visible on print */}
      <style>{`
        @media print {
          body > *:not(#sar-print-root) { display: none !important; }
          #sar-print-area {
            position: fixed !important; inset: 0 !important;
            background: #ffffff !important; color: #000 !important;
            border: none !important; border-radius: 0 !important;
            max-height: none !important; overflow: visible !important;
            padding: 2.5rem !important;
          }
          #sar-print-area h2, #sar-print-area p,
          #sar-print-area span, #sar-print-area pre { color: #111 !important; }
          #sar-close-btn, #sar-download-btn { display: none !important; }
        }
      `}</style>

      <div
        id="sar-print-root"
        className="relative w-full max-w-2xl rounded-2xl overflow-hidden"
        style={{ background: "#111827", border: "1px solid #1f2937", maxHeight: "90vh", overflowY: "auto" }}
      >
        {/* Close button */}
        <button
          id="sar-close-btn"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center rounded-lg cursor-pointer transition-all duration-200"
          style={{ background: "#1f2937", color: "#6b7280" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "#f9fafb"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "#6b7280"; }}
        >
          <X size={16} />
        </button>

        {loading ? (
          /* ── Loading state ── */
          <div className="flex flex-col items-center justify-center gap-4 py-20">
            <div className="spinner" />
            <p className="text-sm font-medium" style={{ color: "#6b7280" }}>
              VaultGuard AI is analyzing transaction...
            </p>
          </div>
        ) : (
          /* ── Document content ── */
          <div id="sar-print-area">
            {/* Error / fallback banner */}
            {isErrorNarrative && (
              <div
                className="mx-6 mt-5 flex items-center gap-3 px-4 py-3 rounded-lg"
                style={{ background: "rgba(234,179,8,0.08)", border: "1px solid rgba(234,179,8,0.3)" }}
              >
                <AlertCircle size={16} style={{ color: "#eab308", flexShrink: 0 }} />
                <p className="text-xs font-medium" style={{ color: "#eab308" }}>
                  AI service temporarily unavailable. Showing sample SAR.
                </p>
              </div>
            )}

            {/* Document header */}
            <div
              className="px-8 py-6 flex items-center gap-4"
              style={{ borderBottom: "1px solid #1f2937", background: "rgba(239,68,68,0.04)" }}
            >
              <div
                className="w-12 h-12 flex items-center justify-center rounded-xl"
                style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)" }}
              >
                <ShieldAlert size={24} style={{ color: "#ef4444" }} />
              </div>
              <div>
                <h2
                  className="text-lg font-black tracking-widest uppercase"
                  style={{ color: "#f9fafb", letterSpacing: "0.15em" }}
                >
                  Suspicious Activity Report
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "#6b7280" }}>
                  VaultGuard AI · Confidential Document
                </p>
              </div>
            </div>

            {/* Meta fields grid */}
            <div className="grid grid-cols-2 gap-4 px-8 py-5" style={{ borderBottom: "1px solid #1f2937" }}>
              {[
                { label: "Transaction ID", value: transaction.id },
                { label: "Merchant",       value: transaction.merchant },
                { label: "Amount",         value: `₹${transaction.amount.toLocaleString("en-IN")}` },
                { label: "Location",       value: transaction.location },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs uppercase tracking-wider" style={{ color: "#6b7280" }}>{label}</p>
                  <p className="text-sm font-semibold mt-1" style={{ color: "#f9fafb" }}>{value}</p>
                </div>
              ))}
              <div>
                <p className="text-xs uppercase tracking-wider" style={{ color: "#6b7280" }}>Risk Level</p>
                <span
                  className="inline-block mt-1 px-3 py-1 rounded-full text-xs font-black tracking-wider"
                  style={{ background: `${levelColor}18`, border: `1px solid ${levelColor}50`, color: levelColor }}
                >
                  {level}
                </span>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider" style={{ color: "#6b7280" }}>Fraud Score</p>
                <p className="text-sm font-semibold mt-1" style={{ color: levelColor }}>
                  {transaction.fraudScore}/100
                </p>
              </div>
            </div>

            {/* Narrative */}
            <div className="px-8 py-5" style={{ borderBottom: "1px solid #1f2937" }}>
              <p className="text-xs uppercase tracking-wider mb-3" style={{ color: "#6b7280" }}>
                SAR Narrative
              </p>
              <pre
                className="whitespace-pre-wrap text-sm leading-relaxed"
                style={{ fontFamily: "'Courier New', Courier, monospace", color: "#d1d5db" }}
              >
                {narrative}
              </pre>
            </div>

            {/* Footer */}
            <div className="px-8 py-4 flex items-center justify-between">
              <p className="text-xs" style={{ color: "#4b5563" }}>
                Generated by VaultGuard AI · Confidential · Not for public disclosure
              </p>
              <button
                id="sar-download-btn"
                onClick={onDownload}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-all duration-200"
                style={{ background: "rgba(0,180,216,0.1)", border: "1px solid rgba(0,180,216,0.3)", color: "#00b4d8" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(0,180,216,0.2)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(0,180,216,0.1)"; }}
              >
                <Download size={14} /> Download PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
