"use client";

import { useEffect, useState } from "react";

import { OilDropIcon } from "@/components/landing/oil-drop-icon";
import type { OilQuote } from "@/lib/oil-quote";

const quoteRefreshMs = 60_000;

type QuoteStatus = "error" | "loading" | "ready";

const priceFormatter = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

const timeFormatter = new Intl.DateTimeFormat("es-ES", {
  hour: "2-digit",
  minute: "2-digit",
});

function formatUpdatedAt(updatedAt: string) {
  return timeFormatter.format(new Date(updatedAt));
}

function useOilQuote(enabled = true) {
  const [quote, setQuote] = useState<OilQuote | null>(null);
  const [status, setStatus] = useState<QuoteStatus>("loading");

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let isMounted = true;

    async function loadQuote() {
      try {
        const response = await fetch("/api/oil-quote");

        if (!response.ok) {
          throw new Error("Quote request failed");
        }

        const nextQuote = (await response.json()) as OilQuote;

        if (!isMounted) {
          return;
        }

        setQuote(nextQuote);
        setStatus("ready");
      } catch {
        if (isMounted) {
          setStatus("error");
        }
      }
    }

    void loadQuote();
    const intervalId = window.setInterval(loadQuote, quoteRefreshMs);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [enabled]);

  return { quote, status };
}

export function LiveOilQuoteInline() {
  const { quote, status } = useOilQuote();

  const priceLabel = quote
    ? priceFormatter.format(quote.price)
    : status === "error"
      ? "N/D"
      : "--,--";

  return (
    <span
      aria-live="polite"
      className="inline-block min-w-[11ch] tabular-nums text-foreground"
    >
      {priceLabel} USD/BBL
    </span>
  );
}

export function LiveOilQuoteCard() {
  const { quote, status } = useOilQuote();

  const priceLabel = quote ? priceFormatter.format(quote.price) : "--,--";
  const delayLabel =
    status === "error"
      ? "Sin conexión"
      : !quote
        ? "Conectando..."
        : quote.delayMinutes
          ? `Diferido ${quote.delayMinutes} min`
          : "En directo";
  const title = quote
    ? `Proveedor: ${quote.provider} (${quote.providerSymbol}). Modo: ${
        quote.updateMode ?? "actualizado"
      }.`
    : "Cotización pendiente de conectar.";

  return (
    <section
      aria-label="Cotización de crudo WTI"
      className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4"
      title={title}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-secondary text-foreground">
          <OilDropIcon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            Crudo WTI (CL1!)
          </p>
          <div className="mt-0.5 flex min-h-4 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
            <span>{delayLabel}</span>
            {quote ? (
              <span className="tabular-nums">
                {formatUpdatedAt(quote.updatedAt)}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p
          aria-live="polite"
          className="min-w-[5ch] text-2xl font-semibold leading-none tabular-nums text-foreground"
        >
          {priceLabel}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">USD/BBL</p>
      </div>
    </section>
  );
}
