"use client";

import { ChevronDown, LogOut } from "lucide-react";

import { PasswordChangeForm } from "@/components/admin/password-change-form";
import { Button } from "@/components/ui/button";

type PasswordChangeAction = (formData: FormData) => void | Promise<void>;

export function AccountMenu({
  defaultOpen,
  email,
  forceChange,
  initials,
  next,
  panelLabel,
  passwordAction,
  passwordError,
  passwordStatus,
  roleLabel,
}: {
  defaultOpen?: boolean;
  email: string;
  forceChange?: boolean;
  initials: string;
  next: string;
  panelLabel: string;
  passwordAction?: PasswordChangeAction;
  passwordError?: string;
  passwordStatus?: string;
  roleLabel: string;
}) {
  return (
    <details className="group/account" open={defaultOpen ? true : undefined}>
      <summary
        aria-label="Abrir menú de cuenta"
        className="flex min-h-12 w-full cursor-pointer list-none items-center gap-3 rounded-lg border border-border bg-card px-2.5 py-2 text-left transition-colors hover:bg-secondary sm:w-[320px] [&::-webkit-details-marker]:hidden"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-sm font-semibold text-foreground ring-1 ring-border">
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium text-muted-foreground">
            {roleLabel}
          </span>
          <span className="block truncate text-sm font-semibold text-card-foreground">
            {email}
          </span>
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open/account:rotate-180"
          strokeWidth={1.9}
        />
      </summary>

      <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-lg border border-input bg-popover p-2 shadow-xl sm:left-auto sm:w-[360px]">
        <div className="rounded-md bg-background/60 px-4 py-4 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-md bg-secondary text-base font-semibold text-foreground ring-1 ring-border">
            {initials}
          </span>
          <p className="mt-2.5 text-sm font-semibold text-card-foreground">
            {panelLabel}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {email}
          </p>
        </div>

        <div className="mt-2 flex flex-col gap-1">
          <PasswordChangeForm
            forceChange={forceChange}
            next={next}
            passwordAction={passwordAction}
            passwordError={passwordError}
            passwordStatus={passwordStatus}
          />
          <form action="/auth/signout" method="post">
            <Button
              className="h-11 w-full justify-start rounded-md px-3 text-sm"
              variant="ghost"
              type="submit"
            >
              <LogOut data-icon="inline-start" strokeWidth={1.9} />
              Salir
            </Button>
          </form>
        </div>
      </div>
    </details>
  );
}
