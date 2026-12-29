"use client";

import { Fragment, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SortableTableHead } from "@/components/ui/sortable-table-head";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  type CapitalMovementItem,
  capitalMovements as defaultCapitalMovements,
  getCapitalMovementsForMonth,
  getWeeklyDataForMonth,
  monthlyInvestmentData,
  type MonthlyInvestmentItem,
  type WeeklyInvestmentItem,
  weeklyInvestmentData,
} from "@/lib/investment-data";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatShortDate,
  valueTone,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

const rowsPerPage = 8;

type MonthlySortKey =
  | "contributions"
  | "date"
  | "finalValue"
  | "gain"
  | "initialValue"
  | "returnPct"
  | "withdrawals";
type SortDirection = "asc" | "desc";

type MonthlySortConfig = {
  direction: SortDirection;
  key: MonthlySortKey;
};

const firstMonthlySortDirection: Record<MonthlySortKey, SortDirection> = {
  contributions: "desc",
  date: "asc",
  finalValue: "desc",
  gain: "desc",
  initialValue: "desc",
  returnPct: "desc",
  withdrawals: "desc",
};

function isInteractiveRowTarget(
  target: EventTarget | null,
  currentTarget: EventTarget | null,
) {
  return (
    target instanceof Element &&
    target !== currentTarget &&
    Boolean(
      target.closest(
        'button, a, input, select, textarea, label, [role="button"]',
      ),
    )
  );
}

