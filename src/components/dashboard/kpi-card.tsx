import { Info, type LucideIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type KpiTone = "neutral" | "positive" | "negative";

const toneStyles: Record<KpiTone, { value: string }> = {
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

type KpiCardProps = {
  label: string;
  value: string;
  helper: string;
  explanation?: string;
  icon: LucideIcon;
  tone: KpiTone;
};

export function KpiCard({
  label,
  value,
  helper,
  explanation,
  icon: Icon,
  tone,
}: KpiCardProps) {
  const styles = toneStyles[tone];

  return (
    <Card className="group relative overflow-visible border-border">
      {explanation ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              aria-label={`Explicar ${label}`}
              className="absolute right-2.5 top-2.5 z-10 grid size-6 place-items-center rounded-full text-muted-foreground/70 transition-colors hover:bg-secondary/70 hover:text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45"
              type="button"
            >
              <Info className="size-3.5" strokeWidth={2} />
            </button>
          </TooltipTrigger>
          <TooltipContent align="end" className="max-w-[260px]" side="top">
            <p className="font-semibold text-popover-foreground">{label}</p>
            <p className="mt-1 leading-4 text-popover-foreground/84">
              {explanation}
            </p>
          </TooltipContent>
        </Tooltip>
      ) : null}

      <CardHeader className="flex-row items-start gap-3 p-3 pr-9 pb-0 sm:gap-4 sm:p-4 sm:pr-10 sm:pb-0">
        <div className="grid size-10 shrink-0 place-items-center rounded-md border border-border bg-secondary sm:size-11">
          <Icon className="size-5 text-muted-foreground" strokeWidth={1.9} />
        </div>
        <div className="min-w-0 flex-1">
          <CardTitle className="text-xs font-medium leading-4 text-muted-foreground">
            {label}
          </CardTitle>
          <CardDescription className="sr-only">{helper}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 p-3 pt-2 sm:p-4 sm:pt-3">
        <div
          className={cn(
            "text-2xl font-semibold leading-tight tracking-normal tabular-nums",
            styles.value,
          )}
        >
          {value}
        </div>
        <p className="text-xs leading-4 text-muted-foreground sm:text-sm sm:leading-5">
          {helper}
        </p>
      </CardContent>
    </Card>
  );
}
