import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck2,
  Flame,
  type LucideIcon,
} from "lucide-react";

import {
  formatPercent,
  formatShortMonthYear,
  formatShortMonthYearRange,
  formatWholeCurrency,
} from "@/lib/formatters";
import {
  investmentSummary as defaultInvestmentSummary,
  type InvestmentSummary,
  type MonthlyInvestmentItem,
  monthlyInvestmentData,
} from "@/lib/investment-data";
import { cn } from "@/lib/utils";

type InsightTone = "neutral" | "positive" | "negative";

const toneStyles: Record<
  InsightTone,
  { bar: string; icon: string; value: string }
> = {
  neutral: {
    bar: "bg-muted-foreground/60",
    icon: "text-muted-foreground",
    value: "text-foreground",
  },
  positive: {
    bar: "bg-positive",
    icon: "text-positive",
    value: "text-positive",
  },
  negative: {
    bar: "bg-danger",
    icon: "text-danger",
    value: "text-danger",
  },
};

export type InsightCardItem = {
  caption: string;
  detail: string;
  icon: LucideIcon;
  id: "best-month" | "current-month" | "streak" | "worst-month";
  kind: "bar" | "streak";
  magnitudePct: number;
  secondaryValue?: string;
  title: string;
  tone: InsightTone;
  value: string;
};

function getInsightTone(value: number): InsightTone {
  if (value > 0) {
    return "positive";
  }

  if (value < 0) {
    return "negative";
  }

  return "neutral";
}

function getRelativeBarWidth(value: number, maxAbsReturn: number) {
  if (maxAbsReturn <= 0) {
    return 0;
  }

  return Math.max(12, Math.min(100, Math.round((Math.abs(value) / maxAbsReturn) * 100)));
}

export function buildKeyInsightCards(
  investmentSummary: InvestmentSummary,
  monthlyData: MonthlyInvestmentItem[] = [],
): InsightCardItem[] {
  const maxAbsReturn = Math.max(
    1,
    Math.abs(investmentSummary.bestMonth.returnPct),
    Math.abs(investmentSummary.worstMonth.returnPct),
    Math.abs(investmentSummary.currentMonth.returnPct),
    ...monthlyData.map((month) => Math.abs(month.returnPct)),
  );
  const streakMonths = investmentSummary.bestPositiveStreak.months;
  const totalMonths = monthlyData.length;
  const streakDetail =
    streakMonths > 0 &&
    investmentSummary.bestPositiveStreak.start?.date &&
    investmentSummary.bestPositiveStreak.end?.date
      ? formatShortMonthYearRange(
          investmentSummary.bestPositiveStreak.start.date,
          investmentSummary.bestPositiveStreak.end.date,
        )
      : "Sin racha";

  return [
    {
      id: "best-month",
      title: "Mejor mes",
      detail: investmentSummary.bestMonth.date
        ? formatShortMonthYear(investmentSummary.bestMonth.date)
        : "Sin datos",
      value: formatPercent(investmentSummary.bestMonth.returnPct, {
        sign: true,
      }),
      secondaryValue: investmentSummary.bestMonth.date
        ? formatWholeCurrency(investmentSummary.bestMonth.gain, { sign: true })
        : undefined,
      caption: "Mayor rendimiento mensual registrado",
      tone: getInsightTone(investmentSummary.bestMonth.returnPct),
      icon: ArrowUpRight,
      kind: "bar",
      magnitudePct: getRelativeBarWidth(
        investmentSummary.bestMonth.returnPct,
        maxAbsReturn,
      ),
    },
    {
      id: "worst-month",
      title: "Peor mes",
      detail: investmentSummary.worstMonth.date
        ? formatShortMonthYear(investmentSummary.worstMonth.date)
        : "Sin datos",
      value: formatPercent(investmentSummary.worstMonth.returnPct, {
        sign: true,
      }),
      secondaryValue: investmentSummary.worstMonth.date
        ? formatWholeCurrency(investmentSummary.worstMonth.gain, { sign: true })
        : undefined,
      caption: "Menor rendimiento mensual del histórico",
      tone: getInsightTone(investmentSummary.worstMonth.returnPct),
      icon: ArrowDownRight,
      kind: "bar",
      magnitudePct: getRelativeBarWidth(
        investmentSummary.worstMonth.returnPct,
        maxAbsReturn,
      ),
    },
    {
      id: "streak",
      title: "Mejor racha",
      detail: streakDetail,
      value: `${streakMonths} ${streakMonths === 1 ? "mes" : "meses"}`,
      secondaryValue:
        totalMonths > 0 ? `de ${totalMonths}` : undefined,
      caption: "Meses consecutivos cerrados en positivo",
      tone: "neutral",
      icon: Flame,
      kind: "streak",
      magnitudePct:
        totalMonths > 0
          ? Math.min(100, Math.round((streakMonths / totalMonths) * 100))
          : 0,
    },
    {
      id: "current-month",
      title: "Mes actual",
      detail: investmentSummary.currentMonth.date
        ? formatShortMonthYear(investmentSummary.currentMonth.date)
        : "Sin datos",
      value: formatPercent(investmentSummary.currentMonth.returnPct, {
        sign: true,
      }),
      secondaryValue: investmentSummary.currentMonth.date
        ? formatWholeCurrency(investmentSummary.currentMonth.gain, {
            sign: true,
          })
        : undefined,
      caption: "Último cierre contabilizado",
      tone: getInsightTone(investmentSummary.currentMonth.returnPct),
      icon: CalendarCheck2,
      kind: "bar",
      magnitudePct: getRelativeBarWidth(
        investmentSummary.currentMonth.returnPct,
        maxAbsReturn,
      ),
    },
  ];
}

