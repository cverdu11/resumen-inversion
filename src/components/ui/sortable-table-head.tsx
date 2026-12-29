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
  children,
  className,
  onSort,
  sortConfig,
  sortKey,
}: {
  align?: "left" | "right";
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
          "inline-flex w-full cursor-pointer items-center gap-1.5 rounded-md py-1 text-xs font-medium uppercase text-muted-foreground transition-colors hover:text-card-foreground",
          align === "right" ? "justify-end" : "justify-start",
          isActive && "text-card-foreground",
        )}
        onClick={() => onSort(sortKey)}
        title="Ordenar"
        type="button"
      >
        <span>{children}</span>
        <SortIcon
          className={cn(
            "size-3.5 shrink-0",
            isActive ? "text-primary" : "text-muted-foreground/70",
          )}
        />
      </button>
    </TableHead>
  );
}
