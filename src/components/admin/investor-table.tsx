"use client";

import {
  Fragment,
  useMemo,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Mail,
  Pencil,
  Plus,
  Save,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";

import {
  deleteInvestor,
  sendInvestorAccess,
  updateInvestor,
} from "@/app/admin/actions";
import { CreateInvestorForm } from "@/components/admin/create-investor-form";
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
import {
  getInvestorFullName,
  type InvestorStatus,
  type MockInvestor,
} from "@/lib/admin-mock-data";
import {
  formatCurrency,
  formatFullDate,
  formatPercent,
  valueTone,
} from "@/lib/formatters";
import type { InvestorAccessCredentials } from "@/lib/investor-access";
import { cn } from "@/lib/utils";

const editLabelClassName =
  "text-xs font-medium text-muted-foreground";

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

const accessStatusCopy: Record<string, string> = {
  manual:
    "Credenciales generadas. Cópialas y envíalas manualmente al inversor.",
};

const accessErrorCopy: Record<string, string> = {
  auth_config:
    "Email guardado, pero falta configurar el acceso automático en el servidor. Contacta con soporte técnico.",
  auth_create:
    "No se pudo crear o actualizar el usuario de acceso. Revisa el email e inténtalo de nuevo.",
  duplicate_email: "Ese email ya está asignado a otro inversor.",
  invalid_email: "El formato del email del inversor no es válido.",
  missing_email: "Añade un email al inversor antes de generar credenciales.",
  trader_email: "Ese email pertenece a una cuenta trader activa.",
};

const investorErrorCopy: Record<string, string> = {
  delete:
    "No se pudo eliminar el inversor. Comprueba tu conexión e inténtalo de nuevo.",
  duplicate_email: accessErrorCopy.duplicate_email,
  invalid_email: accessErrorCopy.invalid_email,
  missing:
    "Faltan datos obligatorios o el importe inicial no es válido. Revisa los campos.",
  movement:
    "No se pudo guardar el movimiento. Verifica la fecha y que el importe sea mayor que 0.",
  not_found: "No se encontró el inversor seleccionado.",
  trader_email: accessErrorCopy.trader_email,
  update:
    "No se pudieron guardar los cambios del inversor. Revisa los campos e inténtalo de nuevo.",
};

type InvestorSortKey =
  | "additionalContributions"
  | "currentBalance"
  | "initialContribution"
  | "name"
  | "profit"
  | "profitabilityPct"
  | "startDate"
  | "status"
  | "withdrawals";

type SortDirection = "asc" | "desc";

type InvestorSortConfig = {
  direction: SortDirection;
  key: InvestorSortKey;
};

const statusStyles: Record<
  InvestorStatus,
  {
    label: string;
    className: string;
  }
> = {
  active: {
    label: "Activo",
    className: "",
  },
  watch: {
    label: "Seguimiento",
    className: "border-warning/35 bg-warning-soft text-warning",
  },
  pending: {
    label: "Pendiente",
    className: "border-info/35 bg-info-soft text-info",
  },
  paused: {
    label: "Pausado",
    className: "border-border bg-muted text-muted-foreground",
  },
};

const statusSortRank: Record<InvestorStatus, number> = {
  active: 0,
  watch: 1,
  pending: 2,
  paused: 3,
};

const firstSortDirection: Record<InvestorSortKey, SortDirection> = {
  additionalContributions: "desc",
  currentBalance: "desc",
  initialContribution: "desc",
  name: "asc",
  profit: "desc",
  profitabilityPct: "desc",
  startDate: "desc",
  status: "asc",
  withdrawals: "desc",
};

export function InvestorStatusPill({ status }: { status: InvestorStatus }) {
  const styles = statusStyles[status];

  if (status === "active") {
    return (
      <span className="text-xs font-medium text-muted-foreground">
        {styles.label}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium",
        styles.className,
      )}
    >
      {styles.label}
    </span>
  );
}

function compareInvestorNames(left: MockInvestor, right: MockInvestor) {
  return getInvestorFullName(left).localeCompare(getInvestorFullName(right), "es", {
    sensitivity: "base",
  });
}

