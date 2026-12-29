"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Info,
  LogOut,
  Target,
  TrendingUp,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";

import { changeInvestorPassword } from "@/app/inversor/actions";
import { PasswordChangeForm } from "@/components/admin/password-change-form";
import { AccountMenu } from "@/components/dashboard/account-menu";
import {
  buildKeyInsightCards,
  InsightsPanel,
  StreakSegments,
} from "@/components/dashboard/insights-panel";
import { MonthlySummaryTable } from "@/components/dashboard/monthly-summary-table";
import { OilDropIcon } from "@/components/landing/oil-drop-icon";
import { Card } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  capitalMovements as defaultCapitalMovements,
  dataUpdatedAt as defaultDataUpdatedAt,
  filterDataByRange,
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
  formatNumber,
  formatPercent,
  formatShortDate,
  formatShortMonthYear,
  formatShortMonthYearRange,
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
    loading: () => <ChartLoadingBlock />,
  },
);

function ChartLoadingBlock() {
  return (
    <Card className="overflow-hidden rounded-2xl border-border bg-card p-6 lg:p-7">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-normal text-foreground">
            Evolución de la inversión
          </h2>
          <div className="mt-1.5 h-3.5 w-44 rounded bg-secondary/70" />
        </div>
        <div className="h-9 w-52 rounded-full border border-border bg-secondary/50" />
      </div>
      <div className="mt-5 h-[310px] rounded-xl border border-border bg-muted/35 sm:h-[340px]" />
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

type MetricTone = "negative" | "neutral" | "positive";

function getKpiTone(value: number): MetricTone {
  if (value > 0) {
    return "positive";
  }

  if (value < 0) {
    return "negative";
  }

  return "neutral";
}

const metricToneClasses: Record<MetricTone, string> = {
  negative: "text-danger",
  neutral: "text-foreground",
  positive: "text-positive",
};

const pillToneClasses: Record<MetricTone, string> = {
  negative: "border-danger/25 bg-danger-soft text-danger",
  neutral: "border-border bg-secondary text-muted-foreground",
  positive: "border-positive/25 bg-positive-soft text-positive",
};

const barToneClasses: Record<MetricTone, string> = {
  negative: "bg-danger",
  neutral: "bg-muted-foreground/60",
  positive: "bg-positive",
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
  investedPath: string;
  linePath: string;
  latest?: { x: number; y: number };
  markers: Array<{
    monthDate: string;
    point: MobileChartPoint;
    x: number;
    y: number;
  }>;
  ticks: Array<{ label: string; x: number }>;
};

type MobileChartCardProps = {
  currentValue: string;
  onRangeChange: (range: RangeKey) => void;
  profitDisplay: string;
  profitTone: MetricTone;
  range: RangeKey;
  series: MobileChartSeries;
  totalReturnDisplay: string;
  totalReturnTone: MetricTone;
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
    (highest, point) =>
      !highest || point.value > highest.value ? point : highest,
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
        ? formatShortMonthYearRange(firstMonth.date, latestMonth.date)
        : "Sin datos",
    points,
    rangeReturnPct: getCompoundReturnPct(visibleMonths),
  };
}

function createMobileChartGeometry(
  points: MobileChartPoint[],
  dimensions?: {
    height: number;
    padding: { bottom: number; left: number; right: number; top: number };
    width: number;
  },
): MobileChartGeometry | null {
  if (points.length < 2) {
    return null;
  }

  const width = dimensions?.width ?? 320;
  const height = dimensions?.height ?? 180;
  const padding = dimensions?.padding ?? {
    bottom: 34,
    left: 24,
    right: 20,
    top: 12,
  };
  const values = points.flatMap((point) => [point.value, point.invested]);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const lowerBound = Math.max(0, Math.floor((minValue * 0.88) / 500) * 500);
  const upperBound = Math.ceil((maxValue * 1.08) / 500) * 500;
  const valueRange = Math.max(1, upperBound - lowerBound);
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const scaleX = (index: number) =>
    padding.left +
    (points.length === 1 ? 0 : (plotWidth * index) / (points.length - 1));
  const scaleY = (value: number) =>
    padding.top + ((upperBound - value) / valueRange) * plotHeight;
  const coordinates = points.map((point, index) => ({
    investedY: scaleY(point.invested),
    point,
    x: scaleX(index),
    y: scaleY(point.value),
  }));
  const linePath = coordinates
    .map(
      ({ x, y }, index) =>
        `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`,
    )
    .join(" ");
  const investedPath = coordinates
    .map(
      ({ investedY, x }, index) =>
        `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${investedY.toFixed(2)}`,
    )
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
    investedPath,
    latest: latest ? { x: latest.x, y: latest.y } : undefined,
    linePath,
    markers,
    ticks,
  };
}

