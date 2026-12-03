import type { ProviderContextUsageItemGroup, ProviderContextUsageResult } from "@t3tools/contracts";
import type { ContextWindowSnapshot } from "@t3tools/client-runtime/state/context-window";
import { msg, T, useGT, useMessages } from "gt-react";

import { formatContextWindowTokens } from "../../lib/contextWindow";
import {
  buildContextBreakdown,
  formatPercent,
  type ContextBreakdownSegment,
} from "./ContextBreakdown.logic";

const GROUP_LABEL: Record<ProviderContextUsageItemGroup, string> = {
  system_tools: msg("System tools"),
  mcp_tools: msg("MCP tools"),
  memory_files: msg("Memory files"),
  skills: msg("Skills"),
  agents: msg("Agents"),
  messages: msg("Messages"),
};

const SWATCHES = [
  "bg-sky-500",
  "bg-orange-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-teal-500",
  "bg-fuchsia-500",
];

function SegmentRow(props: {
  readonly segment: ContextBreakdownSegment;
  readonly swatch: string | null;
}) {
  const { segment, swatch } = props;
  return (
    <li className="flex items-center gap-2 text-sm">
      <span
        aria-hidden
        className={`size-2.5 shrink-0 rounded-sm ${swatch ?? "border border-border"}`}
      />
      <span className="min-w-0 flex-1 truncate">{segment.name}</span>
      <span className="text-muted-foreground tabular-nums">
        {formatContextWindowTokens(segment.tokens)} · {formatPercent(segment.percent)}
      </span>
    </li>
  );
}

export function ReportedBreakdown(props: {
  readonly usage: NonNullable<ProviderContextUsageResult["usage"]>;
}) {
  const { usage } = props;
  const gt = useGT();
  const m = useMessages();
  const view = buildContextBreakdown(usage);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {gt`${{ used: formatContextWindowTokens(usage.totalTokens) }} of ${{ max: formatContextWindowTokens(usage.maxTokens) }} tokens`}
        {usage.model ? ` · ${usage.model}` : ""}
      </p>
      <div
        role="img"
        aria-label={gt`Context window usage by category`}
        className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        {view.used.map((segment, index) => (
          <span
            key={segment.id ?? segment.name}
            className={SWATCHES[index % SWATCHES.length]}
            style={{ width: `${segment.percent}%` }}
          />
        ))}
      </div>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {view.used.map((segment, index) => (
          <SegmentRow
            key={segment.id ?? segment.name}
            segment={segment}
            swatch={SWATCHES[index % SWATCHES.length] ?? null}
          />
        ))}
        {view.free ? <SegmentRow segment={view.free} swatch={null} /> : null}
      </ul>
      {view.other.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 border-t p-0 pt-3">
          {view.other.map((segment) => (
            <SegmentRow key={segment.id ?? segment.name} segment={segment} swatch={null} />
          ))}
        </ul>
      ) : null}
      {view.groups.map(({ group, items }) => (
        <details key={group} className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            {m(GROUP_LABEL[group])} · {items.length}
          </summary>
          <ul className="m-0 mt-1.5 flex list-none flex-col gap-1 p-0">
            {items.map((item) => (
              <li
                key={`${item.source ?? ""}:${item.name}`}
                className="flex items-baseline gap-2 text-xs"
              >
                <span className="min-w-0 flex-1 break-all">{item.name}</span>
                {item.source ? (
                  <span className="max-w-[30%] truncate text-muted-foreground">{item.source}</span>
                ) : null}
                <span className="text-muted-foreground tabular-nums">
                  {formatContextWindowTokens(item.tokens)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

/** Providers that report only token totals: show what they reported, and say it is not a breakdown. */
export function SnapshotBreakdown(props: { readonly snapshot: ContextWindowSnapshot }) {
  const { snapshot } = props;
  const gt = useGT();
  const rows = [
    { label: gt`Input`, tokens: snapshot.lastInputTokens },
    { label: gt`Cached input`, tokens: snapshot.lastCachedInputTokens },
    { label: gt`Output`, tokens: snapshot.lastOutputTokens },
    { label: gt`Reasoning output`, tokens: snapshot.lastReasoningOutputTokens },
  ].flatMap(({ label, tokens }) => (tokens != null && tokens > 0 ? [{ label, tokens }] : []));
  const max = snapshot.maxTokens != null && snapshot.maxTokens > 0 ? snapshot.maxTokens : null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">
        {max !== null
          ? gt`${{ used: formatContextWindowTokens(snapshot.usedTokens) }} of ${{ max: formatContextWindowTokens(max) }} tokens used`
          : gt`${{ used: formatContextWindowTokens(snapshot.usedTokens) }} tokens used`}
      </p>
      {rows.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {rows.map((row) => (
            <li key={row.label} className="flex justify-between gap-2 text-sm">
              <span>{row.label}</span>
              <span className="text-muted-foreground tabular-nums">
                {formatContextWindowTokens(row.tokens)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-muted-foreground">
        <T>
          This provider reports token totals only, so there is no breakdown by system prompt, tools
          or messages.
        </T>
      </p>
    </div>
  );
}
