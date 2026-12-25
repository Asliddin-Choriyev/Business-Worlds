import React, { useState } from "react";
import { turnaroundScenario } from "../content/index";
import { commitDecisions, stepPeriod } from "../core/engine/index";
import { createInitialWorld, type WorldRecord } from "../core/world/world";
import type { DecisionPlan } from "../rules/retail";
import { commitSessionPlan, deliverArrivedPaidPacks } from "../session/gates";
import { createEmptySessionRecord, type SessionRecord } from "../session/sessionRecord";
import { DashboardView } from "./DashboardView";
import { DecisionStudioView } from "./DecisionStudioView";
import { EvidenceLockerView } from "./EvidenceLockerView";
import { FinancialsView } from "./FinancialsView";
import { Header } from "./Header";
import { LearningNotebookView } from "./LearningNotebookView";
import { OperationsView } from "./OperationsView";
import { SaveLoadModal } from "./SaveLoadModal";
import "./styles.css";

export const App: React.FC = () => {
  const [world, setWorld] = useState<WorldRecord>(() =>
    createInitialWorld(turnaroundScenario, { seed: 42 }),
  );
  const [session, setSession] = useState<SessionRecord>(() => createEmptySessionRecord());
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "warning" } | null>(null);

  const refreshWorld = () => {
    setWorld({ ...world });
  };

  const handleCommitPlan = (plan: DecisionPlan, rationaleText: string, citedPacks: string[]) => {
    try {
      // 1. Commit decisions via session controller (checks Revision Gate & updates clock)
      commitSessionPlan(world, session, plan, rationaleText, citedPacks);

      // 3. Step period forward
      const result = stepPeriod(world, plan);

      // 4. Deliver any newly arrived paid packs in the new period
      const newlyArrived = deliverArrivedPaidPacks(world);

      setNotification({
        message: `Period ${result.period} completed! Net Profit: ${(result.financials.periodResult.profit / 100).toLocaleString()} CU • Margin: ${((result.financials.periodResult.profit / result.financials.periodResult.revenue) * 100).toFixed(2)}%`,
        type: result.financials.periodResult.profit >= 0 ? "success" : "warning",
      });

      // Auto-navigate to dashboard to see results
      setActiveTab("dashboard");
      setWorld({ ...world });
      setSession({ ...session });
    } catch (err) {
      if (err instanceof Error) {
        alert(`Error executing plan: ${err.message}`);
      }
    }
  };

  const handleAddDiagnosis = (reason: string, forEventId: number | null) => {
    session.diagnosisLog.push({
      period: world.clock.period,
      forEvent: forEventId,
      reason,
      timestamp: new Date().toISOString(),
    });
    setSession({ ...session });
    setNotification({ message: "Diagnostic hypothesis recorded.", type: "success" });
  };

  const handleResetGame = () => {
    if (confirm("Reset scenario back to Period 1 starting state? All unsaved history will be lost.")) {
      setWorld(createInitialWorld(turnaroundScenario, { seed: 42 }));
      setSession(createEmptySessionRecord());
      setActiveTab("dashboard");
      setNotification({ message: "Simulation reset to starting state.", type: "success" });
    }
  };

  const handleRestoreSnapshot = (restoredWorld: WorldRecord, restoredSession: SessionRecord) => {
    setWorld(restoredWorld);
    setSession(restoredSession);
    setActiveTab("dashboard");
    setNotification({ message: "Game state successfully restored from snapshot.", type: "success" });
  };

  return (
    <div className="app-container">
      <Header
        world={world}
        onOpenSaveModal={() => setIsSaveModalOpen(true)}
        onResetGame={handleResetGame}
      />

      <nav className="nav-tabs">
        <button
          className={`tab-btn ${activeTab === "dashboard" ? "active" : ""}`}
          onClick={() => setActiveTab("dashboard")}
        >
          📊 Executive Dashboard
        </button>
        <button
          className={`tab-btn ${activeTab === "decisions" ? "active" : ""}`}
          onClick={() => setActiveTab("decisions")}
        >
          ✏️ Decision Studio
        </button>
        <button
          className={`tab-btn ${activeTab === "financials" ? "active" : ""}`}
          onClick={() => setActiveTab("financials")}
        >
          📈 Financials & P&L
        </button>
        <button
          className={`tab-btn ${activeTab === "operations" ? "active" : ""}`}
          onClick={() => setActiveTab("operations")}
        >
          🚚 Operations & Logistics
        </button>
        <button
          className={`tab-btn ${activeTab === "evidence" ? "active" : ""}`}
          onClick={() => setActiveTab("evidence")}
        >
          🔍 Evidence Locker
        </button>
        <button
          className={`tab-btn ${activeTab === "learning" ? "active" : ""}`}
          onClick={() => setActiveTab("learning")}
        >
          🧠 Diagnostic Notebook & Rubric
        </button>
      </nav>

      {notification && (
        <div style={{ maxWidth: "1400px", margin: "1rem auto 0 auto", padding: "0 1.5rem" }}>
          <div className={`alert-box alert-${notification.type}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", fontSize: "0.9rem" }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <main className="main-content">
        {activeTab === "dashboard" && (
          <DashboardView
            world={world}
            onNavigateToDecisions={() => setActiveTab("decisions")}
          />
        )}
        {activeTab === "decisions" && (
          <DecisionStudioView
            world={world}
            session={session}
            onCommitPlan={handleCommitPlan}
            onNavigateToNotebook={() => setActiveTab("learning")}
          />
        )}
        {activeTab === "financials" && <FinancialsView world={world} />}
        {activeTab === "operations" && <OperationsView world={world} />}
        {activeTab === "evidence" && (
          <EvidenceLockerView world={world} onRefreshWorld={refreshWorld} />
        )}
        {activeTab === "learning" && (
          <LearningNotebookView
            world={world}
            session={session}
            onAddDiagnosis={handleAddDiagnosis}
            onRefreshSession={() => setSession({ ...session })}
          />
        )}
      </main>

      <SaveLoadModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        world={world}
        session={session}
        onRestore={handleRestoreSnapshot}
      />
    </div>
  );
};
