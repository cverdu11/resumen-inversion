"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronRight,
  Percent,
  Save,
} from "lucide-react";

import { saveWeeklyProfitability } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, selectClassName } from "@/components/ui/input";
import { SortableTableHead } from "@/components/ui/sortable-table-head";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { MockInvestor } from "@/lib/admin-mock-data";
import {
  formatCurrency,
  formatFullDate,
  formatMonthName,
  formatPercent,
  valueTone,
} from "@/lib/formatters";
import {
  getInvestorAdjustedWeeklyReturnPct,
  movementAffectsWeeklyReturn,
} from "@/lib/investor-dashboard-data";
import { cn } from "@/lib/utils";
import {
  getWeeklyProfitabilityMonthKey,
  type WeeklyProfitabilityItem,
} from "@/lib/weekly-profitability";

const percentInputFormatter = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
  useGrouping: false,
});

const weeklyErrorCopy: Record<string, string> = {
  invalid:
    "Revisa la semana y el porcentaje. Introduce un número entre -100 % y 100 %.",
  save: "No se pudo guardar la rentabilidad semanal. Comprueba tu conexión e inténtalo de nuevo.",
};

const weeklyStatusOptions: {
  value: WeeklyProfitabilityItem["status"];
  label: string;
}[] = [
  { value: "draft", label: "Borrador" },
  { value: "closed", label: "Cerrada" },
  { value: "pending", label: "Pendiente" },
];

const weeklyStatusClassName: Record<WeeklyProfitabilityItem["status"], string> =
  {
    draft: "border-border bg-muted text-muted-foreground",
    closed: "border-input bg-secondary/70 text-muted-foreground",
    pending: "border-warning/35 bg-warning-soft text-warning",
  };

const weeklyStatusOptionStyle: Record<
  WeeklyProfitabilityItem["status"],
  { backgroundColor: string; color: string }
> = {
  draft: {
    backgroundColor: "var(--popover)",
    color: "var(--muted-foreground)",
  },
  closed: {
    backgroundColor: "var(--popover)",
    color: "var(--foreground)",
  },
  pending: {
    backgroundColor: "var(--popover)",
    color: "var(--warning)",
  },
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

const openMonthsStorageKey = "resumen-inversion:weekly-profitability:open-months";
const lastSavedWeekStorageKey =
  "resumen-inversion:weekly-profitability:last-saved-week";

function recordSubmittedWeekId(weekId: string) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(lastSavedWeekStorageKey, weekId);
  } catch {
    // Session storage is optional.
  }
}

function readSubmittedWeekId() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.sessionStorage.getItem(lastSavedWeekStorageKey);
  } catch {
    return null;
  }
}

type PeriodSort = "desc" | "asc";
type MonthlyOverviewSortKey =
  | "finalValue"
  | "initialValue"
  | "month"
  | "movementTotal"
  | "result"
  | "returnPct"
  | "weeks";
type SortDirection = "asc" | "desc";

type MonthlyOverviewSortConfig = {
  direction: SortDirection;
  key: MonthlyOverviewSortKey;
};

type MonthlyProfitabilitySummary = {
  averageBase: number;
  id: string;
  finalValue: number;
  initialValue: number;
  monthLabel: string;
  movementTotal: number;
  result: number;
  returnPct: number;
  savedWeeksCount: number;
  totalWeeksCount: number;
  weeks: WeeklyProfitabilityItem[];
};

const firstMonthlyOverviewSortDirection: Record<
  MonthlyOverviewSortKey,
  SortDirection
> = {
  finalValue: "desc",
  initialValue: "desc",
  month: "desc",
  movementTotal: "desc",
  result: "desc",
  returnPct: "desc",
  weeks: "desc",
};

function formatPeriod(startDate: string, endDate: string) {
  return `${formatFullDate(startDate)} - ${formatFullDate(endDate)}`;
}

function formatReturnInput(value: number) {
  return percentInputFormatter.format(value);
}

function formatMonthTitle(monthKey: string) {
  return formatMonthName(`${monthKey}-01`);
}

function formatSignedCurrency(value: number) {
  return formatCurrency(value, { sign: true });
}

