import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FOOTER_GROUPS } from "@/lib/routes";
import { ABOUT, AUTHOR, DOWNLOAD_URL, FOOTER_DISCLAIMER, REPO_URL, SOCIALS, TAGLINE } from "@/lib/ww/site";
import FooterCredits from "../FooterCredits";
import SiteFooter from "./SiteFooter";

const renderFooter = () => render(<SiteFooter credits={<FooterCredits />} />);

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

  it("opens with the two-tone headline and two pills: download for Mac (white, to the releases page) and the API docs", () => {
    renderFooter();
    const cta = screen.getByTestId("footer-cta");
    const headline = within(cta).getByRole("heading", { level: 2 });
    expect(headline).toHaveTextContent("Weather you can check. Every number, with its source.");
    // the second clause is its own element, so it can be dimmed
    expect(headline.querySelector("span")).toHaveTextContent("Every number, with its source.");
    const download = screen.getByTestId("footer-download");
    expect(download).toHaveTextContent("Download for Mac");
    expect(download).toHaveAttribute("href", DOWNLOAD_URL);
    expect(download.className).toContain("ww-footer__pill--primary");
    expect(download).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByTestId("footer-api")).toHaveTextContent("Read the API docs");
    expect(screen.getByTestId("footer-api")).toHaveAttribute("href", "/docs/api");
  });

  it("has the pointer-lit wordmark between the call to action and the links", () => {
    renderFooter();
    const mark = screen.getByTestId("footer-mark");
    const cta = screen.getByTestId("footer-cta");
    expect(cta.compareDocumentPosition(mark) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("puts the brand block first: the logo, the description under it, a round GitHub icon and the theme box with its three choices", () => {
    renderFooter();
    const logo = screen.getByAltText("WeatherWarden");
    expect(logo.getAttribute("src")).toBe("/brand/logo/wordmark-on-dark.svg");
    const about = screen.getByTestId("footer-about");
    expect(logo.compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // only real accounts: the public repository
    expect(SOCIALS.map((s) => s.label)).toEqual(["GitHub"]);
    const github = screen.getByRole("link", { name: "GitHub" });
    expect(github).toHaveAttribute("href", REPO_URL);
    expect(github.closest("ul")).toHaveClass("ww-footer__social");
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

  it("keeps the data credits visible above the base bar, under a real disclaimer (no placeholder line)", () => {
    renderFooter();
    expect(screen.getByTestId("footer-credits")).toBeInTheDocument();
    expect(screen.getAllByTestId("footer-credits")[0].querySelectorAll("li").length).toBeGreaterThan(3);
    const disclaimer = screen.getByTestId("footer-disclaimer");
    expect(disclaimer).toHaveTextContent(FOOTER_DISCLAIMER);
    expect(disclaimer.textContent).toMatch(/modelled/);
    expect(disclaimer.textContent).toMatch(/emergenc/);
    expect(screen.queryByTestId("placeholder")).toBeNull();
    const base = document.querySelector(".ww-footer__base")!;
    expect(screen.getByTestId("footer-credits").compareDocumentPosition(base) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("ends with the licence on the left and who made it on the right, with the real licence text", () => {
    renderFooter();
    const [left, right] = Array.from(document.querySelectorAll(".ww-footer__base p"));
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
