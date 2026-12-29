"use client";

import { X } from "lucide-react";
import { useFormStatus } from "react-dom";

import { createInvestor } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, selectClassName } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const labelClassName =
  "text-xs font-medium text-muted-foreground";

function CreateInvestorSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Creando..." : "Crear inversor"}
    </Button>
  );
}

export function CreateInvestorForm({
  onCancel,
}: {
  onCancel: () => void;
}) {
  return (
    <form
      action={createInvestor}
      className="border-t bg-background/18 px-4 py-4 sm:px-5"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold uppercase text-card-foreground">
          Nuevo inversor
        </h3>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Cerrar alta de inversor"
          onClick={onCancel}
        >
          <X />
        </Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-2 xl:gap-8">
        <fieldset className="grid gap-2.5">
          <legend className="text-xs font-semibold text-card-foreground">
            Inversor y acceso
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1.5">
              <span className={labelClassName}>Nombre</span>
              <Input className="h-9" name="name" placeholder="Nombre" required />
            </label>
            <label className="grid gap-1.5">
              <span className={labelClassName}>Apellidos</span>
              <Input
                className="h-9"
                name="surname"
                placeholder="Apellidos"
                required
              />
            </label>
            <label className="grid gap-1.5">
              <span className={labelClassName}>Email inversor</span>
              <Input
                className="h-9"
                name="email"
                type="email"
                inputMode="email"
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
              <span className={labelClassName}>Fecha inicio</span>
              <Input
                className="h-9"
                lang="es-ES"
                name="start_date"
                type="date"
                defaultValue="2026-06-30"
                required
              />
            </label>
            <label className="grid gap-1.5">
              <span className={labelClassName}>Aportación inicial</span>
              <Input
                className="h-9 tabular-nums"
                name="initial_contribution"
                type="text"
                inputMode="decimal"
                placeholder="20.000"
                required
              />
            </label>
            <label className="grid gap-1.5">
              <span className={labelClassName}>Estado</span>
              <select
                className={cn(selectClassName, "h-9")}
                name="status"
                defaultValue="active"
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

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
        <CreateInvestorSubmitButton />
      </div>
    </form>
  );
}
