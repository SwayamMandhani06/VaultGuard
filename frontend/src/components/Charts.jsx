import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  AreaChart, Area, ReferenceLine,
} from "recharts";

// ─── Colour palette ───────────────────────────────────────────────────────────

const PIE_COLORS = {
  "High Amount":          "#eab308",
  "Unusual Location":     "#00b4d8",
  "Suspicious Merchant":  "#a855f7",
  "Velocity Spike":       "#ef4444",
  // dataset reason strings
  "Historical fraud pattern":       "#ef4444",
  "Foreign transaction location":   "#00b4d8",
  "High-risk transaction type":     "#a855f7",
  "Unusually high amount":          "#eab308",
  "Safe":                           "#22c55e",
};

const REASON_MAP = {
  high_amount:          "High Amount",
  unusual_location:     "Unusual Location",
  suspicious_merchant:  "Suspicious Merchant",
  velocity_spike:       "Velocity Spike",
};

// ─── Shared tooltip style ─────────────────────────────────────────────────────

const darkTooltip = {
  contentStyle: {
    background: "#111827",
    border: "1px solid #1f2937",
    borderRadius: "8px",
    color: "#f9fafb",
    fontSize: "12px",
  },
  labelStyle: { color: "#6b7280", fontSize: "11px" },
  itemStyle:  { color: "#f9fafb", fontSize: "12px" },
  cursor:     { fill: "rgba(255,255,255,0.03)" },
};

// ─── Data builders ────────────────────────────────────────────────────────────

/** Groups transactions into 8 hourly buckets (last 8 h) for the BarChart */
function buildBarData(transactions) {
  const now = new Date();
  const buckets = {};
  for (let i = 7; i >= 0; i--) {
    const h = new Date(now);
    h.setHours(h.getHours() - i, 0, 0, 0);
    const key = `${String(h.getHours()).padStart(2, "0")}:00`;
    buckets[key] = { hour: key, total: 0, flagged: 0 };
  }
  transactions.forEach((t) => {
    const d   = new Date(t.timestamp);
    const key = `${String(d.getHours()).padStart(2, "00")}:00`;
    if (buckets[key]) {
      buckets[key].total  += 1;
      if (t.isFlagged) buckets[key].flagged += 1;
    }
  });
  return Object.values(buckets);
}

/**
 * Groups flagged transactions by hour using their ISO timestamp.
 * Returns an array of { time, flagged } sorted chronologically.
 * Uses the real dataset timestamps (2026-04-30 + Time offset).
 */
