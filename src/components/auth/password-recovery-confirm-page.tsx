"use client";

import { useState } from "react";
import { KeyRound, LoaderCircle } from "lucide-react";
import Link from "next/link";

import { BackToLogin, RecoveryShell } from "@/components/auth/recovery-shell";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type ConfirmState = "checking" | "ready" | "confirming" | "invalid";

type PasswordRecoveryConfirmPageProps = {
  tokenHash: string | null;
  isRecovery: boolean;
};

const INVALID_LINK_MESSAGE =
  "El enlace de recuperación no es válido o ha caducado. Solicita uno nuevo.";

export function PasswordRecoveryConfirmPage({
  tokenHash,
  isRecovery,
}: PasswordRecoveryConfirmPageProps) {
  const isValidLink = Boolean(tokenHash && isRecovery);
  const [confirmState, setConfirmState] = useState<ConfirmState>(
    isValidLink ? "ready" : "invalid",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(
    isValidLink ? null : INVALID_LINK_MESSAGE,
  );

  async function handleConfirm() {
    if (!tokenHash) {
      setErrorMessage(INVALID_LINK_MESSAGE);
      setConfirmState("invalid");
      return;
    }

    setErrorMessage(null);
    setConfirmState("confirming");

    try {
      const supabase = createClient({
        auth: { detectSessionInUrl: false },
        isSingleton: false,
      });
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: "recovery",
      });

      if (error || !data.session) {
        throw new Error("Recovery token could not be verified.");
      }

      window.location.assign("/?recovery=ready");
    } catch {
      setErrorMessage(INVALID_LINK_MESSAGE);
      setConfirmState("invalid");
    }
  }

  if (confirmState === "checking" || confirmState === "confirming") {
    return (
      <RecoveryShell>
        <div className="flex items-start gap-3">
          <LoaderCircle className="mt-0.5 size-5 shrink-0 animate-spin text-muted-foreground" />
          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              {confirmState === "confirming"
                ? "Validando tu enlace"
                : "Preparando tu recuperación"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {confirmState === "confirming"
                ? "Un momento, estamos comprobando el enlace."
                : "Un momento, estamos preparando el cambio de contraseña."}
            </p>
          </div>
        </div>
      </RecoveryShell>
    );
  }

  if (confirmState === "invalid") {
    return (
      <RecoveryShell>
        <div>
          <div className="grid size-11 place-items-center rounded-full border border-danger/35 bg-danger-soft text-danger">
            <KeyRound className="size-5" strokeWidth={1.9} />
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-foreground">
            Enlace no válido
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {errorMessage}
          </p>
          <Button asChild className="mt-5 h-11 w-full rounded-full" size="lg">
            <Link href="/recuperar-contrasena">Solicitar otro enlace</Link>
          </Button>
          <BackToLogin />
        </div>
      </RecoveryShell>
    );
  }

  return (
    <RecoveryShell>
      <div>
        <div className="grid size-11 place-items-center rounded-full border border-border bg-secondary text-muted-foreground">
          <KeyRound className="size-5" strokeWidth={1.9} />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-foreground">
          Confirma tu recuperación
        </h1>
        <Button
          className="mt-5 h-11 w-full rounded-full"
          size="lg"
          type="button"
          onClick={handleConfirm}
        >
          Elegir nueva contraseña
        </Button>
        <BackToLogin />
      </div>
    </RecoveryShell>
  );
}
