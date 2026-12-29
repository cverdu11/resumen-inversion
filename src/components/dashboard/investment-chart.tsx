"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Label,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import {
  filterDataByRange,
  monthlyInvestmentData,
  rangeOptions,
  type MonthlyInvestmentItem,
  type RangeKey,
} from "@/lib/investment-data";
import {
  formatAxisMonth,
  formatCompactCurrency,
  formatCurrency,
  formatMonthOnly,
  formatPercent,
  valueTone,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

type ChartDatum = MonthlyInvestmentItem & {
  chartKey: string;
  invested: number;
  isOpeningPoint?: boolean;
  value: number;
  accumulatedReturnPct: number;
  periodReturnPct: number;
};

const chartRangeOptions = rangeOptions.filter(
  (option) => option !== "1M" && option !== "YTD",
);

function parseChartRangeFromUrl(): RangeKey {
  if (typeof window === "undefined") {
    return "TODO";
  }

  const rawRange = new URLSearchParams(window.location.search)
    .get("range")
    ?.trim()
    .toUpperCase();

  const matchedRange = chartRangeOptions.find(
    (option) => option === rawRange,
  );

  return matchedRange ?? "TODO";
}

function syncChartRangeToUrl(nextRange: RangeKey) {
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
}

type ChartTooltipProps = {
  active?: boolean;
  payload?: Array<{ payload: ChartDatum }>;
};

const annotationColors = {
  positive: {
    fill: "rgba(21, 128, 61, 0.96)",
    stroke: "rgba(74, 222, 128, 0.42)",
    text: "#ecfdf5",
    detail: "#bbf7d0",
  },
  neutral: {
    fill: "rgba(30, 41, 59, 0.96)",
    stroke: "rgba(203, 213, 225, 0.32)",
    text: "#f8fafc",
    detail: "#cbd5e1",
  },
  negative: {
    fill: "rgba(127, 29, 29, 0.96)",
    stroke: "rgba(248, 113, 113, 0.42)",
    text: "#fff1f2",
    detail: "#fecaca",
  },
};

type AnnotationLabelProps = {
  viewBox?: unknown;
  title: string;
  detail?: string;
  tone: keyof typeof annotationColors;
  align?: "start" | "middle" | "end";
  offsetX?: number;
  offsetY?: number;
};

function getAnnotationWidth(title: string, detail?: string) {
  const titleWidth = title.length * 7;
  const detailWidth = detail ? detail.length * 6 : 0;

  return Math.ceil(Math.max(68, titleWidth, detailWidth) + 18);
}

function getCartesianLabelPoint(viewBox: unknown) {
  if (!viewBox || typeof viewBox !== "object") {
    return { x: 0, y: 0 };
  }

  const candidate = viewBox as { x?: unknown; y?: unknown };

  return {
    x: typeof candidate.x === "number" ? candidate.x : 0,
    y: typeof candidate.y === "number" ? candidate.y : 0,
  };
}

function AnnotationLabel({
  viewBox,
  title,
  detail,
  tone,
  align = "start",
  offsetX = 0,
  offsetY = -16,
}: AnnotationLabelProps) {
  const colors = annotationColors[tone];
  const point = getCartesianLabelPoint(viewBox);
  const x = point.x + offsetX;
  const y = point.y + offsetY;
  const width = getAnnotationWidth(title, detail);
  const height = detail ? 40 : 28;
  const rectX =
    align === "end" ? -width : align === "middle" ? -width / 2 : 0;
  const textX =
    align === "end" ? -width + 9 : align === "middle" ? -width / 2 + 9 : 9;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect
        x={rectX}
        y={-height}
        width={width}
        height={height}
        rx={6}
        fill={colors.fill}
        stroke={colors.stroke}
        strokeWidth={1}
      />
      <text
        x={textX}
        y={detail ? -22 : -9}
        fill={colors.text}
        fontSize={12}
        fontWeight={700}
      >
        {title}
      </text>
      {detail ? (
        <text x={textX} y={-7} fill={colors.detail} fontSize={11}>
          {detail}
        </text>
      ) : null}
    </g>
  );
}

function ChartTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const datum = payload[0]?.payload;

  if (!datum) {
    return null;
  }

  return (
    <div className="min-w-64 rounded-lg border border-input bg-popover p-4 text-sm shadow-lg">
      <p className="font-semibold text-popover-foreground">
        {formatMonthOnly(datum.date)}
      </p>
      <div className="mt-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted-foreground">Valor</span>
          <span
            className={cn(
              "font-semibold tabular-nums",
              valueTone(datum.accumulatedReturnPct),
            )}
          >
            {formatCurrency(datum.finalValue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted-foreground">Capital neto aportado</span>
          <span className="font-semibold tabular-nums text-card-foreground">
            {formatCurrency(datum.netCapitalContributed)}
          </span>
        </div>
        {datum.contributions > 0 ? (
          <div className="flex items-center justify-between gap-6">
            <span className="text-muted-foreground">Aportaciones</span>
            <span className="font-semibold tabular-nums text-positive">
              {formatCurrency(datum.contributions, { sign: true })}
            </span>
          </div>
        ) : null}
        {datum.withdrawals > 0 ? (
          <div className="flex items-center justify-between gap-6">
            <span className="text-muted-foreground">Retiradas</span>
            <span className="font-semibold tabular-nums text-danger">
              {formatCurrency(-datum.withdrawals, { sign: true })}
            </span>
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted-foreground">Rentabilidad mensual</span>
          <span
            className={cn(
              "font-semibold tabular-nums",
              valueTone(datum.returnPct),
            )}
          >
            {formatPercent(datum.returnPct, { sign: true })}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted-foreground">Rentabilidad acumulada</span>
          <span
            className={cn(
              "font-semibold tabular-nums",
              valueTone(datum.accumulatedReturnPct),
            )}
          >
            {formatPercent(datum.accumulatedReturnPct, { sign: true })}
          </span>
        </div>
      </div>
    </div>
  );
}

function getTickKeys(data: ChartDatum[]) {
  const monthlyPoints = data.filter((item) => !item.isOpeningPoint);

  if (monthlyPoints.length <= 8) {
    return monthlyPoints.map((item) => item.chartKey);
  }

  const step = 2;
  const ticks = monthlyPoints
    .filter((_, index) => index % step === 0)
    .map((item) => item.chartKey);
  const latest = monthlyPoints.at(-1)?.chartKey;

  if (latest && !ticks.includes(latest)) {
    ticks.push(latest);
  }

  return ticks;
}

function useCompactChart() {
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 640px)");
    const update = () => setIsCompact(mediaQuery.matches);

    update();
    mediaQuery.addEventListener("change", update);

    return () => mediaQuery.removeEventListener("change", update);
  }, []);

  return isCompact;
}

function getChartStartValue(data: MonthlyInvestmentItem[]) {
  const firstFundedMonth = data.find(
    (item) =>
      item.netCapitalContributed > 0 || item.initialValue > 0 || item.finalValue > 0,
  );

  return (
    firstFundedMonth?.netCapitalContributed ||
    firstFundedMonth?.initialValue ||
    firstFundedMonth?.finalValue ||
    0
  );
}

