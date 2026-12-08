"use client";

import { useActionState } from "react";
import { Button } from "@/shared/ui/button";
import type { PublishCheckState } from "../server/review.actions";

// One button of «Что проверить» that runs a server action and says what came of it.
export function ReviewActionButton({
  action: run,
  label,
  done,
  failed,
  disabled,
  variant = "default",
}: {
  action: (prev: PublishCheckState) => Promise<PublishCheckState>;
  label: string;
  done: string;
  failed: Record<string, string> & { other: string };
  disabled?: boolean;
  variant?: "default" | "outline";
}) {
  const [state, action, pending] = useActionState<PublishCheckState>(run, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <Button
        type="submit"
        variant={variant}
        disabled={disabled || pending || state.done}
      >
        {label}
      </Button>
      <p role="status" aria-live="polite" className="text-sm">
        {state.done ? (
          done
        ) : state.failed ? (
          <span className="text-destructive">
            {failed[state.failed] ?? failed.other}
          </span>
        ) : (
          ""
        )}
      </p>
    </form>
  );
}