function roundMonthlyValue(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getNextMonthStart(monthKey: string) {
  const [year, month] = monthKey.split("-").map(Number);
  const nextMonth = new Date(year, month, 1, 12);

  return nextMonth.toISOString().slice(0, 10);
}

function getMovementEffect(
  movement: MockInvestor["movements"][number],
) {
  return movement.type === "withdrawal" ? -movement.amount : movement.amount;
}

function sortWeeksByPeriod(
  weeks: WeeklyProfitabilityItem[],
  periodSort: PeriodSort,
) {
  return [...weeks].sort((left, right) =>
    periodSort === "desc"
      ? right.startDate.localeCompare(left.startDate)
      : left.startDate.localeCompare(right.startDate),
  );
}

function compareMonthlySummariesByKey(
  left: MonthlyProfitabilitySummary,
  right: MonthlyProfitabilitySummary,
  sortKey: MonthlyOverviewSortKey,
) {
  switch (sortKey) {
    case "finalValue":
      return left.finalValue - right.finalValue;
    case "initialValue":
      return left.initialValue - right.initialValue;
    case "month":
      return left.id.localeCompare(right.id);
    case "movementTotal":
      return left.movementTotal - right.movementTotal;
    case "result":
      return left.result - right.result;
    case "returnPct":
      return left.returnPct - right.returnPct;
    case "weeks":
      return left.savedWeeksCount - right.savedWeeksCount;
  }
}

function sortMonthlySummaries(
  summaries: MonthlyProfitabilitySummary[],
  sortConfig: MonthlyOverviewSortConfig,
) {
  return [...summaries].sort((left, right) => {
    const directionMultiplier = sortConfig.direction === "asc" ? 1 : -1;
    const primaryComparison =
      compareMonthlySummariesByKey(left, right, sortConfig.key) *
      directionMultiplier;

    return primaryComparison !== 0
      ? primaryComparison
      : right.id.localeCompare(left.id);
  });
}

function parseOpenMonthIds(openMonths?: string) {
  const monthIds = (openMonths ?? "")
    .split(",")
    .map((monthId) => monthId.trim())
    .filter((monthId) => /^\d{4}-\d{2}$/.test(monthId));

  return monthIds.length > 0 ? monthIds : null;
}

function saveOpenMonthIds(monthIds: string[]) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(openMonthsStorageKey, monthIds.join(","));
  } catch {
    // Local storage is optional; the current UI state still works without it.
  }
}

function readSavedOpenMonthIds() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return parseOpenMonthIds(
      window.localStorage.getItem(openMonthsStorageKey) ?? "",
    );
  } catch {
    return null;
  }
}

