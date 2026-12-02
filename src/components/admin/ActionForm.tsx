"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/admin/actions";

// A form wired to a server action, showing what happened underneath it.
export function ActionForm({ action, children, className }: { action: (prev: FormState, fd: FormData) => Promise<FormState>; children: ReactNode; className?: string }) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      <p aria-live="polite" className={`text-sm ${state.error ? "mt-3 text-red-300" : state.notice ? "mt-3 text-gold" : ""}`}>
        {state.error ?? state.notice ?? ""}
      </p>
    </form>
  );
}

export function Submit({ children, className = "btn-gold", busy = "Working…" }: { children: ReactNode; className?: string; busy?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${className} disabled:opacity-60`} disabled={pending}>
      {pending ? busy : children}
    </button>
  );
}
