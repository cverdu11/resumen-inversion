"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import {
  ArrowUpDown,
  BarChart3,
  CalendarDays,
  ChevronDown,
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
  buildKeyInsightRows,
  InsightsPanel,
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
  formatPercent,
  formatShortDate,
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
    <div className="min-w-0 p-6 lg:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-normal text-foreground">
            Evolución de la inversión
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span className="h-0.5 w-6 rounded-full bg-muted-foreground/45" />
              <span>Valor actual</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-0.5 w-6 rounded-full border-t border-dashed border-muted-foreground/45" />
              <span>Capital neto aportado</span>
            </div>
          </div>
        </div>
        <div className="h-9 w-52 rounded-full border border-border bg-secondary/50" />
      </div>
      <div className="mt-4 h-[320px] rounded-md border border-border bg-muted/35 sm:h-[360px]" />
    </div>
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

type StripMetricItem = {
  explanation: string;
  helper: string;
  id: string;
  label: string;
  tone: MetricTone;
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
    padding.left +
    (points.length === 1 ? 0 : (plotWidth * index) / (points.length - 1));
  const scaleY = (value: number) =>
    padding.top + ((upperBound - value) / valueRange) * plotHeight;
  const coordinates = points.map((point, index) => ({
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

function MobileInvestmentChartCard({
  currentValue,
  onRangeChange,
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
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            Valor actual
          </p>
          <p className="mt-1 text-3xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground">
            {currentValue}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 text-sm font-semibold tabular-nums",
            metricToneClasses[totalReturnTone],
          )}
        >
          {totalReturnDisplay}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-1 rounded-full border border-border bg-background/80 p-1">
        {mobileChartRangeOptions.map((option) => {
          const isSelected = range === option;

          return (
            <button
              aria-pressed={isSelected}
              className={cn(
                "min-h-8 cursor-pointer rounded-full text-xs font-medium transition-colors",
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

      <div className="relative mt-4 h-[204px] overflow-hidden">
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
                    top: `${(marker.y / 176) * 100}%`,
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
  const currentValueDisplay = formatWholeCurrency(
    investmentSummary.currentValue,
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

  const currentValueExplanation =
    "Valor estimado de tu inversión hoy, después de aplicar aportaciones, retiradas y rentabilidades guardadas.";
  const totalPerformanceExplanation =
    "Beneficio en euros (valor actual + retiradas − aportaciones) y rentabilidad acumulada TWR sin distorsión por aportaciones o retiradas.";

  const metricStripItems: StripMetricItem[] = [
    {
      id: "capital",
      label: "Capital aportado",
      value: formatWholeCurrency(investmentSummary.netCapitalContributed),
      helper: `Aportado ${formatWholeCurrency(
        investmentSummary.totalContributions,
      )}, retirado ${formatWholeCurrency(investmentSummary.totalWithdrawals)}`,
      explanation:
        "Capital que has aportado menos retiradas. No incluye beneficios ni pérdidas de mercado.",
      tone: "neutral",
    },
    {
      id: "annualized",
      label: "Rentabilidad anualizada (TWR)",
      value: annualizedReturnDisplay,
      helper: "Ritmo anual equivalente",
      explanation:
        "La rentabilidad total expresada como ritmo anual según tus días reales de inversión. En períodos cortos puede verse muy alta o muy baja.",
      tone: annualizedTone,
    },
    {
      id: "drawdown",
      label: "Máxima caída",
      value: drawdownDisplay,
      helper: "Desde máximo histórico",
      explanation:
        "Mayor caída desde un máximo histórico hasta un punto posterior más bajo. Sirve para ver el riesgo de retroceso.",
      tone: drawdownTone,
    },
  ];

  const keyInsightRows = useMemo(
    () => buildKeyInsightRows(investmentSummary),
    [investmentSummary],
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
        <div className="mx-auto max-w-7xl space-y-8">
          <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3.5">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-foreground"
              >
                <OilDropIcon className="size-5" />
              </span>
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-foreground">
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
            <Card className="overflow-hidden rounded-xl border-border bg-card">
              <section className="border-b border-border/70 px-6 py-6 lg:px-7 lg:py-7">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-muted-foreground">
                      Valor actual
                    </span>
                    <MetricInfoTooltip
                      explanation={currentValueExplanation}
                      label="Valor actual"
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-2">
                    <p className="text-4xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground xl:text-[2.75rem]">
                      {currentValueDisplay}
                    </p>
                    <div className="inline-flex items-center gap-2 text-base font-medium tabular-nums lg:text-lg">
                      <span className={metricToneClasses[profitTone]}>
                        {totalProfitDisplay}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-muted-foreground/60"
                      >
                        ·
                      </span>
                      <span className={metricToneClasses[returnTone]}>
                        {totalReturnDisplay}
                      </span>
                      <MetricInfoTooltip
                        explanation={totalPerformanceExplanation}
                        label="Beneficio y rentabilidad total"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 divide-x divide-border/70 border-t border-border/60 pt-5">
                  {metricStripItems.map((metric, index) => (
                    <div
                      key={metric.id}
                      className={cn(
                        "min-w-0",
                        index === 0 && "pr-6",
                        index === 1 && "px-6",
                        index === 2 && "pl-6",
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-medium text-muted-foreground">
                          {metric.label}
                        </span>
                        <MetricInfoTooltip
                          explanation={metric.explanation}
                          label={metric.label}
                        />
                      </div>
                      <p
                        className={cn(
                          "mt-2 whitespace-nowrap text-xl font-semibold leading-tight tracking-[-0.015em] tabular-nums",
                          metricToneClasses[metric.tone],
                        )}
                      >
                        {metric.value}
                      </p>
                      <p className="mt-1 truncate text-xs tabular-nums text-muted-foreground">
                        {metric.helper}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="grid lg:grid-cols-[minmax(0,1fr)_310px] xl:grid-cols-[minmax(0,1fr)_340px] lg:divide-x lg:divide-border/70">
                <InvestmentChartCard embedded monthlyData={data.monthlyData} />
                <InsightsPanel
                  embedded
                  investmentSummary={data.summary}
                  monthlyData={data.monthlyData}
                />
              </section>
            </Card>
          </TooltipProvider>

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

    return (
      <div className="space-y-6 pb-8">
        <section className="px-1 pt-2">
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

          <p className="mt-2 text-[2.5rem] font-semibold leading-none tracking-[-0.035em] tabular-nums text-foreground">
            {currentValueDisplay}
          </p>

          <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm font-medium tabular-nums">
            <span className={metricToneClasses[profitTone]}>
              {totalProfitDisplay}
            </span>
            <span aria-hidden="true" className="text-muted-foreground/60">
              ·
            </span>
            <span className={metricToneClasses[returnTone]}>
              {totalReturnDisplay}
            </span>
            <span className="text-xs font-normal text-muted-foreground">
              desde el inicio
            </span>
          </div>

          {isHeroInfoOpen ? (
            <p className="mt-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs leading-5 text-muted-foreground">
              {currentValueExplanation}
            </p>
          ) : null}
        </section>

        <section
          aria-label="Métricas principales"
          className="divide-y divide-border/70 rounded-2xl border border-border bg-card"
        >
          {metricStripItems.map((metric) => {
            const isOpen = activeMobileInfo === metric.id;

            return (
              <div key={metric.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-foreground">
                        {metric.label}
                      </span>
                      <button
                        aria-expanded={isOpen}
                        aria-label={`Explicar ${metric.label}`}
                        className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground/65 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45"
                        onClick={() =>
                          setActiveMobileInfo((current) =>
                            current === metric.id ? null : metric.id,
                          )
                        }
                        type="button"
                      >
                        <Info className="size-3.5" strokeWidth={1.9} />
                      </button>
                    </div>
                    <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                      {metric.helper}
                    </p>
                  </div>
                  <p
                    className={cn(
                      "shrink-0 whitespace-nowrap text-right text-base font-semibold tabular-nums",
                      metricToneClasses[metric.tone],
                    )}
                  >
                    {metric.value}
                  </p>
                </div>
                {isOpen ? (
                  <p className="mt-2.5 border-t border-border/60 pt-2.5 text-xs leading-5 text-muted-foreground">
                    {metric.explanation}
                  </p>
                ) : null}
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  function renderMobileInsights() {
    return (
      <div className="space-y-4 pb-8">
        <h1 className="px-1 text-xl font-semibold leading-tight text-foreground">
          Indicadores clave
        </h1>

        <section className="divide-y divide-border/70 rounded-2xl border border-border bg-card">
          {keyInsightRows.map((insight) => (
            <div
              key={insight.title}
              className="flex items-center justify-between gap-4 px-4 py-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {insight.title}
                </p>
                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {insight.detail}
                </p>
              </div>
              <p
                className={cn(
                  "shrink-0 whitespace-nowrap text-right text-base font-semibold tabular-nums",
                  metricToneClasses[insight.tone],
                )}
              >
                {insight.value}
              </p>
            </div>
          ))}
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
          range={mobileChartRange}
          series={mobileChartSeries}
          totalReturnDisplay={`${totalReturnDisplay} total`}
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
