"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Check, KeyRound, LoaderCircle, LockKeyhole } from "lucide-react";
import Link from "next/link";

import {
  BackToLogin,
  RecoveryShell,
} from "@/components/auth/recovery-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type RecoveryState = "idle" | "loading" | "ready" | "invalid" | "updated";

type RecoveryUrlParams = {
  accessToken: string | null;
  refreshToken: string | null;
  code: string | null;
  isPreparedSession: boolean;
  isRecovery: boolean;
};

function readRecoveryUrlParams(): RecoveryUrlParams {
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const searchParams = new URLSearchParams(window.location.search);
  const type = hashParams.get("type") ?? searchParams.get("type");
  const code = searchParams.get("code");
  const isPreparedSession = searchParams.get("recovery") === "ready";

  return {
    accessToken: hashParams.get("access_token") ?? searchParams.get("access_token"),
    refreshToken:
      hashParams.get("refresh_token") ?? searchParams.get("refresh_token"),
    code,
    isPreparedSession,
    isRecovery: type === "recovery" || Boolean(code) || isPreparedSession,
  };
}

function clearRecoveryUrl() {
  const url = new URL(window.location.href);

  url.hash = "";
  for (const key of [
    "access_token",
    "refresh_token",
    "expires_at",
    "expires_in",
    "token_type",
    "type",
    "code",
    "error",
    "error_code",
    "error_description",
    "recovery",
  ]) {
    url.searchParams.delete(key);
  }

  window.history.replaceState(null, document.title, `${url.pathname}${url.search}`);
}

export function PasswordRecoveryScreen() {
  const [recoveryState, setRecoveryState] = useState<RecoveryState>("idle");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const clientRef = useRef<ReturnType<typeof createClient> | null>(null);

  useEffect(() => {
    const params = readRecoveryUrlParams();

    if (!params.isRecovery) {
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const markReady = () => {
      if (!cancelled) {
        setFormError(null);
        setRecoveryState("ready");
      }
    };

    const initializeRecovery = async () => {
      setRecoveryState("loading");
      clearRecoveryUrl();

      try {
        const supabase = createClient({
          auth: { detectSessionInUrl: false },
          isSingleton: false,
        });
        clientRef.current = supabase;

        const { data: authListener } = supabase.auth.onAuthStateChange(
          (event, session) => {
            if (event === "PASSWORD_RECOVERY" && session) {
              markReady();
            }
          },
        );
        unsubscribe = () => authListener.subscription.unsubscribe();

        if (params.isPreparedSession) {
          const { data, error } = await supabase.auth.getSession();

          if (error || !data.session) {
            throw new Error("Prepared recovery session is missing.");
          }
        } else if (params.code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(
            params.code,
          );

          if (error || !data.session) {
            throw new Error("Recovery code could not be exchanged.");
          }
        } else if (params.accessToken && params.refreshToken) {
          const { data, error } = await supabase.auth.setSession({
            access_token: params.accessToken,
            refresh_token: params.refreshToken,
          });

          if (error || !data.session) {
            throw new Error("Recovery session could not be established.");
          }
        } else {
          throw new Error("Recovery link is missing its session.");
        }

        markReady();
      } catch {
        if (!cancelled) {
          setFormError(
            "El enlace de recuperación no es válido o ha caducado. Solicita uno nuevo.",
          );
          setRecoveryState("invalid");
        }
      }
    };

    void initializeRecovery();

    return () => {
      cancelled = true;
      unsubscribe?.();
      clientRef.current = null;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (password.length < 8) {
      setFormError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (password !== confirmation) {
      setFormError("Las contraseñas no coinciden.");
      return;
    }

    const supabase = clientRef.current;

    if (!supabase) {
      setFormError("El enlace de recuperación no está listo. Solicita uno nuevo.");
      setRecoveryState("invalid");
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setFormError(
          "No se pudo actualizar la contraseña. Solicita un enlace nuevo e inténtalo otra vez.",
        );
        return;
      }

      await supabase.auth.signOut();
      setPassword("");
      setConfirmation("");
      setRecoveryState("updated");
    } catch {
      setFormError(
        "No se pudo actualizar la contraseña. Solicita un enlace nuevo e inténtalo otra vez.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (recoveryState === "idle") {
    return null;
  }

  if (recoveryState === "loading") {
    return (
      <RecoveryShell>
        <div className="flex items-start gap-3">
          <LoaderCircle className="mt-0.5 size-5 shrink-0 animate-spin text-muted-foreground" />
          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              Validando tu enlace
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Un momento, estamos preparando el cambio de contraseña.
            </p>
          </div>
        </div>
      </RecoveryShell>
    );
  }

  if (recoveryState === "invalid") {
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
            {formError ??
              "El enlace de recuperación no es válido o ha caducado. Solicita uno nuevo."}
          </p>
          <Button asChild className="mt-5 h-11 w-full rounded-full" size="lg">
            <Link href="/recuperar-contrasena">Solicitar otro enlace</Link>
          </Button>
          <BackToLogin />
        </div>
      </RecoveryShell>
    );
  }

  if (recoveryState === "updated") {
    return (
      <RecoveryShell>
        <div>
          <div className="grid size-11 place-items-center rounded-full border border-positive/30 bg-positive-soft text-positive">
            <Check className="size-5" strokeWidth={2.2} />
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-foreground">
            Contraseña actualizada
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Ya puedes entrar con tu nueva contraseña.
          </p>
          <Button
            className="mt-5 h-11 w-full rounded-full"
            size="lg"
            type="button"
            onClick={() =>
              window.location.assign("/?role=investor&login_status=password_reset")
            }
          >
            Ir al inicio de sesión
          </Button>
        </div>
      </RecoveryShell>
    );
  }

  return (
    <RecoveryShell>
      <div>
        <div className="grid size-11 place-items-center rounded-full border border-border bg-secondary text-muted-foreground">
          <LockKeyhole className="size-5" strokeWidth={1.9} />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-foreground">
          Crea tu nueva contraseña
        </h1>

        <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Nueva contraseña
            </span>
            <Input
              className="h-11 rounded-full px-4"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Repite la contraseña
            </span>
            <Input
              className="h-11 rounded-full px-4"
              type="password"
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              required
            />
          </label>

          {formError ? (
            <p
              className="rounded-2xl border border-danger/35 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
              role="alert"
            >
              {formError}
            </p>
          ) : null}

          <Button
            className="mt-1 h-11 w-full rounded-full"
            size="lg"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Guardando..." : "Guardar contraseña"}
          </Button>
        </form>
        <BackToLogin />
      </div>
    </RecoveryShell>
  );
}
