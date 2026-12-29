"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import {
  ArrowUpDown,
  BarChart3,
  CalendarDays,
  ChevronDown,
  Clock3,
  Coins,
  Database,
  Info,
  LogOut,
  Target,
  Trophy,
  TrendingDown,
  TrendingUp,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { changeInvestorPassword } from "@/app/inversor/actions";
import { PasswordChangeForm } from "@/components/admin/password-change-form";
import { AccountMenu } from "@/components/dashboard/account-menu";
import { InsightsPanel } from "@/components/dashboard/insights-panel";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { MonthlySummaryTable } from "@/components/dashboard/monthly-summary-table";
import { OilDropIcon } from "@/components/landing/oil-drop-icon";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  capitalMovements as defaultCapitalMovements,
  dataUpdatedAt as defaultDataUpdatedAt,
  filterDataByRange,
  getPreviousMonthLabel,
  investmentSummary as defaultInvestmentSummary,
  type CapitalMovementItem,
  type InvestmentSummary,
  type MonthlyInvestmentItem,
  monthlyInvestmentData,
  type RangeKey,
  rangeOptions,
  type WeeklyInvestmentItem,
  weeklyInvestmentData,
} from "@/lib/investment-data";
import {
  formatCompactSpanishMonth,
  formatMonthOnly,
  formatPercent,
  formatShortDate,
  formatWholeCurrency,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

const InvestmentChartCard = dynamic(
  () =>
    import("@/components/dashboard/investment-chart").then(
      (mod) => mod.InvestmentChartCard,
    ),
  {
    ssr: false,
    loading: () => <ChartLoadingCard />,
  },
);

function ChartLoadingCard() {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-col gap-3 p-4 sm:gap-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <CardTitle className="text-sm font-semibold uppercase sm:text-base">
          Evolución del valor de la inversión
        </CardTitle>
        <div className="h-9 w-52 rounded-md border border-border bg-secondary/50" />
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
        <div className="mb-4 flex flex-col gap-3 sm:mb-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm sm:gap-5">
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="h-0.5 w-9 rounded-full bg-muted-foreground/45" />
              Valor actual
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="h-0.5 w-9 rounded-full border-t border-dashed border-muted-foreground/45" />
              Capital neto aportado
            </div>
          </div>
        </div>
        <div className="h-[320px] rounded-md border border-border bg-muted/35 sm:h-[430px]" />
      </CardContent>
    </Card>
  );
}

export type InvestmentDashboardData = {
  capitalMovements: CapitalMovementItem[];
  dataUpdatedAt: string;
  monthlyData: MonthlyInvestmentItem[];
  summary: InvestmentSummary;
  weeklyData: WeeklyInvestmentItem[];
};

type InvestmentDashboardProps = {
  dashboardData?: InvestmentDashboardData;
  investorName?: string;
  loginStatus?: string;
  passwordError?: string;
  passwordStatus?: string;
  requiresPasswordChange?: boolean;
  subtitle?: string;
  title?: string;
  userEmail?: string;
};

type MobileInvestorTab = "chart" | "insights" | "monthly" | "summary";

const mobileInvestorTabs: Array<{
  icon: LucideIcon;
  id: MobileInvestorTab;
  label: string;
}> = [
  {
    icon: Target,
    id: "summary",
    label: "Resumen",
  },
  {
    icon: BarChart3,
    id: "chart",
    label: "Gráfico",
  },
  {
    icon: TrendingUp,
    id: "insights",
    label: "Indicadores",
  },
  {
    icon: CalendarDays,
    id: "monthly",
    label: "Mensual",
  },
];

function getKpiTone(value: number) {
  if (value > 0) {
    return "positive" as const;
  }

  if (value < 0) {
    return "negative" as const;
  }

  return "neutral" as const;
}

type MobileMetricTone = "negative" | "neutral" | "positive";

type MobileMetricCardProps = {
  explanation?: string;
  helper: string;
  icon: LucideIcon;
  infoSide?: "left" | "right";
  isInfoOpen?: boolean;
  label: string;
  onInfoToggle?: () => void;
  tone: MobileMetricTone;
  value: string;
};

type MobileInsightCardProps = {
  detail: string;
  icon: LucideIcon;
  title: string;
  tone: MobileMetricTone;
  value: string;
};

type MobileChartPoint = {
  accumulatedReturnPct: number;
  date: string;
  id: string;
  invested: number;
  isMonthStart: boolean;
  monthDate: string;
  monthLabel: string;
  monthlyReturnPct: number;
  value: number;
};

type MobileChartSeries = {
  highPoint?: MobileChartPoint;
  latestPoint?: MobileChartPoint;
  lowPoint?: MobileChartPoint;
  periodLabel: string;
  points: MobileChartPoint[];
  rangeReturnPct: number;
};

type MobileChartGeometry = {
  areaPath: string;
  gridLines: Array<{ y: number; label: string }>;
  linePath: string;
  latest?: { x: number; y: number };
  markers: Array<{ monthDate: string; point: MobileChartPoint; x: number; y: number }>;
  ticks: Array<{ label: string; x: number }>;
};

type MobileChartCardProps = {
  currentValue: string;
  onRangeChange: (range: RangeKey) => void;
  range: RangeKey;
  series: MobileChartSeries;
  totalReturnDisplay: string;
};

type MobileMonthlySortOrder = "newest" | "oldest";

type MobileMonthlyCardProps = {
  isExpanded: boolean;
  month: MonthlyInvestmentItem;
  onToggle: () => void;
  weeks: WeeklyInvestmentItem[];
};

const mobileChartRangeOptions = rangeOptions.filter((option) =>
  ["3M", "6M", "12M", "TODO"].includes(option),
);

function parseMobileRangeFromUrl(): RangeKey {
  if (typeof window === "undefined") {
    return "TODO";
  }

  const rawRange = new URLSearchParams(window.location.search)
    .get("range")
    ?.trim()
    .toUpperCase();

  const matchedRange = mobileChartRangeOptions.find(
    (option) => option === rawRange,
  );

  return matchedRange ?? "TODO";
}

