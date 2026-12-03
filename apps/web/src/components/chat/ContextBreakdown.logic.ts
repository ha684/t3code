import type {
  ProviderContextUsage,
  ProviderContextUsageCategory,
  ProviderContextUsageItem,
  ProviderContextUsageItemGroup,
} from "@t3tools/contracts";

export interface ContextBreakdownSegment extends ProviderContextUsageCategory {
  /** Share of the whole window, so the used rows and the free row add up to 100. */
  readonly percent: number;
}

export interface ContextBreakdownView {
  readonly used: ReadonlyArray<ContextBreakdownSegment>;
  readonly free: ContextBreakdownSegment | null;
  /** The compaction reserve and out-of-window tool schemas: shown apart so no share passes 100%. */
  readonly other: ReadonlyArray<ContextBreakdownSegment>;
  readonly groups: ReadonlyArray<{
    readonly group: ProviderContextUsageItemGroup;
    readonly items: ReadonlyArray<ProviderContextUsageItem>;
  }>;
}

const GROUP_ORDER: ReadonlyArray<ProviderContextUsageItemGroup> = [
  "system_tools",
  "mcp_tools",
  "memory_files",
  "skills",
  "agents",
  "messages",
];

export function buildContextBreakdown(usage: ProviderContextUsage): ContextBreakdownView {
  const percentOf = (tokens: number) =>
    usage.maxTokens > 0 ? Math.min(100, (tokens / usage.maxTokens) * 100) : 0;
  const segments = usage.categories.map((category) => ({
    ...category,
    percent: percentOf(category.tokens),
  }));
  return {
    used: segments.filter((segment) => segment.kind === "used" && segment.tokens > 0),
    free: segments.find((segment) => segment.kind === "free") ?? null,
    other: segments.filter(
      (segment) => (segment.kind === "buffer" || segment.kind === "deferred") && segment.tokens > 0,
    ),
    groups: GROUP_ORDER.flatMap((group) => {
      const items = usage.items.filter((item) => item.group === group);
      return items.length === 0 ? [] : [{ group, items }];
    }),
  };
}

export function formatPercent(percent: number): string {
  return percent > 0 && percent < 0.1 ? "<0.1%" : `${percent.toFixed(1)}%`;
}