function csvEscape(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function formatMovementAmount(movement: CapitalMovementItem) {
  return movement.type === "aportacion" ? movement.amount : -movement.amount;
}

function compareMonthlyRowsByKey(
  left: MonthlyInvestmentItem,
  right: MonthlyInvestmentItem,
  sortKey: MonthlySortKey,
) {
  switch (sortKey) {
    case "contributions":
      return left.contributions - right.contributions;
    case "date":
      return left.date.localeCompare(right.date);
    case "finalValue":
      return left.finalValue - right.finalValue;
    case "gain":
      return left.gain - right.gain;
    case "initialValue":
      return left.initialValue - right.initialValue;
    case "returnPct":
      return left.returnPct - right.returnPct;
    case "withdrawals":
      return left.withdrawals - right.withdrawals;
  }
}

function sortMonthlyRows(
  rows: MonthlyInvestmentItem[],
  sortConfig: MonthlySortConfig,
) {
  return [...rows].sort((left, right) => {
    const directionMultiplier = sortConfig.direction === "asc" ? 1 : -1;
    const primaryComparison =
      compareMonthlyRowsByKey(left, right, sortConfig.key) *
      directionMultiplier;

    return primaryComparison !== 0
      ? primaryComparison
      : left.date.localeCompare(right.date);
  });
}

function WeeklyBreakdown({
  month,
  movements,
  weeks,
}: {
  month: MonthlyInvestmentItem;
  movements: CapitalMovementItem[];
  weeks: WeeklyInvestmentItem[];
}) {
  return (
    <div className="border-t bg-muted/40 px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-card-foreground">
            Resultado mensual neto
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{month.month}</p>
        </div>
        <p
          className={cn(
            "text-sm font-semibold tabular-nums",
            valueTone(month.returnPct),
          )}
        >
          {formatPercent(month.returnPct, { sign: true })}
        </p>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        {weeks.map((week) => (
          <div
            key={week.id}
            className="flex items-center justify-between gap-3 rounded-md bg-background/55 px-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-card-foreground">
                {week.week}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                {formatShortDate(week.startDate)} -{" "}
                {formatShortDate(week.endDate)}
              </p>
            </div>
            <span
              className={cn(
                "shrink-0 text-sm font-semibold tabular-nums",
                valueTone(week.returnPct),
              )}
            >
              {formatPercent(week.returnPct, { sign: true })}
            </span>
          </div>
        ))}
      </div>
      {movements.length ? (
        <div className="mt-4 border-t border-border/70 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-card-foreground">
              Aportaciones y retiradas
            </p>
            <p className="text-xs text-muted-foreground">
              {movements.length} movimientos
            </p>
          </div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {movements.map((movement) => {
              const signedAmount = formatMovementAmount(movement);

              return (
                <div
                  key={movement.id}
                  className="flex items-center justify-between gap-3 rounded-md bg-background/55 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-card-foreground">
                      {movement.type === "aportacion"
                        ? "Aportación"
                        : "Retirada"}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="tabular-nums">
                        {formatShortDate(movement.date)}
                      </span>
                      <span>{movement.note}</span>
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-card-foreground">
                    {formatCurrency(signedAmount, { sign: true })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MobileMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <span>
      <span className="block text-xs text-muted-foreground">{label}</span>
      <span
        className={cn(
          "mt-0.5 block text-sm font-semibold tabular-nums text-card-foreground/90",
          tone,
        )}
      >
        {value}
      </span>
    </span>
  );
}

function MobileMonthlyRow({
  item,
  movements,
  weeks,
  isExpanded,
  onToggle,
}: {
  item: MonthlyInvestmentItem;
  movements: CapitalMovementItem[];
  weeks: WeeklyInvestmentItem[];
  isExpanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-b last:border-b-0">
      <button
        type="button"
        className="flex w-full cursor-pointer items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-secondary/35"
        aria-expanded={isExpanded}
        aria-label={`Detalle semanal de ${item.month}`}
        onClick={onToggle}
      >
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-secondary text-muted-foreground">
          {isExpanded ? (
            <ChevronDown className="size-4" />
          ) : (
            <ChevronRight className="size-4" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-3">
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-card-foreground">
                {item.month}
              </span>
              <span className="mt-1 block text-xs tabular-nums text-muted-foreground">
                Valor final {formatCurrency(item.finalValue)}
              </span>
            </span>
            <span
              className={cn(
                "shrink-0 text-sm font-semibold tabular-nums",
                valueTone(item.returnPct),
              )}
            >
              {formatPercent(item.returnPct, { sign: true })}
            </span>
          </span>
          <span className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
            <MobileMetric
              label="Inicial"
              value={formatCurrency(item.initialValue)}
            />
            <MobileMetric
              label="Ganancia"
              value={formatCurrency(item.gain, { sign: true })}
              tone={valueTone(item.gain)}
            />
            {item.contributions > 0 ? (
              <MobileMetric
                label="Aportaciones"
                value={formatCurrency(item.contributions, { sign: true })}
                tone="text-foreground"
              />
            ) : null}
            {item.withdrawals > 0 ? (
              <MobileMetric
                label="Retiradas"
                value={formatCurrency(-item.withdrawals, { sign: true })}
                tone="text-foreground"
              />
            ) : null}
          </span>
        </span>
      </button>
      {isExpanded ? (
        <WeeklyBreakdown month={item} movements={movements} weeks={weeks} />
      ) : null}
    </div>
  );
}

export function MonthlySummaryTable({
  capitalMovements = defaultCapitalMovements,
  monthlyData = monthlyInvestmentData,
  weeklyData = weeklyInvestmentData,
}: {
  capitalMovements?: CapitalMovementItem[];
  monthlyData?: MonthlyInvestmentItem[];
  weeklyData?: WeeklyInvestmentItem[];
}) {
  const [page, setPage] = useState(1);
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<MonthlySortConfig>({
    direction: "asc",
    key: "date",
  });
  const sortedRows = useMemo(
    () => sortMonthlyRows(monthlyData, sortConfig),
    [monthlyData, sortConfig],
  );
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / rowsPerPage));

  const visibleRows = useMemo(() => {
    const start = (page - 1) * rowsPerPage;
    return sortedRows.slice(start, start + rowsPerPage);
  }, [page, sortedRows]);

  function handleSort(sortKey: MonthlySortKey) {
    setSortConfig((currentSort) => {
      if (currentSort.key !== sortKey) {
        return {
          direction: firstMonthlySortDirection[sortKey],
          key: sortKey,
        };
      }

      return {
        direction: currentSort.direction === "asc" ? "desc" : "asc",
        key: sortKey,
      };
    });
    setExpandedMonth(null);
    setPage(1);
  }

  function exportCsv() {
    const headers = [
      "Mes",
      "Valor inicial (€)",
      "Aportaciones (€)",
      "Retiradas (€)",
      "Valor final (€)",
      "Ganancia (€)",
      "Rentabilidad (%)",
    ];
    const rows = sortedRows.map((item) => [
      item.month,
      formatNumber(item.initialValue),
      formatNumber(item.contributions),
      formatNumber(item.withdrawals),
      formatNumber(item.finalValue),
      formatNumber(item.gain),
      formatNumber(item.returnPct),
    ]);
    const csv = [
      headers.map(csvEscape).join(";"),
      ...rows.map((row) => row.map(csvEscape).join(";")),
    ].join("\n");
    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resumen-mensual-inversion.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Card className="overflow-hidden rounded-2xl border-border bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
      <CardHeader className="flex-col items-start gap-4 border-b border-border/70 px-6 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-7">
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold text-foreground">
            Resumen mensual
          </CardTitle>
        </div>
        <div className="flex items-center gap-4">
          <p className="hidden text-xs tabular-nums text-muted-foreground sm:block">
            {monthlyData.length} meses
          </p>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download data-icon="inline-start" />
            Exportar CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="md:hidden">
          {visibleRows.map((item) => {
            const isExpanded = expandedMonth === item.date;
            const monthMovements = getCapitalMovementsForMonth(
              item.date,
              capitalMovements,
            );
            const weeklyRows = getWeeklyDataForMonth(item.date, weeklyData);

            return (
              <MobileMonthlyRow
                key={item.date}
                item={item}
                movements={monthMovements}
                weeks={weeklyRows}
                isExpanded={isExpanded}
                onToggle={() =>
                  setExpandedMonth((current) =>
                    current === item.date ? null : item.date,
                  )
                }
              />
            );
          })}
        </div>
        <Table containerClassName="hidden max-h-[480px] md:block">
          <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur">
            <TableRow className="hover:bg-transparent">
              <SortableTableHead
                buttonClassName="normal-case"
                className="min-w-40 pl-6"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="date"
              >
                Mes
              </SortableTableHead>
              <SortableTableHead
                align="right"
                buttonClassName="normal-case"
                className="min-w-36"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="initialValue"
              >
                Valor inicial (€)
              </SortableTableHead>
              <SortableTableHead
                align="right"
                buttonClassName="normal-case"
                className="min-w-36"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="contributions"
              >
                Aportaciones (€)
              </SortableTableHead>
              <SortableTableHead
                align="right"
                buttonClassName="normal-case"
                className="min-w-28"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="withdrawals"
              >
                Retiradas (€)
              </SortableTableHead>
              <SortableTableHead
                align="right"
                buttonClassName="normal-case"
                className="min-w-36"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="finalValue"
              >
                Valor final (€)
              </SortableTableHead>
              <SortableTableHead
                align="right"
                buttonClassName="normal-case"
                className="min-w-32"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="gain"
              >
                Ganancia (€)
              </SortableTableHead>
              <SortableTableHead
                align="right"
                buttonClassName="normal-case"
                className="min-w-36 pr-6"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="returnPct"
              >
                Rentabilidad (%)
              </SortableTableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((item) => {
              const isExpanded = expandedMonth === item.date;
              const monthMovements = getCapitalMovementsForMonth(
                item.date,
                capitalMovements,
              );
              const weeklyRows = getWeeklyDataForMonth(item.date, weeklyData);

              return (
                <Fragment key={item.date}>
                  <TableRow
                    tabIndex={0}
                    data-state={isExpanded ? "selected" : undefined}
                    className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50"
                    onClick={(event) => {
                      if (
                        isInteractiveRowTarget(
                          event.target,
                          event.currentTarget,
                        )
                      ) {
                        return;
                      }

                      setExpandedMonth((current) =>
                        current === item.date ? null : item.date,
                      );
                    }}
                    onKeyDown={(event) => {
                      if (
                        (event.key !== "Enter" && event.key !== " ") ||
                        isInteractiveRowTarget(
                          event.target,
                          event.currentTarget,
                        )
                      ) {
                        return;
                      }

                      event.preventDefault();
                      setExpandedMonth((current) =>
                        current === item.date ? null : item.date,
                      );
                    }}
                  >
                    <TableCell className="py-3.5 pl-6 font-medium text-card-foreground/90">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7 rounded-sm"
                          aria-expanded={isExpanded}
                          aria-label={`Detalle semanal de ${item.month}`}
                          onClick={() =>
                            setExpandedMonth((current) =>
                              current === item.date ? null : item.date,
                            )
                          }
                        >
                          {isExpanded ? (
                            <ChevronDown data-icon="inline-start" />
                          ) : (
                            <ChevronRight data-icon="inline-start" />
                          )}
                        </Button>
                        <span className="whitespace-nowrap">{item.month}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5 text-right whitespace-nowrap tabular-nums text-card-foreground/86">
                      {formatCurrency(item.initialValue)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "py-3.5 text-right whitespace-nowrap tabular-nums font-medium",
                        item.contributions > 0
                          ? "text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {item.contributions > 0
                        ? formatCurrency(item.contributions, { sign: true })
                        : "-"}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "py-3.5 text-right whitespace-nowrap tabular-nums font-medium",
                        item.withdrawals > 0
                          ? "text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {item.withdrawals > 0
                        ? formatCurrency(-item.withdrawals, { sign: true })
                        : "-"}
                    </TableCell>
                    <TableCell className="py-3.5 text-right whitespace-nowrap tabular-nums text-card-foreground/86">
                      {formatCurrency(item.finalValue)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "py-3.5 text-right whitespace-nowrap tabular-nums font-medium",
                        valueTone(item.gain),
                      )}
                    >
                      {formatCurrency(item.gain, { sign: true })}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "py-3.5 pr-6 text-right whitespace-nowrap tabular-nums font-medium",
                        valueTone(item.returnPct),
                      )}
                    >
                      {formatPercent(item.returnPct, { sign: true })}
                    </TableCell>
                  </TableRow>
                  {isExpanded ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={7} className="p-0">
                        <WeeklyBreakdown
                          month={item}
                          movements={monthMovements}
                          weeks={weeklyRows}
                        />
                      </TableCell>
                    </TableRow>
                  ) : null}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 sm:px-5">
          <p className="text-sm text-muted-foreground sm:hidden">
            {monthlyData.length} meses en total
          </p>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Página anterior"
              disabled={page === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeft />
            </Button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (pageNumber) => (
                <Button
                  key={pageNumber}
                  variant={pageNumber === page ? "default" : "ghost"}
                  size="sm"
                  aria-label={`Ir a la página ${pageNumber}`}
                  onClick={() => {
                    setPage(pageNumber);
                    setExpandedMonth(null);
                  }}
                >
                  {pageNumber}
                </Button>
              ),
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Página siguiente"
              disabled={page === totalPages}
              onClick={() => {
                setPage((current) => Math.min(totalPages, current + 1));
                setExpandedMonth(null);
              }}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
