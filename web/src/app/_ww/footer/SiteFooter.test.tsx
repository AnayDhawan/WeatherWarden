import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FOOTER_GROUPS } from "@/lib/routes";
import { ABOUT, AUTHOR, FOOTER_DISCLAIMER, FOOTER_SAFETY, REPO_URL, TAGLINE } from "@/lib/ww/site";
import SiteFooter from "./SiteFooter";

// the call to action is for the home page only, so the page the footer is on decides whether it shows
const nav = vi.hoisted(() => ({ path: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));

const renderFooter = (path = "/") => {
  nav.path = path;
  return render(<SiteFooter />);
};

describe("SiteFooter", () => {
  it("is always the night palette and keeps its test ids", () => {
    renderFooter();
    const footer = screen.getByTestId("ww-footer");
    expect(footer.tagName).toBe("FOOTER");
    expect(footer).toHaveAttribute("data-theme", "night");
    expect(screen.getByTestId("footer-tagline")).toHaveTextContent(TAGLINE);
    expect(screen.getByTestId("footer-about")).toHaveTextContent(ABOUT);
    expect(screen.getByTestId("footer-themebox")).toBeInTheDocument();
  });

  it("on the home page opens with the two-tone headline and two pills: the API docs (white) and the source on GitHub", () => {
    renderFooter("/");
    const cta = screen.getByTestId("footer-cta");
    const headline = within(cta).getByRole("heading", { level: 2 });
    expect(headline).toHaveTextContent("Weather you can check. Every number, with its source.");
    // the second clause is its own element, so it can be dimmed
    expect(headline.querySelector("span")).toHaveTextContent("Every number, with its source.");
    const api = screen.getByTestId("footer-api");
    expect(api).toHaveTextContent("Read the API docs");
    expect(api).toHaveAttribute("href", "/docs/api");
    expect(api.className).toContain("ww-footer__pill--primary");
    const source = screen.getByTestId("footer-source");
    expect(source).toHaveTextContent("View the source");
    expect(source).toHaveAttribute("href", REPO_URL);
    expect(source).toHaveAttribute("rel", "noopener noreferrer");
    // no Mac app exists, so no download button anywhere in the footer
    expect(screen.queryByTestId("footer-download")).toBeNull();
    expect(screen.getByTestId("ww-footer").textContent).not.toMatch(/Download|Mac app|for Mac/);
  });

  it("treats /index, the name Vercel gives the home page while it builds it, as the home page", () => {
    renderFooter("/index");
    expect(screen.getByTestId("footer-cta")).toBeInTheDocument();
    expect(screen.getByTestId("footer-source")).toBeInTheDocument();
  });

  it.each(["/about", "/sources", "/settings", "/cities", "/singapore", "/docs/api", "/does-not-exist"])("has no call to action and no big wordmark on %s, and the rest of the footer stays", (path) => {
    renderFooter(path);
    expect(screen.queryByTestId("footer-cta")).toBeNull();
    expect(screen.queryByTestId("footer-source")).toBeNull();
    expect(screen.queryByTestId("footer-api")).toBeNull();
    expect(document.querySelector(".ww-footer__headline")).toBeNull();
    expect(screen.queryByTestId("footer-mark")).toBeNull();
    // the brand block, the three link columns and the base bar are on every page
    expect(screen.getByTestId("footer-about")).toBeInTheDocument();
    expect(screen.getAllByRole("navigation").length).toBe(FOOTER_GROUPS.length);
    expect(document.querySelector(".ww-footer__base")).not.toBeNull();
  });

  it("has the pointer-lit wordmark between the call to action and the links", () => {
    renderFooter("/");
    const mark = screen.getByTestId("footer-mark");
    const cta = screen.getByTestId("footer-cta");
    expect(cta.compareDocumentPosition(mark) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("puts the brand block first: the logo, the description under it and the theme box with its three choices", () => {
    renderFooter();
    const logo = screen.getByAltText("WeatherWarden");
    expect(logo.getAttribute("src")).toBe("/brand/logo/wordmark-on-dark.svg");
    const about = screen.getByTestId("footer-about");
    expect(logo.compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // no social icons: the footer carries links only
    expect(document.querySelector(".ww-footer__social")).toBeNull();
    expect(within(screen.getByTestId("footer-themebox")).getAllByRole("radio")).toHaveLength(3);
  });

  it("lists Product, Resources and Legal from FOOTER_GROUPS, capitalised, every link once", () => {
    renderFooter();
    expect(FOOTER_GROUPS.map((g) => g.label)).toEqual(["Product", "Resources", "Legal"]);
    for (const group of FOOTER_GROUPS) {
      const nav = screen.getByRole("navigation", { name: group.label });
      expect(within(nav).getByRole("heading", { level: 2 })).toHaveTextContent(group.label);
      const links = within(nav).getAllByRole("link");
      expect(links.map((a) => a.textContent)).toEqual(group.links.map((l) => l.label));
      links.forEach((a, i) => {
        expect(a).toHaveAttribute("href", group.links[i].href);
        // outside links open in a new tab and say nothing to the other site
        if (group.links[i].external) expect(a).toHaveAttribute("rel", "noopener noreferrer");
      });
    }
  });

  it("keeps the footer clean: no credits list and no notes block, one link to /sources for the credits, one safety line in the base bar", () => {
    renderFooter();
    expect(screen.queryByTestId("footer-credits")).toBeNull();
    expect(screen.queryByTestId("footer-disclaimer")).toBeNull();
    expect(document.querySelector(".ww-footer__data")).toBeNull();
    expect(screen.getByTestId("ww-footer").textContent).not.toContain(FOOTER_DISCLAIMER);
    // the credits and the notes about the data are one click away, in the Resources column
    const resources = screen.getByRole("navigation", { name: "Resources" });
    expect(within(resources).getByRole("link", { name: "Sources and credits" })).toHaveAttribute("href", "/sources");
    const safety = screen.getByTestId("footer-safety");
    expect(safety).toHaveTextContent(FOOTER_SAFETY);
    expect(safety.textContent).toMatch(/emergenc/);
    expect(screen.queryByTestId("placeholder")).toBeNull();
    expect(document.querySelector(".ww-footer__base")!.contains(safety)).toBe(true);
  });

  it("ends with the licence and the safety line on the left and who made it on the right, with the real licence text", () => {
    renderFooter();
    const [left] = Array.from(document.querySelectorAll(".ww-footer__legal > p"));
    const right = document.querySelector(".ww-footer__base > p")!;
    expect(left.textContent).toBe("© WeatherWarden. Code under the Apache License 2.0");
    expect(within(left as HTMLElement).getByRole("link", { name: "Apache License 2.0" })).toHaveAttribute("href", `${REPO_URL}/blob/main/LICENSE`);
    expect(right.textContent).toContain("Made by");
    expect(within(right as HTMLElement).getByRole("link", { name: AUTHOR.name })).toHaveAttribute("href", AUTHOR.href);
  });

  it("uses no em or en dash anywhere", () => {
    renderFooter();
    expect(screen.getByTestId("ww-footer").textContent).not.toMatch(/[\u2013\u2014]/);
  });
});