function buildTimelineData(transactions) {
  const counts = {};

  transactions
    .filter((t) => t.isFlagged)
    .forEach((t) => {
      const d   = new Date(t.timestamp);
      // Bucket by YYYY-MM-DD HH:00
      const key = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}h`;
      counts[key] = (counts[key] ?? 0) + 1;
    });

  // Sort chronologically (the key format sorts correctly as string)
  return Object.entries(counts)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .slice(-16) // keep last 16 buckets for readability
    .map(([time, flagged]) => ({ time, flagged }));
}

function buildPieData(transactions) {
  const counts = {};

  transactions.forEach((t) => {
    if (t.isFlagged && t.fraudReason) {
      // Resolve snake_case keys → labels, or use raw string for dataset reasons
      const label = REASON_MAP[t.fraudReason] ?? t.fraudReason;
      counts[label] = (counts[label] ?? 0) + 1;
    } else if (!t.isFlagged) {
      counts["Safe"] = (counts["Safe"] ?? 0) + 1;
    }
  });

  return Object.entries(counts)
    .filter(([, v]) => v > 0)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6) // cap at 6 slices for legibility
    .map(([name, value]) => ({ name, value }));
}

// ─── Subcomponents ────────────────────────────────────────────────────────────

const CustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  if (percent < 0.06) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

/** Card wrapper shared by all three charts */
function ChartCard({ title, subtitle, children, style }) {
  return (
    <div
      className="rounded-xl p-5"
      style={{ background: "#111827", border: "1px solid #1f2937", ...style }}
    >
      <div style={{ marginBottom: "16px" }}>
        <h3 className="text-sm font-bold" style={{ color: "#f9fafb", margin: 0 }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ margin: "3px 0 0", fontSize: "11px", color: "#4b5563" }}>{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export default function Charts({ transactions = [] }) {
  const barData      = buildBarData(transactions);
  const pieData      = buildPieData(transactions);
  const timelineData = buildTimelineData(transactions);

  // Average flagged per hour (for BarChart reference line)
  const avgFlagged = barData.length
    ? Math.round(barData.reduce((s, d) => s + d.flagged, 0) / barData.length)
    : 0;

  return (
    <div className="px-6 pb-6" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

      {/* ── Row 1: Timeline AreaChart (full width) ── */}
      <ChartCard
        title="Fraud Detection Timeline"
        subtitle="Flagged transactions grouped by hour — real dataset timestamps"
      >
        {timelineData.length === 0 ? (
          <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: "#4b5563", fontSize: "13px" }}>
            No timeline data yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={timelineData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="fraudGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="time"
                tick={{ fill: "#6b7280", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: "#6b7280", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                {...darkTooltip}
                formatter={(v) => [v, "Flagged"]}
                cursor={{ stroke: "rgba(239,68,68,0.2)", strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey="flagged"
                name="Flagged"
                stroke="#ef4444"
                strokeWidth={2}
                fill="url(#fraudGradient)"
                dot={false}
                activeDot={{ r: 4, fill: "#ef4444", stroke: "#0d1117", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      {/* ── Row 2: Bar + Pie ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>

        {/* Bar Chart — enhanced with legend + reference line */}
        <ChartCard
          title="Transaction Volume · Last 8 Hours"
          subtitle="Total vs Flagged per hour"
        >
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} barGap={4} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
              <XAxis dataKey="hour" tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip {...darkTooltip} />
              <Legend
                verticalAlign="top"
                align="right"
                height={24}
                formatter={(value) => (
                  <span style={{ color: "#9ca3af", fontSize: "11px" }}>{value}</span>
                )}
              />
              {avgFlagged > 0 && (
                <ReferenceLine
                  y={avgFlagged}
                  stroke="rgba(239,68,68,0.4)"
                  strokeDasharray="4 3"
                  label={{
                    value: `avg ${avgFlagged}`,
                    position: "right",
                    fill: "#6b7280",
                    fontSize: 10,
                  }}
                />
              )}
              <Bar dataKey="total"   name="Total"   fill="#00b4d8" radius={[4, 4, 0, 0]} fillOpacity={0.8} />
              <Bar dataKey="flagged" name="Flagged" fill="#ef4444" radius={[4, 4, 0, 0]} fillOpacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Pie Chart */}
        <ChartCard title="Fraud Type Distribution">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                outerRadius={85}
                innerRadius={40}
                dataKey="value"
                labelLine={false}
                label={CustomLabel}
              >
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={PIE_COLORS[entry.name] ?? "#6b7280"} stroke="none" />
                ))}
              </Pie>
              <Tooltip {...darkTooltip} cursor={false} />
              <Legend
                formatter={(value) => (
                  <span style={{ color: "#9ca3af", fontSize: "11px" }}>{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ── Dataset attribution ── */}
      <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "2px" }}>
        <span
          style={{
            fontSize: "11px",
            color: "#374151",
            display: "flex",
            alignItems: "center",
            gap: "5px",
          }}
        >
          <span>📊</span>
          <span>
            Based on{" "}
            <a
              href="https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud"
              target="_blank"
              rel="noreferrer"
              style={{ color: "#4b5563", textDecoration: "underline", textDecorationStyle: "dotted" }}
            >
              ULB Credit Card Fraud Dataset
            </a>
            {" "}· 284,807 real transactions
          </span>
        </span>
      </div>
    </div>
  );
}
