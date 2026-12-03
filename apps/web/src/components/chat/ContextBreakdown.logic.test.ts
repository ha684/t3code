import type { ProviderContextUsage } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { buildContextBreakdown, formatPercent } from "./ContextBreakdown.logic";

const usage: ProviderContextUsage = {
  totalTokens: 100_000,
  maxTokens: 1_000_000,
  categories: [
    { name: "System prompt", tokens: 10_000, kind: "used" },
    { name: "Empty", tokens: 0, kind: "used" },
    { name: "Messages", tokens: 90_000, kind: "used" },
    { name: "Free space", tokens: 860_000, kind: "free" },
    { name: "Autocompact buffer", tokens: 40_000, kind: "buffer" },
    { name: "MCP tools (deferred)", tokens: 110_000, kind: "deferred" },
  ],
  items: [
    { group: "skills", name: "review", tokens: 80 },
    { group: "mcp_tools", name: "mcp__a__b", source: "a", tokens: 900 },
  ],
  updatedAt: "2026-12-03T00:00:00.000Z",
};

describe("buildContextBreakdown", () => {
  it("shares the window among used rows and keeps the reserve and deferred rows apart", () => {
    const view = buildContextBreakdown(usage);

    expect(view.used.map((segment) => [segment.name, segment.percent])).toEqual([
      ["System prompt", 1],
      ["Messages", 9],
    ]);
    expect(view.free?.percent).toBe(86);
    expect(view.other.map((segment) => segment.name)).toEqual([
      "Autocompact buffer",
      "MCP tools (deferred)",
    ]);
  });

  it("orders item groups the same way every time and skips empty groups", () => {
    expect(buildContextBreakdown(usage).groups.map((entry) => entry.group)).toEqual([
      "mcp_tools",
      "skills",
    ]);
  });

  it("reports no share when the window size is unknown", () => {
    const view = buildContextBreakdown({ ...usage, maxTokens: 0 });

    expect(view.used.every((segment) => segment.percent === 0)).toBe(true);
  });
});

describe("formatPercent", () => {
  it("keeps one decimal and never shows a nonzero share as zero", () => {
    expect(formatPercent(9)).toBe("9.0%");
    expect(formatPercent(0.04)).toBe("<0.1%");
    expect(formatPercent(0)).toBe("0.0%");
  });
});
