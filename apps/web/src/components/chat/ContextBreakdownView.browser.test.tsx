import type { ProviderContextUsage } from "@t3tools/contracts";
import type { ContextWindowSnapshot } from "@t3tools/client-runtime/state/context-window";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";
import { ReportedBreakdown, SnapshotBreakdown } from "./ContextBreakdownView";

const usage: ProviderContextUsage = {
  model: "claude-opus-5-5",
  totalTokens: 102_100,
  maxTokens: 1_000_000,
  categories: [
    { id: "system_tools", name: "System tools", tokens: 31_800, kind: "used" },
    { id: "messages", name: "Messages", tokens: 28_500, kind: "used" },
    { id: "mcp_tools", name: "MCP tools", tokens: 14_400, kind: "used" },
    { id: "system_prompt", name: "System prompt", tokens: 10_800, kind: "used" },
    { id: "free_space", name: "Free space", tokens: 864_900, kind: "free" },
    { id: "autocompact_buffer", name: "Autocompact buffer", tokens: 33_000, kind: "buffer" },
    { id: "mcp_tools_deferred", name: "MCP tools (deferred)", tokens: 110_500, kind: "deferred" },
  ],
  items: [
    { group: "mcp_tools", name: "mcp__t3-code__delegate_task", source: "t3-code", tokens: 1_200 },
    { group: "memory_files", name: "C:\\repo\\CLAUDE.md", source: "Project", tokens: 2_600 },
    { group: "messages", name: "Tool results", tokens: 20_000 },
  ],
  updatedAt: "2026-12-03T00:00:00.000Z",
};

const snapshot: ContextWindowSnapshot = {
  usedTokens: 52_000,
  totalProcessedTokens: 60_000,
  maxTokens: 272_000,
  remainingTokens: 220_000,
  usedPercentage: 19.1,
  remainingPercentage: 80.9,
  inputTokens: 50_000,
  cachedInputTokens: 40_000,
  outputTokens: 2_000,
  reasoningOutputTokens: 1_000,
  lastUsedTokens: 52_000,
  lastInputTokens: 50_000,
  lastCachedInputTokens: 40_000,
  lastOutputTokens: 2_000,
  lastReasoningOutputTokens: 1_000,
  toolUses: null,
  durationMs: null,
  compactsAutomatically: null,
  autoCompactThreshold: null,
  updatedAt: "2026-12-03T00:00:00.000Z",
};

describe("ContextBreakdownView", () => {
  it("lists what a provider reported, with the reserve and deferred rows apart", async () => {
    await using _screen = await render(<ReportedBreakdown usage={usage} />);

    await expect.element(page.getByText("System tools").first()).toBeVisible();
    await expect.element(page.getByText("Free space")).toBeVisible();
    await expect.element(page.getByText("Autocompact buffer")).toBeVisible();
    await expect.element(page.getByText("MCP tools (deferred)")).toBeVisible();
    await expect.element(page.getByText("Memory files · 1")).toBeVisible();
  });

  it("says a totals-only provider has no breakdown and shows what it reported", async () => {
    await using _screen = await render(<SnapshotBreakdown snapshot={snapshot} />);

    await expect.element(page.getByText("Cached input")).toBeVisible();
    await expect.element(page.getByText(/reports token totals only/)).toBeVisible();
  });
});
