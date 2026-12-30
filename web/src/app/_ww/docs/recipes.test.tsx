import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MCP_SETUP, RECIPES } from "@/lib/ww/recipes";
import { loadCities } from "@/lib/ww/config";
import { GET } from "@/app/llms.txt/route";
import CodeRecipe from "./CodeRecipe";

describe("recipes and llms.txt", () => {
  it("covers the badge, bot, Home Assistant, embed and curl, each shown as code", () => {
    expect(RECIPES.map((r) => r.id)).toEqual(["readme-badge", "chat-bot", "home-assistant", "embed", "terminal"]);
    for (const recipe of [...RECIPES, MCP_SETUP]) {
      const { container, unmount } = render(<CodeRecipe recipe={recipe} />);
      expect(container.querySelector("pre code")?.textContent).toBe(recipe.code);
      unmount();
    }
  });

  it("lists every city in llms.txt", async () => {
    const res = GET();
    expect(res.headers.get("Content-Type")).toContain("text/plain");
    const text = await res.text();
    for (const c of loadCities()) expect(text).toContain(`/api/v1/city/${c.slug})`);
  });
});
