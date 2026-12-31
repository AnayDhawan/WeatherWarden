import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCities } from "@/lib/ww/config";
import { navGroups } from "@/lib/routes";
import NavMenu from "./NavMenu";

vi.mock("next/navigation", () => ({ usePathname: () => "/about" }));

const groups = () => navGroups(loadCities().map((c) => ({ slug: c.slug, name: c.name })));
const button = (name: string) => screen.getByRole("button", { name });

afterEach(cleanup);

describe("the header menus", () => {
  it("start closed: four buttons, no links in the page", () => {
    render(<NavMenu groups={groups()} />);
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["Cities", "Data", "Docs", "About"]);
    for (const b of screen.getAllByRole("button")) expect(b).toHaveAttribute("aria-expanded", "false");
    // a closed menu is hidden, so its links are not in the accessibility tree or the Tab order
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("a click opens the Cities menu: the group's own page first, then every city", () => {
    render(<NavMenu groups={groups()} />);
    fireEvent.click(button("Cities"));
    expect(button("Cities")).toHaveAttribute("aria-expanded", "true");
    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveTextContent("All cities");
    expect(links[0]).toHaveAttribute("href", "/cities");
    expect(links).toHaveLength(1 + loadCities().length);
    expect(screen.getByRole("link", { name: "Mumbai" })).toHaveAttribute("href", "/mumbai");
  });

  it("marks an unavailable city in text", () => {
    render(<NavMenu groups={navGroups([{ slug: "london", name: "London", availability: "none" }, { slug: "mumbai", name: "Mumbai", availability: "recorded" }])} />);
    fireEvent.click(button("Cities"));
    expect(screen.getByRole("link", { name: "London no live data" })).toHaveAttribute("href", "/london");
    expect(screen.getByRole("link", { name: "Mumbai" })).toBeInTheDocument();
  });

  it("a second click closes it, and opening another menu closes the first", () => {
    render(<NavMenu groups={groups()} />);
    fireEvent.click(button("Docs"));
    fireEvent.click(button("Docs"));
    expect(button("Docs")).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button("Docs"));
    fireEvent.click(button("Data"));
    expect(button("Docs")).toHaveAttribute("aria-expanded", "false");
    expect(button("Data")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["Dashboard", "Methodology", "Sources", "Settings"]);
  });

  it("Escape closes it and puts focus back on its button", () => {
    render(<NavMenu groups={groups()} />);
    // Settings is the last item of the Data menu, so it can be found without looking under About
    fireEvent.click(button("Data"));
    const settings = screen.getByRole("link", { name: "Settings" });
    expect(settings).toHaveAttribute("data-testid", "settings-link");
    expect(settings).toHaveAttribute("href", "/settings");
    settings.focus();
    fireEvent.keyDown(settings, { key: "Escape" });
    expect(button("Data")).toHaveAttribute("aria-expanded", "false");
    expect(button("Data")).toHaveFocus();
  });

  it("a press outside the nav closes it", () => {
    render(<NavMenu groups={groups()} />);
    fireEvent.click(button("Cities"));
    fireEvent.pointerDown(document.body);
    expect(button("Cities")).toHaveAttribute("aria-expanded", "false");
  });

  it("marks the section the page is in", () => {
    render(<NavMenu groups={groups()} />);
    expect(button("About")).toHaveAttribute("data-here", "1");
    expect(button("Cities")).not.toHaveAttribute("data-here");
  });
});
