import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ApiDocPage from "./page";
import { GET } from "./openapi.json/route";
import { leaks, textOutsideCode } from "@/lib/ww/visibleText";

describe("/docs/api", () => {
  it("lists every endpoint from the spec, the limits, the spec link and a written introduction", () => {
    const { container } = render(<ApiDocPage />);
    expect(screen.getByRole("heading", { level: 1, name: "API" })).toBeInTheDocument();
    expect(screen.queryByTestId("placeholder")).toBeNull();
    expect(screen.getByTestId("api-intro")).toHaveTextContent("The API serves the same snapshots as the site");
    expect(screen.getByTestId("api-intro")).toHaveTextContent("attribution");
    const rows = screen.getByTestId("api-endpoints").querySelectorAll("tbody tr");
    expect(rows).toHaveLength(7);
    expect(screen.getByText("/city/{slug}/ward/{ward}")).toBeInTheDocument();
    expect(screen.getByTestId("api-limits")).toHaveTextContent("120 requests a minute");
    expect(screen.getByRole("link", { name: /OpenAPI/ })).toHaveAttribute("href", "/docs/api/openapi.json");
    expect(leaks(textOutsideCode(container))).toEqual([]);
  });
});

describe("/docs/api/openapi.json", () => {
  it("serves the spec with the site URL and open CORS", async () => {
    const res = GET();
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    const body = await res.json();
    expect(body.openapi).toBe("3.1.0");
    expect(body.servers[0].url).toBe("https://weather-warden.vercel.app/api/v1");
  });
});
