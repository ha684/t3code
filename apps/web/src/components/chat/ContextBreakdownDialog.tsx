import type { EnvironmentId, ProviderContextUsageResult, ThreadId } from "@t3tools/contracts";
import type { ContextWindowSnapshot } from "@t3tools/client-runtime/state/context-window";
import { T } from "gt-react";

import { orchestrationEnvironment } from "../../state/orchestration";
import { useEnvironmentQuery } from "../../state/query";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { ReportedBreakdown, SnapshotBreakdown } from "./ContextBreakdownView";

/** What fills the thread's context window. Loads only while open, since the live session answers it. */
export function ContextBreakdownDialog(props: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly snapshot: ContextWindowSnapshot;
}) {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="xs" variant="ghost" />}>
        <T>Breakdown</T>
      </DialogTrigger>
      <DialogPopup className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            <T>Context window</T>
          </DialogTitle>
          <DialogDescription>
            <T>What is filling the conversation's context.</T>
          </DialogDescription>
        </DialogHeader>
        <ContextBreakdownContent {...props} />
      </DialogPopup>
    </Dialog>
  );
}

function ContextBreakdownContent(props: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly snapshot: ContextWindowSnapshot;
}) {
  const query = useEnvironmentQuery<ProviderContextUsageResult, unknown>(
    orchestrationEnvironment.contextUsage({
      environmentId: props.environmentId,
      input: { threadId: props.threadId },
    }),
  );
  const usage = query.data?.usage ?? null;
  return (
    <>
      <DialogPanel>
        {query.error !== null ? (
          <p className="text-sm text-destructive-foreground">{query.error}</p>
        ) : query.data === undefined ? (
          <p className="text-sm text-muted-foreground">
            <T>Loading…</T>
          </p>
        ) : usage !== null ? (
          <ReportedBreakdown usage={usage} />
        ) : (
          <SnapshotBreakdown snapshot={props.snapshot} />
        )}
      </DialogPanel>
      <DialogFooter variant="bare">
        <Button size="sm" variant="outline" disabled={query.isPending} onClick={query.refresh}>
          <T>Refresh</T>
        </Button>
      </DialogFooter>
    </>
  );
}
