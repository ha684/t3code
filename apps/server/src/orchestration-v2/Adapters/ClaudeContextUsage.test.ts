import type { SDKControlGetContextUsageResponse } from "@anthropic-ai/claude-agent-sdk";
import { describe, expect, it } from "vite-plus/test";

import { claudeContextUsage } from "./ClaudeContextUsage.ts";

const response = (
  overrides: Partial<
    Pick<SDKControlGetContextUsageResponse, "model" | "categories" | "mcpTools">
  > = {},
): SDKControlGetContextUsageResponse => ({
  categories: [
    { id: "system_prompt", name: "System prompt", tokens: 10_800, color: "gray", kind: "used" },
    { id: "messages", name: "Messages", tokens: 28_499.6, color: "orange", kind: "used" },
    { id: "free_space", name: "Free space", tokens: 864_900, color: "gray", kind: "free" },
    {
      id: "mcp_tools_deferred",
      name: "MCP tools (deferred)",
      tokens: 110_500,
      color: "gray",
      isDeferred: true,
      kind: "deferred",
    },
  ],
  totalTokens: 102_100,
  maxTokens: 1_000_000,
  rawMaxTokens: 1_000_000,
  percentage: 10,
  gridRows: [],
  model: "claude-opus",
  memoryFiles: [{ path: "CLAUDE.md", type: "Project", tokens: 2_600 }],
  mcpTools: [
    { name: "mcp__a__small", serverName: "a", tokens: 10 },
    { name: "mcp__a__big", serverName: "a", tokens: 900 },
    { name: "mcp__a__unused", serverName: "a", tokens: 0 },
  ],
  agents: [{ agentType: "Explore", source: "built-in", tokens: 400 }],
  isAutoCompactEnabled: true,
  apiUsage: null,
  messageBreakdown: {
    toolCallTokens: 1_000,
    toolResultTokens: 20_000,
    attachmentTokens: 0,
    assistantMessageTokens: 5_000,
    userMessageTokens: 2_499,
    redirectedContextTokens: 0,
    unattributedTokens: 0,
    toolCallsByType: [],
    attachmentsByType: [],
  },
  ...overrides,
});

describe("claudeContextUsage", () => {
  it("keeps every category with its kind and rounds token counts to whole numbers", () => {
    const usage = claudeContextUsage(response(), "2026-12-03T00:00:00.000Z");

    expect(usage.totalTokens).toBe(102_100);
    expect(usage.maxTokens).toBe(1_000_000);
    expect(usage.model).toBe("claude-opus");
    expect(
      usage.categories.map((category) => [category.name, category.tokens, category.kind]),
    ).toEqual([
      ["System prompt", 10_800, "used"],
      ["Messages", 28_500, "used"],
      ["Free space", 864_900, "free"],
      ["MCP tools (deferred)", 110_500, "deferred"],
    ]);
  });

  it("lists items largest first per group and drops empty ones", () => {
    const usage = claudeContextUsage(response(), "2026-12-03T00:00:00.000Z");

    expect(usage.items.filter((item) => item.group === "mcp_tools")).toEqual([
      { group: "mcp_tools", name: "mcp__a__big", source: "a", tokens: 900 },
      { group: "mcp_tools", name: "mcp__a__small", source: "a", tokens: 10 },
    ]);
    expect(usage.items.filter((item) => item.group === "memory_files")).toEqual([
      { group: "memory_files", name: "CLAUDE.md", source: "Project", tokens: 2_600 },
    ]);
  });

  it("splits messages by what produced them, largest first", () => {
    const usage = claudeContextUsage(response(), "2026-12-03T00:00:00.000Z");

    expect(
      usage.items
        .filter((item) => item.group === "messages")
        .map((item) => [item.name, item.tokens]),
    ).toEqual([
      ["Tool results", 20_000],
      ["Assistant messages", 5_000],
      ["User messages", 2_499],
      ["Tool calls", 1_000],
    ]);
  });

  it("caps a large tool catalog", () => {
    const mcpTools = Array.from({ length: 230 }, (_, index) => ({
      name: `tool_${index}`,
      serverName: "s",
      tokens: index + 1,
    }));
    const usage = claudeContextUsage(response({ mcpTools }), "2026-12-03T00:00:00.000Z");
    const listed = usage.items.filter((item) => item.group === "mcp_tools");

    expect(listed).toHaveLength(50);
    expect(listed[0]?.tokens).toBe(230);
  });

  it("omits optional fields a CLI did not send", () => {
    const usage = claudeContextUsage(
      response({
        model: "",
        categories: [{ name: "Messages", tokens: 5, color: "", kind: "used" }],
      }),
      "2026-12-03T00:00:00.000Z",
    );

    expect(usage.model).toBeUndefined();
    expect(usage.categories[0]).not.toHaveProperty("id");
  });
});