const mobileRangeListeners = new Set<() => void>();

function subscribeToMobileRange(listener: () => void) {
  mobileRangeListeners.add(listener);
  window.addEventListener("popstate", listener);

  return () => {
    mobileRangeListeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

function getMobileRangeServerSnapshot(): RangeKey {
  return "TODO";
}

function syncMobileRangeToUrl(nextRange: RangeKey) {
  if (typeof window === "undefined") {
    return;
  }

  const url = new URL(window.location.href);

  if (nextRange === "TODO") {
    url.searchParams.delete("range");
  } else {
    url.searchParams.set("range", nextRange);
  }

  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${url.search}${url.hash}`,
  );
  mobileRangeListeners.forEach((listener) => listener());
}

const mobileMetricToneStyles: Record<
  MobileMetricTone,
  {
    value: string;
  }
> = {
  negative: {
    value: "text-danger",
  },
  neutral: {
    value: "text-foreground",
  },
  positive: {
    value: "text-positive",
  },
};

function getInvestorInitials(name: string | undefined, email: string) {
  const trimmedName = name?.trim();

  if (trimmedName) {
    const nameParts = trimmedName.split(/\s+/).filter(Boolean);

    if (nameParts.length > 1) {
      return `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase();
    }

    return trimmedName.slice(0, 2).toUpperCase();
  }

  return email.trim().slice(0, 2).toUpperCase() || "IN";
}

function getLatestTwelveLabel(
  monthlyDataItems: MonthlyInvestmentItem[],
  fallbackLabel: string,
) {
  const latestTwelve = monthlyDataItems.slice(-12);

  if (latestTwelve.length <= 1) {
    return fallbackLabel;
  }

  return `${latestTwelve[0].month} - ${latestTwelve.at(-1)?.month}`;
}

function formatMobileWeekRange(startDate: string, endDate: string) {
  return `${formatShortDate(startDate)} - ${formatShortDate(endDate)}`;
}

function formatMobileWeeksCount(weeks: WeeklyInvestmentItem[]) {
  if (!weeks.length) {
    return "Sin semanas";
  }

  return `${weeks.length} ${weeks.length === 1 ? "semana" : "semanas"}`;
}

function formatMobileAxisValue(value: number) {
  return `${Math.round(value / 1000)}K`;
}

function getCompoundReturnPct(items: MonthlyInvestmentItem[]) {
  return (
    (items.reduce((factor, item) => factor * (1 + item.returnPct / 100), 1) -
      1) *
    100
  );
}

function getWeeklyItemsForMonth(
  monthDate: string,
  weeklyDataItems: WeeklyInvestmentItem[],
) {
  return weeklyDataItems.filter((item) => item.monthDate === monthDate);
}

function buildMobileChartSeries(
  monthlyDataItems: MonthlyInvestmentItem[],
  weeklyDataItems: WeeklyInvestmentItem[],
  range: RangeKey,
): MobileChartSeries {
  const visibleMonths = filterDataByRange(monthlyDataItems, range);
  const accumulatedReturnByMonth = new Map<string, number>();
  let accumulatedFactor = 1;

  monthlyDataItems.forEach((month) => {
    accumulatedFactor *= 1 + month.returnPct / 100;
    accumulatedReturnByMonth.set(month.date, (accumulatedFactor - 1) * 100);
  });

  const points = visibleMonths.flatMap<MobileChartPoint>((month) => {
    const accumulatedReturnPct = accumulatedReturnByMonth.get(month.date) ?? 0;
    const monthLabel = formatCompactSpanishMonth(month.date);
    const weeklyItems = getWeeklyItemsForMonth(month.date, weeklyDataItems);
    const monthStartValue = month.initialValue + month.netCashFlow;
    let runningValue = monthStartValue;
    const monthStartPoint: MobileChartPoint = {
      date: month.date,
      id: `${month.date}-start`,
      invested: month.netCapitalContributed,
      isMonthStart: true,
      monthDate: month.date,
      monthLabel,
      monthlyReturnPct: month.returnPct,
      accumulatedReturnPct,
      value: monthStartValue,
    };

    if (!weeklyItems.length) {
      return [
        monthStartPoint,
        {
          date: month.date,
          id: `${month.date}-end`,
          invested: month.netCapitalContributed,
          isMonthStart: false,
          monthDate: month.date,
          monthLabel,
          monthlyReturnPct: month.returnPct,
          accumulatedReturnPct,
          value: month.finalValue,
        },
      ];
    }

    return [
      monthStartPoint,
      ...weeklyItems.map((week, weekIndex) => {
        runningValue *= 1 + week.returnPct / 100;

        return {
          date: week.endDate,
          id: week.id,
          invested: month.netCapitalContributed,
          isMonthStart: false,
          monthDate: month.date,
          monthLabel,
          monthlyReturnPct: month.returnPct,
          accumulatedReturnPct,
          value:
            weekIndex === weeklyItems.length - 1
              ? month.finalValue
              : runningValue,
        };
      }),
    ];
  });
  const highPoint = points.reduce<MobileChartPoint | undefined>(
    (highest, point) => (!highest || point.value > highest.value ? point : highest),
    undefined,
  );
  const lowPoint = points.reduce<MobileChartPoint | undefined>(
    (lowest, point) => (!lowest || point.value < lowest.value ? point : lowest),
    undefined,
  );
  const firstMonth = visibleMonths[0];
  const latestMonth = visibleMonths.at(-1);

  return {
    highPoint,
    latestPoint: points.at(-1),
    lowPoint,
    periodLabel:
      firstMonth && latestMonth
        ? `${formatCompactSpanishMonth(firstMonth.date)} - ${formatCompactSpanishMonth(
            latestMonth.date,
          )}`
        : "Sin datos",
    points,
    rangeReturnPct: getCompoundReturnPct(visibleMonths),
  };
}

