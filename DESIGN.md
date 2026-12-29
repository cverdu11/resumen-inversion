# DESIGN.md — Oro Negro

Fuente de verdad visual para toda la aplicación (`/`, `/login`, `/recuperar-contrasena`, `/auth/confirm`, `/inversor` en escritorio y móvil, `/admin` y `src/components/ui/*`).

## 1. Principio rector

Una sola identidad oscura sobria de **Oro Negro** en todas las vistas. Sin temas beige en acceso, sin oliva-carbón en móvil, sin rejillas de fondo (`.dashboard-grid`), sin degradados apilados ni halos luminosos (`shadow-[0_0_...]`). La jerarquía se construye con superficie, contraste tipográfico y alineación.

---

## 2. Escala de 3 niveles de superficie

| Nivel | Rol | Token CSS | Valor | Borde | Contraste texto primario (`#f8fafc`) | Contraste texto secundario (`#94a3b8`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Nivel 0** | Canvas global de página | `--background` | `#060a12` | — | ~19.2:1 (AAA) | ~7.7:1 (AAA) |
| **Nivel 1** | Tarjetas y contenedores principales | `--card` | `#0d1524` | `rgba(148, 163, 184, 0.16)` (`--border`) | ~17.5:1 (AAA) | ~7.0:1 (AAA) |
| **Nivel 2** | Superficies elevadas, popovers, inputs y controles secundarios | `--popover`, `--secondary`, `--surface-elevated` | `#152033` | `rgba(148, 163, 184, 0.22)` (`--input`) | ~15.5:1 (AAA) | ~6.2:1 (AA+) |

Tokens de soporte:
- `--muted`: `#111b2d` (cabeceras de tabla y fondos suaves dentro de Nivel 1).
- `--accent`: `#1a2840` (hover sutil sobre Nivel 2).
- `--primary`: `#16a34a` (`--primary-foreground`: `#ecfdf5`) — acción principal única por contexto.
- `--ring`: `#22c55e` — anillo de foco accesible.

---

## 3. Tipografía y escala

- **Fuente única:** `Inter` cargada mediante `next/font/google` (`variable: "--font-sans"`, `display: "swap"`) en `src/app/layout.tsx`.
- **Escala de 5 pasos:**
  1. `text-xs` (`12 px`) — etiquetas, metadatos, cabeceras de tabla y ayuda secundaria (excepción puntual: `11–12 px` en etiquetas del dock móvil).
  2. `text-sm` (`14 px`) — texto por defecto, celdas de tabla, botones, inputs y descripciones.
  3. `text-base` (`16 px`) — títulos de tarjeta, encabezados de bloque y valores en paneles laterales.
  4. `text-2xl` (`24 px`) — cifras KPI y encabezados destacados.
  5. `text-3xl` (`30 px`) — titular principal de página (`h1`).
- **Alineación numérica:** `tabular-nums` obligatorio en toda cifra financiera, porcentaje, cotización, contador y fecha tabular.
- **Sin eyebrows artificiales:** evitar micro-mayúsculas con `tracking-[0.2em+]` o textos por debajo de `12 px` (`0.75rem`).

---

## 4. Radios concéntricos

Base `--radius: 0.5rem` (`8 px`):
- Contenedores principales (`Card`, popovers, diálogos): `rounded-lg` (`8 px`).
- Controles, botones, inputs y sub-bloques internos: `rounded-md` (`6 px`).
- Elementos internos con padding estrecho (`ToggleGroupItem`, badges): `rounded-sm` (`4 px`).
- Regla concéntrica: `radio interior = radio exterior − padding`. No usar radios extragrandes (`rounded-[1.65rem]`, `rounded-[2rem]`) en dashboards.
- **Excepción editorial en acceso y recuperación (`/`, `/login`, `/recuperar-contrasena`, `/auth/confirm`):** tarjetas suaves `rounded-2xl` (sin divisor `border-b` bajo el título) y controles tipo píldora (`rounded-full` en selector `Trader / Inversor`, inputs, botón principal y distintivos de icono), manteniendo intacta la paleta oscura de 3 niveles de Oro Negro.

---

## 5. Color solo para significado

- **Neutro por defecto:** bordes de tarjeta (`border-border`), etiquetas (`text-muted-foreground`) e iconos (`text-muted-foreground` sobre `bg-secondary`) permanecen neutros incluso cuando la métrica es positiva o negativa.
- **Semánticos reservados a la cifra con signo y alertas reales:**
  - Positivo: `--positive` (`#28e184`) / `--positive-soft` (`rgba(34, 197, 94, 0.14)`).
  - Negativo / error: `--danger` (`#ff5d5d`) / `--danger-soft` (`rgba(239, 68, 68, 0.16)`).
  - Aviso: `--warning` (`#fbbf24`) / `--warning-soft` (`rgba(251, 191, 36, 0.15)`).
- **Badges solo para excepciones:** estados normales (`Activo`, `Cerrada`) en texto neutro (`text-muted-foreground`); badges reservados para `Pendiente`, `Seguimiento`, `Pausado` y `Borrador` (en tono neutro, nunca rojo error).

---

## 6. Formato `es-ES` y tono editorial

- **Locale único `es-ES`:** coma decimal en porcentajes, importes y cotización WTI; sin mezcla `en-US`.
- **Dos formatos de fecha estándar:** corto (`15 may 2024`) y mes (`Mayo 2024`).
- **Decimales coherentes:** mismo criterio entre KPIs, indicadores clave y tablas.
- **Copy llano en español completo:** tildes y `ñ` correctas en toda la interfaz, botones con verbo de acción concreto, errores accionables y cero exposición de nombres técnicos internos (p. ej. variables de entorno o IDs de BD).

---

## 7. Patrones de layout e interacción

- **Marca:** `OilDropIcon` discreto junto a la cabecera de paneles y en las vistas de acceso.
- **Landing `/`:** una sola columna centrada (`max-w-md`) con marca `Oro Negro`, formulario limpio de acceso y banda compacta de cotización WTI.
- **Un botón primario por contexto:** las acciones repetidas por fila (p. ej. guardar semanas) usan `outline` o `secondary`.
- **Filas clicables seguras:** toda la fila dispara navegación o despliegue con teclado (`Enter`/`Space`) y guarda `target.closest('button, a, input, select, textarea, label, [role="button"]')`.
- **Móvil (`/inversor`):** mantener el dock inferior con los mismos tokens oscuros y área táctil mínima de `44×44 px` (`min-h-11 min-w-11`).
