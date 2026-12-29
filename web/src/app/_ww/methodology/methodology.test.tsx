/** /methodology: every topic has a written section and a method card; the method ids are the ones the code writes. */
import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import MethodologyPage from "@/app/methodology/page";
import { LIMITS, REPO_FILE_URL, SECTIONS } from "./sections";

describe("/methodology", () => {
  it("has the six topics in order, each an anchored section with its written body and no placeholder", () => {
    const { container } = render(<MethodologyPage />);
    const ids = [...container.querySelectorAll(".ww-method__section")].map((s) => s.id);
    expect(ids).toEqual(["temperature", "air-quality", "heat", "verdict", "accuracy", LIMITS.id]);
    for (const s of container.querySelectorAll(".ww-method__section")) {
      expect(s.textContent).not.toContain("Placeholder");
      expect(s.querySelector(`a[href="#${s.id}"]`)).not.toBeNull();
    }
    for (const s of SECTIONS) {
      const section = container.querySelector(`#${s.id}`)!;
      expect(s.body.length).toBeGreaterThanOrEqual(2);
      for (const paragraph of s.body) expect(section.textContent).toContain(paragraph);
    }
    expect(screen.getByTestId("method-lede")).toHaveTextContent("what each method can and cannot tell you");
    expect(screen.getByTestId("limits-list").querySelectorAll("li")).toHaveLength(LIMITS.items.length);
    expect(container.querySelector('[data-copy-slot]')).toBeNull();
  });

  it("states the sourced figures exactly: 60 minute limit, 3 degree spread, Singapore bands, 200 paired hours", () => {
    render(<MethodologyPage />);
    const text = document.body.textContent ?? "";
    expect(text).toContain("older than 60 minutes is not used");
    expect(text).toContain("more than 3 degrees C");
    expect(text).toContain("below 31 degrees C is low, 31 up to 33 is moderate and 33 and above is high");
    expect(text).toContain("at least 200 paired hours");
  });

  it("gives every topic but the limits a method card with an id and an honest state", () => {
    render(<MethodologyPage />);
    for (const s of SECTIONS) {
      const card = screen.getByTestId(`methods-${s.id}`);
      expect(card.querySelectorAll("li")).toHaveLength(s.methods.length);
      expect(card.querySelectorAll("[data-testid=state-badge]")).toHaveLength(s.methods.length);
    }
  });

  it("links each method note to its file on GitHub, and the file exists in the repo (#12)", () => {
    const { container } = render(<MethodologyPage />);
    const withNote = SECTIONS.flatMap((s) => s.methods).filter((m) => m.note);
    expect(withNote.length).toBeGreaterThan(0);
    for (const m of withNote) {
      expect(container.querySelector(`a[href="${REPO_FILE_URL}${m.note}"]`), m.id).not.toBeNull();
      expect(fs.existsSync(path.join(process.cwd(), "..", ...m.note!.split("/"))), m.note).toBe(true);
    }
    expect(container.textContent).not.toContain("not on the site yet");
  });

  it("names temperature methods exactly as the fusion code writes them", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src", "lib", "data", "fusion", "temp-now.ts"), "utf8");
    expect(src).toContain('"obs-median/1"');
    expect(src).toContain('"obs-single/1"');
    expect(src).toMatch(/model-fill\//);
  });

  it("links the table of contents to every section", () => {
    const { container } = render(<MethodologyPage />);
    const hrefs = [...container.querySelectorAll(".ww-toc__wide a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([...SECTIONS.map((s) => `#${s.id}`), `#${LIMITS.id}`]);
  });
});
