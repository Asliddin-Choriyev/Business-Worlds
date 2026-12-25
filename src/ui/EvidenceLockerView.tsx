import React, { useState } from "react";
import { turnaroundEvidence } from "../content/index";
import { fromCents } from "../core/money";
import type { WorldRecord } from "../core/world/world";
import { requestEvidencePack } from "../session/gates";

interface EvidenceLockerViewProps {
  world: WorldRecord;
  onRefreshWorld: () => void;
}

export const EvidenceLockerView: React.FC<EvidenceLockerViewProps> = ({ world, onRefreshWorld }) => {
  const [selectedPackId, setSelectedPackId] = useState<string>("EP1");
  const [message, setMessage] = useState<{ text: string; type: "success" | "warning" } | null>(null);

  const unlockedIds = new Set(world.investigation.unlockedPacks);
  const arrivingPacks = world.investigation.paidPacksArriving;

  const handleOrderPack = (packId: string) => {
    const res = requestEvidencePack(world, packId);
    setMessage({ text: res.message, type: res.success ? "success" : "warning" });
    onRefreshWorld();
  };

  const selectedPack = turnaroundEvidence.packs.find((p) => p.id === selectedPackId);

  return (
    <div>
      {/* Investigation Status Bar */}
      <div className="card" style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>Market Intelligence & Investigation Locker</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
            Investigate cost trends, customer complaints, and competitor operations to ground your strategic decisions.
          </p>
        </div>
        <div style={{ display: "flex", gap: "1.5rem", alignItems: "center" }}>
          <div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block" }}>FREE REQUESTS</span>
            <span style={{ fontWeight: 700, fontFamily: "var(--font-mono)" }}>
              {world.investigation.freeRequestsUsed} / 6 USED
            </span>
          </div>
          <div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block" }}>COMMISSION BUDGET</span>
            <span style={{ fontWeight: 700, fontFamily: "var(--font-mono)", color: "var(--color-primary)" }}>
              {fromCents(world.company.cash).toLocaleString()} CU
            </span>
          </div>
        </div>
      </div>

      {message && (
        <div className={`alert-box alert-${message.type}`} style={{ marginBottom: "1rem" }}>
          <span>ℹ️</span>
          <div>{message.text}</div>
        </div>
      )}

      {/* Two Column Layout: Packs List & Pack Details */}
      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: "1.5rem" }}>
        {/* Left Column: Evidence Catalogue */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <h4 style={{ fontSize: "0.9rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Free Evidence Packs</h4>
          {turnaroundEvidence.packs
            .filter((p) => p.kind === "free")
            .map((pack) => {
              const isUnlocked = unlockedIds.has(pack.id) || true; // Free packs are viewable by student
              const isSelected = selectedPackId === pack.id;

              return (
                <div
                  key={pack.id}
                  className="card"
                  onClick={() => setSelectedPackId(pack.id)}
                  style={{
                    padding: "0.75rem 1rem",
                    cursor: "pointer",
                    borderColor: isSelected ? "var(--color-primary)" : "var(--border-color)",
                    backgroundColor: isSelected ? "rgba(59, 130, 246, 0.1)" : "var(--bg-card)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "0.9rem" }}>{pack.id}: {pack.title}</strong>
                    <span style={{ fontSize: "0.7rem", color: "var(--color-success)", fontWeight: 600 }}>AVAILABLE</span>
                  </div>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                    {pack.summary.slice(0, 75)}...
                  </p>
                </div>
              );
            })}

          <h4 style={{ fontSize: "0.9rem", color: "var(--text-secondary)", textTransform: "uppercase", marginTop: "1rem" }}>
            Paid Intelligence Packs
          </h4>
          {turnaroundEvidence.packs
            .filter((p) => p.kind === "paid")
            .map((pack) => {
              const isUnlocked = unlockedIds.has(pack.id);
              const arriving = arrivingPacks.find((a) => a.packId === pack.id);
              const isSelected = selectedPackId === pack.id;

              let statusBadge = (
                <button
                  className="btn btn-primary"
                  style={{ fontSize: "0.7rem", padding: "0.2rem 0.5rem" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOrderPack(pack.id);
                  }}
                >
                  Order
                </button>
              );

              if (isUnlocked) {
                statusBadge = <span style={{ fontSize: "0.7rem", color: "var(--color-success)", fontWeight: 600 }}>UNLOCKED</span>;
              } else if (arriving) {
                statusBadge = (
                  <span style={{ fontSize: "0.7rem", color: "var(--color-warning)", fontWeight: 600 }}>
                    ARRIVES P{arriving.arrivesInPeriod}
                  </span>
                );
              }

              return (
                <div
                  key={pack.id}
                  className="card"
                  onClick={() => setSelectedPackId(pack.id)}
                  style={{
                    padding: "0.75rem 1rem",
                    cursor: "pointer",
                    borderColor: isSelected ? "var(--color-primary)" : "var(--border-color)",
                    backgroundColor: isSelected ? "rgba(59, 130, 246, 0.1)" : "var(--bg-card)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "0.9rem" }}>{pack.title}</strong>
                    {statusBadge}
                  </div>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                    {pack.summary.slice(0, 75)}...
                  </p>
                </div>
              );
            })}
        </div>

        {/* Right Column: Pack Detail Inspector */}
        <div className="card">
          {selectedPack && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
                <div>
                  <h3 style={{ fontSize: "1.2rem" }}>
                    {selectedPack.id}: {selectedPack.title}
                  </h3>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
                    {selectedPack.summary}
                  </p>
                </div>
                {selectedPack.kind === "paid" && !unlockedIds.has(selectedPack.id) && (
                  <button className="btn btn-primary" onClick={() => handleOrderPack(selectedPack.id)}>
                    Commission Investigation
                  </button>
                )}
              </div>

              {/* Render Specific Pack Data */}
              {selectedPack.type === "costTrend" && (
                <div>
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Cost Category</th>
                          <th>Previous Month</th>
                          <th>Previous %</th>
                          <th>Current Month</th>
                          <th>Current %</th>
                          <th>Shift (pp)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedPack.data.lines.map((line) => (
                          <tr key={line.key}>
                            <td>{line.label}</td>
                            <td>{fromCents(line.previous).toLocaleString()} CU</td>
                            <td>{line.previousPct.toFixed(1)}%</td>
                            <td>{fromCents(line.current).toLocaleString()} CU</td>
                            <td>{line.currentPct.toFixed(2)}%</td>
                            <td style={{ color: line.shiftPpDisplayed > 0 ? "var(--color-danger)" : "var(--color-success)", fontWeight: 600 }}>
                              {line.shiftPpDisplayed > 0 ? `+${line.shiftPpDisplayed.toFixed(2)}` : line.shiftPpDisplayed.toFixed(2)} pp
                            </td>
                          </tr>
                        ))}
                        <tr style={{ fontWeight: 700, borderTop: "2px solid var(--border-color)" }}>
                          <td>Total Operating Costs</td>
                          <td>{fromCents(selectedPack.data.total.previous).toLocaleString()} CU</td>
                          <td>{selectedPack.data.total.previousPct.toFixed(1)}%</td>
                          <td>{fromCents(selectedPack.data.total.current).toLocaleString()} CU</td>
                          <td>{selectedPack.data.total.currentPct.toFixed(2)}%</td>
                          <td style={{ color: "var(--color-danger)" }}>
                            +{selectedPack.data.total.shiftPpDisplayed.toFixed(2)} pp
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.5rem", fontStyle: "italic" }}>
                    Note: {selectedPack.data.roundingNote}
                  </p>
                </div>
              )}

              {selectedPack.type === "deliveryLogs" && (
                <div>
                  <div className="grid-cards" style={{ marginBottom: "1rem" }}>
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">Total Deliveries</span>
                      <span className="card-value">{selectedPack.data.deliveries}</span>
                    </div>
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">Driver Capacity</span>
                      <span className="card-value">{selectedPack.data.capacity}</span>
                    </div>
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">Overflow Volume</span>
                      <span className="card-value warning">{selectedPack.data.overflow}</span>
                    </div>
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">On-Time Delivery %</span>
                      <span className="card-value">{selectedPack.data.onTimePercentDisplayed}%</span>
                    </div>
                  </div>
                  <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    Delivery Cost Build-Up: Fixed fleet cost ({fromCents(selectedPack.data.fixedFleetCost)} CU) + Overflow spot courier surcharge ({selectedPack.data.overflow} x {fromCents(selectedPack.data.costPerOverflowDelivery)} CU = {(selectedPack.data.overflow * 12.5).toLocaleString()} CU) = Total {fromCents(selectedPack.data.deliveryCost.current).toLocaleString()} CU.
                  </p>
                </div>
              )}

              {selectedPack.type === "complaintLog" && (
                <div>
                  <div className="alert-box alert-warning">
                    <span>⚠️</span>
                    <div>{selectedPack.data.note}</div>
                  </div>
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Complaint Category</th>
                          <th>Count</th>
                          <th>Modelled in Sim?</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedPack.data.categories.map((c) => (
                          <tr key={c.key}>
                            <td>{c.label}</td>
                            <td style={{ fontWeight: 600 }}>{c.count}</td>
                            <td>{c.key === "lateOrFailed" ? "Yes (via driver overflow)" : "No (historical only)"}</td>
                          </tr>
                        ))}
                        <tr style={{ fontWeight: 700, borderTop: "2px solid var(--border-color)" }}>
                          <td>Total Recorded Complaints</td>
                          <td>{selectedPack.data.total}</td>
                          <td>Previous month total: {selectedPack.data.previousTotal}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {selectedPack.type === "competitorInfo" && (
                <div>
                  <div className="grid-cards">
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">Competitor Stores</span>
                      <span className="card-value">{selectedPack.data.stores} stores</span>
                    </div>
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">Staples Price Disparity</span>
                      <span className="card-value positive">~{selectedPack.data.staplesCheaperAboutPct}% cheaper</span>
                    </div>
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">Competitor Staple Index</span>
                      <span className="card-value">{selectedPack.data.stapleIndex}</span>
                    </div>
                  </div>
                  <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: "1rem" }}>
                    The discount rival operates a low-cost, narrow assortment footprint without home delivery. Their aggressive pricing on grocery staples draws away price-sensitive foot traffic.
                  </p>
                </div>
              )}

              {selectedPack.type === "salesMix" && (
                <div>
                  <div className="grid-cards">
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">Staples Revenue Share</span>
                      <span className="card-value">{selectedPack.data.staplesShareOfRevenue * 100}%</span>
                    </div>
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">Nominal Elasticity</span>
                      <span className="card-value">{selectedPack.data.elasticity.estimate}</span>
                    </div>
                    <div className="card" style={{ background: "rgba(0,0,0,0.2)" }}>
                      <span className="stat-label">Confidence Range</span>
                      <span className="card-value">
                        {selectedPack.data.elasticity.low} to {selectedPack.data.elasticity.high}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {selectedPack.type === "staffing" && (
                <div>
                  <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                    Labour cost per order decreased from {selectedPack.data.labourPerOrder.previous.toFixed(2)} CU (previous month: 18,000 / 4,000) to {selectedPack.data.labourPerOrder.current.toFixed(3)} CU (current month: 19,600 / 4,480).
                  </p>
                  <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.5rem" }}>
                    Indicates that store labour efficiency has actually improved slightly despite the higher overall volume; labour was not the primary driver of margin erosion.
                  </p>
                </div>
              )}

              {/* Paid packs findings */}
              {selectedPack.kind === "paid" && (
                <div style={{ marginTop: "1rem" }}>
                  {unlockedIds.has(selectedPack.id) ? (
                    <div className="alert-box alert-success">
                      <span>🔍</span>
                      <div>
                        <strong>Investigation Findings:</strong>
                        {selectedPack.type === "customerSurvey" && (
                          <div style={{ marginTop: "0.4rem" }}>
                            Customer priorities: Reliability: {selectedPack.data.shares.reliability}%, Price: {selectedPack.data.shares.price}%, Product Range: {selectedPack.data.shares.range}%.
                          </div>
                        )}
                        {selectedPack.type === "mysteryShopping" && (
                          <div style={{ marginTop: "0.4rem" }}>{selectedPack.data.finding}</div>
                        )}
                        {selectedPack.type === "priceTest" && (
                          <div style={{ marginTop: "0.4rem" }}>
                            Empirical price elasticity confirmed at {selectedPack.data.elasticity.estimate} (±{selectedPack.data.elasticity.plusMinus}).
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="alert-box alert-info">
                      <span>🔒</span>
                      <div>
                        This intelligence report is currently locked. Commission the analysis for {fromCents((selectedPack.data as { cost: number; leadTimePeriods: number }).cost)} CU to receive findings in {(selectedPack.data as { cost: number; leadTimePeriods: number }).leadTimePeriods} period.
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
