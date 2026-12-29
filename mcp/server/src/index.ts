#!/usr/bin/env node
// MCP server for WeatherWarden over stdio.
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { createRequire } from "node:module";
import { apiGet } from "./client.js";
import { callTool, TOOLS } from "./tools.js";

const { version } = createRequire(import.meta.url)("../package.json") as { version: string };

const server = new Server({ name: "weatherwarden", version }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const result = await callTool(request.params.name, request.params.arguments ?? {}, apiGet());
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  } catch (error) {
    // Sent back as a tool error so the assistant can say what went wrong.
    const text = error instanceof Error ? error.message : String(error);
    return { content: [{ type: "text", text }], isError: true };
  }
});

await server.connect(new StdioServerTransport());
