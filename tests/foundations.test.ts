import { describe, expect, it } from "vitest";
import { canonicalJson } from "../src/core/json";
import { sha256Hex } from "../src/core/sha256";

/**
 * SUPPORTING tests (not named in the specification's test list): the save
 * checksum (T04) depends on these two building blocks, so they are tested directly.
 * The SHA-256 values are published vectors (FIPS 180-4 examples) and values
 * cross-checked against Node's built-in crypto when this code was written.
 */

describe("SUPPORTING sha256Hex", () => {
  it.each([
    ["", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"],
    ["abc", "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"],
    [
      "abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq",
      "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
    ],
    [
      "The quick brown fox jumps over the lazy dog",
      "d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592",
    ],
    ["é€😀", "df9226927fd572c1ee66eec85de1bb139497614899f36e4e90474cb71f6ef9d0"],
  ])("sha256(%j) is the published/reference value", (text, expected) => {
    expect(sha256Hex(text)).toBe(expected);
  });

  it("matches the published value for one million letters 'a'", () => {
    expect(sha256Hex("a".repeat(1_000_000))).toBe(
      "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0",
    );
  });

  it("is 64 lowercase hex characters and changes when one character changes", () => {
    const a = sha256Hex("business worlds");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(sha256Hex("business worldz")).not.toBe(a);
  });
});

describe("SUPPORTING canonicalJson", () => {
  it("writes keys in sorted order, so key insertion order does not matter", () => {
    expect(canonicalJson({ b: 1, a: { d: 4, c: 3 } })).toBe('{"a":{"c":3,"d":4},"b":1}');
    expect(canonicalJson({ a: 1, b: 2 })).toBe(canonicalJson({ b: 2, a: 1 }));
  });

  it("keeps array order and handles all JSON value types", () => {
    expect(canonicalJson([3, 1, 2])).toBe("[3,1,2]");
    expect(canonicalJson({ s: 'quote"s', n: -1.5, t: true, f: false, z: null })).toBe(
      '{"f":false,"n":-1.5,"s":"quote\\"s","t":true,"z":null}',
    );
  });

  it("rejects values that are not plain JSON, so nothing hidden can enter a save", () => {
    expect(() => canonicalJson({ a: undefined })).toThrow(TypeError);
    expect(() => canonicalJson({ a: Number.NaN })).toThrow(TypeError);
    expect(() => canonicalJson({ a: Number.POSITIVE_INFINITY })).toThrow(TypeError);
    expect(() => canonicalJson({ a: () => 1 })).toThrow(TypeError);
    expect(() => canonicalJson({ a: new Date(0) })).toThrow(TypeError);
    expect(() => canonicalJson({ a: 10n })).toThrow(TypeError);
  });
});