function createMobileChartGeometry(
  points: MobileChartPoint[],
): MobileChartGeometry | null {
  if (points.length < 2) {
    return null;
  }

  const width = 320;
  const height = 176;
  const padding = {
    bottom: 36,
    left: 24,
    right: 22,
    top: 12,
  };
  const values = points.flatMap((point) => [point.value, point.invested]);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const lowerBound = Math.max(0, Math.floor((minValue * 0.86) / 500) * 500);
  const upperBound = Math.ceil((maxValue * 1.08) / 500) * 500;
  const valueRange = Math.max(1, upperBound - lowerBound);
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const scaleX = (index: number) =>
    padding.left + (points.length === 1 ? 0 : (plotWidth * index) / (points.length - 1));
  const scaleY = (value: number) =>
    padding.top + ((upperBound - value) / valueRange) * plotHeight;
  const coordinates = points.map((point, index) => ({
    point,
    x: scaleX(index),
    y: scaleY(point.value),
  }));
  const linePath = coordinates
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`)
    .join(" ");
  const first = coordinates[0];
  const latest = coordinates.at(-1);
  const baseline = height - padding.bottom;
  const areaPath =
    first && latest
      ? `${linePath} L ${latest.x.toFixed(2)} ${baseline} L ${first.x.toFixed(
          2,
        )} ${baseline} Z`
      : "";
  const gridValues = [upperBound, (upperBound + lowerBound) / 2, lowerBound];
  const markerMap = new Map<
    string,
    { monthDate: string; point: MobileChartPoint; x: number; y: number }
  >();

  coordinates.forEach(({ point, x, y }) => {
    markerMap.set(point.monthDate, {
      monthDate: point.monthDate,
      point,
      x,
      y,
    });
  });

  const markers = Array.from(markerMap.values());
  const tickIndexes =
    markers.length <= 4
      ? markers.map((_, index) => index)
      : Array.from({ length: 4 }, (_, index) =>
          Math.round((index * (markers.length - 1)) / 3),
        );
  const ticks = tickIndexes.map((index) => ({
    label: markers[index].point.monthLabel,
    x: markers[index].x,
  }));

  return {
    areaPath,
    gridLines: gridValues.map((value) => ({
      label: formatMobileAxisValue(value),
      y: scaleY(value),
    })),
    latest: latest ? { x: latest.x, y: latest.y } : undefined,
    linePath,
    markers,
    ticks,
  };
}

function MobileMetricCard({
  explanation,
  helper,
  icon: Icon,
  infoSide = "right",
  isInfoOpen = false,
  label,
  onInfoToggle,
  tone,
  value,
}: MobileMetricCardProps) {
  const styles = mobileMetricToneStyles[tone];
  const infoId = `mobile-info-${label.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <article className="relative flex min-h-[116px] flex-col justify-between rounded-lg border border-border bg-card p-3.5">
      {explanation ? (
        <>
          <button
            aria-controls={infoId}
            aria-expanded={isInfoOpen}
            aria-label={`Explicar ${label}`}
            className="absolute right-2 top-2 z-20 grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
            onClick={onInfoToggle}
            type="button"
          >
            <Info className="size-3.5" strokeWidth={2} />
          </button>
          {isInfoOpen ? (
            <div
              className={cn(
                "absolute top-10 z-30 w-[min(14.5rem,calc(100vw-2.5rem))] rounded-md border border-input bg-popover p-3 text-left shadow-lg",
                infoSide === "left" ? "left-2.5" : "right-2.5",
              )}
              id={infoId}
              role="note"
            >
              <p className="text-xs font-semibold leading-4 text-popover-foreground">
                {label}
              </p>
              <p className="mt-1 text-xs leading-4 text-muted-foreground">
                {explanation}
              </p>
            </div>
          ) : null}
        </>
      ) : null}
      <div className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-secondary">
        <Icon className="size-4 text-muted-foreground" strokeWidth={1.9} />
      </div>
      <div className="mt-3 min-w-0">
        <p
          className={cn(
            "text-base font-semibold leading-tight tracking-normal tabular-nums min-[390px]:text-2xl",
            styles.value,
          )}
        >
          {value}
        </p>
        <p className="mt-1 text-xs leading-4 text-muted-foreground">
          {helper}
        </p>
      </div>
      <p className="sr-only">{label}</p>
    </article>
  );
}

function MobileInsightCard({
  detail,
  icon: Icon,
  title,
  tone,
  value,
}: MobileInsightCardProps) {
  const styles = mobileMetricToneStyles[tone];

  return (
    <article className="flex min-h-[112px] flex-col justify-between rounded-lg border border-border bg-card p-3.5">
      <div className="flex items-start justify-between gap-2">
        <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-secondary">
          <Icon className="size-4 text-muted-foreground" strokeWidth={1.9} />
        </span>
        <p
          className={cn(
            "text-right text-base font-semibold leading-tight tracking-normal tabular-nums",
            styles.value,
          )}
        >
          {value}
        </p>
      </div>
      <div className="mt-3 min-w-0">
        <p className="text-sm font-medium leading-tight text-foreground">
          {title}
        </p>
        <p className="mt-1 text-xs leading-4 text-muted-foreground">
          {detail}
        </p>
      </div>
    </article>
  );
}

