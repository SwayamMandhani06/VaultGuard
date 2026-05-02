import { useEffect, useRef, useState } from "react";

/**
 * FeedbackStats
 * Slides down when totalReviewed first becomes > 0.
 * Numbers flash yellow briefly when they change.
 *
 * Props: stats – { totalReviewed, confirmedFraud, falsePositives, accuracy }
 */
export default function FeedbackStats({ stats }) {
  const prevStats = useRef({});
  const [flashKeys, setFlashKeys] = useState(new Set());
  const [visible, setVisible] = useState(false);

  // Slide-down animation on first appearance
  useEffect(() => {
    if (stats?.totalReviewed > 0 && !visible) {
      // tiny delay so CSS transition fires
      requestAnimationFrame(() => setVisible(true));
    }
  }, [stats?.totalReviewed, visible]);

  // Flash changed values
  useEffect(() => {
    if (!stats) return;
    const changed = new Set();
    const keys = ["totalReviewed", "confirmedFraud", "falsePositives", "accuracy"];
    keys.forEach((k) => {
      if (prevStats.current[k] !== undefined && prevStats.current[k] !== stats[k]) {
        changed.add(k);
      }
    });
    prevStats.current = { ...stats };

    if (changed.size === 0) return;
    setFlashKeys(changed);
    const t = setTimeout(() => setFlashKeys(new Set()), 600);
    return () => clearTimeout(t);
  }, [stats]);

  if (!stats || stats.totalReviewed === 0) return null;

  const acc = parseFloat(stats.accuracy ?? 0);
  const accuracyColor = acc >= 80 ? "#22c55e" : acc >= 60 ? "#eab308" : "#ef4444";

  const pill = (key, label, value, color) => (
    <span
      key={key}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "3px 10px",
        borderRadius: "20px",
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.08)",
        fontSize: "12px",
        color: "#d1d5db",
        whiteSpace: "nowrap",
        transition: "background 0.3s",
      }}
    >
      <span style={{ color: "#9ca3af" }}>{label}</span>
      <strong
        style={{
          color,
          transition: "color 0.3s",
          // yellow flash on change
          ...(flashKeys.has(key)
            ? { color: "#fbbf24", textShadow: "0 0 8px rgba(251,191,36,0.6)" }
            : {}),
        }}
      >
        {value}
      </strong>
    </span>
  );

  return (
    <div
      style={{
        overflow: "hidden",
        maxHeight: visible ? "60px" : "0px",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(-8px)",
        transition: "max-height 0.35s ease, opacity 0.3s ease, transform 0.3s ease",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          padding: "8px 24px",
          background: "rgba(6,182,212,0.04)",
          borderBottom: "1px solid rgba(6,182,212,0.12)",
        }}
      >
        <span
          style={{
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.08em",
            color: "#06b6d4",
            textTransform: "uppercase",
            marginRight: "4px",
          }}
        >
          Analyst Reviews
        </span>

        {pill("totalReviewed",  "Total Reviewed",  stats.totalReviewed,  "#f9fafb")}
        {pill("confirmedFraud", "Confirmed Fraud", stats.confirmedFraud, "#f87171")}
        {pill("falsePositives", "False Positives", stats.falsePositives, "#fb923c")}
        {pill("accuracy",       "Accuracy",        `${stats.accuracy}%`, accuracyColor)}
      </div>
    </div>
  );
}
