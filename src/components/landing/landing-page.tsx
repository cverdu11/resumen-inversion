import type { LucideIcon } from "lucide-react";
import { LockKeyhole, Mail } from "lucide-react";

import { PasswordRecoveryScreen } from "@/components/auth/password-recovery-screen";
import { LiveOilQuoteCard } from "@/components/landing/live-oil-quote-card";
import { OilDropIcon } from "@/components/landing/oil-drop-icon";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type LoginRole = "trader" | "investor";

function getSelectedRole(role?: string): LoginRole {
  return role === "investor" ? "investor" : "trader";
}

function getLoginMessage(error?: string, status?: string) {
  if (status === "signed_out") {
    return {
      tone: "success" as const,
      text: "Sesión cerrada correctamente.",
    };
  }

  if (status === "password_reset") {
    return {
      tone: "success" as const,
      text: "Contraseña actualizada. Ya puedes iniciar sesión.",
    };
  }

  if (error === "missing") {
    return {
      tone: "error" as const,
      text: "Introduce usuario y contraseña.",
    };
  }

  if (error === "invalid") {
    return {
      tone: "error" as const,
      text: "Usuario o contraseña incorrectos.",
    };
  }

  if (error === "unauthorized_trader") {
    return {
      tone: "error" as const,
      text: "Este usuario no tiene acceso al panel trader.",
    };
  }

  if (error === "unauthorized_investor") {
    return {
      tone: "error" as const,
      text: "Este usuario no está vinculado a ningún inversor.",
    };
  }

  if (error === "session_required") {
    return {
      tone: "error" as const,
      text: "Inicia sesión para acceder al panel seleccionado.",
    };
  }

  if (error === "server") {
    return {
      tone: "error" as const,
      text: "No se pudo validar el acceso. Comprueba tu conexión e inténtalo de nuevo.",
    };
  }

  return null;
}

function LoginField({
  icon: Icon,
  label,
  name,
  placeholder,
  type = "text",
}: {
  icon: LucideIcon;
  label: string;
  name: string;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="relative">
        <Icon
          className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.9}
        />
        <Input
          className="h-11 rounded-full pl-11 pr-4"
          name={name}
          type={type}
          placeholder={placeholder}
          autoComplete={name === "email" ? "username" : "current-password"}
          required
        />
      </span>
    </label>
  );
}

function AccessChoice({
  label,
  value,
  defaultChecked,
}: {
  label: string;
  value: LoginRole;
  defaultChecked?: boolean;
}) {
  return (
    <label className="relative flex h-10 cursor-pointer items-center justify-center rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors has-[:checked]:bg-secondary has-[:checked]:text-foreground hover:text-foreground">
      <input
        className="sr-only"
        type="radio"
        name="role"
        value={value}
        defaultChecked={defaultChecked}
      />
      {label}
    </label>
  );
}

export function LandingPage({
  loginError,
  loginStatus,
  role,
}: {
  loginError?: string;
  loginStatus?: string;
  role?: string;
}) {
  const selectedRole = getSelectedRole(role);
  const message = getLoginMessage(loginError, loginStatus);
  const recoveryHref = `/recuperar-contrasena?role=${selectedRole}`;

  return (
    <>
      <PasswordRecoveryScreen />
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
                <h1>Acceso privado</h1>
              </CardTitle>
            </CardHeader>

            <CardContent className="px-6 pb-6 pt-4">
              <form
                action="/auth/login"
                className="flex flex-col gap-4"
                method="post"
              >
                <div
                  role="radiogroup"
                  aria-label="Tipo de acceso"
                  className="grid grid-cols-2 gap-1 rounded-full border border-border bg-background p-1"
                >
                  <AccessChoice
                    label="Trader"
                    value="trader"
                    defaultChecked={selectedRole === "trader"}
                  />
                  <AccessChoice
                    label="Inversor"
                    value="investor"
                    defaultChecked={selectedRole === "investor"}
                  />
                </div>

                {message ? (
                  <div
                    className={
                      message.tone === "success"
                        ? "rounded-2xl border border-positive/30 bg-positive-soft px-4 py-3 text-sm font-medium text-positive"
                        : "rounded-2xl border border-danger/35 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
                    }
                    role={message.tone === "error" ? "alert" : "status"}
                  >
                    {message.text}
                  </div>
                ) : null}

                <LoginField
                  icon={Mail}
                  label="Usuario"
                  name="email"
                  placeholder="usuario@email.com"
                />
                <LoginField
                  icon={LockKeyhole}
                  label="Contraseña"
                  name="password"
                  type="password"
                />

                <a
                  className="-mt-1 self-end text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
                  href={recoveryHref}
                >
                  ¿Olvidaste tu contraseña?
                </a>

                <Button
                  className="mt-1 h-11 w-full rounded-full"
                  size="lg"
                  type="submit"
                >
                  Entrar al panel
                </Button>
              </form>
            </CardContent>
          </Card>

          <LiveOilQuoteCard />
        </div>
      </main>
    </>
  );
}
