import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LockKeyhole, Mail } from "lucide-react";

import { login } from "@/app/login/actions";
import { OilDropIcon } from "@/components/landing/oil-drop-icon";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Acceso trader | Resumen de Inversión",
  description: "Acceso privado al panel trader",
};

type LoginPageProps = {
  searchParams?: Promise<{
    error?: string;
    next?: string;
  }>;
};

function getErrorMessage(error?: string) {
  if (error === "missing") {
    return "Introduce email y contraseña.";
  }

  if (error === "unauthorized") {
    return "Tu usuario no tiene acceso al panel trader.";
  }

  if (error === "invalid") {
    return "Email o contraseña incorrectos.";
  }

  return null;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: isTrader } = await supabase.rpc("is_trader");

    if (isTrader) {
      redirect(params?.next?.startsWith("/") ? params.next : "/admin");
    }
  }

  const errorMessage = getErrorMessage(params?.error);
  const next = params?.next?.startsWith("/") ? params.next : "/admin";

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-background px-4 py-8 text-foreground sm:px-6 sm:py-12">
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
          <CardHeader className="px-6 pb-1 pt-6">
            <CardTitle className="text-2xl font-semibold text-foreground">
              <h1>Acceso trader</h1>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-6 pb-6 pt-4">
            {errorMessage ? (
              <div
                className="mb-4 rounded-2xl border border-danger/35 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
                role="alert"
              >
                {errorMessage}
              </div>
            ) : null}

            <form action={login} className="flex flex-col gap-4">
              <input type="hidden" name="next" value={next} />
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Email
                </span>
                <span className="relative">
                  <Mail
                    className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    strokeWidth={1.9}
                  />
                  <Input
                    className="h-11 rounded-full pl-11 pr-4"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="trader@email.com"
                    required
                  />
                </span>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Contraseña
                </span>
                <span className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    strokeWidth={1.9}
                  />
                  <Input
                    className="h-11 rounded-full pl-11 pr-4"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                  />
                </span>
              </label>
              <a
                className="-mt-1 self-end text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
                href="/recuperar-contrasena?role=trader"
              >
                ¿Olvidaste tu contraseña?
              </a>
              <Button
                type="submit"
                size="lg"
                className="mt-1 h-11 w-full rounded-full"
              >
                Entrar al panel
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
