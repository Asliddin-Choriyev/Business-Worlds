import React, { useState } from "react";
import type { WorldRecord } from "../core/world/world";
import {
  DIAGNOSTIC_PROMPTS,
  evaluateLearningSession,
  MODEL_RATIONALE,
} from "../learning";
import type { SessionRecord } from "../session/sessionRecord";

interface LearningNotebookViewProps {
  world: WorldRecord;
  session: SessionRecord;
  onAddDiagnosis: (reason: string, forEventId: number | null) => void;
  onRefreshSession: () => void;
}

export const LearningNotebookView: React.FC<LearningNotebookViewProps> = ({
  world,
  session,
  onAddDiagnosis,
}) => {
  const [activeTab, setActiveTab] = useState<"rubric" | "diagnosis" | "prompts" | "model">("rubric");
  const [newReason, setNewReason] = useState("");
  const [forEventId, setForEventId] = useState<string>("");
  const [expandedHints, setExpandedHints] = useState<Record<string, boolean>>({});

  const report = evaluateLearningSession(world, session);

  const toggleHint = (id: string) => {
    setExpandedHints((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDiagnosisSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReason.trim()) return;
    const eventNum = forEventId.trim() ? parseInt(forEventId) : null;
    onAddDiagnosis(newReason, eventNum);
    setNewReason("");
    setForEventId("");
  };

  const restructureEvents = world.events.filter((e) => e.type === "RESTRUCTURED");

  return (
    <div>
      {/* Sub-navigation tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem" }}>
        <button
          className={`btn ${activeTab === "rubric" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setActiveTab("rubric")}
        >
          📊 Performance Scorecard
        </button>
        <button
          className={`btn ${activeTab === "diagnosis" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setActiveTab("diagnosis")}
        >
          📝 Diagnosis & Revision Log ({session.diagnosisLog.length})
        </button>
        <button
          className={`btn ${activeTab === "prompts" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setActiveTab("prompts")}
        >
          💡 Guided Diagnostic Prompts
        </button>
        <button
          className={`btn ${activeTab === "model" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setActiveTab("model")}
        >
          📖 Benchmark Exemplar
        </button>
      </div>

      {/* Tab 1: Pedagogical Evaluation Scorecard */}
      {activeTab === "rubric" && (
        <div>
          <div className="card" style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span className="stat-label">ASSESSMENT RATING</span>
              <h2 style={{ fontSize: "1.8rem", color: "var(--color-primary)" }}>{report.overallGrade}</h2>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                Composite Analytical & Strategic Score: {report.averageScore} / 4.0
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <span className="stat-label">EVIDENCE CITED</span>
              <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.3rem" }}>
                {report.evidencePacksCited.length > 0 ? (
                  report.evidencePacksCited.map((pack) => (
                    <span key={pack} className="header-badge badge-planning">
                      {pack}
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>None cited yet</span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
            {report.criteriaScores.map((score) => (
              <div key={score.criterionId} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <strong style={{ fontSize: "0.95rem" }}>{score.criterionName}</strong>
                  <span className={`target-badge ${score.level >= 3 ? "met" : "missed"}`}>
                    Level {score.level}: {score.levelLabel}
                  </span>
                </div>
                <div style={{ width: "100%", height: "6px", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: "3px", marginBottom: "0.75rem", overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${(score.level / 4) * 100}%`,
                      height: "100%",
                      backgroundColor: score.level >= 3 ? "var(--color-success)" : score.level === 2 ? "var(--color-warning)" : "var(--color-danger)",
                    }}
                  />
                </div>
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{score.feedback}</p>
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="card">
              <h4 style={{ fontSize: "0.95rem", color: "var(--color-success)", marginBottom: "0.5rem" }}>Key Analytical Strengths</h4>
              {report.keyStrengths.length > 0 ? (
                <ul style={{ paddingLeft: "1.2rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                  {report.keyStrengths.map((str, i) => (
                    <li key={i} style={{ marginBottom: "0.3rem" }}>{str}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Submit reasoned decisions to establish strengths.</p>
              )}
            </div>

            <div className="card">
              <h4 style={{ fontSize: "0.95rem", color: "var(--color-warning)", marginBottom: "0.5rem" }}>Targeted Areas for Improvement</h4>
              {report.areasForImprovement.length > 0 ? (
                <ul style={{ paddingLeft: "1.2rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                  {report.areasForImprovement.map((area, i) => (
                    <li key={i} style={{ marginBottom: "0.3rem" }}>{area}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ fontSize: "0.85rem", color: "var(--color-success)" }}>All dimensions performing at a proficient level!</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Diagnosis & Revision Log */}
      {activeTab === "diagnosis" && (
        <div>
          <div className="card" style={{ marginBottom: "1.5rem" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>Record Strategic Diagnosis / Event Revision</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "1rem" }}>
              Document your underlying hypothesis of company problems. If an emergency restructure occurred, you must record a revision citing the event ID to clear the Revision Gate.
            </p>

            <form onSubmit={handleDiagnosisSubmit}>
              <div className="form-group">
                <label className="form-label">
                  <span>Diagnostic Findings & Hypothesis</span>
                </label>
                <textarea
                  className="form-textarea"
                  placeholder="Record your diagnosis (e.g. Delivery overflow is draining $2,400 monthly in spot couriers. Purchasing unit cost increase is eroding gross margins by 2 pp...)"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                />
              </div>

              {restructureEvents.length > 0 && (
                <div className="form-group">
                  <label className="form-label">
                    <span>Address Restructuring Event (Optional / Clears Revision Gate)</span>
                  </label>
                  <select
                    className="form-input"
                    value={forEventId}
                    onChange={(e) => setForEventId(e.target.value)}
                  >
                    <option value="">-- None (General Diagnosis) --</option>
                    {restructureEvents.map((e) => (
                      <option key={e.id} value={e.id}>
                        Event #{e.id} (Period {e.period} - RESTRUCTURED)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button type="submit" className="btn btn-primary">
                💾 Save Diagnosis Entry
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>Historical Diagnosis Log</h3>
            {session.diagnosisLog.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>No diagnostic entries recorded yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {session.diagnosisLog.map((diag: any, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "0.75rem 1rem",
                      borderRadius: "var(--radius-md)",
                      backgroundColor: "rgba(15, 23, 42, 0.4)",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                      <strong style={{ fontSize: "0.85rem" }}>Entry #{idx + 1} • Period {diag.period || 1}</strong>
                      {diag.forEvent && (
                        <span className="target-badge met">Addresses Event #{diag.forEvent}</span>
                      )}
                    </div>
                    <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>{diag.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Guided Diagnostic Prompts */}
      {activeTab === "prompts" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {DIAGNOSTIC_PROMPTS.map((prompt) => {
            const isExpanded = expandedHints[prompt.id];
            return (
              <div key={prompt.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <span className="stat-label">{prompt.category.toUpperCase()} INQUIRY</span>
                  <button
                    className="btn btn-secondary"
                    style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                    onClick={() => toggleHint(prompt.id)}
                  >
                    {isExpanded ? "Hide Hints" : "Show Hints"}
                  </button>
                </div>
                <h4 style={{ fontSize: "1rem", marginBottom: "0.5rem" }}>{prompt.prompt}</h4>
                {isExpanded && (
                  <div style={{ background: "rgba(0,0,0,0.2)", padding: "0.75rem", borderRadius: "var(--radius-md)", marginTop: "0.5rem" }}>
                    <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--color-primary)", display: "block", marginBottom: "0.25rem" }}>
                      INVESTIGATION CLUES:
                    </span>
                    <ul style={{ paddingLeft: "1.2rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                      {prompt.hints.map((hint, idx) => (
                        <li key={idx}>{hint}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 4: Benchmark Exemplar */}
      {activeTab === "model" && (
        <div className="card">
          <h3 style={{ fontSize: "1.15rem", marginBottom: "0.5rem" }}>{MODEL_RATIONALE.title}</h3>
          <div className="alert-box alert-info" style={{ marginBottom: "1rem" }}>
            <span>ℹ️</span>
            <div>{MODEL_RATIONALE.problemStatement}</div>
          </div>

          <h4 style={{ fontSize: "0.95rem", marginBottom: "0.5rem" }}>Identified Root Drivers:</h4>
          <ul style={{ paddingLeft: "1.2rem", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "1.25rem" }}>
            {MODEL_RATIONALE.keyDrivers.map((driver, idx) => (
              <li key={idx} style={{ marginBottom: "0.4rem" }}>{driver}</li>
            ))}
          </ul>

          <h4 style={{ fontSize: "0.95rem", marginBottom: "0.5rem" }}>Strategic Turnaround Recommendation:</h4>
          <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: "1.25rem" }}>
            {MODEL_RATIONALE.recommendedStrategy}
          </p>

          <div className="alert-box alert-success">
            <span>💡</span>
            <div>
              <strong>Key Pedagogical Takeaway:</strong> {MODEL_RATIONALE.educationalTakeaway}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
