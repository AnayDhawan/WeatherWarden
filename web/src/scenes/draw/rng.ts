// The slice of Python's random.Random the drawing programs use, on the engine PRNG (mulberry32).
// Python's generator cannot be reproduced here, so a port draws the same picture but not the same bytes.
import { mulberry32 } from "../engine/prng.ts";

export class Rng {
  private readonly next: () => number;

  constructor(seed: number) {
    this.next = mulberry32(seed);
  }

  /** 0 <= x < 1 */
  random(): number {
    return this.next();
  }

  /** a <= n <= b, both ends included (Python randint). */
  randint(a: number, b: number): number {
    return a + Math.floor(this.next() * (b - a + 1));
  }

  uniform(a: number, b: number): number {
    return a + (b - a) * this.next();
  }

  choice<T>(seq: readonly T[]): T {
    return seq[Math.floor(this.next() * seq.length)];
  }
}