function compareInvestorsByKey(
  left: MockInvestor,
  right: MockInvestor,
  sortKey: InvestorSortKey,
) {
  switch (sortKey) {
    case "additionalContributions":
      return left.additionalContributions - right.additionalContributions;
    case "currentBalance":
      return left.currentBalance - right.currentBalance;
    case "initialContribution":
      return left.initialContribution - right.initialContribution;
    case "name":
      return compareInvestorNames(left, right);
    case "profit":
      return left.profit - right.profit;
    case "profitabilityPct":
      return left.profitabilityPct - right.profitabilityPct;
    case "startDate":
      return left.startDate.localeCompare(right.startDate);
    case "status":
      return statusSortRank[left.status] - statusSortRank[right.status];
    case "withdrawals":
      return left.withdrawals - right.withdrawals;
  }
}

function sortInvestors(
  investors: MockInvestor[],
  sortConfig: InvestorSortConfig | null,
) {
  if (sortConfig === null) {
    return investors;
  }

  return [...investors].sort((left, right) => {
    const directionMultiplier = sortConfig.direction === "asc" ? 1 : -1;
    const primaryComparison =
      compareInvestorsByKey(left, right, sortConfig.key) * directionMultiplier;

    return primaryComparison !== 0
      ? primaryComparison
      : compareInvestorNames(left, right);
  });
}

