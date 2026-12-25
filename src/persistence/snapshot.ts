/**
 * Snapshot serialization (specification v1.25, sections 3.2 to 3.4; test T04).
 *
 * A snapshot is the world record and the session record saved TOGETHER as one
 * text, with a checksum. The same text is the export file: export and import are
 * serialize and deserialize.
 *
 * Saving writes canonical JSON (sorted keys), so the same data always gives
 * byte-identical text. Loading checks, in this order:
 *   1. the text is JSON of the right outer shape            (MALFORMED)
 *   2. the format name and version are supported            (UNSUPPORTED_FORMAT)
 *   3. the checksum matches the content                     (CHECKSUM_MISMATCH)
 *   4. both records are valid and consistent                (INVALID_RECORD)
 *
 * Increment 8 adds the rest of the persistence design (head pointer and atomic
 * commit, checkpoints, branches, rules-version handling, storage limits). The
 * checksum detects corruption and accidental edits; it is not a security
 * feature (section 3.4: students can edit their own saves).
 */
import { ValidationError } from "../core/guards";
import { canonicalJson, isPlainObject } from "../core/json";
import { sha256Hex } from "../core/sha256";
import { parseWorldRecord } from "../core/world/validate";
import type { WorldRecord } from "../core/world/world";
import { parseSessionRecord, type SessionRecord } from "../session/sessionRecord";

export const SNAPSHOT_FORMAT = "business-worlds-save";
export const SNAPSHOT_FORMAT_VERSION = 1;

export type SnapshotErrorCode =
  | "MALFORMED"
  | "UNSUPPORTED_FORMAT"
  | "CHECKSUM_MISMATCH"
  | "INVALID_RECORD";

export class SnapshotError extends Error {
  readonly code: SnapshotErrorCode;
  constructor(code: SnapshotErrorCode, message: string) {
    super(`${code}: ${message}`);
    this.name = "SnapshotError";
    this.code = code;
  }
}

function checksumOf(formatVersion: number, world: unknown, session: unknown): string {
  return sha256Hex(canonicalJson({ formatVersion, world, session }));
}

/** The checksum a save of these two records carries. */
export function snapshotChecksum(world: WorldRecord, session: SessionRecord): string {
  return checksumOf(SNAPSHOT_FORMAT_VERSION, world, session);
}

/** Save both records as one text. Refuses to save an invalid record. */
export function serializeSnapshot(world: WorldRecord, session: SessionRecord): string {
  try {
    parseWorldRecord(world);
    parseSessionRecord(session);
  } catch (error) {
    if (error instanceof ValidationError) {
      throw new SnapshotError("INVALID_RECORD", `refusing to save an invalid record: ${error.message}`);
    }
    throw error;
  }
  return canonicalJson({
    format: SNAPSHOT_FORMAT,
    formatVersion: SNAPSHOT_FORMAT_VERSION,
    checksum: snapshotChecksum(world, session),
    world,
    session,
  });
}

/** Load a saved text. Throws SnapshotError with a code if anything is wrong. */
export function deserializeSnapshot(text: string): { world: WorldRecord; session: SessionRecord } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new SnapshotError("MALFORMED", "the text is not valid JSON (the file may be damaged or cut off)");
  }
  if (!isPlainObject(parsed)) throw new SnapshotError("MALFORMED", "the save must be a JSON object");
  const keys = ["format", "formatVersion", "checksum", "world", "session"];
  for (const k of keys) {
    if (!(k in parsed)) throw new SnapshotError("MALFORMED", `the field "${k}" is missing`);
  }
  for (const k of Object.keys(parsed)) {
    if (!keys.includes(k)) throw new SnapshotError("MALFORMED", `the field "${k}" is not allowed`);
  }
  if (parsed["format"] !== SNAPSHOT_FORMAT) {
    throw new SnapshotError("UNSUPPORTED_FORMAT", "this is not a Business Worlds save");
  }
  if (parsed["formatVersion"] !== SNAPSHOT_FORMAT_VERSION) {
    throw new SnapshotError("UNSUPPORTED_FORMAT", `save format version ${String(parsed["formatVersion"])} is not supported`);
  }
  if (typeof parsed["checksum"] !== "string") {
    throw new SnapshotError("MALFORMED", "the checksum must be text");
  }
  const expected = checksumOf(SNAPSHOT_FORMAT_VERSION, parsed["world"], parsed["session"]);
  if (parsed["checksum"] !== expected) {
    throw new SnapshotError("CHECKSUM_MISMATCH", "the content does not match its checksum (the save was changed or damaged)");
  }
  try {
    return { world: parseWorldRecord(parsed["world"]), session: parseSessionRecord(parsed["session"]) };
  } catch (error) {
    if (error instanceof ValidationError) throw new SnapshotError("INVALID_RECORD", error.message);
    throw error;
  }
}
