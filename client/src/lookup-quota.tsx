import { useEffect, useState } from "react";
import { getLookupQuota } from "./profile-api.ts";

/** Shows the shared budget on load and after each lookup finishes. */
export function LookupQuota({ lookupInProgress }: { lookupInProgress: boolean }) {
  const [remaining, setRemaining] = useState<number | null | undefined>(undefined);

  useEffect(() => {
    if (lookupInProgress) return;

    const controller = new AbortController();
    void getLookupQuota(controller.signal)
      .catch(() => null)
      .then((value) => {
        if (!controller.signal.aborted) setRemaining(value);
      });

    return () => controller.abort();
  }, [lookupInProgress]);

  let message = "Checking lookup balance…";
  if (remaining === null) message = "Lookup balance unavailable.";
  if (typeof remaining === "number") message = `Estimated new lookups left (shared): ${remaining}`;

  return <p className="mt-3 text-sm text-slate-600" role="status">{message}</p>;
}
