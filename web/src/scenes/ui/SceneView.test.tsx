import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import SceneView from "./SceneView";
import { mockSnapshot } from "../state/mock";
import { stubMonsoon } from "../testing/stub";

const cfg = stubMonsoon().config;

describe("SceneView server markup (P5-04, P5-07)", () => {
  const html = (o: Partial<Parameters<typeof SceneView>[0]> = {}) =>
    renderToStaticMarkup(<SceneView slug="singapore" cityName="Singapore" snapshot={mockSnapshot({ state: "rain-heavy", isDay: true })} cfg={cfg} {...o} />);

  it("ships a poster image as the first paint, a hidden canvas, and a caption from the same snapshot", () => {
    const h = html();
    expect(h).toContain('src="/scenes/singapore/poster-day.png"');
    expect(h).toContain('fetchPriority="high"');
    expect(h).toMatch(/<canvas[^>]*aria-hidden="true"/);
    expect(h).toMatch(/<img[^>]*aria-hidden="true"/);
    expect(h).toContain("Singapore: Heavy rain");
    expect(h).toContain("/brand/product/weather-icons/heavy-rain.svg");
    expect(h).toContain('data-live="0"');
  });

  it("uses the night poster when the snapshot says it is night", () => {
    expect(html({ snapshot: mockSnapshot({ isDay: false }) })).toContain("poster-night.png");
  });

  it("labels preview mode and never labels live mode", () => {
    expect(html({ preview: true })).toContain(">preview<");
    expect(html()).not.toContain(">preview<");
  });

  it("the text and icon follow the downgrade rule for impossible weather (never lies)", () => {
    const h = html({ snapshot: mockSnapshot({ code: 73 }) }); // snow where snowLive is false
    expect(h).toContain("Singapore: Overcast");
    expect(h).toContain("weather-icons/overcast.svg");
  });

  it("puts the caption on a solid panel so contrast does not depend on the art", () => {
    const css = fs.readFileSync(path.join(__dirname, "scene.css"), "utf8");
    expect(css).toMatch(/\.ww-scene__caption[^}]*background: color-mix\(in srgb, var\(--ww-charcoal\) 85%, transparent\)/);
  });
});
