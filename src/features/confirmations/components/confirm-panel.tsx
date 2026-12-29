"use client";

import { Check, Users } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { FormNotice } from "@/components/forms/form-notice";
import { Button } from "@/components/ui/button";
import { EMPTY_STATE } from "@/features/auth/form-state";
import { confirmReport, withdrawConfirmation } from "../actions";
import type { ViewerContext } from "../queries";

export function ConfirmPanel({
  reportId,
  count,
  viewer,
  canConfirm,
}: {
  reportId: string;
  count: number;
  viewer: ViewerContext;
  /** False for rejected reports, which the database will not accept confirmations for. */
  canConfirm: boolean;
}) {
  const [confirmState, confirm, confirming] = useActionState(confirmReport, EMPTY_STATE);
  const [withdrawState, withdraw, withdrawing] = useActionState(withdrawConfirmation, EMPTY_STATE);
  const error = confirmState.error ?? withdrawState.error;

  return (
    <section aria-labelledby="confirm-heading" className="grid gap-3 rounded-3xl border bg-card p-5">
      <h2 id="confirm-heading" className="sr-only">
        Confirmations
      </h2>
      <p className="flex items-baseline gap-2">
        <span className="font-display text-5xl font-extrabold text-primary" aria-hidden>
          {count}
        </span>
        <span className="text-sm text-muted-foreground">
          <span className="sr-only">{count} </span>
          {count === 1 ? "resident confirmed this" : "residents confirmed this"}
        </span>
      </p>

      {!canConfirm ? null : viewer.isOwner ? (
        <p className="text-sm font-medium">You reported this problem, so you cannot also confirm it.</p>
      ) : !viewer.signedIn ? (
        <Link
          href={`/login?next=${encodeURIComponent(`/reports/${reportId}`)}`}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          <Users aria-hidden className="size-4" />
          Log in to say you see this too
        </Link>
      ) : viewer.hasConfirmed ? (
        <form action={withdraw} className="grid gap-2">
          <input type="hidden" name="reportId" value={reportId} />
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <Check aria-hidden className="size-4" />
            You confirmed this
          </p>
          <Button type="submit" variant="outline" disabled={withdrawing} className="h-10 rounded-xl">
            {withdrawing ? "Removing…" : "Withdraw my confirmation"}
          </Button>
        </form>
      ) : (
        <form action={confirm} className="grid gap-2">
          <input type="hidden" name="reportId" value={reportId} />
          <Button type="submit" disabled={confirming} className="h-11 gap-2 rounded-xl">
            <Users aria-hidden />
            {confirming ? "Saving…" : "I see this too"}
          </Button>
        </form>
      )}

      <FormNotice error={error} />
      <p className="text-xs text-muted-foreground">
        One confirmation per resident. Confirmations are community evidence, not official verification.
      </p>
    </section>
  );
}
