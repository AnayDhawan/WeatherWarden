// The cases in mcp/evals, answered from recorded API responses. No network.
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { apiGet } from "./client.js";
import { callTool, TOOLS } from "./tools.js";

const evals = new URL("../../evals/", import.meta.url);
const read = (file: string) => JSON.parse(fs.readFileSync(new URL(file, evals), "utf8"));

const FILES: Record<string, string> = {
  "/city/singapore": "singapore",
  "/city/singapore/accuracy": "accuracy",
  "/city/mumbai": "mumbai",
  "/city/mumbai/aq": "mumbai-aq",
  "/city/atlantis": "unknown",
};

const asked: { url: string; authorization?: string }[] = [];
const canned = (async (url: string, init?: RequestInit) => {
  asked.push({ url, authorization: (init?.headers as Record<string, string>).authorization });
  const name = FILES[new URL(url).pathname.replace("/api/v1", "")];
  return Response.json(read(`fixtures/${name}.json`), { status: name === "unknown" ? 404 : 200 });
}) as typeof fetch;

const at = (object: unknown, path: string) => path.split(".").reduce((o, key) => (o as Record<string, unknown>)?.[key], object);

type Case = { ask: string; tool: string; city: string; expect?: string[]; error?: string };

describe("evals", () => {
  it.each(read("cases.json") as Case[])("$ask", async (c) => {
    const answer = callTool(c.tool, { city: c.city }, apiGet(canned, {}));
    if (c.error) return expect(answer).rejects.toThrow(c.error);
    const result = await answer;
    for (const path of c.expect!) expect(at(result, path), path).toBeDefined();
  });

  it("covers every tool", () => {
    expect(new Set((read("cases.json") as Case[]).map((c) => c.tool))).toEqual(new Set(TOOLS.map((t) => t.name)));
  });

  it("sends the API key only when one is set", async () => {
    asked.length = 0;
    await apiGet(canned, {})("/city/singapore");
    await apiGet(canned, { WEATHERWARDEN_API_KEY: "k" })("/city/singapore");
    expect(asked.map((a) => a.authorization)).toEqual([undefined, "Bearer k"]);
  });

  it("refuses a city that is not a slug", async () => {
    await expect(callTool("get_city_now", { city: "../meta" }, apiGet(canned, {}))).rejects.toThrow("slug");
  });
});
