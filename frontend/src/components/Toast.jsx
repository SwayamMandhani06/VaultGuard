import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";

export default function Toast({ message, onDismiss }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setExiting(true);
      setTimeout(onDismiss, 300);
    }, 4000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  if (!message) return null;

  return (
    <div
      className={`fixed top-20 right-6 z-50 flex items-start gap-3 p-4 rounded-xl max-w-sm ${
        exiting ? "toast-exit" : "toast-enter"
      }`}
      style={{
        background: "linear-gradient(135deg, #7f1d1d, #991b1b)",
        border: "1px solid rgba(239,68,68,0.5)",
        boxShadow: "0 8px 32px rgba(239,68,68,0.25)",
      }}
    >
      <AlertTriangle size={18} style={{ color: "#fca5a5", flexShrink: 0, marginTop: 1 }} />
      <p className="text-sm font-semibold flex-1" style={{ color: "#fecaca" }}>
        {message}
      </p>
      <button
        onClick={() => { setExiting(true); setTimeout(onDismiss, 300); }}
        className="cursor-pointer transition-opacity duration-200"
        style={{ color: "#fca5a5", opacity: 0.7 }}
        onMouseEnter={(e) => { e.currentTarget.style.opacity = "1"; }}
        onMouseLeave={(e) => { e.currentTarget.style.opacity = "0.7"; }}
      >
        <X size={14} />
      </button>
    </div>
  );
}
