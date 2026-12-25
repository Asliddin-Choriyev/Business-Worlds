import React from "react";
import { fromCents } from "../core/money";
import type { WorldRecord } from "../core/world/world";

interface HeaderProps {
  world: WorldRecord;
  onOpenSaveModal: () => void;
  onResetGame: () => void;
}

export const Header: React.FC<HeaderProps> = ({ world, onOpenSaveModal, onResetGame }) => {
  const isPlanning = world.clock.phase === "planning";
  const cashCu = fromCents(world.company.cash);
  const fundCu = fromCents(world.company.fund);

  const getRunStateBadge = () => {
    switch (world.runState) {
      case "active":
        return <span className="header-badge badge-planning">Active Turnaround</span>;
      case "pendingDistress":
        return <span className="header-badge" style={{ background: "rgba(239,68,68,0.2)", color: "#f87171", border: "1px solid #ef4444" }}>Distress Warning</span>;
      case "continuedManagement":
        return <span className="header-badge" style={{ background: "rgba(16,185,129,0.2)", color: "#34d399", border: "1px solid #10b981" }}>Turnaround Achieved</span>;
      case "closedInsolvent":
        return <span className="header-badge" style={{ background: "rgba(239,68,68,0.3)", color: "#fca5a5", border: "1px solid #dc2626" }}>Insolvent</span>;
      default:
        return null;
    }
  };

  return (
    <header className="app-header">
      <div className="header-brand">
        <div className="header-logo">
          <span>🛒</span> Business Worlds
        </div>
        <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 500 }}>
          GreenBasket Market
        </div>
        <span className={`header-badge ${isPlanning ? "badge-planning" : "badge-operating"}`}>
          Period {world.clock.period} • {isPlanning ? "Planning" : "Operating"}
        </span>
        {getRunStateBadge()}
      </div>

      <div className="header-stats">
        <div className="stat-item">
          <span className="stat-label">Operating Cash</span>
          <span className={`stat-value ${cashCu < 5000 ? (cashCu < 0 ? "negative" : "warning") : "positive"}`}>
            {cashCu.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CU
          </span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Investment Fund</span>
          <span className="stat-value" style={{ color: "#38bdf8" }}>
            {fundCu.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CU
          </span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Turnaround Streak</span>
          <span className="stat-value" style={{ color: world.outcome.qualifyingStreak >= 3 ? "var(--color-success)" : "var(--text-primary)" }}>
            {world.outcome.qualifyingStreak} / 3 Periods
          </span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Stagnation</span>
          <span className="stat-value" style={{ color: world.outcome.stagnationCounter >= 14 ? "var(--color-warning)" : "var(--text-muted)" }}>
            {world.outcome.stagnationCounter} / 18
          </span>
        </div>
      </div>

      <div className="header-actions">
        <button className="btn btn-secondary" onClick={onOpenSaveModal} title="Save or Load snapshot">
          💾 Save / Load
        </button>
        <button className="btn btn-secondary" onClick={onResetGame} title="Restart scenario">
          🔄 Reset
        </button>
      </div>
    </header>
  );
};
