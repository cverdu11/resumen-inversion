import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatPercent,
  formatShortMonthYear,
  formatShortMonthYearRange,
} from "@/lib/formatters";
import {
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

export type InsightRow = {
  detail: string;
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

export function buildKeyInsightRows(
  investmentSummary: InvestmentSummary,
): InsightRow[] {
  const streakMonths = investmentSummary.bestPositiveStreak.months;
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
      title: "Mejor mes",
      detail: investmentSummary.bestMonth.date
        ? formatShortMonthYear(investmentSummary.bestMonth.date)
        : "Sin datos",
      value: formatPercent(investmentSummary.bestMonth.returnPct, {
        sign: true,
      }),
      tone: getInsightTone(investmentSummary.bestMonth.returnPct),
    },
    {
      title: "Peor mes",
      detail: investmentSummary.worstMonth.date
        ? formatShortMonthYear(investmentSummary.worstMonth.date)
        : "Sin datos",
      value: formatPercent(investmentSummary.worstMonth.returnPct, {
        sign: true,
      }),
      tone: getInsightTone(investmentSummary.worstMonth.returnPct),
    },
    {
      title: "Mejor racha",
      detail: streakDetail,
      value: `${streakMonths} ${streakMonths === 1 ? "mes" : "meses"}`,
      tone: "neutral",
    },
    {
      title: "Mes actual",
      detail: investmentSummary.currentMonth.date
        ? formatShortMonthYear(investmentSummary.currentMonth.date)
        : "Sin datos",
      value: formatPercent(investmentSummary.currentMonth.returnPct, {
        sign: true,
      }),
      tone: getInsightTone(investmentSummary.currentMonth.returnPct),
    },
  ];
}

export function InsightsPanel({
  embedded = false,
  investmentSummary = defaultInvestmentSummary,
  monthlyData: _monthlyData = monthlyInvestmentData,
}: {
  embedded?: boolean;
  investmentSummary?: InvestmentSummary;
  monthlyData?: MonthlyInvestmentItem[];
}) {
  void _monthlyData;
  const insights = buildKeyInsightRows(investmentSummary);

  const rows = (
    <div className="flex flex-1 flex-col divide-y divide-border/70">
      {insights.map((insight) => {
        const styles = toneStyles[insight.tone];

        return (
          <div
            key={insight.title}
            className="flex flex-1 items-center justify-between gap-4 py-4 first:pt-2 last:pb-0"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">
                {insight.title}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                {insight.detail}
              </p>
            </div>
            <div
              className={cn(
                "shrink-0 whitespace-nowrap text-right text-base font-semibold tracking-normal tabular-nums",
                styles.value,
              )}
            >
              {insight.value}
            </div>
          </div>
        );
      })}
    </div>
  );

  if (embedded) {
    return (
      <div className="flex h-full flex-col p-6 lg:p-7">
        <h2 className="text-base font-semibold tracking-normal text-foreground">
          Indicadores clave
        </h2>
        <div className="mt-3 flex flex-1 flex-col">{rows}</div>
      </div>
    );
  }

  return (
    <Card className="flex h-full flex-col rounded-xl">
      <CardHeader className="border-b border-border/70 px-6 py-5">
        <CardTitle className="text-base font-semibold text-foreground">
          Indicadores clave
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col px-6 py-3">
        {rows}
      </CardContent>
    </Card>
  );
}