function DeleteInvestorButton({ investorName }: { investorName: string }) {
  const { pending, action } = useFormStatus();
  const isDeleting = pending && action === deleteInvestor;

  return (
    <Button
      type="submit"
      formAction={deleteInvestor}
      formNoValidate
      variant="ghost"
      size="sm"
      disabled={pending}
      className="text-danger hover:bg-danger-soft hover:text-danger"
      onClick={(event) => {
        if (
          !window.confirm(
            `¿Eliminar a ${investorName} del dashboard y la base de datos?`,
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <Trash2 data-icon="inline-start" />
      {isDeleting ? "Eliminando..." : "Eliminar inversor"}
    </Button>
  );
}

function UpdateInvestorButton() {
  const { pending, action } = useFormStatus();
  const isSaving = pending && action === updateInvestor;

  return (
    <Button type="submit" size="sm" disabled={pending}>
      <Save data-icon="inline-start" />
      {isSaving ? "Guardando..." : "Guardar cambios"}
    </Button>
  );
}

function SendInvestorAccessButton() {
  const { pending, action } = useFormStatus();
  const isSending = pending && action === sendInvestorAccess;

  return (
    <Button
      type="submit"
      formAction={sendInvestorAccess}
      formNoValidate
      size="sm"
      variant="outline"
      disabled={pending}
    >
      <Mail data-icon="inline-start" />
      {isSending ? "Generando..." : "Generar credenciales"}
    </Button>
  );
}

function InvestorAccessCredentialsPanel({
  credentials,
}: {
  credentials: InvestorAccessCredentials;
}) {
  const [isCopied, setIsCopied] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const credentialsText = [
    `Inversor: ${credentials.investorName}`,
    `Usuario: ${credentials.email}`,
    `Contraseña: ${credentials.password}`,
    `Acceso: ${credentials.loginUrl}`,
  ].join("\n");

  if (isDismissed) {
    return null;
  }

  async function copyCredentials() {
    try {
      await navigator.clipboard.writeText(credentialsText);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 2200);
    } catch {
      setIsCopied(false);
    }
  }

  return (
    <div className="border-b bg-muted/45 px-5 py-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-card-foreground">
            Credenciales temporales para {credentials.investorName}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Cópialas para enviarlas al inversor. La contraseña se regenera cada
            vez que generas nuevas credenciales.
          </p>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-md bg-secondary/60 px-3 py-2">
              <p className="text-xs font-medium text-muted-foreground">
                Usuario
              </p>
              <p className="mt-1 truncate font-semibold text-card-foreground">
                {credentials.email}
              </p>
            </div>
            <div className="rounded-md bg-secondary/60 px-3 py-2">
              <p className="text-xs font-medium text-muted-foreground">
                Contraseña
              </p>
              <p className="mt-1 font-semibold tracking-normal text-card-foreground">
                {credentials.password}
              </p>
            </div>
            <div className="rounded-md bg-secondary/60 px-3 py-2">
              <p className="text-xs font-medium text-muted-foreground">
                Acceso
              </p>
              <p className="mt-1 truncate font-semibold text-card-foreground">
                {credentials.loginUrl}
              </p>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            className="justify-center"
            onClick={copyCredentials}
            size="sm"
            type="button"
            variant="outline"
          >
            {isCopied ? (
              <Check data-icon="inline-start" />
            ) : (
              <Copy data-icon="inline-start" />
            )}
            {isCopied ? "Copiado" : "Copiar credenciales"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Cerrar panel de credenciales"
            onClick={() => setIsDismissed(true)}
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function InvestorEditPanel({ investor }: { investor: MockInvestor }) {
  const fullName = getInvestorFullName(investor);

  return (
    <form action={updateInvestor} className="grid gap-5 rounded-md bg-muted/45 p-4">
      <input type="hidden" name="current_slug" value={investor.slug} />
      <input type="hidden" name="slug" value={investor.slug} />

      <div className="grid gap-5 xl:grid-cols-2 xl:gap-8">
        <fieldset className="grid gap-2.5">
          <legend className="text-xs font-semibold text-card-foreground">
            Inversor y acceso
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1.5">
              <span className={editLabelClassName}>Nombre</span>
              <Input
                className="h-9"
                name="name"
                defaultValue={investor.name}
                required
              />
            </label>
            <label className="grid gap-1.5">
              <span className={editLabelClassName}>Apellidos</span>
              <Input
                className="h-9"
                name="surname"
                defaultValue={investor.surname}
                required
              />
            </label>
            <label className="grid gap-1.5">
              <span className={editLabelClassName}>Email inversor</span>
              <Input
                className="h-9"
                name="email"
                type="email"
                inputMode="email"
                defaultValue={investor.email ?? ""}
                placeholder="inversor@email.com"
              />
            </label>
          </div>
        </fieldset>

        <fieldset className="grid gap-2.5">
          <legend className="text-xs font-semibold text-card-foreground">
            Inversión inicial
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1.5">
              <span className={editLabelClassName}>Fecha inicio</span>
              <Input
                className="h-9"
                lang="es-ES"
                name="start_date"
                type="date"
                defaultValue={investor.startDate}
                required
              />
            </label>
            <label className="grid gap-1.5">
              <span className={editLabelClassName}>Aportación inicial</span>
              <Input
                className="h-9 tabular-nums"
                name="initial_contribution"
                type="text"
                inputMode="decimal"
                defaultValue={String(investor.initialContribution)}
                required
              />
            </label>
            <label className="grid gap-1.5">
              <span className={editLabelClassName}>Estado</span>
              <select
                className={cn(selectClassName, "h-9")}
                name="status"
                defaultValue={investor.status}
              >
                <option value="active">Activo</option>
                <option value="pending">Pendiente</option>
                <option value="watch">Seguimiento</option>
                <option value="paused">Pausado</option>
              </select>
            </label>
          </div>
        </fieldset>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
        <DeleteInvestorButton investorName={fullName} />
        <div className="flex flex-wrap items-center gap-2">
          {investor.email ? <SendInvestorAccessButton /> : null}
          <UpdateInvestorButton />
        </div>
      </div>
    </form>
  );
}

function MobileInvestorCard({
  investor,
  isEditing,
  isSelected,
  onSelect,
  onToggleEdit,
}: {
  investor: MockInvestor;
  isEditing: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onToggleEdit: () => void;
}) {
  function handleCardClick(event: MouseEvent<HTMLDivElement>) {
    if (isInteractiveRowTarget(event.target, event.currentTarget)) {
      return;
    }

    onSelect();
  }

  function handleCardKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      (event.key !== "Enter" && event.key !== " ") ||
      isInteractiveRowTarget(event.target, event.currentTarget)
    ) {
      return;
    }

    event.preventDefault();
    onSelect();
  }

  return (
    <div
      className={cn(
        "border-b last:border-b-0",
        isSelected && "bg-secondary/45",
      )}
    >
      <div
        tabIndex={0}
        onClick={handleCardClick}
        onKeyDown={handleCardKeyDown}
        className="w-full cursor-pointer px-4 py-4 text-left transition-colors hover:bg-secondary/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <Button
              type="button"
              variant={isEditing ? "secondary" : "ghost"}
              size="icon"
              className="size-8 rounded-sm"
              aria-label={`Editar ${getInvestorFullName(investor)}`}
              onClick={onToggleEdit}
            >
              <Pencil data-icon="inline-start" />
            </Button>
            <Link
              href={isSelected ? "/admin" : `/admin?investor=${investor.slug}`}
              className="min-w-0"
              aria-current={isSelected ? "true" : undefined}
            >
              <span className="block truncate text-sm font-semibold text-card-foreground">
                {getInvestorFullName(investor)}
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {investor.email ?? "Sin email de acceso"}
              </span>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <InvestorStatusPill status={investor.status} />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 pl-11">
          <div>
            <span className="block text-xs text-muted-foreground">Balance</span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums text-card-foreground">
              {formatCurrency(investor.currentBalance)}
            </span>
          </div>
          <div>
            <span className="block text-xs text-muted-foreground">
              Beneficio
            </span>
            <span
              className={cn(
                "mt-0.5 block text-sm font-semibold tabular-nums",
                valueTone(investor.profit),
              )}
            >
              {formatCurrency(investor.profit, { sign: true })}
            </span>
          </div>
          <div>
            <span className="block text-xs text-muted-foreground">Inicio</span>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums text-card-foreground">
              {formatFullDate(investor.startDate)}
            </span>
          </div>
          <div>
            <span className="block text-xs text-muted-foreground">
              Rentabilidad
            </span>
            <span
              className={cn(
                "mt-0.5 block text-sm font-semibold tabular-nums",
                valueTone(investor.profitabilityPct),
              )}
            >
              {formatPercent(investor.profitabilityPct, { sign: true })}
            </span>
          </div>
        </div>
      </div>
      {isEditing ? (
        <div className="px-4 pb-4">
          <InvestorEditPanel investor={investor} />
        </div>
      ) : null}
    </div>
  );
}

export function InvestorTable({
  accessCredentials,
  accessError,
  accessStatus,
  investorError,
  investors,
  selectedInvestorId,
}: {
  accessCredentials?: InvestorAccessCredentials;
  accessError?: string;
  accessStatus?: string;
  investorError?: string;
  investors: MockInvestor[];
  selectedInvestorId: string;
}) {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [editingInvestorSlug, setEditingInvestorSlug] = useState<string | null>(
    null,
  );
  const [sortConfig, setSortConfig] = useState<InvestorSortConfig | null>(null);
  const sortedInvestors = useMemo(
    () => sortInvestors(investors, sortConfig),
    [investors, sortConfig],
  );

  function selectInvestor(investor: MockInvestor) {
    const isSelected = selectedInvestorId === investor.id;
    router.push(isSelected ? "/admin" : `/admin?investor=${investor.slug}`);
  }

  function toggleEditingInvestor(slug: string) {
    setEditingInvestorSlug((currentSlug) =>
      currentSlug === slug ? null : slug,
    );
  }

  function handleSort(sortKey: InvestorSortKey) {
    setSortConfig((currentSortConfig) => {
      if (currentSortConfig?.key !== sortKey) {
        return {
          direction: firstSortDirection[sortKey],
          key: sortKey,
        };
      }

      return {
        direction: currentSortConfig.direction === "asc" ? "desc" : "asc",
        key: sortKey,
      };
    });
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-col items-start gap-4 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <UsersRound className="size-5 shrink-0 text-muted-foreground" />
          <CardTitle className="text-base font-semibold uppercase">
            Inversores
          </CardTitle>
        </div>
        <Button
          variant={isCreating ? "secondary" : "outline"}
          size="sm"
          aria-expanded={isCreating}
          onClick={() => setIsCreating((current) => !current)}
        >
          <Plus data-icon="inline-start" />
          Nuevo inversor
        </Button>
      </CardHeader>
      {isCreating ? (
        <CreateInvestorForm onCancel={() => setIsCreating(false)} />
      ) : null}
      {investorError ? (
        <div className="border-b bg-danger-soft px-5 py-3 text-sm font-medium text-danger">
          {investorErrorCopy[investorError] ??
            "No se pudo guardar el cambio. Revisa los datos e inténtalo de nuevo."}
        </div>
      ) : null}
      {accessStatus && accessStatusCopy[accessStatus] ? (
        <div className="border-b bg-positive-soft px-5 py-3 text-sm font-medium text-positive">
          {accessStatusCopy[accessStatus]}
        </div>
      ) : null}
      {accessError && accessErrorCopy[accessError] ? (
        <div className="border-b bg-warning-soft px-5 py-3 text-sm font-medium text-warning">
          {accessErrorCopy[accessError]}
        </div>
      ) : null}
      {accessCredentials ? (
        <InvestorAccessCredentialsPanel credentials={accessCredentials} />
      ) : null}
      <CardContent className="p-0">
        <div className="lg:hidden">
          {investors.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No hay inversores registrados todavía.
            </div>
          ) : null}
          {sortedInvestors.map((investor) => (
            <MobileInvestorCard
              key={investor.id}
              investor={investor}
              isEditing={editingInvestorSlug === investor.slug}
              isSelected={selectedInvestorId === investor.id}
              onSelect={() => selectInvestor(investor)}
              onToggleEdit={() => toggleEditingInvestor(investor.slug)}
            />
          ))}
        </div>
        <Table
          containerClassName="hidden lg:block"
          className="min-w-[960px] [&_td]:px-2.5 [&_th]:px-2.5"
        >
          <TableHeader className="sticky top-0 z-10 bg-card/95 backdrop-blur">
            <TableRow className="hover:bg-transparent">
              <SortableTableHead
                className="min-w-[190px]"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="name"
              >
                Inversor
              </SortableTableHead>
              <SortableTableHead
                className="min-w-[88px]"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="startDate"
              >
                Fecha inicio
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-[100px] text-right"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="initialContribution"
              >
                Aportación inicial
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-[110px] text-right"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="additionalContributions"
              >
                Aportaciones parciales
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-[92px] text-right"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="withdrawals"
              >
                Retiradas
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-[108px] text-right"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="currentBalance"
              >
                Balance actual
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-[96px] text-right"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="profit"
              >
                Beneficio
              </SortableTableHead>
              <SortableTableHead
                align="right"
                className="min-w-[100px] text-right"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="profitabilityPct"
              >
                Rentabilidad
              </SortableTableHead>
              <SortableTableHead
                className="min-w-[84px]"
                onSort={handleSort}
                sortConfig={sortConfig}
                sortKey="status"
              >
                Estado
              </SortableTableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {investors.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="h-28 text-center text-sm text-muted-foreground"
                >
                  No hay inversores registrados todavía.
                </TableCell>
              </TableRow>
            ) : null}
            {sortedInvestors.map((investor) => {
              const isSelected = selectedInvestorId === investor.id;

              return (
                <Fragment key={investor.id}>
                  <TableRow
                    tabIndex={0}
                    data-state={isSelected ? "selected" : undefined}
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

                      selectInvestor(investor);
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
                      selectInvestor(investor);
                    }}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Button
                          type="button"
                          variant={
                            editingInvestorSlug === investor.slug
                              ? "secondary"
                              : "ghost"
                          }
                          size="icon"
                          className="size-8 rounded-sm"
                          aria-label={`Editar ${getInvestorFullName(investor)}`}
                          onClick={() => toggleEditingInvestor(investor.slug)}
                        >
                          <Pencil data-icon="inline-start" />
                        </Button>
                        <Button
                          variant={isSelected ? "secondary" : "ghost"}
                          size="icon"
                          className="size-8 rounded-sm"
                          aria-label={
                            isSelected
                              ? `Ocultar vista previa de ${getInvestorFullName(
                                  investor,
                                )}`
                              : `Vista previa de ${getInvestorFullName(
                                  investor,
                                )}`
                          }
                          asChild
                        >
                          <Link
                            href={
                              isSelected
                                ? "/admin"
                                : `/admin?investor=${investor.slug}`
                            }
                          >
                            {isSelected ? (
                              <Eye data-icon="inline-start" />
                            ) : (
                              <EyeOff data-icon="inline-start" />
                            )}
                          </Link>
                        </Button>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-card-foreground">
                            {getInvestorFullName(investor)}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {investor.email ?? "Sin email de acceso"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums text-card-foreground/86">
                      {formatFullDate(investor.startDate)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-card-foreground/86">
                      {formatCurrency(investor.initialContribution)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-medium text-positive">
                      {formatCurrency(investor.additionalContributions, {
                        sign: true,
                      })}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-medium text-danger">
                      {investor.withdrawals > 0
                        ? formatCurrency(-investor.withdrawals, { sign: true })
                        : "-"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-card-foreground/86">
                      {formatCurrency(investor.currentBalance)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right tabular-nums font-medium",
                        valueTone(investor.profit),
                      )}
                    >
                      {formatCurrency(investor.profit, { sign: true })}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right tabular-nums font-medium",
                        valueTone(investor.profitabilityPct),
                      )}
                    >
                      {formatPercent(investor.profitabilityPct, {
                        sign: true,
                      })}
                    </TableCell>
                    <TableCell>
                      <InvestorStatusPill status={investor.status} />
                    </TableCell>
                  </TableRow>
                  {editingInvestorSlug === investor.slug ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={9} className="bg-background/16 p-4">
                        <InvestorEditPanel investor={investor} />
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
