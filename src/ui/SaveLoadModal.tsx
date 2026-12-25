import React, { useState } from "react";
import {
  deserializeSnapshot,
  serializeSnapshot,
  SnapshotError,
} from "../persistence/snapshot";
import type { WorldRecord } from "../core/world/world";
import type { SessionRecord } from "../session/sessionRecord";

interface SaveLoadModalProps {
  isOpen: boolean;
  onClose: () => void;
  world: WorldRecord;
  session: SessionRecord;
  onRestore: (world: WorldRecord, session: SessionRecord) => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  isOpen,
  onClose,
  world,
  session,
  onRestore,
}) => {
  const [importText, setImportText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentSnapshotText = serializeSnapshot(world, session);

  const handleExportDownload = () => {
    const blob = new Blob([currentSnapshotText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `business-worlds-period-${world.clock.period}-${world.runState}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSuccessMsg("Snapshot file downloaded successfully!");
  };

  const handleCopyClipboard = () => {
    navigator.clipboard.writeText(currentSnapshotText);
    setSuccessMsg("Snapshot JSON copied to clipboard!");
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const restored = deserializeSnapshot(importText);
      onRestore(restored.world, restored.session);
      setSuccessMsg("Snapshot verified and restored successfully!");
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err) {
      if (err instanceof SnapshotError) {
        setErrorMsg(`[${err.code}] ${err.message}`);
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to parse save snapshot.");
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">💾 Save / Load Simulation State</h3>
          <button className="btn btn-secondary" onClick={onClose} style={{ padding: "0.2rem 0.6rem" }}>
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="alert-box alert-danger">
            <span>❌</span>
            <div>{errorMsg}</div>
          </div>
        )}

        {successMsg && (
          <div className="alert-box alert-success">
            <span>✓</span>
            <div>{successMsg}</div>
          </div>
        )}

        <div style={{ marginBottom: "1.5rem" }}>
          <h4 style={{ fontSize: "0.95rem", marginBottom: "0.4rem" }}>Export Current State</h4>
          <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
            Generates canonical JSON with cryptographic SHA-256 checksum. Detects file tampering or data corruption.
          </p>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button className="btn btn-primary" onClick={handleExportDownload}>
              📥 Download Save File
            </button>
            <button className="btn btn-secondary" onClick={handleCopyClipboard}>
              📋 Copy JSON
            </button>
          </div>
        </div>

        <hr style={{ borderColor: "var(--border-color)", margin: "1.25rem 0" }} />

        <div>
          <h4 style={{ fontSize: "0.95rem", marginBottom: "0.4rem" }}>Import Saved State</h4>
          <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginBottom: "0.75rem" }}>
            Paste raw save JSON to restore simulation history, decision logs, and world state.
          </p>
          <form onSubmit={handleImportSubmit}>
            <textarea
              className="form-textarea"
              style={{ minHeight: "120px", fontSize: "0.75rem", fontFamily: "var(--font-mono)" }}
              placeholder='Paste {"format":"business-worlds-save", ...} here'
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.75rem", gap: "0.5rem" }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-success" disabled={!importText.trim()}>
                Verify & Load State
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
