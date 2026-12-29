"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type SortDirection = "asc" | "desc";

export type SortConfig<K extends string> = {
  direction: SortDirection;
  key: K;
};

export function SortableTableHead<K extends string>({
  align = "left",
  buttonClassName,
  children,
  className,
  onSort,
  sortConfig,
  sortKey,
}: {
  align?: "left" | "right";
  buttonClassName?: string;
  children: ReactNode;
  className?: string;
  onSort: (sortKey: K) => void;
  sortConfig: SortConfig<K> | null;
  sortKey: K;
}) {
  const isActive = sortConfig?.key === sortKey;
  const ariaSort = isActive
    ? sortConfig.direction === "asc"
      ? "ascending"
      : "descending"
    : "none";
  const SortIcon = !isActive
    ? ArrowUpDown
    : sortConfig.direction === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <TableHead aria-sort={ariaSort} className={className}>
      <button
        className={cn(
          "group/sort inline-flex w-full cursor-pointer items-center gap-1.5 rounded-md py-1 text-xs font-medium uppercase text-muted-foreground transition-colors hover:text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45",
          align === "right" ? "justify-end" : "justify-start",
          isActive && "text-card-foreground",
          buttonClassName,
        )}
        onClick={() => onSort(sortKey)}
        title="Ordenar"
        type="button"
      >
        {align === "right" ? (
          <>
            <SortIcon
              className={cn(
                "size-3.5 shrink-0 transition-opacity duration-150",
                isActive
                  ? "opacity-100 text-foreground"
                  : "opacity-0 text-muted-foreground/75 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100",
              )}
            />
            <span>{children}</span>
          </>
        ) : (
          <>
            <span>{children}</span>
            <SortIcon
              className={cn(
                "size-3.5 shrink-0 transition-opacity duration-150",
                isActive
                  ? "opacity-100 text-foreground"
                  : "opacity-0 text-muted-foreground/75 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100",
              )}
            />
          </>
        )}
      </button>
    </TableHead>
  );
}
