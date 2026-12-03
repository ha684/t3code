import * as Schema from "effect/Schema";
import {
  IsoDateTime,
  NonNegativeInt,
  ProviderThreadId,
  TrimmedNonEmptyString,
} from "./baseSchemas.ts";
import { ThreadId } from "./baseSchemas.ts";
import {
  getProviderAttachmentLimitError,
  PROVIDER_SEND_TURN_MAX_INPUT_CHARS,
  ChatAttachment,
} from "./chatAttachment.ts";
import { ModelSelection } from "./modelSelection.ts";
import { ProviderInteractionMode } from "./providerPolicy.ts";
import { SignInUrl } from "./providerSetup.ts";

export const ProviderSendTurnInput = Schema.Struct({
  threadId: ThreadId,
  /** Internal recovery: permits empty turns only for adapters supporting promptless continuation. */
  continuation: Schema.optional(Schema.Boolean),
  input: Schema.optional(
    TrimmedNonEmptyString.check(Schema.isMaxLength(PROVIDER_SEND_TURN_MAX_INPUT_CHARS)),
  ),
  attachments: Schema.optional(
    Schema.Array(ChatAttachment).check(
      Schema.makeFilter((attachments) => getProviderAttachmentLimitError(attachments) ?? true),
    ),
  ),
  modelSelection: Schema.optional(ModelSelection),
  interactionMode: Schema.optional(ProviderInteractionMode),
});
export type ProviderSendTurnInput = typeof ProviderSendTurnInput.Type;

export const ProviderUploadFeedbackInput = Schema.Struct({
  threadId: ThreadId,
  reason: Schema.optional(TrimmedNonEmptyString),
});
export type ProviderUploadFeedbackInput = typeof ProviderUploadFeedbackInput.Type;

export const ProviderUploadFeedbackResult = Schema.Struct({
  feedbackId: TrimmedNonEmptyString,
});
export type ProviderUploadFeedbackResult = typeof ProviderUploadFeedbackResult.Type;

export const ProviderContextUsageInput = Schema.Struct({
  threadId: ThreadId,
});
export type ProviderContextUsageInput = typeof ProviderContextUsageInput.Type;

/** What a row occupies: `used` is in the window, `buffer` is the compaction reserve, `deferred` is out of it. */
export const ProviderContextUsageCategoryKind = Schema.Literals([
  "used",
  "free",
  "buffer",
  "deferred",
]);
export type ProviderContextUsageCategoryKind = typeof ProviderContextUsageCategoryKind.Type;

export const ProviderContextUsageCategory = Schema.Struct({
  /** The provider's own stable id for the row, absent when it has none. Labels come from `name`. */
  id: Schema.optional(TrimmedNonEmptyString),
  name: Schema.String,
  tokens: NonNegativeInt,
  kind: ProviderContextUsageCategoryKind,
});
export type ProviderContextUsageCategory = typeof ProviderContextUsageCategory.Type;

export const ProviderContextUsageItemGroup = Schema.Literals([
  "system_tools",
  "mcp_tools",
  "memory_files",
  "skills",
  "agents",
  "messages",
]);
export type ProviderContextUsageItemGroup = typeof ProviderContextUsageItemGroup.Type;

export const ProviderContextUsageItem = Schema.Struct({
  group: ProviderContextUsageItemGroup,
  name: Schema.String,
  /** Where it comes from: an MCP server, a memory file kind or a skill source. */
  source: Schema.optional(Schema.String),
  tokens: NonNegativeInt,
});
export type ProviderContextUsageItem = typeof ProviderContextUsageItem.Type;

export const ProviderContextUsage = Schema.Struct({
  model: Schema.optional(Schema.String),
  totalTokens: NonNegativeInt,
  maxTokens: NonNegativeInt,
  categories: Schema.Array(ProviderContextUsageCategory),
  /** Largest first within each group, and capped so a large tool catalog stays small on the wire. */
  items: Schema.Array(ProviderContextUsageItem),
  updatedAt: IsoDateTime,
});
export type ProviderContextUsage = typeof ProviderContextUsage.Type;

/** `usage` is null when the provider reports no breakdown, so clients show the totals they already have. */
export const ProviderContextUsageResult = Schema.Struct({
  usage: Schema.NullOr(ProviderContextUsage),
});
export type ProviderContextUsageResult = typeof ProviderContextUsageResult.Type;

export class ProviderContextUsageError extends Schema.TaggedError<ProviderContextUsageError>()(
  "ProviderContextUsageError",
  {
    threadId: ThreadId,
    cause: Schema.optional(Schema.Defect()),
  },
) {
  override get message(): string {
    return `Failed to read the context usage of thread ${this.threadId}.`;
  }
}

const McpServerName = TrimmedNonEmptyString.check(Schema.isMaxLength(256));

/** One of an agent's MCP servers, in the thread whose session asked for a sign-in. */
export const ProviderMcpSignInStartInput = Schema.Struct({
  threadId: ThreadId,
  providerThreadId: ProviderThreadId,
  server: McpServerName,
});
export type ProviderMcpSignInStartInput = typeof ProviderMcpSignInStartInput.Type;

export const ProviderMcpSignInStartResult = Schema.Struct({
  /** The page to approve the sign-in on; null when the server needs none any more. */
  authorizationUrl: Schema.NullOr(SignInUrl),
  /** The environment's time when it found the server already signed in. */
  signedInAt: Schema.NullOr(IsoDateTime),
});
export type ProviderMcpSignInStartResult = typeof ProviderMcpSignInStartResult.Type;

export const ProviderMcpSignInCompleteInput = Schema.Struct({
  ...ProviderMcpSignInStartInput.fields,
  /** The address the browser was sent to after approving, usually a localhost page. */
  callbackUrl: TrimmedNonEmptyString.check(Schema.isMaxLength(16_384)),
});
export type ProviderMcpSignInCompleteInput = typeof ProviderMcpSignInCompleteInput.Type;

export const ProviderMcpSignInCompleteResult = Schema.Struct({
  /** The environment's time, so a later notice that needs a sign-in again offers one. */
  signedInAt: IsoDateTime,
});
export type ProviderMcpSignInCompleteResult = typeof ProviderMcpSignInCompleteResult.Type;

/** Safe to show: never carries the callback URL, codes or tokens. */
export class ProviderMcpSignInError extends Schema.TaggedError<ProviderMcpSignInError>()(
  "ProviderMcpSignInError",
  {
    server: Schema.String,
    detail: Schema.String,
  },
) {
  override get message(): string {
    return this.detail;
  }
}

export class ProviderUploadFeedbackError extends Schema.TaggedError<ProviderUploadFeedbackError>()(
  "ProviderUploadFeedbackError",
  {
    threadId: ThreadId,
    cause: Schema.optional(Schema.Defect()),
  },
) {
  override get message(): string {
    return `Failed to upload feedback for thread ${this.threadId}.`;
  }
}