function buildMonthlyProfitabilityOverview(
  investors: MockInvestor[],
  weeks: WeeklyProfitabilityItem[],
  periodSort: PeriodSort,
): MonthlyProfitabilitySummary[] {
  const weeksByMonth = new Map<string, WeeklyProfitabilityItem[]>();
  const calculationWeeksByMonth = new Map<string, WeeklyProfitabilityItem[]>();
  const monthKeys = new Set<string>();

  for (const week of weeks) {
    const reportingMonth = getWeeklyProfitabilityMonthKey(
      week.startDate,
      week.endDate,
    );
    const calculationMonth = week.endDate.slice(0, 7);
    const reportingWeeks = weeksByMonth.get(reportingMonth) ?? [];
    const calculationWeeks = calculationWeeksByMonth.get(calculationMonth) ?? [];

    reportingWeeks.push(week);
    calculationWeeks.push(week);
    weeksByMonth.set(reportingMonth, reportingWeeks);
    calculationWeeksByMonth.set(calculationMonth, calculationWeeks);
    monthKeys.add(reportingMonth);
    monthKeys.add(calculationMonth);
  }

  const chronologicalMonths = [...monthKeys]
    .sort((leftMonth, rightMonth) => leftMonth.localeCompare(rightMonth))
    .map((monthKey) => [monthKey, weeksByMonth.get(monthKey) ?? []] as const);
  const monthlyTotals = new Map(
    chronologicalMonths.map(([monthKey, monthWeeks]) => [
      monthKey,
      {
        averageBaseTotal: 0,
        finalValue: 0,
        initialValue: 0,
        movementTotal: 0,
        result: 0,
        weeks: monthWeeks,
      },
    ]),
  );

  for (const investor of investors) {
    const orderedMovements = [...investor.movements].sort((left, right) => {
      const dateComparison = left.date.localeCompare(right.date);

      return dateComparison === 0 ? left.id.localeCompare(right.id) : dateComparison;
    });
    let balance = 0;
    let movementIndex = 0;
    const monthReclassifications: Array<{
      fromMonth: string;
      gain: number;
      toMonth: string;
    }> = [];

    for (const [monthKey] of chronologicalMonths) {
      const monthStart = `${monthKey}-01`;
      const nextMonthStart = getNextMonthStart(monthKey);
      const chronologicalWeeks = [
        ...(calculationWeeksByMonth.get(monthKey) ?? []),
      ].sort((left, right) => left.startDate.localeCompare(right.startDate));
      const savedMonthWeeks = chronologicalWeeks.filter((week) => week.isSaved);

      while (
        movementIndex < orderedMovements.length &&
        orderedMovements[movementIndex].date < monthStart
      ) {
        balance += getMovementEffect(orderedMovements[movementIndex]);
        movementIndex += 1;
      }

      const initialValue = balance;
      const monthMovements: MockInvestor["movements"] = [];

      while (
        movementIndex < orderedMovements.length &&
        orderedMovements[movementIndex].date < nextMonthStart
      ) {
        monthMovements.push(orderedMovements[movementIndex]);
        movementIndex += 1;
      }

      const movementTotal = monthMovements.reduce(
        (total, movement) => total + getMovementEffect(movement),
        0,
      );
      const result = savedMonthWeeks.reduce((total, week) => {
        const weeklyMovementEffect = monthMovements
          .filter((movement) =>
            movementAffectsWeeklyReturn({
              movementDate: movement.date,
              movementType:
                movement.sourceType ??
                (movement.type === "withdrawal"
                  ? "withdrawal"
                  : "contribution"),
              weekEnd: week.endDate,
              weekStart: week.startDate,
            }),
          )
          .reduce(
            (movementResult, movement) =>
              movementResult + getMovementEffect(movement),
            0,
          );
        const weeklyBase = initialValue + weeklyMovementEffect;
        const returnPct = investor.sourceId
          ? getInvestorAdjustedWeeklyReturnPct({
              investorId: investor.sourceId,
              investorStartDate: investor.startDate,
              returnPct: week.returnPct,
              weekEnd: week.endDate,
              weekStart: week.startDate,
            })
          : week.returnPct;
        const weeklyGain =
          weeklyBase > 0 ? (weeklyBase * returnPct) / 100 : 0;
        const reportingMonth = getWeeklyProfitabilityMonthKey(
          week.startDate,
          week.endDate,
        );
        const reportingTotals = monthlyTotals.get(reportingMonth);

        if (reportingTotals) {
          reportingTotals.averageBaseTotal += weeklyBase;
        }

        if (reportingMonth !== monthKey) {
          monthReclassifications.push({
            fromMonth: monthKey,
            gain: weeklyGain,
            toMonth: reportingMonth,
          });
        }

        return total + weeklyGain;
      }, 0);
      balance = initialValue + movementTotal + result;
      const totals = monthlyTotals.get(monthKey);

      if (totals) {
        totals.finalValue += balance;
        totals.initialValue += initialValue;
        totals.movementTotal += movementTotal;
        totals.result += result;
      }
    }

    for (const reclassification of monthReclassifications) {
      const sourceTotals = monthlyTotals.get(reclassification.fromMonth);
      const targetTotals = monthlyTotals.get(reclassification.toMonth);

      if (!sourceTotals || !targetTotals) {
        continue;
      }

      targetTotals.finalValue += reclassification.gain;
      targetTotals.result += reclassification.gain;
      sourceTotals.initialValue += reclassification.gain;
      sourceTotals.result -= reclassification.gain;
    }
  }

  const monthlySummaries = chronologicalMonths.map(([monthKey, monthWeeks]) => {
    const totals = monthlyTotals.get(monthKey)!;
    const savedMonthWeeks = monthWeeks.filter((week) => week.isSaved);
    const savedWeeksCount = savedMonthWeeks.length;

    return {
      averageBase: roundMonthlyValue(
        savedWeeksCount > 0
          ? totals.averageBaseTotal / savedWeeksCount
          : totals.initialValue,
      ),
      id: monthKey,
      finalValue: roundMonthlyValue(totals.finalValue),
      initialValue: roundMonthlyValue(totals.initialValue),
      monthLabel: formatMonthTitle(monthKey),
      movementTotal: roundMonthlyValue(totals.movementTotal),
      result: roundMonthlyValue(totals.result),
      returnPct: roundMonthlyValue(
        savedMonthWeeks.reduce((total, week) => total + week.returnPct, 0),
      ),
      savedWeeksCount,
      totalWeeksCount: monthWeeks.length,
      weeks: sortWeeksByPeriod(monthWeeks, periodSort),
    };
  });

  return monthlySummaries.sort((left, right) =>
    periodSort === "desc"
      ? right.id.localeCompare(left.id)
      : left.id.localeCompare(right.id),
  );
}

