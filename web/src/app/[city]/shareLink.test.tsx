import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import CityPage from "./page";

afterEach(cleanup);
const link = (container: HTMLElement) => container.querySelector<HTMLAnchorElement>('[data-testid="share-card-link"]');

describe("share card link on a city page", () => {
  it("a city with data links to its card and names the file", async () => {
    const { container } = render(await CityPage({ params: Promise.resolve({ city: "mumbai" }) }));
    const a = link(container);
    expect(a?.getAttribute("href")).toBe("/mumbai/opengraph-image");
    expect(a?.getAttribute("download")).toBe("weatherwarden-mumbai.png");
    expect(a?.textContent).toBe("Save share card");
  });

  it("a city with no live data has no link, there is no card to save", async () => {
    const { container } = render(await CityPage({ params: Promise.resolve({ city: "stockholm" }) }));
    expect(link(container)).toBeNull();
  });
});
