/**
 * Seeded, deterministic random number generator.
 *
 * Specification v1.25: "Same seed -> same sequence" (T02). Section 3.2 says the
 * world record stores the RNG state, so the whole state of this generator is a
 * single unsigned 32-bit integer that can be read and restored.
 *
 * Algorithm: mulberry32 (a small public-domain generator by Tommy Ettinger).
 * IMPLEMENTATION CHOICE: v1.25 does not name an algorithm. It is not suitable
 * for cryptography, which this project does not need.
 *
 * Note: the scripted events of the MVP are deterministic and the calibration
 * records "no RNG consumed" where that is true, so this generator may rarely be
 * used. It exists so that any future random element is reproducible.
 */

const UINT32_MAX = 0xffffffff;

function assertUint32(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0 || value > UINT32_MAX) {
    throw new RangeError(
      `${label} must be an integer from 0 to ${UINT32_MAX}, got ${value}`,
    );
  }
}

export class Rng {
  /** Internal state held as a signed 32-bit integer; exposed as unsigned. */
  private s: number;

  /** @param seed an integer from 0 to 4294967295 (no silent wrapping). */
  constructor(seed: number) {
    assertUint32(seed, "seed");
    this.s = seed | 0;
  }

  /** Recreate a generator that continues exactly where a saved one stopped. */
  static fromState(state: number): Rng {
    assertUint32(state, "state");
    return new Rng(state);
  }

  /** The complete generator state (an unsigned 32-bit integer). */
  getState(): number {
    return this.s >>> 0;
  }

  /** Next value in the sequence, from 0 (inclusive) to 1 (exclusive). */
  next(): number {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
