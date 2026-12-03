import type {
  ProviderContextUsage,
  ProviderContextUsageItem,
  ProviderContextUsageItemGroup,
} from "@t3tools/contracts";
import type { SDKControlGetContextUsageResponse } from "@anthropic-ai/claude-agent-sdk";

/** A catalog of hundreds of MCP tools would otherwise ride every read. */
const MAX_ITEMS_PER_GROUP = 50;

const tokens = (value: number) => Math.max(0, Math.round(Number.isFinite(value) ? value : 0));

function topItems(
  group: ProviderContextUsageItemGroup,
  entries: ReadonlyArray<{
    readonly name: string;
    readonly source?: string | undefined;
    readonly tokens: number;
  }>,
): ReadonlyArray<ProviderContextUsageItem> {
  return entries
    .filter((entry) => entry.tokens > 0)
    .toSorted((left, right) => right.tokens - left.tokens)
    .slice(0, MAX_ITEMS_PER_GROUP)
    .map((entry) => ({
      group,
      name: entry.name,
      ...(entry.source ? { source: entry.source } : {}),
      tokens: tokens(entry.tokens),
    }));
}

function messageItems(breakdown: SDKControlGetContextUsageResponse["messageBreakdown"]) {
  if (breakdown === undefined) return [];
  return [
    { name: "Tool results", tokens: breakdown.toolResultTokens },
    { name: "Tool calls", tokens: breakdown.toolCallTokens },
    { name: "Assistant messages", tokens: breakdown.assistantMessageTokens },
    { name: "User messages", tokens: breakdown.userMessageTokens },
    { name: "Attachments", tokens: breakdown.attachmentTokens },
  ];
}

/** Maps Claude Code's `/context` data to the provider-neutral shape; the grid and colors are display-only. */
export function claudeContextUsage(
  response: SDKControlGetContextUsageResponse,
  updatedAt: string,
): ProviderContextUsage {
  return {
    ...(response.model ? { model: response.model } : {}),
    totalTokens: tokens(response.totalTokens),
    maxTokens: tokens(response.maxTokens),
    categories: response.categories.map((category) => ({
      ...(category.id ? { id: category.id } : {}),
      name: category.name,
      tokens: tokens(category.tokens),
      kind: category.kind,
    })),
    items: [
      ...topItems("system_tools", response.systemTools ?? []),
      ...topItems(
        "mcp_tools",
        response.mcpTools.map((tool) => ({
          name: tool.name,
          source: tool.serverName,
          tokens: tool.tokens,
        })),
      ),
      ...topItems(
        "memory_files",
        response.memoryFiles.map((file) => ({
          name: file.path,
          source: file.type,
          tokens: file.tokens,
        })),
      ),
      ...topItems(
        "skills",
        (response.skills?.skillFrontmatter ?? []).map((skill) => ({
          name: skill.name,
          source: skill.source,
          tokens: skill.tokens,
        })),
      ),
      ...topItems("messages", messageItems(response.messageBreakdown)),
      ...topItems(
        "agents",
        response.agents.map((agent) => ({
          name: agent.agentType,
          source: agent.source,
          tokens: agent.tokens,
        })),
      ),
    ],
    updatedAt,
  };
}
