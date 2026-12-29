"use client";

import { FormEvent, useState } from "react";
import { Check, Mail } from "lucide-react";

import { requestPasswordRecovery } from "@/app/recuperar-contrasena/actions";
import { BackToLogin, RecoveryShell } from "@/components/auth/recovery-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PasswordRecoveryRequestForm() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("idle");
    setIsSubmitting(true);

    try {
      const result = await requestPasswordRecovery(
        new FormData(event.currentTarget),
      );

      setStatus(result.ok ? "success" : "error");
    } catch {
      setStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <RecoveryShell>
      {status === "success" ? (
        <div>
          <div className="grid size-11 place-items-center rounded-full border border-positive/30 bg-positive-soft text-positive">
            <Check className="size-5" strokeWidth={2.2} />
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-foreground">
            Revisa tu correo
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Si el correo está registrado, recibirás un enlace para elegir una
            nueva contraseña.
          </p>
          <BackToLogin />
        </div>
      ) : (
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            Recupera tu acceso
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Introduce tu correo y te enviaremos un enlace para elegir una nueva
            contraseña.
          </p>

          <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Correo electrónico
              </span>
              <span className="relative">
                <Mail
                  className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.9}
                />
                <Input
                  className="h-11 rounded-full pl-11 pr-4"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="inversor@email.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </span>
            </label>

            {status === "error" ? (
              <p
                className="rounded-2xl border border-danger/35 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
                role="alert"
              >
                No se pudo enviar el enlace ahora. Comprueba el correo e
                inténtalo de nuevo en unos minutos.
              </p>
            ) : null}

            <Button
              className="mt-1 h-11 w-full rounded-full"
              size="lg"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Enviando..." : "Enviar enlace"}
            </Button>
          </form>

          <BackToLogin />
        </div>
      )}
    </RecoveryShell>
  );
}
