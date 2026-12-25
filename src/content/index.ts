/**
 * The Turnaround Challenge content, loaded and validated at import time. If the
 * JSON files are inconsistent, importing this module throws immediately with the
 * exact location of the problem, instead of failing later during play.
 */
import evidenceJson from "./turnaround-challenge/evidence.json";
import scenarioJson from "./turnaround-challenge/scenario.json";
import { loadEvidence } from "./evidence";
import { loadScenario } from "./scenario";

export const turnaroundScenario = loadScenario(scenarioJson);
export const turnaroundEvidence = loadEvidence(evidenceJson, turnaroundScenario);

/** The raw JSON, exported so that tests can corrupt copies and check the loaders reject them. */
export const rawScenarioJson: unknown = scenarioJson;
export const rawEvidenceJson: unknown = evidenceJson;
