import { useState, useEffect, useRef } from "react";
import { Search, X } from "lucide-react";

/**
 * SearchBar
 * Debounced search input (300ms). Shows a clear button when value is non-empty.
 *
 * Props:
 *   value       – controlled string value from parent
 *   onChange    – called with the new string after debounce
 *   placeholder – input placeholder text
 */
export default function SearchBar({ value, onChange, placeholder = "Search transactions…" }) {
  // Internal immediate value for snappy UI feedback
  const [internal, setInternal] = useState(value ?? "");
  const timerRef = useRef(null);

  // Keep internal in sync if parent resets value externally
  useEffect(() => {
    setInternal(value ?? "");
  }, [value]);

  function handleChange(e) {
    const val = e.target.value;
    setInternal(val);

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onChange(val);
    }, 300);
  }

  function handleClear() {
    clearTimeout(timerRef.current);
    setInternal("");
    onChange("");
  }

  return (
    <div style={{ position: "relative", width: "100%" }}>
      {/* Search icon */}
      <Search
        size={16}
        style={{
          position: "absolute",
          left: "12px",
          top: "50%",
          transform: "translateY(-50%)",
          color: "#6b7280",
          pointerEvents: "none",
        }}
      />

      <input
        type="text"
        value={internal}
        onChange={handleChange}
        placeholder={placeholder}
        style={{
          width: "100%",
          boxSizing: "border-box",
          background: "#111827",
          border: "1px solid #1f2937",
          borderRadius: "8px",
          padding: "9px 36px 9px 36px",
          color: "#f9fafb",
          fontSize: "14px",
          outline: "none",
          transition: "border-color 0.2s, box-shadow 0.2s",
        }}
        onFocus={(e) => {
          e.target.style.borderColor = "#06b6d4";
          e.target.style.boxShadow = "0 0 0 2px rgba(6,182,212,0.25)";
        }}
        onBlur={(e) => {
          e.target.style.borderColor = "#1f2937";
          e.target.style.boxShadow = "none";
        }}
      />

      {/* Clear button */}
      {internal && (
        <button
          onClick={handleClear}
          title="Clear search"
          style={{
            position: "absolute",
            right: "10px",
            top: "50%",
            transform: "translateY(-50%)",
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "2px",
            color: "#6b7280",
            display: "flex",
            alignItems: "center",
            transition: "color 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "#f9fafb")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#6b7280")}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
