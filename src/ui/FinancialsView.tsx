import React from "react";
import { fromCents, marginPercent } from "../core/money";
import type { WorldRecord } from "../core/world/world";

interface FinancialsViewProps {
  world: WorldRecord;
}

export const FinancialsView: React.FC<FinancialsViewProps> = ({ world }) => {
  const history = world.history;
  const latest = history[history.length - 1]!;

  return (
    <div>
      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <h3 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>Executive Income Statement (Periods 0 – {latest.period})</h3>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "1rem" }}>
          All figures in Currency Units (CU), calculated from exact integer cent accounting identities.
        </p>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ minWidth: "160px" }}>Line Item</th>
                {history.map((h) => (
                  <th key={h.period} style={{ textAlign: "right" }}>
                    Period {h.period} {h.period === 0 ? "(Start)" : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 600, color: "var(--text-primary)" }}>Gross Revenue</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right", color: "#60a5fa" }}>
                    {fromCents(h.revenue).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ paddingLeft: "1.5rem", color: "var(--text-secondary)" }}>Cost of Goods Sold (COGS)</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {fromCents(h.cogs).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ paddingLeft: "1.5rem", color: "var(--text-secondary)" }}>Labour Expense</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {fromCents(h.labour).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ paddingLeft: "1.5rem", color: "var(--text-secondary)" }}>Delivery & Logistics</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {fromCents(h.delivery).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ paddingLeft: "1.5rem", color: "var(--text-secondary)" }}>Marketing Expense</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {fromCents(h.marketing).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ paddingLeft: "1.5rem", color: "var(--text-secondary)" }}>Other Fixed Overhead</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {fromCents(h.otherFixed).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

              <tr>
                <td style={{ paddingLeft: "1.5rem", color: "var(--text-secondary)" }}>Inventory Carrying Cost (2.5%)</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {fromCents(h.carrying).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

              <tr style={{ borderTop: "2px solid var(--border-color)", fontWeight: 600 }}>
                <td>Total Operating Costs</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right", color: "var(--text-primary)" }}>
                    {fromCents(h.totalCosts).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

              <tr style={{ background: "rgba(255,255,255,0.03)", fontWeight: 700 }}>
                <td style={{ fontSize: "0.95rem" }}>Net Operating Profit</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right", fontSize: "0.95rem", color: h.profit >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
                    {fromCents(h.profit).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                ))}
              </tr>

              <tr style={{ fontWeight: 700, borderTop: "1px dashed var(--border-color)" }}>
                <td>Profit Margin %</td>
                {history.map((h) => {
                  const m = marginPercent(h.profit, h.revenue);
                  const isMet = typeof m === "number" && m >= 10.5;
                  return (
                    <td key={h.period} style={{ textAlign: "right", color: isMet ? "var(--color-success)" : "inherit" }}>
                      {typeof m === "number" ? `${m.toFixed(2)}%` : m}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Cost Share Analysis Table */}
      <div className="card">
        <h3 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>Cost Structure as % of Revenue</h3>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "1rem" }}>
          Reconciles against Evidence Pack 1 (Cost Trend) to evaluate structural operating efficiency.
        </p>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Cost Line</th>
                {history.map((h) => (
                  <th key={h.period} style={{ textAlign: "right" }}>
                    Period {h.period}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>COGS % of Revenue</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {((h.cogs / h.revenue) * 100).toFixed(2)}%
                  </td>
                ))}
              </tr>
              <tr>
                <td>Labour % of Revenue</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {((h.labour / h.revenue) * 100).toFixed(2)}%
                  </td>
                ))}
              </tr>
              <tr>
                <td>Delivery % of Revenue</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {((h.delivery / h.revenue) * 100).toFixed(2)}%
                  </td>
                ))}
              </tr>
              <tr>
                <td>Marketing % of Revenue</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {((h.marketing / h.revenue) * 100).toFixed(2)}%
                  </td>
                ))}
              </tr>
              <tr>
                <td>Other & Carrying % of Revenue</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {(((h.otherFixed + h.carrying) / h.revenue) * 100).toFixed(2)}%
                  </td>
                ))}
              </tr>
              <tr style={{ fontWeight: 700, borderTop: "2px solid var(--border-color)" }}>
                <td>Total Cost Ratio</td>
                {history.map((h) => (
                  <td key={h.period} style={{ textAlign: "right" }}>
                    {((h.totalCosts / h.revenue) * 100).toFixed(2)}%
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
