import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { OilDropIcon } from "@/components/landing/oil-drop-icon";
import { Card, CardContent } from "@/components/ui/card";

export function RecoveryShell({ children }: { children: ReactNode }) {
  return (
    <main className="fixed inset-0 z-[100] overflow-y-auto bg-background text-foreground">
      <div className="flex min-h-[100dvh] items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex w-full max-w-md flex-col gap-4">
          <header className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground"
            >
              <OilDropIcon className="size-5" />
            </span>
            <span className="text-base font-semibold text-foreground">
              Oro Negro
            </span>
          </header>

          <Card className="rounded-2xl">
            <CardContent className="p-6">{children}</CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

export function BackToLogin() {
  return (
    <Link
      className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
      href="/?role=investor"
    >
      <ArrowLeft className="size-4" strokeWidth={1.8} />
      Volver al inicio de sesión
    </Link>
  );
}
