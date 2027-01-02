import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ApiDocPage from "@/app/docs/api/page";
import DocPage from "@/app/docs/[slug]/page";
import { DOCS } from "@/lib/ww/docs";

afterEach(cleanup);

const page = async (slug: string) => render(await DocPage({ params: Promise.resolve({ slug }) }));

describe("previous and next links on the docs pages", () => {
  it("follow the order of DOCS, with none before the first page and none after the last", async () => {
    const order = DOCS.map((d) => d.slug);
    for (const slug of order.filter((s) => s !== "api")) {
      const { unmount } = await page(slug);
      const sectionNav = screen.getByRole("navigation", { name: "Docs pages" });
      expect(sectionNav.querySelectorAll('a[aria-current="page"]')).toHaveLength(1);
      expect(sectionNav.querySelector('a[aria-current="page"]')).toHaveAttribute("href", `/docs/${slug}`);
      const nav = screen.getByTestId("docs-pager");
      const i = order.indexOf(slug);
      const prev = within(nav).queryByRole("link", { name: /^previous/ });
      const next = within(nav).queryByRole("link", { name: /^next/ });
      if (i === 0) expect(prev).toBeNull();
      else expect(prev).toHaveAttribute("href", `/docs/${order[i - 1]}`);
      if (i === order.length - 1) expect(next).toBeNull();
      else expect(next).toHaveAttribute("href", `/docs/${order[i + 1]}`);
      unmount();
    }
  });

  it("the API page has them too, between data and methods and the MCP page", () => {
    render(<ApiDocPage />);
    const nav = screen.getByTestId("docs-pager");
    expect(within(nav).getByRole("link", { name: /^previous/ })).toHaveAttribute("href", "/docs/data-and-methods");
    expect(within(nav).getByRole("link", { name: /^next/ })).toHaveAttribute("href", "/docs/mcp");
  });
});

describe("researcher mode and the client packages", () => {
  it("getting started shows the three packages with an install line and a three line example each", async () => {
    await page("getting-started");
    const packages = screen.getByTestId("client-packages");
    expect(within(packages).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["TypeScript", "Python", "MCP server"]);
    for (const install of ["npm install weatherwarden", "pip install weatherwarden", "npx weatherwarden-mcp"]) expect(packages).toHaveTextContent(install);
    expect(packages).toHaveTextContent(`import { WeatherWarden } from "weatherwarden";`);
    expect(packages).toHaveTextContent("from weatherwarden import WeatherWarden");
    expect(screen.getByText(/not on npm or PyPI yet/)).toBeInTheDocument();
    expect(screen.getByLabelText("Build the clients from a clone")).toHaveTextContent("cd clients/python && pip install .");
    expect(document.querySelector("[data-copy-slot]")).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Researcher mode" })).toBeInTheDocument();
  });

  it("the docs pages name one mode with a login and the website with none", async () => {
    for (const slug of ["getting-started", "faq", "mcp"]) {
      const { container, unmount } = await page(slug);
      expect(container.textContent, slug).toMatch(/Researcher mode|researcher mode/);
      expect(container.textContent, slug).not.toMatch(/research mode|developer mode/i);
      unmount();
    }
    const faq = await page("faq");
    expect(faq.container.textContent).toContain("The website needs no login");
    expect(faq.container.textContent).not.toMatch(/Mac app/);
  });
});
