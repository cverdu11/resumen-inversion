import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  Clock3,
  Flame,
  Target,
  Trophy,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPercent } from "@/lib/formatters";
import {
  getPreviousMonthLabel,
  investmentSummary as defaultInvestmentSummary,
  type InvestmentSummary,
  type MonthlyInvestmentItem,
  monthlyInvestmentData,
} from "@/lib/investment-data";
import { cn } from "@/lib/utils";

type InsightTone = "neutral" | "positive" | "negative";

const toneStyles: Record<InsightTone, { value: string }> = {
  neutral: {
    value: "text-foreground",
  },
  positive: {
    value: "text-positive",
  },
  negative: {
    value: "text-danger",
  },
};

type InsightItem = {
  icon: LucideIcon;
  title: string;
  detail: string;
  value: string;
  tone: InsightTone;
};

function getLatestTwelveLabel(
  monthlyData: MonthlyInvestmentItem[],
  fallbackLabel: string,
) {
  const latestTwelve = monthlyData.slice(-12);

  if (latestTwelve.length <= 1) {
    return fallbackLabel;
  }

  return `${latestTwelve[0].month} - ${latestTwelve.at(-1)?.month}`;
}

function getInsightTone(value: number): InsightTone {
  if (value > 0) {
    return "positive";
  }

  if (value < 0) {
    return "negative";
  }

  return "neutral";
}

export function InsightsPanel({
  investmentSummary = defaultInvestmentSummary,
  monthlyData = monthlyInvestmentData,
}: {
  investmentSummary?: InvestmentSummary;
  monthlyData?: MonthlyInvestmentItem[];
}) {
  const maxDrawdownPeriod = monthlyData.length
    ? getPreviousMonthLabel(monthlyData, investmentSummary.maxDrawdown)
    : "Sin datos";
  const insights: InsightItem[] = [
    {
      icon: Trophy,
      title: "Mejor mes",
      detail: investmentSummary.bestMonth.month,
      value: formatPercent(investmentSummary.bestMonth.returnPct, {
        sign: true,
      }),
      tone: getInsightTone(investmentSummary.bestMonth.returnPct),
    },
    {
      icon: Target,
      title: "Peor mes",
      detail: investmentSummary.worstMonth.month,
      value: formatPercent(investmentSummary.worstMonth.returnPct, {
        sign: true,
      }),
      tone: getInsightTone(investmentSummary.worstMonth.returnPct),
    },
    {
      icon: TrendingUp,
      title: "Mejor racha",
      detail: investmentSummary.bestPositiveStreak.label || "Sin racha",
      value: `${investmentSummary.bestPositiveStreak.months} meses`,
      tone: getInsightTone(investmentSummary.bestPositiveStreak.months),
    },
    {
      icon: TrendingDown,
      title: "Máxima caída",
      detail: maxDrawdownPeriod,
      value: formatPercent(investmentSummary.maxDrawdownPct, { sign: true }),
      tone: getInsightTone(investmentSummary.maxDrawdownPct),
    },
    {
      icon: CalendarDays,
      title: "Mes actual",
      detail: investmentSummary.currentMonth.month,
      value: formatPercent(investmentSummary.currentMonth.returnPct, {
        sign: true,
      }),
      tone: getInsightTone(investmentSummary.currentMonth.returnPct),
    },
    {
      icon: Clock3,
      title: "Rentabilidad últimos 12 meses",
      detail: getLatestTwelveLabel(
        monthlyData,
        investmentSummary.currentMonth.month,
      ),
      value: formatPercent(investmentSummary.lastTwelveMonthsReturnPct, {
        sign: true,
      }),
      tone: getInsightTone(investmentSummary.lastTwelveMonthsReturnPct),
    },
  ];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex-row items-center gap-3 border-b p-5">
        <Flame className="size-5 text-muted-foreground" strokeWidth={1.9} />
        <CardTitle className="text-base font-semibold uppercase">
          Indicadores clave
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 p-0">
        <div className="flex flex-1 flex-col">
          {insights.map((insight) => {
            const styles = toneStyles[insight.tone];
            const Icon = insight.icon;

            return (
              <div
                key={insight.title}
                className="grid flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b px-5 py-4 last:border-b-0"
              >
                <div className="grid size-10 place-items-center rounded-md border border-border bg-secondary">
                  <Icon className="size-4 text-muted-foreground" strokeWidth={1.9} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-card-foreground/88">
                    {insight.title}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-muted-foreground sm:text-sm">
                    {insight.detail}
                  </p>
                </div>
                <div
                  className={cn(
                    "text-right text-base font-semibold tracking-normal tabular-nums",
                    styles.value,
                  )}
                >
                  {insight.value}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
