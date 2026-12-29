"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
  formatShortMonthYearRange,
  formatWholeCurrency,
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

function ChartTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) {
    return null;
  }

  const datum = payload[0]?.payload;

  if (!datum) {
    return null;
  }

  return (
    <div className="min-w-64 rounded-xl border border-input bg-popover p-4 text-sm shadow-xl">
      <p className="font-semibold text-popover-foreground">
        {formatMonthOnly(datum.date)}
      </p>
      <div className="mt-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted-foreground">Valor</span>
          <span className="font-semibold tabular-nums text-popover-foreground">
            {formatCurrency(datum.finalValue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted-foreground">Capital neto aportado</span>
          <span className="font-semibold tabular-nums text-popover-foreground">
            {formatCurrency(datum.netCapitalContributed)}
          </span>
        </div>
        {datum.contributions > 0 ? (
          <div className="flex items-center justify-between gap-6">
            <span className="text-muted-foreground">Aportaciones</span>
            <span className="font-semibold tabular-nums text-popover-foreground">
              {formatCurrency(datum.contributions, { sign: true })}
            </span>
          </div>
        ) : null}
        {datum.withdrawals > 0 ? (
          <div className="flex items-center justify-between gap-6">
            <span className="text-muted-foreground">Retiradas</span>
            <span className="font-semibold tabular-nums text-popover-foreground">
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

  if (monthlyPoints.length <= 10) {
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
      item.netCapitalContributed > 0 ||
      item.initialValue > 0 ||
      item.finalValue > 0,
  );

  return (
    firstFundedMonth?.netCapitalContributed ||
    firstFundedMonth?.initialValue ||
    firstFundedMonth?.finalValue ||
    0
  );
}

export function InvestmentChartCard({
  embedded = false,
  monthlyData = monthlyInvestmentData,
}: {
  embedded?: boolean;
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
      ...chartData.flatMap((item) => [item.finalValue, item.invested]),
    ];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const lowerBound =
      periodStartValue > 0 ? Math.min(min, periodStartValue * 0.85) : min;
    const upperPadding = Math.max(
      500,
      periodStartValue * 0.04,
      (max - lowerBound) * 0.16,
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
        ? { top: 20, right: 10, left: 0, bottom: 8 }
        : { top: 24, right: 20, left: 4, bottom: 12 },
    [isCompactChart],
  );
  const yAxisWidth = isCompactChart ? 68 : 78;

  const latestDatum = chartData.at(-1);
  const firstVisibleMonth = visibleData[0];
  const latestVisibleMonth = visibleData.at(-1);
  const periodLabel =
    firstVisibleMonth && latestVisibleMonth
      ? formatShortMonthYearRange(firstVisibleMonth.date, latestVisibleMonth.date)
      : "Sin datos";
  const periodGain = useMemo(
    () => visibleData.reduce((total, item) => total + item.gain, 0),
    [visibleData],
  );
  const periodReturnPct = latestDatum?.periodReturnPct ?? 0;
  const investmentIsPositive = periodReturnPct >= 0;
  const valueStroke = investmentIsPositive ? "#28e184" : "#ff5d5d";
  const valueDotStroke = investmentIsPositive ? "#dcfce7" : "#fecaca";
  const valueAreaColor = investmentIsPositive ? "#28e184" : "#ff5d5d";

  const chartHeader = (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-normal text-foreground">
          Evolución de la inversión
        </h2>
        <p className="mt-1 text-xs tabular-nums text-muted-foreground">
          Histórico del período: {periodLabel}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "h-0.5 w-5 rounded-full",
                investmentIsPositive ? "bg-positive" : "bg-danger",
              )}
            />
            <span>Valor actual</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-5 rounded-full border-t border-dashed border-muted-foreground/80" />
            <span>
              Capital neto aportado
              {latestDatum
                ? ` (${formatWholeCurrency(latestDatum.netCapitalContributed)})`
                : ""}
            </span>
          </div>
        </div>

        <ToggleGroup
          type="single"
          value={range}
          className="min-w-max gap-0.5 rounded-full border-border bg-background/85 p-0.5"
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
              className="h-7 rounded-full px-2.5 text-xs font-medium data-[state=on]:bg-secondary data-[state=on]:text-foreground sm:px-2.5 sm:text-xs"
            >
              {option === "TODO" ? "Todo" : option}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </div>
  );

  const chartBody = !chartData.length ? (
    <div className="mt-5 grid h-[320px] place-items-center rounded-xl border bg-muted/18 text-sm text-muted-foreground sm:h-[360px]">
      Sin datos de inversión todavía.
    </div>
  ) : (
    <div className="relative mt-5">
      {latestDatum ? (
        <div className="mb-3 flex justify-end">
          <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-border/80 bg-background/80 px-3.5 py-1.5 text-xs tabular-nums">
            <span className="font-medium text-muted-foreground">
              {formatAxisMonth(latestDatum.date)}
            </span>
            <span aria-hidden="true" className="h-3 w-px bg-border" />
            <span className="font-semibold text-foreground">
              {formatWholeCurrency(latestDatum.finalValue)}
            </span>
            <span aria-hidden="true" className="h-3 w-px bg-border" />
            <span className={cn("font-semibold", valueTone(periodGain))}>
              {formatWholeCurrency(periodGain, { sign: true })}
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 font-semibold",
                periodReturnPct > 0
                  ? "bg-positive-soft text-positive"
                  : periodReturnPct < 0
                    ? "bg-danger-soft text-danger"
                    : "bg-secondary text-muted-foreground",
              )}
            >
              {formatPercent(periodReturnPct, { sign: true })}
            </span>
          </div>
        </div>
      ) : null}

      <div className="h-[310px] min-w-0 sm:h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={chartMargin}>
            <defs>
              <linearGradient id="investmentArea" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={valueAreaColor}
                  stopOpacity={0.26}
                />
                <stop
                  offset="65%"
                  stopColor={valueAreaColor}
                  stopOpacity={0.07}
                />
                <stop
                  offset="100%"
                  stopColor={valueAreaColor}
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="rgba(148, 163, 184, 0.13)"
              strokeDasharray="4 6"
              vertical={false}
            />
            <XAxis
              dataKey="chartKey"
              ticks={ticks}
              tickFormatter={(chartKey) =>
                formatAxisMonth(
                  tickDates.get(String(chartKey)) ?? String(chartKey),
                )
              }
              tickLine={false}
              axisLine={{ stroke: "rgba(148, 163, 184, 0.24)" }}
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
              axisLine={false}
              tickMargin={10}
            />
            <RechartsTooltip
              cursor={{ stroke: "rgba(148, 163, 184, 0.32)", strokeWidth: 1 }}
              content={<ChartTooltip />}
            />
            <Line
              type="stepAfter"
              dataKey="invested"
              stroke="#94a3b8"
              strokeWidth={1.75}
              strokeDasharray="6 6"
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
            {chartData
              .filter((item) => !item.isOpeningPoint && item.netCashFlow !== 0)
              .map((item) => {
                const isFirstMonth = item.chartKey === chartData[1]?.chartKey;
                const x = isFirstMonth
                  ? chartData[0]?.chartKey ?? item.chartKey
                  : item.chartKey;

                return (
                  <ReferenceDot
                    key={`cash-flow-${item.date}`}
                    x={x}
                    y={item.netCapitalContributed}
                    r={isCompactChart ? 3.5 : 4.5}
                    fill="#94a3b8"
                    stroke="#0d1524"
                    strokeWidth={2}
                  />
                );
              })}
            <Area
              type="monotone"
              dataKey="value"
              stroke={valueStroke}
              strokeWidth={2.5}
              fill="url(#investmentArea)"
              dot={(dotProps) => {
                const { cx, cy, payload } = dotProps as {
                  cx?: number;
                  cy?: number;
                  payload?: ChartDatum;
                };

                if (
                  cx === undefined ||
                  cy === undefined ||
                  !payload ||
                  payload.isOpeningPoint
                ) {
                  return <g key={payload?.chartKey ?? `${cx}-${cy}`} />;
                }

                const isLatest = payload.chartKey === latestDatum?.chartKey;

                return (
                  <circle
                    key={payload.chartKey}
                    cx={cx}
                    cy={cy}
                    r={isLatest ? (isCompactChart ? 4.5 : 5) : 3.5}
                    fill={isLatest ? valueStroke : "#0d1524"}
                    stroke={isLatest ? valueDotStroke : valueStroke}
                    strokeWidth={isLatest ? 2 : 1.75}
                  />
                );
              }}
              isAnimationActive={false}
              activeDot={{
                r: isCompactChart ? 5 : 6,
                stroke: "#f8fafc",
                strokeWidth: 2,
                fill: valueStroke,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  if (embedded) {
    return (
      <div className="min-w-0 p-6 lg:p-7">
        {chartHeader}
        {chartBody}
      </div>
    );
  }

  return (
    <Card className="overflow-hidden rounded-2xl border-border bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
      <CardHeader className="p-6 pb-0 lg:px-7 lg:pt-6">
        <CardTitle className="sr-only">Evolución de la inversión</CardTitle>
        {chartHeader}
      </CardHeader>
      <CardContent className="p-6 pt-0 lg:px-7 lg:pb-6">
        {chartBody}
      </CardContent>
    </Card>
  );
}
