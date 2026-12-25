/**
 * The session record (specification v1.25, section 3.2).
 *
 * It holds what the student wrote and decided: decision history with rationales,
 * the diagnosis log, self-assessments and the live draft plan. THE ENGINE NEVER
 * READS THIS RECORD (it knows nothing about diagnoses).
 *
 * PLACEHOLDER STRUCTURES: the inner structure of a plan item, a diagnosis
 * revision and a self-assessment is defined in later increments (plan items in
 * increment 2, diagnosis log and self-assessments in increment 10). Until then
 * these fields hold plain JSON, which is enough to save, load and checksum them.
 * Note for increment 10: a diagnosis revision that answers an event carries the
 * field `forEvent` (section 3.2, section 4.4).
 */
import {
  expectArray,
  expectExactObject,
  expectJson,
  expectJsonObject,
} from "../core/guards";
import type { JsonObject, JsonValue } from "../core/json";

export interface SessionRecord {
  decisionHistory: JsonValue[];
  diagnosisLog: JsonValue[];
  selfAssessments: JsonValue[];
  /** The live draft plan. An empty draft is {} (section 3.3: checkpoints hold none). */
  draft: JsonObject;
}

export function createEmptySessionRecord(): SessionRecord {
  return { decisionHistory: [], diagnosisLog: [], selfAssessments: [], draft: {} };
}

export function parseSessionRecord(value: unknown, path = "session"): SessionRecord {
  const s = expectExactObject(value, path, ["decisionHistory", "diagnosisLog", "selfAssessments", "draft"]);
  const list = (key: string): JsonValue[] =>
    expectArray(s[key], `${path}.${key}`).map((v, i) => expectJson(v, `${path}.${key}[${i}]`));
  return {
    decisionHistory: list("decisionHistory"),
    diagnosisLog: list("diagnosisLog"),
    selfAssessments: list("selfAssessments"),
    draft: expectJsonObject(s["draft"], `${path}.draft`),
  };
}
