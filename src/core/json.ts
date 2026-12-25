/**
 * JSON value types and canonical JSON text.
 *
 * Canonical JSON writes object keys in sorted order, so the same data always
 * produces exactly the same text. Saves and their checksums rely on this
 * (specification v1.25, section 3.4: "A checksum detects corruption").
 */

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

/** True for a plain object (not null, not an array, not a class instance). */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Canonical JSON text of a value. Throws TypeError for anything that is not
 * plain JSON (undefined, functions, NaN, Infinity, class instances, ...), so a
 * hidden or unserialisable value can never slip into a save silently.
 */
export function canonicalJson(value: unknown, path = "$"): string {
  if (value === null) return "null";
  switch (typeof value) {
    case "string":
      return JSON.stringify(value);
    case "boolean":
      return value ? "true" : "false";
    case "number":
      if (!Number.isFinite(value)) {
        throw new TypeError(`${path}: number must be finite, got ${value}`);
      }
      return JSON.stringify(value);
    case "object": {
      if (Array.isArray(value)) {
        return `[${value.map((v, i) => canonicalJson(v, `${path}[${i}]`)).join(",")}]`;
      }
      if (!isPlainObject(value)) {
        throw new TypeError(`${path}: only plain objects are allowed`);
      }
      const keys = Object.keys(value).sort();
      const parts = keys.map((k) => {
        const v = value[k];
        if (v === undefined) throw new TypeError(`${path}.${k}: undefined is not JSON`);
        return `${JSON.stringify(k)}:${canonicalJson(v, `${path}.${k}`)}`;
      });
      return `{${parts.join(",")}}`;
    }
    default:
      throw new TypeError(`${path}: ${typeof value} is not JSON`);
  }
}
