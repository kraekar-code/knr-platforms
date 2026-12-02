import type { ReactNode } from "react";
import { ghostButtonClass } from "./styles";

export { ERROR_MESSAGES } from "@/lib/admin/errors";

/** Says why a list is empty and how to fill it. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl3 border border-dashed border-white/15 px-6 py-10 text-center">
      <p className="font-display text-lg font-semibold text-white">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-mist">{body}</p>
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}

/** Says what failed and offers the next step. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-xl2 border border-coral/40 bg-coral/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-white">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className={`${ghostButtonClass} shrink-0`}>
          Réessayer
        </button>
      ) : null}
    </div>
  );
}