function MobileMonthlyCard({
  isExpanded,
  month,
  onToggle,
  weeks,
}: MobileMonthlyCardProps) {
  const returnTone = getKpiTone(month.returnPct);
  const gainTone = getKpiTone(month.gain);
  const maxWeeklyReturn = Math.max(
    1,
    ...weeks.map((week) => Math.abs(week.returnPct)),
  );

  return (
    <article
      className={cn(
        "overflow-hidden rounded-lg border bg-card transition-colors",
        isExpanded ? "border-input" : "border-border",
      )}
    >
      <button
        aria-expanded={isExpanded}
        aria-label={`${isExpanded ? "Contraer" : "Expandir"} ${month.month}`}
        className="grid min-h-16 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_2rem] items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/45"
        onClick={onToggle}
        type="button"
      >
        <span className="min-w-0">
          <span className="block truncate text-base font-semibold leading-tight text-foreground">
            {month.month}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2.5 text-xs text-muted-foreground tabular-nums">
            <span>{formatWholeCurrency(month.finalValue)}</span>
            <span>{formatMobileWeeksCount(weeks)}</span>
          </span>
        </span>
        <span
          className={cn(
            "shrink-0 pr-1 text-2xl font-semibold leading-none tabular-nums",
            mobileMetricToneStyles[returnTone].value,
          )}
        >
          {formatPercent(month.returnPct, { sign: true })}
        </span>
        <span
          className={cn(
            "grid size-8 place-items-center rounded-md border border-border bg-secondary text-muted-foreground",
            isExpanded && "border-input text-foreground",
          )}
        >
          <ChevronDown
            className={cn("size-4 transition-transform", isExpanded && "rotate-180")}
            strokeWidth={2}
          />
        </span>
      </button>

      {isExpanded ? (
        <div className="border-t border-border px-4 pb-4 pt-3.5">
          <div className="grid grid-cols-3 gap-3 pb-3.5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Inicial
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                {formatWholeCurrency(month.initialValue)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Final
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                {formatWholeCurrency(month.finalValue)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Beneficio
              </p>
              <p
                className={cn(
                  "mt-1 text-sm font-semibold tabular-nums",
                  mobileMetricToneStyles[gainTone].value,
                )}
              >
                {formatWholeCurrency(month.gain, { sign: true })}
              </p>
            </div>
          </div>

          <div className="grid gap-2.5 border-t border-border pt-3.5">
            {weeks.map((week) => {
              const weeklyTone = getKpiTone(week.returnPct);
              const width = Math.max(
                8,
                Math.round((Math.abs(week.returnPct) / maxWeeklyReturn) * 100),
              );

              return (
                <div
                  className="grid grid-cols-[6rem_minmax(0,1fr)_4.5rem] items-center gap-2.5"
                  key={week.id}
                >
                  <p className="truncate text-xs font-medium tabular-nums text-muted-foreground">
                    {formatMobileWeekRange(week.startDate, week.endDate)}
                  </p>
                  <div className="h-1.5 overflow-hidden rounded-sm bg-secondary">
                    <div
                      className={cn(
                        "h-full rounded-sm",
                        weeklyTone === "negative"
                          ? "bg-danger"
                          : weeklyTone === "positive"
                            ? "bg-positive"
                            : "bg-muted-foreground/50",
                      )}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <p
                    className={cn(
                      "whitespace-nowrap text-right text-xs font-semibold tabular-nums",
                      mobileMetricToneStyles[weeklyTone].value,
                    )}
                  >
                    {formatPercent(week.returnPct, { sign: true })}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </article>
  );
}

function MobileInvestmentChartCard({
  currentValue,
  onRangeChange,
  range,
  series,
  totalReturnDisplay,
}: MobileChartCardProps) {
  const [selectedMonthDate, setSelectedMonthDate] = useState<string | null>(null);
  const geometry = useMemo(
    () => createMobileChartGeometry(series.points),
    [series.points],
  );
  const selectedMarker = geometry?.markers.find(
    (marker) => marker.monthDate === selectedMonthDate,
  );
  const rangeTone = getKpiTone(series.rangeReturnPct);
  const rangeStyles = mobileMetricToneStyles[rangeTone];
  const strokeColor = rangeTone === "negative" ? "#ff5d5d" : "#28e184";

  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">Evolución</p>
          <p className="mt-1.5 text-3xl font-semibold leading-none tabular-nums text-foreground">
            {currentValue}
          </p>
        </div>
        <span
          className={cn(
            "mt-1 inline-flex shrink-0 items-center rounded-md border border-border bg-secondary px-2.5 py-1 text-xs font-semibold tabular-nums",
            rangeStyles.value,
          )}
        >
          {totalReturnDisplay}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-1 rounded-md border border-border bg-background p-1">
        {mobileChartRangeOptions.map((option) => {
          const isSelected = range === option;

          return (
            <button
              aria-pressed={isSelected}
              className={cn(
                "min-h-8 cursor-pointer rounded-sm text-xs font-medium transition-colors",
                isSelected
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
              key={option}
              onClick={() => {
                setSelectedMonthDate(null);
                onRangeChange(option);
              }}
              type="button"
            >
              {option === "TODO" ? "Todo" : option}
            </button>
          );
        })}
      </div>

      <div className="relative mt-3 h-[204px] overflow-hidden rounded-md border border-border/70 bg-background/60 px-2 pb-2 pt-3">
        {!geometry ? (
          <div className="grid h-full place-items-center text-sm text-muted-foreground">
            Sin datos suficientes.
          </div>
        ) : (
          <>
            <svg
              aria-label="Gráfico de evolución semanal de la inversión"
              className="h-full w-full overflow-visible"
              role="img"
              viewBox="0 0 320 176"
            >
              <defs>
                <linearGradient id="mobile-investment-area" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
                  <stop offset="70%" stopColor={strokeColor} stopOpacity="0.06" />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
                </linearGradient>
              </defs>
              {geometry.gridLines.map((line) => (
                <g key={line.label}>
                  <line
                    stroke="rgba(148,163,184,0.14)"
                    strokeDasharray="3 6"
                    x1="18"
                    x2="302"
                    y1={line.y}
                    y2={line.y}
                  />
                  <text
                    fill="rgba(148,163,184,0.8)"
                    fontSize="10"
                    fontWeight="500"
                    textAnchor="start"
                    x="18"
                    y={line.y - 4}
                  >
                    {line.label}
                  </text>
                </g>
              ))}
              <path d={geometry.areaPath} fill="url(#mobile-investment-area)" />
              <path
                d={geometry.linePath}
                fill="none"
                stroke={strokeColor}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
              />
              {selectedMarker ? (
                <line
                  stroke="rgba(148, 163, 184, 0.45)"
                  strokeWidth="1"
                  x1={selectedMarker.x}
                  x2={selectedMarker.x}
                  y1="12"
                  y2="140"
                />
              ) : null}
              {geometry.markers.map((marker) => {
                const isSelected =
                  selectedMarker?.monthDate === marker.monthDate;
                const isLatest =
                  series.latestPoint?.monthDate === marker.monthDate;

                return (
                  <circle
                    cx={marker.x}
                    cy={marker.y}
                    fill={isSelected || isLatest ? strokeColor : "#0d1524"}
                    key={marker.monthDate}
                    r={isSelected ? "5" : isLatest ? "4.5" : "3.5"}
                    stroke={isSelected ? "#f8fafc" : strokeColor}
                    strokeWidth={isSelected || isLatest ? "2" : "1.5"}
                  />
                );
              })}
              {geometry.latest && !geometry.markers.length ? (
                <circle
                  cx={geometry.latest.x}
                  cy={geometry.latest.y}
                  fill={strokeColor}
                  r="4"
                  stroke="#f8fafc"
                  strokeWidth="2"
                />
              ) : null}
              {geometry.ticks.map((tick) => (
                <text
                  fill="rgba(148,163,184,0.85)"
                  fontSize="10"
                  fontWeight="500"
                  key={`${tick.label}-${tick.x}`}
                  textAnchor="middle"
                  x={tick.x}
                  y="168"
                >
                  {tick.label}
                </text>
              ))}
            </svg>
            <div className="absolute inset-x-2 bottom-2 top-3 z-20">
              {geometry.markers.map((marker) => (
                <button
                  aria-label={`Ver detalle de ${marker.point.monthLabel}`}
                  className="absolute size-11 -translate-x-1/2 -translate-y-1/2 rounded-full touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  key={marker.monthDate}
                  onClick={() =>
                    setSelectedMonthDate((currentMonthDate) =>
                      currentMonthDate === marker.monthDate
                        ? null
                        : marker.monthDate,
                    )
                  }
                  style={{
                    left: `${(marker.x / 320) * 100}%`,
                    top: `${(marker.y / 176) * 100}%`,
                  }}
                  type="button"
                />
              ))}
            </div>
            {selectedMarker ? (
              <div
                className="pointer-events-auto absolute top-6 z-30 w-[15.5rem] rounded-md border border-input bg-popover p-3 text-xs shadow-lg"
                style={
                  selectedMarker.x < 164
                    ? { left: "0.75rem" }
                    : { right: "0.75rem" }
                }
              >
                <button
                  aria-label="Cerrar detalle mensual"
                  className="absolute right-2 top-2 grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  onClick={() => setSelectedMonthDate(null)}
                  type="button"
                >
                  <X className="size-3.5" strokeWidth={2} />
                </button>
                <p className="pr-8 font-semibold text-popover-foreground">
                  {formatMonthOnly(selectedMarker.point.monthDate)}
                </p>
                <div className="mt-2.5 grid gap-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Valor</span>
                    <span className="font-semibold tabular-nums text-positive">
                      {formatWholeCurrency(selectedMarker.point.value)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      Capital neto aportado
                    </span>
                    <span className="font-semibold tabular-nums text-popover-foreground">
                      {formatWholeCurrency(selectedMarker.point.invested)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      Rentabilidad mensual
                    </span>
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        mobileMetricToneStyles[
                          getKpiTone(selectedMarker.point.monthlyReturnPct)
                        ].value,
                      )}
                    >
                      {formatPercent(selectedMarker.point.monthlyReturnPct, {
                        sign: true,
                      })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">
                      Rentabilidad acumulada
                    </span>
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        mobileMetricToneStyles[
                          getKpiTone(selectedMarker.point.accumulatedReturnPct)
                        ].value,
                      )}
                    >
                      {formatPercent(
                        selectedMarker.point.accumulatedReturnPct,
                        { sign: true },
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-3 text-xs font-medium text-muted-foreground">
        <span>{series.periodLabel}</span>
        <span className={cn("tabular-nums", rangeStyles.value)}>
          {formatPercent(series.rangeReturnPct, { sign: true })}
        </span>
      </div>
    </section>
  );
}

export function InvestmentDashboard({
  dashboardData,
  investorName,
  loginStatus,
  passwordError,
  passwordStatus,
  requiresPasswordChange,
  subtitle = "Vision general de rendimiento y evolucion",
  title = "Resumen de Inversion",
  userEmail,
}: InvestmentDashboardProps) {
  const data =
    dashboardData ??
    ({
      capitalMovements: defaultCapitalMovements,
      dataUpdatedAt: defaultDataUpdatedAt,
      monthlyData: monthlyInvestmentData,
      summary: defaultInvestmentSummary,
      weeklyData: weeklyInvestmentData,
    } satisfies InvestmentDashboardData);
  const investmentSummary = data.summary;
  const investorEmail = userEmail ?? "Usuario autenticado";
  const displayInvestorName = investorName?.trim() || "Cuenta inversor";
  const investorInitials = getInvestorInitials(investorName, investorEmail);
  const [isMobileAccountMenuOpen, setIsMobileAccountMenuOpen] = useState(
    Boolean(requiresPasswordChange || passwordError || passwordStatus),
  );
  const [activeMobileTab, setActiveMobileTab] =
    useState<MobileInvestorTab>("summary");
  const [activeMobileInfo, setActiveMobileInfo] = useState<string | null>(null);
  const mobileChartRange = useSyncExternalStore(
    subscribeToMobileRange,
    parseMobileRangeFromUrl,
    getMobileRangeServerSnapshot,
  );
  const [mobileMonthlySortOrder, setMobileMonthlySortOrder] =
    useState<MobileMonthlySortOrder>("newest");
  const [expandedMobileMonth, setExpandedMobileMonth] = useState<string | null>(
    null,
  );
  const returnTone = getKpiTone(investmentSummary.totalReturnPct);
  const profitTone = getKpiTone(investmentSummary.totalProfit);
  const annualizedTone = getKpiTone(investmentSummary.annualizedReturnPct);
  const drawdownTone = getKpiTone(investmentSummary.maxDrawdownPct);
  const totalReturnDisplay = formatPercent(
    investmentSummary.totalReturnPct,
    {
      sign: true,
    },
  );
  const annualizedReturnDisplay = formatPercent(
    investmentSummary.annualizedReturnPct,
    {
      sign: true,
    },
  );
  const drawdownDisplay = formatPercent(investmentSummary.maxDrawdownPct, {
    sign: true,
  });
  const maxDrawdownPeriod = data.monthlyData.length
    ? getPreviousMonthLabel(data.monthlyData, investmentSummary.maxDrawdown)
    : "Sin datos";
  const kpis = [
    {
      label: "Capital neto aportado",
      value: formatWholeCurrency(investmentSummary.netCapitalContributed),
      helper: `Aportado ${formatWholeCurrency(
        investmentSummary.totalContributions,
      )}, retirado ${formatWholeCurrency(investmentSummary.totalWithdrawals)}`,
      explanation:
        "Capital que has aportado menos retiradas. No incluye beneficios ni pérdidas de mercado.",
      icon: Database,
      tone: "neutral" as const,
    },
    {
      label: "Valor actual",
      value: formatWholeCurrency(investmentSummary.currentValue),
      helper: "Valor de mercado actual",
      explanation:
        "Valor estimado de tu inversión hoy, después de aplicar aportaciones, retiradas y rentabilidades guardadas.",
      icon: TrendingUp,
      tone: returnTone,
    },
    {
      label: "Beneficio total",
      value: formatWholeCurrency(investmentSummary.totalProfit, {
        sign: true,
      }),
      helper: "Valor actual + retiradas − aportaciones",
      explanation:
        "Ganancia o pérdida en euros. Se calcula como valor actual más retiradas menos todo el capital aportado.",
      icon: Coins,
      tone: profitTone,
    },
    {
      label: "Rentabilidad total (TWR)",
      value: totalReturnDisplay,
      helper: "Acumulada desde el inicio",
      explanation:
        "Rentabilidad acumulada del producto desde tu inicio. Usa TWR para medir rendimiento sin distorsión por aportaciones o retiradas.",
      icon: Target,
      tone: returnTone,
    },
    {
      label: "Rentabilidad anualizada (TWR)",
      value: annualizedReturnDisplay,
      helper: "Ritmo anual equivalente",
      explanation:
        "La rentabilidad total expresada como ritmo anual según tus días reales de inversión. En períodos cortos puede verse muy alta o muy baja.",
      icon: BarChart3,
      tone: annualizedTone,
    },
    {
      label: "Máxima caída",
      value: drawdownDisplay,
      helper: "Desde máximo histórico",
      explanation:
        "Mayor caída desde un máximo histórico hasta un punto posterior más bajo. Sirve para ver el riesgo de retroceso.",
      icon: TrendingDown,
      tone: drawdownTone,
    },
  ] as const;
  const mobileSummaryCards: MobileMetricCardProps[] = [
    {
      explanation:
        "Capital que has aportado menos retiradas. No incluye beneficios ni pérdidas de mercado.",
      helper: "Capital neto aportado",
      icon: Database,
      label: "Capital neto",
      tone: "neutral",
      value: formatWholeCurrency(investmentSummary.netCapitalContributed),
    },
    {
      explanation:
        "Ganancia o pérdida en euros. Se calcula como valor actual más retiradas menos todo el capital aportado.",
      helper: "Beneficio total",
      icon: Coins,
      label: "Beneficio",
      tone: profitTone,
      value: formatWholeCurrency(investmentSummary.totalProfit, {
        sign: true,
      }),
    },
    {
      explanation:
        "La rentabilidad total expresada como ritmo anual según tus días reales de inversión. En períodos cortos puede verse muy alta o muy baja.",
      helper: "Rentabilidad anualizada (TWR)",
      icon: BarChart3,
      label: "Anualizada",
      tone: annualizedTone,
      value: annualizedReturnDisplay,
    },
    {
      explanation:
        "Mayor caída desde un máximo histórico hasta un punto posterior más bajo. Sirve para ver el riesgo de retroceso.",
      helper: "Desde máximo histórico",
      icon: TrendingDown,
      label: "Máxima caída",
      tone: drawdownTone,
      value: drawdownDisplay,
    },
  ];
  const mobileInsightsCards: MobileInsightCardProps[] = [
    {
      detail: investmentSummary.bestMonth.month,
      icon: Trophy,
      title: "Mejor mes",
      tone: getKpiTone(investmentSummary.bestMonth.returnPct),
      value: formatPercent(investmentSummary.bestMonth.returnPct, {
        sign: true,
      }),
    },
    {
      detail: investmentSummary.worstMonth.month,
      icon: Target,
      title: "Peor mes",
      tone: getKpiTone(investmentSummary.worstMonth.returnPct),
      value: formatPercent(investmentSummary.worstMonth.returnPct, {
        sign: true,
      }),
    },
    {
      detail: investmentSummary.bestPositiveStreak.label || "Sin racha",
      icon: TrendingUp,
      title: "Mejor racha",
      tone: getKpiTone(investmentSummary.bestPositiveStreak.months),
      value: `${investmentSummary.bestPositiveStreak.months} meses`,
    },
    {
      detail: maxDrawdownPeriod,
      icon: TrendingDown,
      title: "Máxima caída",
      tone: getKpiTone(investmentSummary.maxDrawdownPct),
      value: formatPercent(investmentSummary.maxDrawdownPct, {
        sign: true,
      }),
    },
    {
      detail: investmentSummary.currentMonth.month,
      icon: CalendarDays,
      title: "Mes actual",
      tone: getKpiTone(investmentSummary.currentMonth.returnPct),
      value: formatPercent(investmentSummary.currentMonth.returnPct, {
        sign: true,
      }),
    },
    {
      detail: getLatestTwelveLabel(
        data.monthlyData,
        investmentSummary.currentMonth.month,
      ),
      icon: Clock3,
      title: "Últimos 12 meses",
      tone: getKpiTone(investmentSummary.lastTwelveMonthsReturnPct),
      value: formatPercent(investmentSummary.lastTwelveMonthsReturnPct, {
        sign: true,
      }),
    },
  ];
  const mobileChartSeries = useMemo(
    () =>
      buildMobileChartSeries(
        data.monthlyData,
        data.weeklyData,
        mobileChartRange,
      ),
    [data.monthlyData, data.weeklyData, mobileChartRange],
  );
  const mobileMonthlyRows = useMemo(() => {
    return [...data.monthlyData].sort((left, right) =>
      mobileMonthlySortOrder === "newest"
        ? right.date.localeCompare(left.date)
        : left.date.localeCompare(right.date),
    );
  }, [data.monthlyData, mobileMonthlySortOrder]);

  useEffect(() => {
    if (loginStatus !== "success") {
      return;
    }

    const url = new URL(window.location.href);
    url.searchParams.delete("login_status");
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [loginStatus]);

  function handleMobileChartRangeChange(nextRange: RangeKey) {
    syncMobileRangeToUrl(nextRange);
  }

  function renderKpiSection() {
    return (
      <TooltipProvider delayDuration={120}>
        <section className="grid gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {kpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </section>
      </TooltipProvider>
    );
  }

  function renderAccountMenu(variant: "desktop" | "mobile") {
    if (!userEmail) {
      return null;
    }

    if (variant === "mobile") {
      return (
        <>
          <button
            aria-expanded={isMobileAccountMenuOpen}
            aria-label="Abrir ajustes de cuenta"
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md pr-2 text-left"
            onClick={() => setIsMobileAccountMenuOpen(true)}
            type="button"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-md border border-border bg-card text-sm font-semibold text-foreground">
              {investorInitials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block max-w-[200px] truncate text-sm font-semibold text-foreground">
                {displayInvestorName}
              </span>
              <span className="block text-xs font-medium text-muted-foreground">
                Oro Negro
              </span>
            </span>
          </button>

          {isMobileAccountMenuOpen ? (
            <div
              aria-labelledby="mobile-account-settings-title"
              aria-modal="true"
              className="fixed inset-0 z-50 bg-background/85 px-4 py-[calc(env(safe-area-inset-top)+1rem)] backdrop-blur-sm"
              role="dialog"
            >
              {requiresPasswordChange ? null : (
                <button
                  aria-label="Cerrar panel de ajustes"
                  className="absolute inset-0 cursor-default"
                  onClick={() => setIsMobileAccountMenuOpen(false)}
                  type="button"
                />
              )}
              <div className="relative mx-auto flex max-h-full max-w-md flex-col overflow-y-auto rounded-lg border border-border bg-card p-4 shadow-xl">
                <div className="mb-4 grid grid-cols-[2.75rem_1fr_2.75rem] items-center">
                  {requiresPasswordChange ? (
                    <span />
                  ) : (
                    <button
                      aria-label="Cerrar ajustes"
                      className="grid size-11 cursor-pointer place-items-center rounded-md border border-border bg-secondary text-foreground transition-colors hover:bg-accent"
                      onClick={() => setIsMobileAccountMenuOpen(false)}
                      type="button"
                    >
                      <X className="size-5" strokeWidth={2} />
                    </button>
                  )}
                  <h2
                    className="text-center text-base font-semibold text-foreground"
                    id="mobile-account-settings-title"
                  >
                    Ajustes
                  </h2>
                  <span />
                </div>

                <div className="overflow-hidden rounded-md border border-border bg-background/60 p-1.5">
                  <div className="flex min-h-14 items-center gap-3 rounded-sm px-3 py-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-muted-foreground">
                      <UserRound className="size-4" strokeWidth={1.9} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-foreground">
                        {displayInvestorName}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {investorEmail}
                      </span>
                    </span>
                  </div>

                  <div className="my-1 h-px bg-border" />

                  <PasswordChangeForm
                    forceChange={requiresPasswordChange}
                    next="/inversor"
                    passwordAction={changeInvestorPassword}
                    passwordError={passwordError}
                    passwordStatus={passwordStatus}
                    summaryLabel="Cuenta y seguridad"
                  />

                  <div className="my-1 h-px bg-border" />

                  <form action="/auth/signout" method="post">
                    <button
                      className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-secondary/70"
                      type="submit"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-muted-foreground">
                        <LogOut className="size-4" strokeWidth={1.9} />
                      </span>
                      Cerrar sesión
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ) : null}
        </>
      );
    }

    return (
      <AccountMenu
        defaultOpen={Boolean(
          requiresPasswordChange || passwordError || passwordStatus,
        )}
        email={investorEmail}
        forceChange={requiresPasswordChange}
        initials={investorInitials}
        next="/inversor"
        panelLabel="Cuenta inversor"
        passwordAction={changeInvestorPassword}
        passwordError={passwordError}
        passwordStatus={passwordStatus}
        roleLabel="Cuenta inversor"
      />
    );
  }

  function renderDesktopDashboard() {
    return (
      <main className="hidden min-h-screen bg-background px-3 py-4 sm:px-6 sm:py-6 lg:block lg:px-8">
        <div className="mx-auto flex max-w-[1780px] flex-col gap-4 sm:gap-5">
          <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-md border border-border bg-card text-foreground"
              >
                <OilDropIcon className="size-5" />
              </span>
              <div>
                <h1 className="text-2xl font-semibold leading-tight tracking-normal text-foreground sm:text-3xl">
                  {title}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {subtitle}
                </p>
              </div>
            </div>
            <div className="flex w-full flex-col gap-3 lg:w-auto lg:items-end">
              <div className="relative w-full sm:w-auto lg:shrink-0">
                {renderAccountMenu("desktop")}
              </div>
            </div>
          </header>

          <div className="flex flex-col gap-5">
            {renderKpiSection()}

            <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_390px] 2xl:grid-cols-[minmax(0,1fr)_430px]">
              <InvestmentChartCard monthlyData={data.monthlyData} />
              <InsightsPanel
                investmentSummary={data.summary}
                monthlyData={data.monthlyData}
              />
            </section>

            <MonthlySummaryTable
              capitalMovements={data.capitalMovements}
              monthlyData={data.monthlyData}
              weeklyData={data.weeklyData}
            />
          </div>
        </div>
      </main>
    );
  }

  function renderMobileSummary() {
    return (
      <div className="h-full pb-8">
        <div className="mb-3">
          <h1 className="text-2xl font-semibold leading-tight text-foreground">
            Resumen
          </h1>
        </div>

        <section className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Valor actual
          </p>
          <p className="mt-1.5 text-3xl font-semibold leading-tight tabular-nums text-foreground">
            {formatWholeCurrency(investmentSummary.currentValue)}
          </p>
          <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-md border border-border bg-secondary px-2.5 py-1 text-xs font-semibold tabular-nums">
            <Target
              className="size-3.5 text-muted-foreground"
              strokeWidth={2}
            />
            <span className={mobileMetricToneStyles[returnTone].value}>
              {totalReturnDisplay}
            </span>
            <span className="font-medium text-muted-foreground">total</span>
          </span>
        </section>

        <TooltipProvider delayDuration={120}>
          <section className="mt-3 grid grid-cols-2 gap-3">
            {mobileSummaryCards.map((card) => (
              <MobileMetricCard
                infoSide={
                  card.label === "Capital neto" || card.label === "Anualizada"
                    ? "left"
                    : "right"
                }
                isInfoOpen={activeMobileInfo === card.label}
                key={card.label}
                onInfoToggle={() =>
                  setActiveMobileInfo((currentLabel) =>
                    currentLabel === card.label ? null : card.label,
                  )
                }
                {...card}
              />
            ))}
          </section>
        </TooltipProvider>
      </div>
    );
  }

  function renderMobileInsights() {
    return (
      <div className="h-full pb-8">
        <div className="mb-3">
          <h1 className="text-2xl font-semibold leading-tight text-foreground">
            Indicadores clave
          </h1>
        </div>

        <section className="grid grid-cols-2 gap-3">
          {mobileInsightsCards.map((card) => (
            <MobileInsightCard key={card.title} {...card} />
          ))}
        </section>
      </div>
    );
  }

  function renderMobileChart() {
    return (
      <div className="h-full pb-8">
        <div className="mb-3">
          <h1 className="text-2xl font-semibold leading-tight text-foreground">
            Gráfico
          </h1>
        </div>

        <MobileInvestmentChartCard
          currentValue={formatWholeCurrency(investmentSummary.currentValue)}
          onRangeChange={handleMobileChartRangeChange}
          range={mobileChartRange}
          series={mobileChartSeries}
          totalReturnDisplay={`${totalReturnDisplay} total`}
        />
      </div>
    );
  }

  function renderMobileMonthly() {
    const sortLabel =
      mobileMonthlySortOrder === "newest"
        ? "Reciente primero"
        : "Antiguo primero";

    return (
      <div className="h-full pb-8">
        <div className="mb-3">
          <h1 className="text-2xl font-semibold leading-tight text-foreground">
            Mensual
          </h1>
        </div>

        <div className="mb-3 flex items-center">
          <button
            aria-label={`Cambiar orden. Orden actual: ${sortLabel}`}
            className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
            onClick={() =>
              setMobileMonthlySortOrder((currentOrder) =>
                currentOrder === "newest" ? "oldest" : "newest",
              )
            }
            type="button"
          >
            <ArrowUpDown
              className="size-3.5 text-muted-foreground"
              strokeWidth={2}
            />
            <span>{sortLabel}</span>
          </button>
        </div>

        <section className="grid gap-3">
          {mobileMonthlyRows.map((month) => {
            const weeks = getWeeklyItemsForMonth(month.date, data.weeklyData);
            const isExpanded = expandedMobileMonth === month.date;

            return (
              <MobileMonthlyCard
                isExpanded={isExpanded}
                key={month.date}
                month={month}
                onToggle={() =>
                  setExpandedMobileMonth((currentMonth) =>
                    currentMonth === month.date ? null : month.date,
                  )
                }
                weeks={weeks}
              />
            );
          })}
        </section>
      </div>
    );
  }

  function renderMobileEmptyTab() {
    const activeTab = mobileInvestorTabs.find(
      (tab) => tab.id === activeMobileTab,
    );

    return (
      <div className="h-full">
        <p className="text-xs font-medium text-muted-foreground">
          Próximamente
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold leading-tight text-foreground">
          {activeTab?.label}
        </h1>
      </div>
    );
  }

  function renderMobileDashboard() {
    return (
      <main className="relative flex h-[100dvh] min-h-[100svh] overflow-hidden bg-background text-foreground lg:hidden">
        <div className="relative z-10 flex h-full w-full flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+5rem)] pt-4">
          <header className="relative mb-3 min-h-11">
            {renderAccountMenu("mobile")}
          </header>

          <section className="min-h-0 flex-1 overflow-y-auto pb-3">
            {activeMobileTab === "summary"
              ? renderMobileSummary()
              : activeMobileTab === "chart"
                ? renderMobileChart()
              : activeMobileTab === "insights"
                ? renderMobileInsights()
              : activeMobileTab === "monthly"
                ? renderMobileMonthly()
              : renderMobileEmptyTab()}
          </section>
        </div>

        <nav
          aria-label="Navegación del panel inversor"
          className={cn(
            "fixed bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] left-4 right-4 z-30 mx-auto flex max-w-md items-stretch gap-1 rounded-lg border border-input bg-card p-1 shadow-lg",
            isMobileAccountMenuOpen && "pointer-events-none opacity-0",
          )}
        >
          {mobileInvestorTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeMobileTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                className={cn(
                  "flex min-h-11 min-w-11 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-md px-1.5 py-1.5 transition-colors",
                  isActive
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
                )}
                onClick={() => {
                  setActiveMobileInfo(null);
                  setActiveMobileTab(tab.id);
                }}
              >
                <Icon className="size-4 shrink-0" strokeWidth={2} />
                <span className="truncate text-xs font-medium leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      </main>
    );
  }

  return (
    <>
      {renderDesktopDashboard()}
      {renderMobileDashboard()}
    </>
  );
}
