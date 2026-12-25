import React from "react";
import { fromCents } from "../core/money";
import type { WorldRecord } from "../core/world/world";

interface OperationsViewProps {
  world: WorldRecord;
}

export const OperationsView: React.FC<OperationsViewProps> = ({ world }) => {
  const latest = world.history[world.history.length - 1]!;
  const drivers = world.workforce.drivers;
  const storeStaff = world.workforce.storeStaff;
  const stockUnits = world.company.stockUnits;

  const fleetCapacity = drivers * 400;
  const deliveries = latest.deliveries;
  const overflow = latest.overflow;
  const otd = latest.onTimePercent;
  const isOtdMet = otd >= 95.0;

  return (
    <div>
      <div className="grid-cards">
        <div className="card">
          <div className="card-title">
            <span>Fleet Capacity</span>
            <span>🚚</span>
          </div>
          <div className="card-value" style={{ color: "#38bdf8" }}>
            {fleetCapacity.toLocaleString()} deliveries
          </div>
          <div className="card-subtext">
            <span>{drivers} drivers @ 400 deliveries/driver</span>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>Delivery Overflow</span>
            <span style={{ color: overflow > 0 ? "var(--color-warning)" : "var(--color-success)" }}>
              {overflow > 0 ? "Outsourced" : "Zero Overflow"}
            </span>
          </div>
          <div className={`card-value ${overflow > 0 ? "warning" : "positive"}`}>
            {overflow} units
          </div>
          <div className="card-subtext">
            <span>Spot courier expense: {(overflow * 12.5).toLocaleString()} CU (@ 12.50 CU/unit)</span>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>On-Time Delivery</span>
            <span className={`target-badge ${isOtdMet ? "met" : "missed"}`}>Target: ≥ 95%</span>
          </div>
          <div className={`card-value ${isOtdMet ? "positive" : "warning"}`}>
            {otd.toFixed(2)}%
          </div>
          <div className="card-subtext">
            <span>Formula: 100 - (Overflow / Deliveries x 100)</span>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>Inventory on Hand</span>
            <span>📦</span>
          </div>
          <div className="card-value">
            {stockUnits.toLocaleString()} units
          </div>
          <div className="card-subtext">
            <span>Carrying cost: {fromCents(latest.carrying).toFixed(2)} CU (2.5% rate)</span>
          </div>
        </div>
      </div>

      {/* Workforce Detail Card */}
      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <h3 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>Workforce & Labour Allocation</h3>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "1rem" }}>
          Compensation rate: 1,400.00 CU per head per period for all retail employees.
        </p>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Headcount</th>
                <th>Operational Capacity</th>
                <th>Monthly Labour Cost</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Delivery Drivers</td>
                <td>{drivers}</td>
                <td>{drivers * 400} home deliveries / period</td>
                <td>{(drivers * 1400).toLocaleString()} CU</td>
                <td>
                  {overflow > 0 ? (
                    <span className="target-badge missed">Deficit (-{overflow} cap)</span>
                  ) : (
                    <span className="target-badge met">Adequate</span>
                  )}
                </td>
              </tr>
              <tr>
                <td>Store Staff</td>
                <td>{storeStaff}</td>
                <td>{storeStaff * 300} in-store orders / period</td>
                <td>{(storeStaff * 1400).toLocaleString()} CU</td>
                <td>
                  <span className="target-badge met">Adequate</span>
                </td>
              </tr>
              <tr style={{ fontWeight: 700, borderTop: "2px solid var(--border-color)" }}>
                <td>Total Workforce</td>
                <td>{drivers + storeStaff}</td>
                <td>Full Store & Delivery Operations</td>
                <td>{((drivers + storeStaff) * 1400).toLocaleString()} CU</td>
                <td>—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Operations Delivery Logs Across History */}
      <div className="card">
        <h3 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>Delivery Logs Trajectory</h3>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Period</th>
                <th>Orders</th>
                <th>Deliveries (40%)</th>
                <th>Fleet Capacity</th>
                <th>Overflow Surcharge</th>
                <th>Fleet Cost</th>
                <th>Total Delivery Cost</th>
                <th>On-Time %</th>
              </tr>
            </thead>
            <tbody>
              {world.history.map((h) => (
                <tr key={h.period} className={h.period === latest.period ? "highlight-row" : ""}>
                  <td>Period {h.period}</td>
                  <td>{h.orders.toLocaleString()}</td>
                  <td>{h.deliveries}</td>
                  <td>{h.capacity}</td>
                  <td style={{ color: h.overflow > 0 ? "var(--color-warning)" : "inherit" }}>
                    {(h.overflow * 12.5).toLocaleString()} CU ({h.overflow} pkgs)
                  </td>
                  <td>{(fromCents(h.delivery) - h.overflow * 12.5).toLocaleString()} CU</td>
                  <td style={{ fontWeight: 600 }}>{fromCents(h.delivery).toLocaleString()} CU</td>
                  <td style={{ color: h.onTimePercent >= 95 ? "var(--color-success)" : "var(--color-warning)", fontWeight: 600 }}>
                    {h.onTimePercent.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