function SaveWeeklyButton({ compact = false }: { compact?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button
      className={cn("h-8 px-3 text-xs", compact && "px-2.5")}
      disabled={pending}
      size="sm"
      type="submit"
      variant="outline"
    >
      <Save className="size-3.5" data-icon="inline-start" />
      {pending ? "Guardando..." : compact ? "Guardar %" : "Guardar semana"}
    </Button>
  );
}

function WeeklyStatusSelect({
  className,
  status,
}: {
  className?: string;
  status: WeeklyProfitabilityItem["status"];
}) {
  const [selectedStatus, setSelectedStatus] =
    useState<WeeklyProfitabilityItem["status"]>(status);

  return (
    <select
      className={cn(
        selectClassName,
        "h-8 px-2.5 font-medium",
        weeklyStatusClassName[selectedStatus],
        className ?? "w-32 text-xs",
      )}
      name="status"
      onChange={(event) =>
        setSelectedStatus(
          event.target.value as WeeklyProfitabilityItem["status"],
        )
      }
      value={selectedStatus}
    >
      {weeklyStatusOptions.map((option) => (
        <option
          key={option.value}
          style={weeklyStatusOptionStyle[option.value]}
          value={option.value}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
}

function WeeklyFormHiddenFields({
  next,
  openMonthsValue,
  week,
}: {
  next: string;
  openMonthsValue: string;
  week: WeeklyProfitabilityItem;
}) {
  return (
    <>
      <input name="next" type="hidden" value={next} />
      <input name="open_months" type="hidden" value={openMonthsValue} />
      <input name="week_start" type="hidden" value={week.startDate} />
      <input name="week_end" type="hidden" value={week.endDate} />
    </>
  );
}

function WeeklyReturnInput({
  inputId,
  week,
}: {
  inputId: string;
  week: WeeklyProfitabilityItem;
}) {
  return (
    <>
      <label className="sr-only" htmlFor={inputId}>
        Rentabilidad de {week.weekLabel}
      </label>
      <div className="relative min-w-0">
        <Input
          className="h-8 py-1.5 pl-2.5 pr-7 text-right tabular-nums placeholder:text-muted-foreground/70"
          defaultValue={week.isSaved ? formatReturnInput(week.returnPct) : ""}
          id={inputId}
          inputMode="decimal"
          name="return_pct"
          placeholder="0,00"
          type="text"
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
          %
        </span>
      </div>
    </>
  );
}

function WeeklyReturnForm({
  compact = false,
  formId,
  includeHiddenStatus = true,
  isRecentlySaved = false,
  next,
  openMonthsValue,
  showStatus = false,
  scope = "inline",
  week,
}: {
  compact?: boolean;
  formId?: string;
  includeHiddenStatus?: boolean;
  isRecentlySaved?: boolean;
  next: string;
  openMonthsValue: string;
  showStatus?: boolean;
  scope?: "desktop" | "mobile" | "inline";
  week: WeeklyProfitabilityItem;
}) {
  const inputId = `return-pct-${scope}-${week.id}`;

  return (
    <form
      action={saveWeeklyProfitability}
      onSubmit={() => recordSubmittedWeekId(week.id)}
      className={cn(
        compact
          ? "grid grid-cols-[minmax(0,7rem)_auto] items-center justify-end gap-2"
          : "mt-3 grid gap-3",
      )}
      id={formId}
    >
      <WeeklyFormHiddenFields
        next={next}
        openMonthsValue={openMonthsValue}
        week={week}
      />
      <WeeklyReturnInput inputId={inputId} week={week} />
      {showStatus ? (
        <label className="grid gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Estado
          </span>
          <WeeklyStatusSelect className="w-full text-sm" status={week.status} />
        </label>
      ) : includeHiddenStatus ? (
        <input name="status" type="hidden" value={week.status} />
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <SaveWeeklyButton compact={compact} />
        {isRecentlySaved ? (
          <span
            aria-live="polite"
            className="inline-flex items-center gap-1 text-xs font-medium text-positive"
            role="status"
          >
            <Check className="size-3.5" />
            Guardada
          </span>
        ) : null}
      </div>
    </form>
  );
}

function DesktopWeeklyReturnForm({
  isRecentlySaved = false,
  next,
  openMonthsValue,
  summaryId,
  week,
}: {
  isRecentlySaved?: boolean;
  next: string;
  openMonthsValue: string;
  summaryId: string;
  week: WeeklyProfitabilityItem;
}) {
  const inputId = `return-pct-desktop-${summaryId}-${week.id}`;

  return (
    <form
      action={saveWeeklyProfitability}
      onSubmit={() => recordSubmittedWeekId(week.id)}
      className="grid grid-cols-[minmax(8rem,0.75fr)_minmax(15rem,1fr)_minmax(16rem,auto)_minmax(9rem,auto)] items-center gap-4 border-b border-border/60 px-5 py-3 transition-colors last:border-b-0 hover:bg-secondary/35"
    >
      <WeeklyFormHiddenFields
        next={next}
        openMonthsValue={openMonthsValue}
        week={week}
      />
      <div className="flex items-center gap-2 font-medium text-card-foreground">
        <span>{week.weekLabel}</span>
        {isRecentlySaved ? (
          <span
            aria-live="polite"
            className="inline-flex items-center gap-1 text-xs font-medium text-positive"
            role="status"
          >
            <Check className="size-3.5" />
            Guardada
          </span>
        ) : null}
      </div>
      <div className="tabular-nums text-card-foreground/82">
        {formatPeriod(week.startDate, week.endDate)}
      </div>
      <div className="grid grid-cols-[minmax(0,7rem)_auto] items-center justify-end gap-2">
        <WeeklyReturnInput inputId={inputId} week={week} />
        <SaveWeeklyButton compact />
      </div>
      <WeeklyStatusSelect status={week.status} />
    </form>
  );
}

function WeekStatusBadge({ status }: { status: WeeklyProfitabilityItem["status"] }) {
  const label =
    weeklyStatusOptions.find((option) => option.value === status)?.label ??
    status;

  if (status === "closed") {
    return (
      <span className="text-xs font-medium text-muted-foreground">
        {label}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium",
        weeklyStatusClassName[status],
      )}
    >
      {label}
    </span>
  );
}

function MobileWeekEditor({
  isRecentlySaved = false,
  next,
  openMonthsValue,
  week,
}: {
  isRecentlySaved?: boolean;
  next: string;
  openMonthsValue: string;
  week: WeeklyProfitabilityItem;
}) {
  return (
    <div className="border-t border-border/60 px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-card-foreground">
            {week.weekLabel}
          </p>
          <p className="mt-1 text-xs tabular-nums text-muted-foreground">
            {formatPeriod(week.startDate, week.endDate)}
          </p>
        </div>
        <WeekStatusBadge status={week.status} />
      </div>
      <WeeklyReturnForm
        isRecentlySaved={isRecentlySaved}
        next={next}
        openMonthsValue={openMonthsValue}
        scope="mobile"
        showStatus
        week={week}
      />
    </div>
  );
}

function MonthChildWeeks({
  next,
  openMonthsValue,
  savedWeekId,
  summary,
}: {
  next: string;
  openMonthsValue: string;
  savedWeekId: string | null;
  summary: MonthlyProfitabilitySummary;
}) {
  return (
    <div className="border-t bg-muted/35">
      <div className="hidden md:block">
        <div className="grid grid-cols-[minmax(8rem,0.75fr)_minmax(15rem,1fr)_minmax(16rem,auto)_minmax(9rem,auto)] gap-4 border-b border-border/70 px-5 py-2.5 text-xs font-medium uppercase text-muted-foreground">
          <span>Semana</span>
          <span>Periodo</span>
          <span className="text-right">Rentabilidad</span>
          <span>Estado</span>
        </div>
        {summary.weeks.map((week) => (
          <DesktopWeeklyReturnForm
            isRecentlySaved={savedWeekId === week.id}
            key={week.id}
            next={next}
            openMonthsValue={openMonthsValue}
            summaryId={summary.id}
            week={week}
          />
        ))}
      </div>

      <div className="md:hidden">
        {summary.weeks.map((week) => (
          <MobileWeekEditor
            isRecentlySaved={savedWeekId === week.id}
            key={week.id}
            next={next}
            openMonthsValue={openMonthsValue}
            week={week}
          />
        ))}
      </div>
    </div>
  );
}

function MobileMonthRow({
  isExpanded,
  next,
  openMonthsValue,
  onToggle,
  savedWeekId,
  summary,
}: {
  isExpanded: boolean;
  next: string;
  openMonthsValue: string;
  onToggle: () => void;
  savedWeekId: string | null;
  summary: MonthlyProfitabilitySummary;
}) {
  return (
    <div className="border-b last:border-b-0">
      <button
        aria-expanded={isExpanded}
        aria-label={`Semanas de ${summary.monthLabel}`}
        className="flex w-full cursor-pointer items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-secondary/35"
        onClick={onToggle}
        type="button"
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
                {summary.monthLabel}
              </span>
              <span className="mt-1 block text-xs tabular-nums text-muted-foreground">
                {summary.savedWeeksCount} de {summary.totalWeeksCount} semanas
                guardadas
              </span>
            </span>
            <span
              className={cn(
                "shrink-0 text-sm font-semibold tabular-nums",
                valueTone(summary.returnPct),
              )}
              title={`Base media semanal: ${formatCurrency(summary.averageBase)}`}
            >
              {formatPercent(summary.returnPct, { sign: true })}
            </span>
          </span>
          <span className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
            <span>
              <span className="block text-xs text-muted-foreground">
                Inicial
              </span>
              <span className="mt-0.5 block text-sm font-semibold tabular-nums text-card-foreground/90">
                {formatCurrency(summary.initialValue)}
              </span>
            </span>
            <span>
              <span className="block text-xs text-muted-foreground">
                Movimientos
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-sm font-semibold tabular-nums",
                  valueTone(summary.movementTotal),
                )}
              >
                {formatSignedCurrency(summary.movementTotal)}
              </span>
            </span>
            <span>
              <span className="block text-xs text-muted-foreground">Final</span>
              <span className="mt-0.5 block text-sm font-semibold tabular-nums text-card-foreground/90">
                {formatCurrency(summary.finalValue)}
              </span>
            </span>
            <span>
              <span className="block text-xs text-muted-foreground">
                Resultado
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-sm font-semibold tabular-nums",
                  valueTone(summary.result),
                )}
              >
                {formatSignedCurrency(summary.result)}
              </span>
            </span>
          </span>
        </span>
      </button>
      {isExpanded ? (
        <MonthChildWeeks
          next={next}
          openMonthsValue={openMonthsValue}
          savedWeekId={savedWeekId}
          summary={summary}
        />
      ) : null}
    </div>
  );
}

export function WeeklyProfitabilityPanel({
  investors,
  next,
  openMonths,
  weeklyError,
  weeklyStatus,
  weeks,
}: {
  investors: MockInvestor[];
  next: string;
  openMonths?: string;
  weeklyError?: string;
  weeklyStatus?: string;
  weeks: WeeklyProfitabilityItem[];
}) {
  const [monthlySortConfig, setMonthlySortConfig] =
    useState<MonthlyOverviewSortConfig>({
      direction: "desc",
      key: "month",
    });
  const [expandedMonthIds, setExpandedMonthIds] = useState<string[]>(
    () => parseOpenMonthIds(openMonths) ?? readSavedOpenMonthIds() ?? [],
  );
  const [savedWeekId] = useState<string | null>(() =>
    weeklyStatus === "saved" ? readSubmittedWeekId() : null,
  );
  const hasSavedFeedback = weeklyStatus === "saved";

  useEffect(() => {
    if (weeklyStatus !== "saved") {
      return;
    }

    const url = new URL(window.location.href);
    url.searchParams.delete("weekly_status");
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [weeklyStatus]);
  const periodSort =
    monthlySortConfig.key === "month" ? monthlySortConfig.direction : "desc";
  const currentWeek =
    weeks.find((week) => week.isCurrent) ??
    weeks.find((week) => week.status === "draft");
  const nextWeek =
    weeks.find((week) => currentWeek && week.startDate > currentWeek.startDate) ??
    weeks.find((week) => week.status === "pending");
  const closedWeeks = weeks.filter(
    (week) => week.status === "closed" && week.isSaved,
  );
  const weeklyErrorMessage = weeklyError
    ? weeklyErrorCopy[weeklyError] ??
      "No se pudo guardar la rentabilidad semanal."
    : "";
  const monthlyOverview = useMemo(
    () =>
      sortMonthlySummaries(
        buildMonthlyProfitabilityOverview(investors, weeks, periodSort),
        monthlySortConfig,
      ),
    [investors, monthlySortConfig, periodSort, weeks],
  );
  const availableMonthIds = useMemo(
    () => new Set(monthlyOverview.map((summary) => summary.id)),
    [monthlyOverview],
  );
  const openMonthIds = expandedMonthIds.filter((monthId) =>
    availableMonthIds.has(monthId),
  );
  const openMonthsValue = openMonthIds.join(",");

  function toggleMonth(monthId: string) {
    setExpandedMonthIds((currentMonthIds) => {
      const nextMonthIds = currentMonthIds.includes(monthId)
        ? currentMonthIds.filter((currentMonthId) => currentMonthId !== monthId)
        : [...currentMonthIds, monthId];

      saveOpenMonthIds(nextMonthIds);

      return nextMonthIds;
    });
  }

  function handleMonthlySort(sortKey: MonthlyOverviewSortKey) {
    setMonthlySortConfig((currentSort) => {
      if (currentSort.key !== sortKey) {
        return {
          direction: firstMonthlyOverviewSortDirection[sortKey],
          key: sortKey,
        };
      }

      return {
        direction: currentSort.direction === "asc" ? "desc" : "asc",
        key: sortKey,
      };
    });
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <Percent className="size-5 shrink-0 text-muted-foreground" />
            <CardTitle className="text-base font-semibold uppercase">
              Rentabilidad semanal
            </CardTitle>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <div className="flex items-baseline gap-2.5">
              <span className="text-xs text-muted-foreground">
                Semana actual
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {currentWeek
                  ? formatPeriod(currentWeek.startDate, currentWeek.endDate)
                  : "Sin semana activa"}
              </span>
              <span
                className={cn(
                  "text-base font-semibold tabular-nums",
                  currentWeek?.isSaved
                    ? valueTone(currentWeek.returnPct)
                    : "text-muted-foreground",
                )}
              >
                {currentWeek?.isSaved
                  ? formatPercent(currentWeek.returnPct, { sign: true })
                  : "-"}
              </span>
            </div>

            <div className="flex items-baseline gap-2.5 sm:border-l sm:border-border sm:pl-6">
              <span className="text-xs text-muted-foreground">
                Próxima entrada
              </span>
              <span className="text-xs tabular-nums text-card-foreground">
                {nextWeek
                  ? formatPeriod(nextWeek.startDate, nextWeek.endDate)
                  : "Calendario al día"}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {closedWeeks.length} cerradas
              </span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {weeklyErrorMessage ? (
          <div className="border-b bg-danger-soft px-5 py-3 text-sm font-medium text-danger">
            {weeklyErrorMessage}
          </div>
        ) : null}

        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold uppercase text-card-foreground">
              Resumen mensual
            </p>
            {hasSavedFeedback && !savedWeekId ? (
              <span
                aria-live="polite"
                className="inline-flex items-center gap-1 text-xs font-medium text-positive"
                role="status"
              >
                <Check className="size-3.5" />
                Semana guardada
              </span>
            ) : null}
          </div>
          <Button
            className="justify-center md:hidden"
            onClick={() => handleMonthlySort("month")}
            size="sm"
            type="button"
            variant="outline"
          >
            <ArrowUpDown className="size-4" data-icon="inline-start" />
            {monthlySortConfig.key === "month" &&
            monthlySortConfig.direction === "asc"
              ? "Antiguo primero"
              : "Reciente primero"}
          </Button>
        </div>

        {monthlyOverview.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            No hay semanas generadas todavía.
          </div>
        ) : null}

        <div className="md:hidden">
          {monthlyOverview.map((summary) => (
            <MobileMonthRow
              isExpanded={openMonthIds.includes(summary.id)}
              key={summary.id}
              next={next}
              openMonthsValue={openMonthsValue}
              onToggle={() => toggleMonth(summary.id)}
              savedWeekId={savedWeekId}
              summary={summary}
            />
          ))}
        </div>

        <Table containerClassName="hidden md:block">
          <TableHeader className="bg-card/95">
            <TableRow className="hover:bg-transparent">
              <SortableTableHead
                className="min-w-56"
                onSort={handleMonthlySort}
                sortConfig={monthlySortConfig}
                sortKey="month"
              >
                Mes
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-36"
                onSort={handleMonthlySort}
                sortConfig={monthlySortConfig}
                sortKey="initialValue"
              >
                Capital inicial
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-36"
                onSort={handleMonthlySort}
                sortConfig={monthlySortConfig}
                sortKey="movementTotal"
              >
                Movimientos
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-36"
                onSort={handleMonthlySort}
                sortConfig={monthlySortConfig}
                sortKey="finalValue"
              >
                Capital final
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-32"
                onSort={handleMonthlySort}
                sortConfig={monthlySortConfig}
                sortKey="result"
              >
                Beneficio / pérdida
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-32"
                onSort={handleMonthlySort}
                sortConfig={monthlySortConfig}
                sortKey="returnPct"
              >
                Rentabilidad
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-44"
                onSort={handleMonthlySort}
                sortConfig={monthlySortConfig}
                sortKey="weeks"
              >
                Semanas
              </SortableTableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {monthlyOverview.map((summary) => {
              const isExpanded = openMonthIds.includes(summary.id);

              return (
                <Fragment key={summary.id}>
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

                      toggleMonth(summary.id);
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
                      toggleMonth(summary.id);
                    }}
                  >
                    <TableCell className="font-medium text-card-foreground/90">
                      <div className="flex items-center gap-2">
                        <Button
                          aria-expanded={isExpanded}
                          aria-label={`Semanas de ${summary.monthLabel}`}
                          className="size-7 rounded-sm"
                          onClick={() => toggleMonth(summary.id)}
                          size="icon"
                          type="button"
                          variant="ghost"
                        >
                          {isExpanded ? (
                            <ChevronDown data-icon="inline-start" />
                          ) : (
                            <ChevronRight data-icon="inline-start" />
                          )}
                        </Button>
                        <span>{summary.monthLabel}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-card-foreground/86">
                      {formatCurrency(summary.initialValue)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right tabular-nums font-medium",
                        valueTone(summary.movementTotal),
                      )}
                    >
                      {formatSignedCurrency(summary.movementTotal)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-card-foreground/86">
                      {formatCurrency(summary.finalValue)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right tabular-nums font-medium",
                        valueTone(summary.result),
                      )}
                    >
                      {formatSignedCurrency(summary.result)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right tabular-nums font-medium",
                        valueTone(summary.returnPct),
                      )}
                      title={`Base media semanal: ${formatCurrency(summary.averageBase)}`}
                    >
                      {formatPercent(summary.returnPct, { sign: true })}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span className="font-medium text-card-foreground">
                        {summary.savedWeeksCount}/{summary.totalWeeksCount}
                      </span>
                      <span className="ml-1 text-muted-foreground">
                        guardadas
                      </span>
                    </TableCell>
                  </TableRow>
                  {isExpanded ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell className="p-0" colSpan={7}>
                        <MonthChildWeeks
                          next={next}
                          openMonthsValue={openMonthsValue}
                          savedWeekId={savedWeekId}
                          summary={summary}
                        />
                      </TableCell>
                    </TableRow>
                  ) : null}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
