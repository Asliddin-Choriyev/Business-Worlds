import React from "react";
import { fromCents, marginPercent } from "../core/money";
import type { WorldRecord } from "../core/world/world";
import { KPICards } from "./KPICards";

interface DashboardViewProps {
  world: WorldRecord;
  onNavigateToDecisions: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ world, onNavigateToDecisions }) => {
  const history = world.history;
  const latest = history[history.length - 1]!;
  const unaddressedEvents = world.events.slice(-3);

  // SVG Trend Chart Dimensions
  const chartHeight = 120;
  const chartWidth = 500;
  const padding = 20;

  // Render trend line helper
  const renderTrendLine = (
    values: number[],
    minVal: number,
    maxVal: number,
    color: string,
    targetVal?: number,
  ) => {
    if (values.length === 0) return null;
    const effectiveMin = Math.min(minVal, targetVal ?? minVal);
    const effectiveMax = Math.max(maxVal, targetVal ?? maxVal, effectiveMin + 1);
    const range = effectiveMax - effectiveMin;

    const points = values
      .map((val, idx) => {
        const x = padding + (idx / Math.max(1, values.length - 1)) * (chartWidth - 2 * padding);
        const y = chartHeight - padding - ((val - effectiveMin) / range) * (chartHeight - 2 * padding);
        return `${x},${y}`;
      })
      .join(" ");

    let targetY: number | null = null;
    if (targetVal !== undefined) {
      targetY = chartHeight - padding - ((targetVal - effectiveMin) / range) * (chartHeight - 2 * padding);
    }

    return (
      <svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ overflow: "visible" }}>
        {/* Background gridlines */}
        <line x1={padding} y1={padding} x2={chartWidth - padding} y2={padding} stroke="rgba(255,255,255,0.05)" />
        <line x1={padding} y1={chartHeight / 2} x2={chartWidth - padding} y2={chartHeight / 2} stroke="rgba(255,255,255,0.05)" />
        <line x1={padding} y1={chartHeight - padding} x2={chartWidth - padding} y2={chartHeight - padding} stroke="rgba(255,255,255,0.05)" />

        {/* Target reference line */}
        {targetY !== null && (
          <>
            <line x1={padding} y1={targetY} x2={chartWidth - padding} y2={targetY} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth="1.5" />
            <text x={chartWidth - padding + 5} y={targetY + 4} fill="#f59e0b" fontSize="10" fontFamily="sans-serif">
              Target ({targetVal})
            </text>
          </>
        )}

        {/* Trend Polyline */}
        <polyline fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={points} />

        {/* Data Points */}
        {values.map((val, idx) => {
          const x = padding + (idx / Math.max(1, values.length - 1)) * (chartWidth - 2 * padding);
          const y = chartHeight - padding - ((val - effectiveMin) / range) * (chartHeight - 2 * padding);
          return <circle key={idx} cx={x} cy={y} r="4" fill={color} stroke="#0f172a" strokeWidth="2" />;
        })}
      </svg>
    );
  };

  const marginValues = history.map((h) => {
    const m = marginPercent(h.profit, h.revenue);
    return typeof m === "number" ? m : 0;
  });
  const otdValues = history.map((h) => h.onTimePercent);
  const csatValues = history.map((h) => h.csat);

  return (
    <div>
      {/* Alert Notices */}
      {world.outcome.warningActive && (
        <div className="alert-box alert-warning">
          <span>⚠️</span>
          <div>
            <strong>Operational Distress Warning:</strong> GreenBasket has sustained {world.outcome.lossStreak} consecutive periods of net losses. Address cost structures immediately to avoid insolvency.
          </div>
        </div>
      )}

      {world.outcome.qualifyingStreak >= 3 && (
        <div className="alert-box alert-success">
          <span>🏆</span>
          <div>
            <strong>Turnaround Criteria Met!</strong> GreenBasket has sustained operating margin ≥ 10.5%, on-time delivery ≥ 95.0%, and CSAT ≥ 75 for {world.outcome.qualifyingStreak} consecutive periods!
          </div>
        </div>
      )}

      {unaddressedEvents.length > 0 && (
        <div className="alert-box alert-info">
          <span>📢</span>
          <div>
            <strong>Recent Market Intelligence & Events:</strong>
            <ul style={{ marginLeft: "1.2rem", marginTop: "0.3rem" }}>
              {unaddressedEvents.map((e) => (
                <li key={e.id}>
                  Period {e.period} • <strong>{e.type}</strong>: {(e.data.message as string) || JSON.stringify(e.data)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <KPICards world={world} />

      {/* Strategic Mission & Quick Action */}
      <div className="card" style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>The Turnaround Challenge: GreenBasket Market</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", maxWidth: "800px" }}>
            As General Manager, restore operating profit margin to ≥ 10.5%, on-time delivery to ≥ 95.0%, and customer satisfaction (CSAT) to ≥ 75 for three consecutive periods. Balance pricing, driver capacity, marketing, and inventory to maintain solvency.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onNavigateToDecisions} style={{ fontSize: "0.95rem", padding: "0.75rem 1.25rem" }}>
          ✏️ Open Decision Studio
        </button>
      </div>

      {/* Historical Performance Charts */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        <div className="card">
          <div className="card-title">
            <span>Operating Margin Trend (%)</span>
            <span style={{ color: "var(--color-primary)" }}>Latest: {marginValues[marginValues.length - 1]?.toFixed(2)}%</span>
          </div>
          {renderTrendLine(marginValues, 0, 15, "#3b82f6", 10.5)}
        </div>

        <div className="card">
          <div className="card-title">
            <span>On-Time Delivery Trend (%)</span>
            <span style={{ color: "var(--color-success)" }}>Latest: {otdValues[otdValues.length - 1]?.toFixed(2)}%</span>
          </div>
          {renderTrendLine(otdValues, 70, 100, "#10b981", 95.0)}
        </div>

        <div className="card">
          <div className="card-title">
            <span>Customer Satisfaction (CSAT)</span>
            <span style={{ color: "#38bdf8" }}>Latest: {csatValues[csatValues.length - 1]?.toFixed(1)}</span>
          </div>
          {renderTrendLine(csatValues, 50, 100, "#38bdf8", 75.0)}
        </div>
      </div>

      {/* Recent Period History Table */}
      <div className="card">
        <div className="card-title">
          <span>Performance Trajectory (Periods 0 – {latest.period})</span>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Orders</th>
                <th>Revenue</th>
                <th>Total Costs</th>
                <th>Net Profit</th>
                <th>Margin</th>
                <th>Deliveries</th>
                <th>Overflow</th>
                <th>On-Time %</th>
                <th>CSAT</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => {
                const m = marginPercent(h.profit, h.revenue);
                const marginStr = typeof m === "number" ? `${m.toFixed(2)}%` : m;
                const isQual = typeof m === "number" && m >= 10.5 && h.onTimePercent >= 95.0 && h.csat >= 75.0;

                return (
                  <tr key={h.period} className={h.period === latest.period ? "highlight-row" : ""}>
                    <td>Period {h.period}</td>
                    <td>{h.orders.toLocaleString()}</td>
                    <td>{fromCents(h.revenue).toLocaleString()} CU</td>
                    <td>{fromCents(h.totalCosts).toLocaleString()} CU</td>
                    <td style={{ color: h.profit >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
                      {fromCents(h.profit).toLocaleString()} CU
                    </td>
                    <td style={{ fontWeight: 600 }}>{marginStr}</td>
                    <td>{h.deliveries}</td>
                    <td style={{ color: h.overflow > 0 ? "var(--color-warning)" : "inherit" }}>{h.overflow}</td>
                    <td>{h.onTimePercent.toFixed(2)}%</td>
                    <td>{h.csat.toFixed(1)}</td>
                    <td>
                      {isQual ? (
                        <span className="target-badge met">Qualified</span>
                      ) : (
                        <span className="target-badge missed">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
