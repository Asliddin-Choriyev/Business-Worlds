/**
 * Small, dependency-free validation helpers.
 *
 * Content files and loaded saves are untrusted input. These helpers check shape
 * and type and report the exact location of a problem ("world.clock.period: ...").
 * Objects are checked for EXACT key sets, so a typo, a missing field or an
 * unexpected extra field (for example a stored "gate" flag) is an error.
 */
import { isPlainObject, type JsonValue } from "./json";

export class ValidationError extends Error {
  readonly path: string;
  constructor(path: string, message: string) {
    super(`${path}: ${message}`);
    this.name = "ValidationError";
    this.path = path;
  }
}

export function expectObject(value: unknown, path: string): Record<string, unknown> {
  if (!isPlainObject(value)) throw new ValidationError(path, "must be an object");
  return value;
}

/** Object whose keys are exactly `keys` (no more, no fewer). */
export function expectExactObject(
  value: unknown,
  path: string,
  keys: readonly string[],
): Record<string, unknown> {
  const obj = expectObject(value, path);
  for (const k of keys) {
    if (!(k in obj)) throw new ValidationError(`${path}.${k}`, "is missing");
  }
  for (const k of Object.keys(obj)) {
    if (!keys.includes(k)) throw new ValidationError(`${path}.${k}`, "is not an allowed field");
  }
  return obj;
}

export function expectArray(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new ValidationError(path, "must be an array");
  return value;
}

export function expectString(value: unknown, path: string, nonEmpty = false): string {
  if (typeof value !== "string") throw new ValidationError(path, "must be a string");
  if (nonEmpty && value.trim() === "") throw new ValidationError(path, "must not be empty");
  return value;
}

export function expectBoolean(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") throw new ValidationError(path, "must be true or false");
  return value;
}

export function expectNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ValidationError(path, "must be a finite number");
  }
  return value;
}

export function expectInteger(
  value: unknown,
  path: string,
  min = Number.MIN_SAFE_INTEGER,
  max = Number.MAX_SAFE_INTEGER,
): number {
  const n = expectNumber(value, path);
  if (!Number.isInteger(n)) throw new ValidationError(path, "must be a whole number");
  if (n < min || n > max) {
    throw new ValidationError(path, `must be between ${min} and ${max}, got ${n}`);
  }
  return n;
}

export function expectOneOf<T extends string>(
  value: unknown,
  path: string,
  allowed: readonly T[],
): T {
  const s = expectString(value, path);
  const found = allowed.find((a) => a === s);
  if (found === undefined) {
    throw new ValidationError(path, `must be one of ${allowed.join(", ")}, got "${s}"`);
  }
  return found;
}

/** Any plain JSON value (no undefined, NaN, functions or class instances). */
export function expectJson(value: unknown, path: string): JsonValue {
  if (value === null) return null;
  switch (typeof value) {
    case "string":
    case "boolean":
      return value;
    case "number":
      return expectNumber(value, path);
    case "object":
      if (Array.isArray(value)) return value.map((v, i) => expectJson(v, `${path}[${i}]`));
      if (isPlainObject(value)) {
        const out: { [key: string]: JsonValue } = {};
        for (const [k, v] of Object.entries(value)) out[k] = expectJson(v, `${path}.${k}`);
        return out;
      }
      throw new ValidationError(path, "must be plain JSON");
    default:
      throw new ValidationError(path, "must be plain JSON");
  }
}

export function expectJsonObject(value: unknown, path: string): { [key: string]: JsonValue } {
  expectObject(value, path);
  const json = expectJson(value, path);
  return json as { [key: string]: JsonValue };
}
