// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { WORDMARK } from "./wordmark";

describe("the footer wordmark", () => {
  const svg = fs.readFileSync(path.join(process.cwd(), "..", "brand", "logo", "wordmark-on-dark.svg"), "utf-8");

  it("draws the same two words, letter for letter, as brand/logo/wordmark-on-dark.svg", () => {
    const paths = [...svg.matchAll(/<path transform="translate\(([\d.]+) ([\d.]+)\)" fill="[^"]+" d="([^"]+)"/g)];
    expect(paths).toHaveLength(WORDMARK.parts.length);
    WORDMARK.parts.forEach((part, i) => expect(part.d).toBe(paths[i][3]));
  });

  it("sits where the file puts it: the file's own 10 px inset, the second word after the first", () => {
    const [weather, warden] = WORDMARK.parts;
    expect(weather.transform).toBe("translate(10 150)");
    // Warden starts at 806.4 inside the file's group, which is itself moved 10 px
    expect(warden.transform).toBe("translate(816.4 150)");
    // the viewBox is the letters' box: 128 tall (the tallest letter) and as wide as both words
    expect(WORDMARK.viewBox).toBe("10 22 1497.6 128");
  });
});