export function StreakSegments({
  monthlyData,
}: {
  monthlyData: MonthlyInvestmentItem[];
}) {
  const recentMonths = monthlyData.slice(-12);

  if (!recentMonths.length) {
    return <div className="h-2 w-full rounded-full bg-secondary" />;
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-2 w-full items-center gap-1"
    >
      {recentMonths.map((month) => (
        <span
          key={month.date}
          className={cn(
            "h-full flex-1 rounded-full",
            month.returnPct > 0
              ? "bg-positive/85"
              : month.returnPct < 0
                ? "bg-danger/85"
                : "bg-muted-foreground/35",
          )}
          title={`${month.month}: ${formatPercent(month.returnPct, { sign: true })}`}
        />
      ))}
    </div>
  );
}

export function InsightsPanel({
  investmentSummary = defaultInvestmentSummary,
  monthlyData = monthlyInvestmentData,
}: {
  embedded?: boolean;
  investmentSummary?: InvestmentSummary;
  monthlyData?: MonthlyInvestmentItem[];
}) {
  const insights = buildKeyInsightCards(investmentSummary, monthlyData);

  return (
    <section
      aria-label="Indicadores clave"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {insights.map((insight) => {
        const Icon = insight.icon;
        const styles = toneStyles[insight.tone];

        return (
          <article
            key={insight.id}
            className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition-colors duration-200 hover:border-input"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-border/80 bg-secondary/75">
                  <Icon
                    className={cn("size-4", styles.icon)}
                    strokeWidth={2}
                  />
                </span>
                <span className="truncate text-xs font-medium tabular-nums text-muted-foreground">
                  {insight.detail}
                </span>
              </div>

              <h2 className="mt-4 text-sm font-medium text-foreground">
                {insight.title}
              </h2>

              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <p
                  className={cn(
                    "whitespace-nowrap text-[1.625rem] font-semibold leading-none tracking-[-0.025em] tabular-nums",
                    styles.value,
                  )}
                >
                  {insight.value}
                </p>
                {insight.secondaryValue ? (
                  <span className="whitespace-nowrap text-xs font-medium tabular-nums text-muted-foreground">
                    {insight.secondaryValue}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="mt-4">
              {insight.kind === "streak" ? (
                <StreakSegments monthlyData={monthlyData} />
              ) : (
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-300",
                      styles.bar,
                    )}
                    style={{ width: `${insight.magnitudePct}%` }}
                  />
                </div>
              )}

              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {insight.caption}
              </p>
            </div>
          </article>
        );
      })}
    </section>
  );
}
