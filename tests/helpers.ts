/** Small helpers shared by the tests. They are not part of the product. */

/** A deep copy of plain JSON data. */
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Return a deep copy of `root` with the value at `path` replaced. Fails if the path does not exist. */
export function withValue<T>(root: T, path: readonly (string | number)[], newValue: unknown): T {
  const copy = clone(root);
  let node: unknown = copy;
  for (const step of path.slice(0, -1)) {
    node = (node as Record<string | number, unknown>)[step];
    if (node === undefined || node === null) throw new Error(`test helper: path ${path.join(".")} does not exist`);
  }
  const last = path[path.length - 1] as string | number;
  const holder = node as Record<string | number, unknown>;
  if (!(last in holder)) throw new Error(`test helper: path ${path.join(".")} does not exist`);
  holder[last] = newValue;
  return copy;
}

/** Return a deep copy of `root` with the key at `path` deleted. */
export function withoutKey<T>(root: T, path: readonly (string | number)[]): T {
  const copy = clone(root);
  let node: unknown = copy;
  for (const step of path.slice(0, -1)) node = (node as Record<string | number, unknown>)[step];
  const last = path[path.length - 1] as string | number;
  delete (node as Record<string | number, unknown>)[last];
  return copy;
}

/** Every object key name used anywhere inside a value (recursively, including inside arrays). */
export function allKeyNames(value: unknown, found: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) {
    for (const v of value) allKeyNames(v, found);
  } else if (typeof value === "object" && value !== null) {
    for (const [k, v] of Object.entries(value)) {
      found.add(k);
      allKeyNames(v, found);
    }
  }
  return found;
}

/** Replace the first occurrence of `from` in `text`; fails loudly if it is not there. */
export function replaceOnce(text: string, from: string, to: string): string {
  const i = text.indexOf(from);
  if (i < 0) throw new Error(`test helper: "${from}" not found in the text`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}
