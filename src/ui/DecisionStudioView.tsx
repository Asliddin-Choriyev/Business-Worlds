import React, { useMemo, useState } from "react";
import { fromCents, toCents, type Cents } from "../core/money";
import type { WorldRecord } from "../core/world/world";
import {
  calculateDemand,
  calculateFinancials,
  calculateInventory,
  calculateOperations,
  type DecisionPlan,
} from "../rules/retail";
import { deriveRestructureGate } from "../session/gates";
import type { SessionRecord } from "../session/sessionRecord";

interface DecisionStudioViewProps {
  world: WorldRecord;
  session: SessionRecord;
  onCommitPlan: (plan: DecisionPlan, rationale: string, citedPacks: string[]) => void;
  onNavigateToNotebook: () => void;
}

export const DecisionStudioView: React.FC<DecisionStudioViewProps> = ({
  world,
  session,
  onCommitPlan,
  onNavigateToNotebook,
}) => {
  // Decision Form State (initialized to sensible operational defaults)
  const [priceCu, setPriceCu] = useState<number>(25.0);
  const [drivers, setDrivers] = useState<number>(world.workforce.drivers);
  const [storeStaff, setStoreStaff] = useState<number>(world.workforce.storeStaff);
  const [marketingCu, setMarketingCu] = useState<number>(3840);
  const [stockOrders, setStockOrders] = useState<number>(world.demand.lastDemand);
  const [fundReleaseCu, setFundReleaseCu] = useState<number>(0);

  // Strategic Rationale & Evidence Citations
  const [rationale, setRationale] = useState<string>("");
  const [citedPacks, setCitedPacks] = useState<string[]>([]);

  // Check Restructure Revision Gate
  const gateStatus = deriveRestructureGate(world, session);

  // Compile active draft plan
  const draftPlan: DecisionPlan = useMemo(
    () => ({
      price: toCents(priceCu),
      drivers,
      storeStaff,
      marketing: toCents(marketingCu),
      stockOrderUnits: stockOrders,
      fundRelease: toCents(fundReleaseCu),
      requestedPacks: [],
    }),
    [priceCu, drivers, storeStaff, marketingCu, stockOrders, fundReleaseCu],
  );

  // Calculate Live Pro-Forma Preview
  const preview = useMemo(() => {
    try {
      const demand = calculateDemand(draftPlan, world);
      const operations = calculateOperations(demand.orders, draftPlan, world);
      const inventory = calculateInventory(demand.orders, draftPlan, world);
      const financials = calculateFinancials(
        world.clock.period,
        draftPlan,
        inventory,
        operations,
        world,
      );
      return { demand, operations, inventory, financials };
    } catch {
      return null;
    }
  }, [draftPlan, world]);

  const toggleCitedPack = (packId: string) => {
    if (citedPacks.includes(packId)) {
      setCitedPacks(citedPacks.filter((p) => p !== packId));
    } else {
      setCitedPacks([...citedPacks, packId]);
    }
  };

  const maxFundReleaseCu = fromCents(world.company.fund);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (gateStatus.isBlocked) {
      alert(gateStatus.message);
      return;
    }
    if (rationale.trim().length === 0) {
      if (!confirm("You have not entered a strategic rationale. We strongly recommend writing your reasoning to build your diagnostic assessment score. Proceed anyway?")) {
        return;
      }
    }
    onCommitPlan(draftPlan, rationale, citedPacks);
  };

  return (
    <div>
      {/* Revision Gate Alert Banner */}
      {gateStatus.isBlocked && (
        <div className="alert-box alert-danger" style={{ marginBottom: "1.5rem" }}>
          <span>🚫</span>
          <div>
            <strong>Revision Gate Active:</strong> {gateStatus.message}
            <div style={{ marginTop: "0.5rem" }}>
              <button className="btn btn-secondary" onClick={onNavigateToNotebook}>
                📝 Open Diagnostic Notebook to Submit Revision
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 420px", gap: "1.5rem" }}>
        {/* Left Column: Decision Levers */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <div className="card">
            <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>1. Pricing Strategy</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", marginBottom: "1rem" }}>
              Baseline: 25.00 CU. Price elasticity is nominal -1.2 (EP5). Competitor staple index is 0.88 (EP4).
            </p>
            <div className="form-group">
              <div className="form-label">
                <span>Average Order Selling Price (CU)</span>
                <span style={{ fontFamily: "var(--font-mono)", color: "var(--color-primary)", fontWeight: 700 }}>
                  {priceCu.toFixed(2)} CU
                </span>
              </div>
              <input
                type="range"
                className="form-range"
                min="18.0"
                max="32.0"
                step="0.1"
                value={priceCu}
                onChange={(e) => setPriceCu(parseFloat(e.target.value))}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                <span>18.00 CU (Discount)</span>
                <span>25.00 CU (Baseline)</span>
                <span>32.00 CU (Premium)</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>2. Operations & Fleet Capacity</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", marginBottom: "1rem" }}>
              Each driver provides 400 delivery capacity. Fixed fleet cost: 1,600 CU. Labour: 1,400 CU. Overflow spot couriers cost 12.50 CU per delivery.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div className="form-group">
                <div className="form-label">
                  <span>Delivery Drivers</span>
                  <span style={{ fontFamily: "var(--font-mono)", color: "#38bdf8", fontWeight: 700 }}>
                    {drivers} drivers ({drivers * 400} cap)
                  </span>
                </div>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="15"
                  value={drivers}
                  onChange={(e) => setDrivers(parseInt(e.target.value) || 1)}
                />
              </div>

              <div className="form-group">
                <div className="form-label">
                  <span>Store Staff</span>
                  <span style={{ fontFamily: "var(--font-mono)", color: "#38bdf8", fontWeight: 700 }}>
                    {storeStaff} staff
                  </span>
                </div>
                <input
                  type="number"
                  className="form-input"
                  min="2"
                  max="25"
                  value={storeStaff}
                  onChange={(e) => setStoreStaff(parseInt(e.target.value) || 1)}
                />
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>3. Marketing & Inventory Procurement</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div className="form-group">
                <div className="form-label">
                  <span>Marketing Spend (CU)</span>
                  <span style={{ fontFamily: "var(--font-mono)" }}>{marketingCu.toLocaleString()} CU</span>
                </div>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="15000"
                  step="10"
                  value={marketingCu}
                  onChange={(e) => setMarketingCu(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="form-group">
                <div className="form-label">
                  <span>Replenishment Order (Units)</span>
                  <span style={{ fontFamily: "var(--font-mono)" }}>{stockOrders.toLocaleString()} units</span>
                </div>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="10000"
                  step="10"
                  value={stockOrders}
                  onChange={(e) => setStockOrders(parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>4. Capital & Liquidity Drawdown</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", marginBottom: "0.75rem" }}>
              Release capital from restricted Investment Fund to operating cash. Subject to a non-refundable 10% restructuring liquidation fee (T36).
            </p>
            <div className="form-group">
              <div className="form-label">
                <span>Fund Drawdown Amount (CU)</span>
                <span style={{ fontFamily: "var(--font-mono)", color: "var(--color-warning)" }}>
                  Available: {maxFundReleaseCu.toLocaleString()} CU
                </span>
              </div>
              <input
                type="number"
                className="form-input"
                min="0"
                max={maxFundReleaseCu}
                step="500"
                value={fundReleaseCu}
                onChange={(e) => setFundReleaseCu(parseFloat(e.target.value) || 0)}
              />
              {fundReleaseCu > 0 && (
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.3rem" }}>
                  10% Restructuring Fee: {(fundReleaseCu * 0.1).toFixed(2)} CU • Net Cash Added: {(fundReleaseCu * 0.9).toFixed(2)} CU
                </div>
              )}
            </div>
          </div>

          {/* Strategic Rationale & Evidence Citing */}
          <div className="card">
            <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>5. Strategic Justification & Rationale</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.8rem", marginBottom: "0.75rem" }}>
              Explain your analytical diagnosis and justify why these decision values solve GreenBasket's challenges.
            </p>

            <div className="form-group">
              <textarea
                className="form-textarea"
                placeholder="e.g. Analysis of Evidence Pack 1 and 2 shows overflow deliveries created $2,400 in spot courier fees. Hiring a 5th driver expands capacity to 2,000 deliveries, eliminating overflow and raising OTD to 100%..."
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
              />
            </div>

            <div style={{ marginTop: "0.5rem" }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Cite Evidence Packs Consulted:
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.4rem" }}>
                {["EP1 (Cost Trend)", "EP2 (Delivery Logs)", "EP3 (Complaints)", "EP4 (Competitor)", "EP5 (Sales Mix)", "EP6 (Staffing)", "PAID-SURVEY", "PAID-PRICE"].map((name) => {
                  const id = name.split(" ")[0]!;
                  const isChecked = citedPacks.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`btn ${isChecked ? "btn-primary" : "btn-secondary"}`}
                      style={{ fontSize: "0.75rem", padding: "0.25rem 0.5rem" }}
                      onClick={() => toggleCitedPack(id)}
                    >
                      {isChecked ? "✓ " : "+ "}
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-success"
            disabled={gateStatus.isBlocked}
            style={{ fontSize: "1.05rem", padding: "0.85rem", width: "100%", justifyContent: "center" }}
          >
            🚀 Commit Decisions & Advance to Period {world.clock.period + 1}
          </button>
        </form>

        {/* Right Column: Live Pro-Forma Financial Preview */}
        <div>
          <div className="card" style={{ position: "sticky", top: "4.5rem", border: "1px solid var(--border-light)" }}>
            <div className="card-title">
              <span>Pro-Forma Impact Preview</span>
              <span style={{ fontSize: "0.75rem", color: "var(--color-primary)", fontWeight: 600 }}>LIVE PROJECTION</span>
            </div>

            {preview ? (
              <div>
                <div style={{ paddingBottom: "1rem", borderBottom: "1px solid var(--border-color)", marginBottom: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                    <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Projected Orders</span>
                    <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>{preview.demand.orders.toLocaleString()}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                    <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Deliveries Requested</span>
                    <span style={{ fontFamily: "var(--font-mono)" }}>{preview.operations.deliveries} (Cap: {preview.operations.capacity})</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Projected Overflow</span>
                    <span style={{ fontFamily: "var(--font-mono)", color: preview.operations.overflow > 0 ? "var(--color-warning)" : "var(--color-success)" }}>
                      {preview.operations.overflow} units
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Projected Revenue</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, color: "#60a5fa" }}>
                    {fromCents(preview.financials.periodResult.revenue).toLocaleString()} CU
                  </span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Projected Total Costs</span>
                  <span style={{ fontFamily: "var(--font-mono)" }}>
                    {fromCents(preview.financials.periodResult.totalCosts).toLocaleString()} CU
                  </span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.8rem", paddingTop: "0.4rem", borderTop: "1px dashed var(--border-color)" }}>
                  <span style={{ fontWeight: 600 }}>Projected Net Profit</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: preview.financials.periodResult.profit >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
                    {fromCents(preview.financials.periodResult.profit).toLocaleString()} CU
                  </span>
                </div>

                <div className="card" style={{ background: "rgba(0,0,0,0.3)", padding: "0.75rem", marginBottom: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Operating Margin</span>
                    <span style={{ fontWeight: 700, fontFamily: "var(--font-mono)", color: ((preview.financials.periodResult.profit / preview.financials.periodResult.revenue) * 100) >= 10.5 ? "var(--color-success)" : "inherit" }}>
                      {((preview.financials.periodResult.profit / preview.financials.periodResult.revenue) * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>On-Time Delivery</span>
                    <span style={{ fontWeight: 700, fontFamily: "var(--font-mono)", color: preview.operations.onTimePercent >= 95 ? "var(--color-success)" : "var(--color-warning)" }}>
                      {preview.operations.onTimePercent.toFixed(2)}%
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Projected CSAT</span>
                    <span style={{ fontWeight: 700, fontFamily: "var(--font-mono)", color: preview.operations.newCsat >= 75 ? "var(--color-success)" : "inherit" }}>
                      {preview.operations.newCsat.toFixed(1)} / 100
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Projected Ending Cash</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: preview.financials.newCash >= 500000 ? "var(--color-success)" : "var(--color-danger)" }}>
                    {fromCents(preview.financials.newCash).toLocaleString()} CU
                  </span>
                </div>
              </div>
            ) : (
              <div style={{ color: "var(--color-danger)", fontSize: "0.85rem" }}>
                Invalid parameters: Check decision values.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