function MetricInfoTooltip({
  explanation,
  label,
}: {
  explanation: string;
  label: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          aria-label={`Explicar ${label}`}
          className="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground/55 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
          type="button"
        >
          <Info className="size-3.5" strokeWidth={1.9} />
        </button>
      </TooltipTrigger>
      <TooltipContent align="start" className="max-w-[260px]" side="top">
        <p className="font-semibold text-popover-foreground">{label}</p>
        <p className="mt-1 leading-4 text-popover-foreground/84">
          {explanation}
        </p>
      </TooltipContent>
    </Tooltip>
  );
}

function ReturnBadge({
  tone,
  value,
}: {
  tone: MetricTone;
  value: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold leading-none tabular-nums",
        pillToneClasses[tone],
      )}
    >
      {tone === "positive" ? (
        <ArrowUpRight className="size-3.5 shrink-0" strokeWidth={2.25} />
      ) : tone === "negative" ? (
        <ArrowDownRight className="size-3.5 shrink-0" strokeWidth={2.25} />
      ) : null}
      <span>{value}</span>
    </span>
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
        "overflow-hidden rounded-2xl border bg-card transition-colors",
        isExpanded ? "border-input" : "border-border",
      )}
    >
      <button
        aria-expanded={isExpanded}
        aria-label={`${isExpanded ? "Contraer" : "Expandir"} ${month.month}`}
        className="grid min-h-16 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_1.5rem] items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/35"
        onClick={onToggle}
        type="button"
      >
        <span className="min-w-0">
          <span className="block truncate text-base font-semibold leading-tight text-foreground">
            {month.month}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2.5 text-xs tabular-nums text-muted-foreground">
            <span>{formatWholeCurrency(month.finalValue)}</span>
            <span className={metricToneClasses[gainTone]}>
              {formatWholeCurrency(month.gain, { sign: true })}
            </span>
            <span>{formatMobileWeeksCount(weeks)}</span>
          </span>
        </span>
        <span
          className={cn(
            "shrink-0 text-xl font-semibold leading-none tabular-nums",
            metricToneClasses[returnTone],
          )}
        >
          {formatPercent(month.returnPct, { sign: true })}
        </span>
        <ChevronDown
          className={cn(
            "size-4 justify-self-end text-muted-foreground transition-transform duration-200",
            isExpanded && "rotate-180 text-foreground",
          )}
          strokeWidth={2}
        />
      </button>

      {isExpanded ? (
        <div className="border-t border-border/70 px-4 pb-4 pt-3.5">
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
              <p className="text-xs font-medium text-muted-foreground">Final</p>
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
                  metricToneClasses[gainTone],
                )}
              >
                {formatWholeCurrency(month.gain, { sign: true })}
              </p>
            </div>
          </div>

          <div className="grid gap-2.5 border-t border-border/70 pt-3.5">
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
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn(
                        "h-full rounded-full",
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
                      metricToneClasses[weeklyTone],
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

function MobileSummaryMiniChartCard({
  capitalDisplay,
  onOpenFullChart,
  series,
}: {
  capitalDisplay: string;
  onOpenFullChart: () => void;
  series: MobileChartSeries;
}) {
  const geometry = useMemo(
    () =>
      createMobileChartGeometry(series.points, {
        width: 320,
        height: 112,
        padding: { top: 10, right: 12, bottom: 22, left: 12 },
      }),
    [series.points],
  );
  const rangeTone = getKpiTone(series.rangeReturnPct);
  const strokeColor = rangeTone === "negative" ? "#ff5d5d" : "#28e184";

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
      <button
        aria-label="Abrir gráfico detallado de evolución"
        className="block w-full cursor-pointer p-4 text-left transition-colors hover:bg-secondary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50"
        onClick={onOpenFullChart}
        type="button"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground">
              Evolución de la inversión
            </h2>
            <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
              {series.periodLabel}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-secondary/75 px-2.5 py-1 text-xs font-medium text-foreground">
            <span>Ampliar</span>
            <ChevronRight className="size-3.5 text-muted-foreground" />
          </span>
        </div>

        <div className="mt-3 h-[112px] w-full">
          {!geometry ? (
            <div className="grid h-full place-items-center text-xs text-muted-foreground">
              Sin datos suficientes.
            </div>
          ) : (
            <svg
              aria-hidden="true"
              className="h-full w-full overflow-visible"
              viewBox="0 0 320 112"
            >
              <defs>
                <linearGradient
                  id="mobile-summary-mini-area"
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor={strokeColor}
                    stopOpacity="0.24"
                  />
                  <stop
                    offset="75%"
                    stopColor={strokeColor}
                    stopOpacity="0.04"
                  />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={geometry.investedPath}
                fill="none"
                stroke="rgba(148,163,184,0.45)"
                strokeDasharray="4 4"
                strokeWidth="1.25"
              />
              <path
                d={geometry.areaPath}
                fill="url(#mobile-summary-mini-area)"
              />
              <path
                d={geometry.linePath}
                fill="none"
                stroke={strokeColor}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.25"
              />
              {geometry.latest ? (
                <circle
                  cx={geometry.latest.x}
                  cy={geometry.latest.y}
                  fill={strokeColor}
                  r="4"
                  stroke="#0d1524"
                  strokeWidth="2"
                />
              ) : null}
              {geometry.ticks.map((tick) => (
                <text
                  fill="rgba(148,163,184,0.78)"
                  fontSize="9.5"
                  fontWeight="500"
                  key={`mini-${tick.label}-${tick.x}`}
                  textAnchor="middle"
                  x={tick.x}
                  y="108"
                >
                  {tick.label}
                </text>
              ))}
            </svg>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-border/60 pt-2.5 text-xs tabular-nums">
          <span className="flex items-center gap-2 text-muted-foreground">
            <span className="h-0.5 w-3.5 border-t border-dashed border-muted-foreground/80" />
            <span>Aportado {capitalDisplay}</span>
          </span>
          <span className={cn("font-semibold", metricToneClasses[rangeTone])}>
            {formatPercent(series.rangeReturnPct, { sign: true })}
          </span>
        </div>
      </button>
    </section>
  );
}

function MobileInvestmentChartCard({
  currentValue,
  onRangeChange,
  profitDisplay,
  profitTone,
  range,
  series,
  totalReturnDisplay,
  totalReturnTone,
}: MobileChartCardProps) {
  const [selectedMonthDate, setSelectedMonthDate] = useState<string | null>(
    null,
  );
  const geometry = useMemo(
    () => createMobileChartGeometry(series.points),
    [series.points],
  );
  const selectedMarker = geometry?.markers.find(
    (marker) => marker.monthDate === selectedMonthDate,
  );
  const rangeTone = getKpiTone(series.rangeReturnPct);
  const strokeColor = rangeTone === "negative" ? "#ff5d5d" : "#28e184";

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
      <div>
        <p className="text-xs font-medium text-muted-foreground">
          Valor actual
        </p>
        <p className="mt-1 text-3xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground">
          {currentValue}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "text-base font-semibold tabular-nums",
              metricToneClasses[profitTone],
            )}
          >
            {profitDisplay}
          </span>
          <ReturnBadge tone={totalReturnTone} value={totalReturnDisplay} />
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-4 gap-0.5 rounded-full border border-border bg-background/80 p-0.5">
        {mobileChartRangeOptions.map((option) => {
          const isSelected = range === option;

          return (
            <button
              aria-pressed={isSelected}
              className={cn(
                "h-7 cursor-pointer rounded-full px-2 text-xs font-medium transition-colors",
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

      <div className="relative mt-4 h-[212px] overflow-hidden">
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
              viewBox="0 0 320 180"
            >
              <defs>
                <linearGradient
                  id="mobile-investment-area"
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
                  <stop
                    offset="70%"
                    stopColor={strokeColor}
                    stopOpacity="0.06"
                  />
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
              <path
                d={geometry.investedPath}
                fill="none"
                stroke="rgba(148,163,184,0.5)"
                strokeDasharray="5 5"
                strokeWidth="1.5"
              />
              <path
                d={geometry.areaPath}
                fill="url(#mobile-investment-area)"
              />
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
                  y2="146"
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
                  y="172"
                >
                  {tick.label}
                </text>
              ))}
            </svg>
            <div className="absolute inset-0 z-20">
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
                    top: `${(marker.y / 180) * 100}%`,
                  }}
                  type="button"
                />
              ))}
            </div>
            {selectedMarker ? (
              <div
                className="pointer-events-auto absolute top-4 z-30 w-[15.5rem] rounded-xl border border-input bg-popover p-3 text-xs shadow-lg"
                style={
                  selectedMarker.x < 164
                    ? { left: "0.5rem" }
                    : { right: "0.5rem" }
                }
              >
                <button
                  aria-label="Cerrar detalle mensual"
                  className="absolute right-2 top-2 grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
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
                    <span className="font-semibold tabular-nums text-popover-foreground">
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
                        metricToneClasses[
                          getKpiTone(selectedMarker.point.monthlyReturnPct)
                        ],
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
                        metricToneClasses[
                          getKpiTone(selectedMarker.point.accumulatedReturnPct)
                        ],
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

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/60 pt-3 text-xs font-medium text-muted-foreground">
        <span className="tabular-nums">{series.periodLabel}</span>
        <span className={cn("tabular-nums", metricToneClasses[rangeTone])}>
          {formatPercent(series.rangeReturnPct, { sign: true })} en el período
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
  subtitle = "Visión general de rendimiento y evolución",
  title = "Panel inversor",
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
  const currentMonthTone = getKpiTone(investmentSummary.currentMonth.returnPct);

  const currentValueDisplay = formatWholeCurrency(
    investmentSummary.currentValue,
  );
  const netCapitalDisplay = formatWholeCurrency(
    investmentSummary.netCapitalContributed,
  );
  const totalProfitDisplay = formatWholeCurrency(
    investmentSummary.totalProfit,
    {
      sign: true,
    },
  );
  const totalReturnDisplay = formatPercent(investmentSummary.totalReturnPct, {
    sign: true,
  });
  const annualizedReturnDisplay = formatPercent(
    investmentSummary.annualizedReturnPct,
    {
      sign: true,
    },
  );
  const drawdownDisplay = formatPercent(investmentSummary.maxDrawdownPct, {
    sign: true,
  });
  const currentMonthReturnDisplay = formatPercent(
    investmentSummary.currentMonth.returnPct,
    { sign: true },
  );
  const currentMonthGainDisplay = formatWholeCurrency(
    investmentSummary.currentMonth.gain,
    { sign: true },
  );
  const currentMonthDateLabel = investmentSummary.currentMonth.date
    ? formatShortMonthYear(investmentSummary.currentMonth.date)
    : "Sin datos";

  const capitalHelper =
    investmentSummary.totalWithdrawals > 0
      ? `Aportado ${formatWholeCurrency(investmentSummary.totalContributions)}, retirado ${formatWholeCurrency(investmentSummary.totalWithdrawals)}`
      : `Capital aportado ${netCapitalDisplay}`;

  const rawProfitSharePct =
    investmentSummary.currentValue > 0 && investmentSummary.totalProfit > 0
      ? Math.min(
          100,
          (investmentSummary.totalProfit / investmentSummary.currentValue) *
            100,
        )
      : 0;
  const profitBarWidthPct =
    rawProfitSharePct > 0
      ? Math.min(95, Math.max(4, rawProfitSharePct))
      : 0;

  const currentValueExplanation =
    "Valor estimado de tu inversión hoy, después de aplicar aportaciones, retiradas y rentabilidades guardadas.";
  const totalPerformanceExplanation =
    "Beneficio en euros (valor actual + retiradas − aportaciones) y rentabilidad acumulada TWR sin distorsión por aportaciones o retiradas.";
  const annualizedExplanation =
    "La rentabilidad total expresada como ritmo anual según tus días reales de inversión. En períodos cortos puede verse muy alta o muy baja.";
  const drawdownExplanation =
    "Mayor caída desde un máximo histórico hasta un punto posterior más bajo. Sirve para ver el riesgo de retroceso.";

  const keyInsightCards = useMemo(
    () => buildKeyInsightCards(investmentSummary, data.monthlyData),
    [data.monthlyData, investmentSummary],
  );
  const mobileSummarySeries = useMemo(
    () => buildMobileChartSeries(data.monthlyData, data.weeklyData, "TODO"),
    [data.monthlyData, data.weeklyData],
  );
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
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full pr-3 text-left transition-opacity hover:opacity-90"
            onClick={() => setIsMobileAccountMenuOpen(true)}
            type="button"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card text-sm font-semibold text-foreground">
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
              <div className="relative mx-auto flex max-h-full max-w-md flex-col overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-xl">
                <div className="mb-4 grid grid-cols-[2.75rem_1fr_2.75rem] items-center">
                  {requiresPasswordChange ? (
                    <span />
                  ) : (
                    <button
                      aria-label="Cerrar ajustes"
                      className="grid size-11 cursor-pointer place-items-center rounded-full border border-border bg-secondary text-foreground transition-colors hover:bg-accent"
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

                <div className="overflow-hidden rounded-xl border border-border bg-background/60 p-1.5">
                  <div className="flex min-h-14 items-center gap-3 rounded-lg px-3 py-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground">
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
                      className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-secondary/70"
                      type="submit"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground">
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
      <main className="hidden min-h-screen bg-background px-6 py-8 lg:block lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3.5">
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
              >
                <OilDropIcon className="size-5" />
              </span>
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold leading-tight tracking-[-0.025em] text-foreground">
                  {title}
                </h1>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {subtitle}
                </p>
              </div>
            </div>
            <div className="relative shrink-0">
              {renderAccountMenu("desktop")}
            </div>
          </header>

          <TooltipProvider delayDuration={120}>
            <Card className="overflow-hidden rounded-2xl border-border bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <section
                aria-label="Resumen de cartera"
                className="grid grid-cols-[1fr_1.28fr_1fr_1fr] divide-x divide-border/60"
              >
                <div className="min-w-0 px-5 py-6 xl:px-7">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-muted-foreground">
                      Valor actual
                    </span>
                    <MetricInfoTooltip
                      explanation={currentValueExplanation}
                      label="Valor actual"
                    />
                  </div>
                  <p className="mt-2.5 whitespace-nowrap text-[1.875rem] font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground xl:text-[2.25rem]">
                    {currentValueDisplay}
                  </p>
                  <p className="mt-2.5 truncate text-xs tabular-nums text-muted-foreground">
                    {capitalHelper}
                  </p>
                </div>

                <div
                  className={cn(
                    "min-w-0 px-5 py-6 xl:px-7",
                    profitTone === "positive" && "bg-positive/[0.035]",
                    profitTone === "negative" && "bg-danger/[0.035]",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-muted-foreground">
                      Ganancia acumulada
                    </span>
                    <MetricInfoTooltip
                      explanation={totalPerformanceExplanation}
                      label="Ganancia y rentabilidad acumulada"
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-2">
                    <p
                      className={cn(
                        "whitespace-nowrap text-[1.875rem] font-semibold leading-none tracking-[-0.03em] tabular-nums xl:text-[2.25rem]",
                        metricToneClasses[profitTone],
                      )}
                    >
                      {totalProfitDisplay}
                    </p>
                    <ReturnBadge tone={returnTone} value={totalReturnDisplay} />
                  </div>
                  <p className="mt-2.5 truncate text-xs text-muted-foreground">
                    Beneficio neto y rentabilidad TWR
                  </p>
                </div>

                <div className="min-w-0 px-5 py-6 xl:px-7">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-muted-foreground">
                      Rentabilidad anualizada
                    </span>
                    <MetricInfoTooltip
                      explanation={annualizedExplanation}
                      label="Rentabilidad anualizada (TWR)"
                    />
                  </div>
                  <p
                    className={cn(
                      "mt-2.5 whitespace-nowrap text-[1.875rem] font-semibold leading-none tracking-[-0.03em] tabular-nums xl:text-[2.25rem]",
                      metricToneClasses[annualizedTone],
                    )}
                  >
                    {annualizedReturnDisplay}
                  </p>
                  <p className="mt-2.5 truncate text-xs text-muted-foreground">
                    Ritmo anual equivalente (TWR)
                  </p>
                </div>

                <div className="min-w-0 px-5 py-6 xl:px-7">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-muted-foreground">
                      Máxima caída
                    </span>
                    <MetricInfoTooltip
                      explanation={drawdownExplanation}
                      label="Máxima caída"
                    />
                  </div>
                  <p
                    className={cn(
                      "mt-2.5 whitespace-nowrap text-[1.875rem] font-semibold leading-none tracking-[-0.03em] tabular-nums xl:text-[2.25rem]",
                      metricToneClasses[drawdownTone],
                    )}
                  >
                    {drawdownDisplay}
                  </p>
                  <p className="mt-2.5 truncate text-xs text-muted-foreground">
                    Desde máximo histórico
                  </p>
                </div>
              </section>
            </Card>
          </TooltipProvider>

          <InvestmentChartCard monthlyData={data.monthlyData} />

          <InsightsPanel
            investmentSummary={data.summary}
            monthlyData={data.monthlyData}
          />

          <MonthlySummaryTable
            capitalMovements={data.capitalMovements}
            monthlyData={data.monthlyData}
            weeklyData={data.weeklyData}
          />
        </div>
      </main>
    );
  }

  function renderMobileSummary() {
    const isHeroInfoOpen = activeMobileInfo === "hero-value";
    const isProfitInfoOpen = activeMobileInfo === "hero-profit";
    const activeGridExplanation =
      activeMobileInfo === "annualized"
        ? {
            label: "Rentabilidad anualizada (TWR)",
            text: annualizedExplanation,
          }
        : activeMobileInfo === "drawdown"
          ? {
              label: "Máxima caída",
              text: drawdownExplanation,
            }
          : null;
    const streakMonths = investmentSummary.bestPositiveStreak.months;
    const streakRange =
      streakMonths > 0 &&
      investmentSummary.bestPositiveStreak.start?.date &&
      investmentSummary.bestPositiveStreak.end?.date
        ? formatShortMonthYearRange(
            investmentSummary.bestPositiveStreak.start.date,
            investmentSummary.bestPositiveStreak.end.date,
          )
        : "Sin racha";

    return (
      <div className="space-y-4 pb-8">
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div
            className={cn(
              "px-5 pb-4 pt-5",
              profitTone === "positive" &&
                "bg-gradient-to-b from-positive/[0.06] to-transparent",
              profitTone === "negative" &&
                "bg-gradient-to-b from-danger/[0.06] to-transparent",
            )}
          >
            <div className="flex items-center gap-1.5">
              <h1 className="text-xs font-medium text-muted-foreground">
                Valor actual
              </h1>
              <button
                aria-expanded={isHeroInfoOpen}
                aria-label="Explicar Valor actual"
                className="inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground/65 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
                onClick={() =>
                  setActiveMobileInfo((current) =>
                    current === "hero-value" ? null : "hero-value",
                  )
                }
                type="button"
              >
                <Info className="size-3.5" strokeWidth={1.9} />
              </button>
            </div>

            <p className="mt-2 text-[2.625rem] font-semibold leading-none tracking-[-0.035em] tabular-nums text-foreground">
              {currentValueDisplay}
            </p>

            {isHeroInfoOpen ? (
              <p className="mt-3 rounded-xl border border-border bg-background/70 px-3 py-2 text-xs leading-5 text-muted-foreground">
                {currentValueExplanation}
              </p>
            ) : null}
          </div>

          <div className="border-t border-border/65 bg-background/35 px-5 py-4">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Ganancia acumulada
              </span>
              <button
                aria-expanded={isProfitInfoOpen}
                aria-label="Explicar Ganancia acumulada"
                className="inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground/65 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
                onClick={() =>
                  setActiveMobileInfo((current) =>
                    current === "hero-profit" ? null : "hero-profit",
                  )
                }
                type="button"
              >
                <Info className="size-3.5" strokeWidth={1.9} />
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p
                className={cn(
                  "text-[1.875rem] font-semibold leading-none tracking-[-0.03em] tabular-nums",
                  metricToneClasses[profitTone],
                )}
              >
                {totalProfitDisplay}
              </p>
              <ReturnBadge tone={returnTone} value={totalReturnDisplay} />
            </div>

            {rawProfitSharePct > 0 ? (
              <div className="mt-4">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full bg-muted-foreground/45"
                    style={{ width: `${100 - profitBarWidthPct}%` }}
                  />
                  <div
                    className="h-full bg-positive"
                    style={{ width: `${profitBarWidthPct}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="text-muted-foreground">
                    Aportado {netCapitalDisplay}
                  </span>
                  <span className="font-medium text-positive">
                    {formatNumber(rawProfitSharePct)} % es beneficio
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs tabular-nums text-muted-foreground">
                {capitalHelper}
              </p>
            )}

            {isProfitInfoOpen ? (
              <p className="mt-3 rounded-xl border border-border bg-card px-3 py-2 text-xs leading-5 text-muted-foreground">
                {totalPerformanceExplanation}
              </p>
            ) : null}
          </div>
        </section>

        <MobileSummaryMiniChartCard
          capitalDisplay={netCapitalDisplay}
          onOpenFullChart={() => {
            setActiveMobileInfo(null);
            setActiveMobileTab("chart");
          }}
          series={mobileSummarySeries}
        />

        <section
          aria-label="Métricas principales"
          className="grid grid-cols-2 gap-3"
        >
          <article className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-xs font-medium text-muted-foreground">
                Anualizada
              </span>
              <button
                aria-expanded={activeMobileInfo === "annualized"}
                aria-label="Explicar Rentabilidad anualizada"
                className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground/65 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
                onClick={() =>
                  setActiveMobileInfo((current) =>
                    current === "annualized" ? null : "annualized",
                  )
                }
                type="button"
              >
                <Info className="size-3.5" strokeWidth={1.9} />
              </button>
            </div>
            <p
              className={cn(
                "mt-2.5 text-xl font-semibold leading-none tracking-[-0.02em] tabular-nums",
                metricToneClasses[annualizedTone],
              )}
            >
              {annualizedReturnDisplay}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Ritmo anual TWR
            </p>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-xs font-medium text-muted-foreground">
                Máxima caída
              </span>
              <button
                aria-expanded={activeMobileInfo === "drawdown"}
                aria-label="Explicar Máxima caída"
                className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground/65 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
                onClick={() =>
                  setActiveMobileInfo((current) =>
                    current === "drawdown" ? null : "drawdown",
                  )
                }
                type="button"
              >
                <Info className="size-3.5" strokeWidth={1.9} />
              </button>
            </div>
            <p
              className={cn(
                "mt-2.5 text-xl font-semibold leading-none tracking-[-0.02em] tabular-nums",
                metricToneClasses[drawdownTone],
              )}
            >
              {drawdownDisplay}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Desde máximo
            </p>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
            <span className="truncate text-xs font-medium text-muted-foreground">
              Mes actual
            </span>
            <p
              className={cn(
                "mt-2.5 text-xl font-semibold leading-none tracking-[-0.02em] tabular-nums",
                metricToneClasses[currentMonthTone],
              )}
            >
              {currentMonthReturnDisplay}
            </p>
            <p className="mt-2 truncate text-xs tabular-nums text-muted-foreground">
              {currentMonthDateLabel} · {currentMonthGainDisplay}
            </p>
          </article>

          <article className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
            <span className="truncate text-xs font-medium text-muted-foreground">
              Mejor racha
            </span>
            <p className="mt-2.5 text-xl font-semibold leading-none tracking-[-0.02em] tabular-nums text-foreground">
              {streakMonths} {streakMonths === 1 ? "mes" : "meses"}
            </p>
            <div className="mt-2.5 space-y-1.5">
              <StreakSegments monthlyData={data.monthlyData} />
              <p className="truncate text-xs tabular-nums text-muted-foreground">
                {streakRange}
              </p>
            </div>
          </article>
        </section>

        {activeGridExplanation ? (
          <div className="rounded-2xl border border-input bg-card px-4 py-3 text-xs leading-5 text-muted-foreground">
            <p className="font-semibold text-foreground">
              {activeGridExplanation.label}
            </p>
            <p className="mt-1">{activeGridExplanation.text}</p>
          </div>
        ) : null}
      </div>
    );
  }

  function renderMobileInsights() {
    return (
      <div className="space-y-4 pb-8">
        <h1 className="px-1 text-xl font-semibold leading-tight text-foreground">
          Indicadores clave
        </h1>

        <section className="grid gap-3">
          {keyInsightCards.map((insight) => {
            const Icon = insight.icon;

            return (
              <article
                key={insight.id}
                className="rounded-2xl border border-border bg-card p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-border/80 bg-secondary/75">
                      <Icon
                        className={cn(
                          "size-4",
                          metricToneClasses[insight.tone],
                        )}
                        strokeWidth={2}
                      />
                    </span>
                    <p className="text-sm font-medium text-foreground">
                      {insight.title}
                    </p>
                  </div>
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    {insight.detail}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <p
                    className={cn(
                      "text-2xl font-semibold leading-none tracking-[-0.025em] tabular-nums",
                      metricToneClasses[insight.tone],
                    )}
                  >
                    {insight.value}
                  </p>
                  {insight.secondaryValue ? (
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      {insight.secondaryValue}
                    </span>
                  ) : null}
                </div>

                <div className="mt-3">
                  {insight.kind === "streak" ? (
                    <StreakSegments monthlyData={data.monthlyData} />
                  ) : (
                    <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          barToneClasses[insight.tone],
                        )}
                        style={{ width: `${insight.magnitudePct}%` }}
                      />
                    </div>
                  )}
                </div>

                <p className="mt-2.5 text-xs text-muted-foreground">
                  {insight.caption}
                </p>
              </article>
            );
          })}
        </section>
      </div>
    );
  }

  function renderMobileChart() {
    return (
      <div className="space-y-4 pb-8">
        <h1 className="px-1 text-xl font-semibold leading-tight text-foreground">
          Evolución de la inversión
        </h1>

        <MobileInvestmentChartCard
          currentValue={currentValueDisplay}
          onRangeChange={handleMobileChartRangeChange}
          profitDisplay={totalProfitDisplay}
          profitTone={profitTone}
          range={mobileChartRange}
          series={mobileChartSeries}
          totalReturnDisplay={totalReturnDisplay}
          totalReturnTone={returnTone}
        />
      </div>
    );
  }

  function renderMobileMonthly() {
    const sortLabel =
      mobileMonthlySortOrder === "newest" ? "Recientes" : "Antiguos";
    const sortAriaLabel =
      mobileMonthlySortOrder === "newest"
        ? "Reciente primero"
        : "Antiguo primero";

    return (
      <div className="space-y-4 pb-8">
        <div className="flex items-center justify-between gap-3 px-1">
          <h1 className="whitespace-nowrap text-xl font-semibold leading-tight text-foreground">
            Resumen mensual
          </h1>
          <button
            aria-label={`Cambiar orden. Orden actual: ${sortAriaLabel}`}
            className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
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

  function renderMobileDashboard() {
    return (
      <main className="relative flex h-[100dvh] min-h-[100svh] overflow-hidden bg-background text-foreground lg:hidden">
        <div className="relative z-10 flex h-full w-full flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+5.75rem)] pt-4">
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
                  : renderMobileMonthly()}
          </section>
        </div>

        <nav
          aria-label="Navegación del panel inversor"
          className={cn(
            "fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-1/2 z-30 flex w-[min(calc(100vw-2rem),22.5rem)] -translate-x-1/2 items-center gap-1 rounded-full border border-white/[0.10] bg-card/85 p-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-xl transition-opacity duration-200",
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
                  "flex min-h-11 min-w-11 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-full px-2 py-1.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  isActive
                    ? "bg-secondary text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "text-muted-foreground hover:text-foreground",
                )}
                onClick={() => {
                  setActiveMobileInfo(null);
                  setActiveMobileTab(tab.id);
                }}
              >
                <Icon
                  className="size-[17px] shrink-0"
                  strokeWidth={isActive ? 2.15 : 1.8}
                />
                <span className="truncate text-[11px] font-medium leading-none">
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