export function InvestmentChartCard({
  monthlyData = monthlyInvestmentData,
}: {
  monthlyData?: MonthlyInvestmentItem[];
}) {
  const [range, setRange] = useState<RangeKey>(() => parseChartRangeFromUrl());

  function handleRangeChange(nextRange: RangeKey) {
    setRange(nextRange);
    syncChartRangeToUrl(nextRange);
  }
  const isCompactChart = useCompactChart();
  const visibleData = useMemo(
    () => filterDataByRange(monthlyData, range),
    [monthlyData, range],
  );
  const periodStartValue = useMemo(
    () => getChartStartValue(visibleData),
    [visibleData],
  );
  const chartData = useMemo<ChartDatum[]>(() => {
    const monthlyPoints = visibleData.reduce<ChartDatum[]>((items, item) => {
        const previousReturnPct = items.at(-1)?.periodReturnPct ?? 0;
        const previousFactor = 1 + previousReturnPct / 100;
        const periodFactor = previousFactor * (1 + item.returnPct / 100);

        return [
          ...items,
          {
            ...item,
            chartKey: item.date,
            invested: item.netCapitalContributed,
            value: item.finalValue,
            accumulatedReturnPct: (periodFactor - 1) * 100,
            periodReturnPct: (periodFactor - 1) * 100,
          },
        ];
      }, []);
    const firstPoint = monthlyPoints[0];

    if (!firstPoint) {
      return [];
    }

    const openingValue =
      firstPoint.initialValue + firstPoint.netCashFlow || periodStartValue;

    return [
      {
        ...firstPoint,
        chartKey: `${firstPoint.date}-opening`,
        contributions: 0,
        finalValue: openingValue,
        gain: 0,
        isOpeningPoint: true,
        netCashFlow: 0,
        returnPct: 0,
        value: openingValue,
        accumulatedReturnPct: 0,
        periodReturnPct: 0,
        withdrawals: 0,
      },
      ...monthlyPoints,
    ];
  }, [periodStartValue, visibleData]);
  const yDomain = useMemo<[number, number]>(() => {
    if (!chartData.length) {
      return [0, 100];
    }

    const values = [
      periodStartValue,
      ...chartData.flatMap((item) => [
        item.finalValue,
        item.invested,
      ]),
    ];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const lowerBound =
      periodStartValue > 0 ? Math.min(min, periodStartValue * 0.8) : min;
    const upperPadding = Math.max(
      500,
      periodStartValue * 0.04,
      (max - lowerBound) * 0.14,
    );

    return [
      Math.floor(lowerBound / 1000) * 1000,
      Math.ceil((max + upperPadding) / 1000) * 1000,
    ];
  }, [chartData, periodStartValue]);
  const ticks = useMemo(() => getTickKeys(chartData), [chartData]);
  const tickDates = useMemo(
    () => new Map(chartData.map((item) => [item.chartKey, item.date])),
    [chartData],
  );
  const chartMargin = useMemo(
    () =>
      isCompactChart
        ? { top: 34, right: 8, left: 0, bottom: 8 }
        : { top: 40, right: 30, left: 0, bottom: 16 },
    [isCompactChart],
  );
  const yAxisWidth = isCompactChart ? 68 : 76;

  const latestDatum = chartData.at(-1);
  const periodReturnPct = latestDatum?.periodReturnPct ?? 0;
  const investmentIsPositive = periodReturnPct >= 0;
  const valueStroke = investmentIsPositive ? "#28e184" : "#ff5d5d";
  const valueDotStroke = investmentIsPositive ? "#dcfce7" : "#fecaca";
  const valueAreaColor = investmentIsPositive ? "#28e184" : "#ff5d5d";
  const latestAnnotationTone = investmentIsPositive ? "positive" : "negative";
  const selectedRangeToneClass = investmentIsPositive
    ? "data-[state=on]:bg-positive-soft data-[state=on]:text-positive"
    : "data-[state=on]:bg-danger-soft data-[state=on]:text-danger";

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-col gap-3 p-4 sm:gap-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <CardTitle className="text-sm font-semibold uppercase sm:text-base">
          Evolución del valor de la inversión
        </CardTitle>
        <div className="-mx-1 w-full overflow-x-auto px-1 pb-1 lg:w-auto">
          <ToggleGroup
            type="single"
            value={range}
            className="min-w-max"
            onValueChange={(value) => {
              if (value) {
                handleRangeChange(value as RangeKey);
              }
            }}
            aria-label="Seleccionar rango de fechas"
          >
            {chartRangeOptions.map((option) => (
              <ToggleGroupItem
                key={option}
                value={option}
                aria-label={`Rango ${option}`}
                className={selectedRangeToneClass}
              >
                {option}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
        {!chartData.length ? (
          <div className="grid h-[320px] place-items-center rounded-md border bg-muted/18 text-sm text-muted-foreground sm:h-[430px]">
            Sin datos de inversión todavía.
          </div>
        ) : (
          <>
        <div className="mb-4 flex flex-col gap-3 sm:mb-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm sm:gap-5">
            <div className="flex items-center gap-2 text-card-foreground/88">
              <span
                className={cn(
                  "h-0.5 w-9 rounded-full",
                  investmentIsPositive ? "bg-positive" : "bg-danger",
                )}
              />
              Valor actual
            </div>
            <div className="flex items-center gap-2 text-card-foreground/88">
              <span className="h-0.5 w-9 rounded-full border-t border-dashed border-muted-foreground/70" />
              Capital neto aportado
            </div>
          </div>
        </div>
        <div>
          <div className="h-[320px] min-w-0 sm:h-[430px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={chartMargin}
              >
                <defs>
                  <linearGradient id="investmentArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={valueAreaColor} stopOpacity={0.34} />
                    <stop offset="62%" stopColor={valueAreaColor} stopOpacity={0.1} />
                    <stop offset="100%" stopColor={valueAreaColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeDasharray="4 6"
                  vertical={false}
                />
                <XAxis
                  dataKey="chartKey"
                  ticks={ticks}
                  tickFormatter={(chartKey) =>
                    formatAxisMonth(tickDates.get(String(chartKey)) ?? String(chartKey))
                  }
                  tickLine={false}
                  axisLine={{ stroke: "rgba(148, 163, 184, 0.34)" }}
                  tickMargin={12}
                  minTickGap={18}
                />
                <YAxis
                  width={yAxisWidth}
                  domain={yDomain}
                  allowDecimals={false}
                  tickCount={5}
                  tickFormatter={(value) => formatCompactCurrency(Number(value))}
                  tickLine={false}
                  axisLine={{ stroke: "rgba(148, 163, 184, 0.34)" }}
                  tickMargin={10}
                />
                <RechartsTooltip
                  cursor={{ stroke: "rgba(148, 163, 184, 0.35)", strokeWidth: 1 }}
                  content={<ChartTooltip />}
                />
                <Line
                  type="stepAfter"
                  dataKey="invested"
                  stroke="#94a3b8"
                  strokeWidth={2}
                  strokeDasharray="7 7"
                  dot={false}
                  activeDot={false}
                  isAnimationActive={false}
                />
                {chartData
                  .filter(
                    (item) => !item.isOpeningPoint && item.netCashFlow !== 0,
                  )
                  .map((item) => {
                    const isContribution = item.netCashFlow > 0;
                    const isFirstMonth = item.chartKey === chartData[1]?.chartKey;
                    const x = isFirstMonth
                      ? chartData[0]?.chartKey ?? item.chartKey
                      : item.chartKey;

                    return (
                      <ReferenceDot
                        key={`cash-flow-${item.date}`}
                        x={x}
                        y={item.netCapitalContributed}
                        r={isCompactChart ? 4 : 5}
                        fill={isContribution ? "#28e184" : "#ff5d5d"}
                        stroke={isContribution ? "#bbf7d0" : "#fecaca"}
                        strokeWidth={2}
                      />
                    );
                  })}
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={valueStroke}
                  strokeWidth={3}
                  fill="url(#investmentArea)"
                  dot={false}
                  isAnimationActive={false}
                  activeDot={{
                    r: isCompactChart ? 5 : 6,
                    stroke: "#ecfdf5",
                    strokeWidth: 2,
                    fill: valueStroke,
                  }}
                />
                {latestDatum ? (
                  <ReferenceDot
                    x={latestDatum.chartKey}
                    y={latestDatum.finalValue}
                    r={isCompactChart ? 4 : 5}
                    fill={valueStroke}
                    stroke={valueDotStroke}
                    strokeWidth={2}
                  >
                    <Label
                      content={(props) => (
                        <AnnotationLabel
                          {...props}
                          title={formatCurrency(latestDatum.finalValue)}
                          detail={formatPercent(
                            latestDatum.periodReturnPct,
                            {
                              sign: true,
                            },
                          )}
                          tone={latestAnnotationTone}
                          align="end"
                          offsetX={isCompactChart ? -8 : -12}
                        />
                      )}
                    />
                  </ReferenceDot>
                ) : null}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
