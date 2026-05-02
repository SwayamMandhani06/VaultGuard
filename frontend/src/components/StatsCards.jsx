import { useEffect, useState, useRef } from "react";
import { Activity, AlertTriangle, TrendingUp, DollarSign } from "lucide-react";

// ── Count-up: animates from previous value to new target over `duration` ms ──
function useCountUp(target, duration = 1200) {
  const [val, setVal] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const start = prevRef.current;
    const diff = target - start;
    if (diff === 0) return;

    const startTime = performance.now();
    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(start + diff * eased));
      if (progress < 1) requestAnimationFrame(step);
      else prevRef.current = target;
    };
    requestAnimationFrame(step);
  }, [target, duration]);

  return val;
}

// ── Single skeleton card ───────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div
      className="rounded-xl p-5 flex flex-col gap-4"
      style={{ background: "#111827", border: "1px solid #1f2937" }}
    >
      <div className="skeleton w-10 h-10 rounded-lg" />
      <div className="flex flex-col gap-2">
        <div className="skeleton h-7 w-3/4 rounded" />
        <div className="skeleton h-3 w-1/2 rounded" />
      </div>
    </div>
  );
}

// ── Single stat card ──────────────────────────────────────────────────────────
function StatCard({ icon: Icon, iconColor, label, value, prefix = "", suffix = "", glow = false }) {
  const animated = useCountUp(typeof value === "number" ? value : 0);

  const display =
    typeof value === "string"
      ? value
      : `${prefix}${animated.toLocaleString("en-IN")}${suffix}`;

  return (
    <div
      className={`rounded-xl p-5 flex flex-col gap-3 transition-all duration-300${glow ? " glow-red" : ""}`}
      style={{
        background: "#111827",
        border: glow ? "1px solid rgba(239,68,68,0.4)" : "1px solid #1f2937",
      }}
      onMouseEnter={(e) => { if (!glow) e.currentTarget.style.borderColor = "rgba(0,180,216,0.25)"; }}
      onMouseLeave={(e) => { if (!glow) e.currentTarget.style.borderColor = "#1f2937"; }}
    >
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center"
        style={{ background: `${iconColor}18`, border: `1px solid ${iconColor}40` }}
      >
        <Icon size={20} style={{ color: iconColor }} />
      </div>
      <div>
        <p className="text-2xl font-bold tracking-tight count-up" style={{ color: "#f9fafb" }}>
          {display}
        </p>
        <p className="text-xs mt-1" style={{ color: "#6b7280" }}>{label}</p>
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
export default function StatsCards({ stats, loading = false }) {
  // Show 4 skeleton cards while initial data is in flight
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 px-6 py-4">
        {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  const totalAmount = stats?.totalAmount ?? 0;
  const amountStr =
    totalAmount >= 1_00_00_000
      ? `₹${(totalAmount / 1_00_00_000).toFixed(2)}Cr`
      : totalAmount >= 1_00_000
      ? `₹${(totalAmount / 1_00_000).toFixed(1)}L`
      : `₹${totalAmount.toLocaleString("en-IN")}`;

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 px-6 py-4">
      <StatCard
        icon={Activity}
        iconColor="#00b4d8"
        label="Total Transactions"
        value={stats?.totalTransactions ?? 0}
      />
      <StatCard
        icon={AlertTriangle}
        iconColor="#ef4444"
        label="Flagged Alerts"
        value={stats?.flaggedCount ?? 0}
        glow={(stats?.flaggedCount ?? 0) > 0}
      />
      <StatCard
        icon={TrendingUp}
        iconColor="#eab308"
        label="Fraud Rate"
        value={parseFloat(stats?.fraudRate ?? "0")}
        suffix="%"
      />
      <StatCard
        icon={DollarSign}
        iconColor="#22c55e"
        label="Amount Monitored"
        value={amountStr}
      />
    </div>
  );
}
