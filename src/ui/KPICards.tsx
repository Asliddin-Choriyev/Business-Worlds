import React from "react";
import { fromCents, marginPercent } from "../core/money";
import type { WorldRecord } from "../core/world/world";

interface KPICardsProps {
  world: WorldRecord;
}

export const KPICards: React.FC<KPICardsProps> = ({ world }) => {
  const latest = world.history[world.history.length - 1];
  const previous = world.history.length > 1 ? world.history[world.history.length - 2] : null;

  if (!latest) return null;

  const revCu = fromCents(latest.revenue);
  const profitCu = fromCents(latest.profit);
  const rawMargin = marginPercent(latest.profit, latest.revenue);
  const marginNum = typeof rawMargin === "number" ? rawMargin : 0;
  const otd = latest.onTimePercent;
  const csat = latest.csat;

  const isMarginMet = marginNum >= 10.5;
  const isOtdMet = otd >= 95.0;
  const isCsatMet = csat >= 75.0;

  return (
    <div className="grid-cards">
      {/* Revenue Card */}
      <div className="card">
        <div className="card-title">
          <span>Monthly Revenue</span>
          <span>📈</span>
        </div>
        <div className="card-value" style={{ color: "#60a5fa" }}>
          {revCu.toLocaleString("en-US", { maximumFractionDigits: 0 })} CU
        </div>
        <div className="card-subtext">
          <span>{latest.orders.toLocaleString()} total customer orders</span>
        </div>
      </div>

      {/* Profit & Margin Card */}
      <div className="card">
        <div className="card-title">
          <span>Profit & Margin</span>
          <span className={`target-badge ${isMarginMet ? "met" : "missed"}`}>
            Target: ≥ 10.5%
          </span>
        </div>
        <div className={`card-value ${profitCu >= 0 ? "positive" : "negative"}`}>
          {marginNum.toFixed(2)}%
        </div>
        <div className="card-subtext">
          <span>Net Profit: {profitCu.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CU</span>
        </div>
      </div>

      {/* On-Time Delivery Card */}
      <div className="card">
        <div className="card-title">
          <span>On-Time Delivery</span>
          <span className={`target-badge ${isOtdMet ? "met" : "missed"}`}>
            Target: ≥ 95.0%
          </span>
        </div>
        <div className={`card-value ${isOtdMet ? "positive" : "warning"}`}>
          {otd.toFixed(2)}%
        </div>
        <div className="card-subtext">
          <span>Overflow: {latest.overflow} deliveries ({latest.deliveries} total)</span>
        </div>
      </div>

      {/* CSAT Card */}
      <div className="card">
        <div className="card-title">
          <span>Customer Satisfaction</span>
          <span className={`target-badge ${isCsatMet ? "met" : "missed"}`}>
            Target: ≥ 75.0
          </span>
        </div>
        <div className={`card-value ${isCsatMet ? "positive" : csat >= 65 ? "warning" : "negative"}`}>
          {csat.toFixed(1)} / 100
        </div>
        <div className="card-subtext">
          <span>Customer retention & brand loyalty index</span>
        </div>
      </div>
    </div>
  );
};
