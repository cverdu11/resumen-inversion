# Auditoría UI — Unslop UI (50 Reglas)

> **Alcance:** toda la app (`/`, `/login`, `/recuperar-contrasena`, `/auth/confirm`, `/inversor` desktop y móvil, `/admin` y `src/components/ui/*`).  
> **Fuente de reglas:** extracción limpia verificada de las 50 reglas (Partes 1–5) en `/tmp/unslop-rules-clean.md`.  
> **Sistema de diseño base:** Next.js 16 + Tailwind CSS v4 + shadcn/ui (`new-york`). No existe `DESIGN.md` ni `AGENTS.md` actualmente; los tokens vigentes viven en `src/app/globals.css` (`#020617` / `#071421`, `--radius: 0.5rem`, primario `#16a34a`, semánticos `--positive`/`--danger`).  
> **Criterio editorial acordado:** unificar toda la app —incluido `/login`, activo para trader— bajo una sola identidad oscura sobria de Oro Negro (sin crema en acceso, sin oliva-carbón ni radios `2rem` en móvil, sin `.dashboard-grid` ni glows/degradados), fijando antes una **escala de 3 niveles de superficie** con contraste comprobado en `DESIGN.md`, tipografía **`Inter`** vía `next/font/google`, landing `/` en **una sola columna centrada** (`max-w-md`) + banda compacta de cotización WTI, y dock inferior móvil mantenido con área táctil mínima de `44×44 px`. Sin modificar lógica de negocio, backend, rutas, endpoints ni props públicas.

---

## 1. Resumen ejecutivo

El **80 % del ruido visual actual** se concentra en tres problemas concretos:
1. **Cuatro estéticas desconectadas en un mismo producto** (Reglas #20, #31, #42): acceso y recuperación en beige `#f7f5ef` con inputs píldora, `/login` en dark navy, dashboards desktop en navy con `rounded-lg`, y `/inversor` móvil en oliva-carbón `#1b1e19` con tarjetas `rounded-[2rem]` y texto hasta `8 px` (`0.50rem`).
2. **Decoración de plantilla IA que compite con las cifras** (Reglas #11, #17, #24, #28, #37): fondo de rejilla `.dashboard-grid`, halos luminosos en botones/KPIs/gráfico móvil, degradados apilados, cajas con bordes dentro de cajas y más de 18 tamaños tipográficos arbitrarios.
3. **Fricción de lectura e interacción en tablas y métricas** (Reglas #6, #8, #15, #23, #32, #34): filas con hover pero clicables solo en botones de `28–32 px`, scrollbars ocultas en contenedores de datos, formatos `en-US` mezclados con `es-ES` (y 0 vs 2 decimales para la misma métrica), badges en todas las filas y toasts obvios al iniciar sesión.

---

## 2. Hallazgos accionables

### P0 — Alto impacto visual / bajo riesgo

| # Regla | Archivo y línea | Qué pasa hoy | Cambio propuesto | Riesgo |
| :--- | :--- | :--- | :--- | :--- |
| **#18 Avoid unusual characters** | `src/components/admin/password-change-form.tsx:59` | El texto por defecto del desplegable de cuenta muestra un carácter corrupto: `"Cambiar contrase¤a"`. | Corregir el literal a `"Cambiar contraseña"` (UTF-8 limpio). | bajo |
| **#37 No grid backgrounds** | `src/app/globals.css:148-153`, `src/app/login/page.tsx:66`, `src/components/admin/admin-dashboard.tsx:179`, `src/components/dashboard/investment-dashboard.tsx:1554, 1768` | La clase `.dashboard-grid` pinta una cuadrícula milimetrada de `56×56 px` detrás de `/login`, `/admin` y `/inversor`. | Eliminar `.dashboard-grid` en `globals.css` y usar el fondo sólido oscuro `--background` (`#020617`) en todas las vistas. | bajo |
| **#11 No glows or gradients** | `src/app/globals.css:88-93, 155-161`, `src/components/ui/button.tsx:13-15`, `src/components/dashboard/kpi-card.tsx:30-46`, `src/components/admin/admin-dashboard.tsx:275`, `src/components/dashboard/investment-chart.tsx:410-411`, `src/components/dashboard/investment-dashboard.tsx:735, 779-782, 861-866, 1609`, `src/components/landing/landing-page.tsx:72-79`, `src/components/admin/investor-detail-preview.tsx:537` | `body` y `.glass-panel` apilan degradados; botones, pestañas activas, KPIs, puntos de cronología y el gráfico SVG móvil (`feGaussianBlur`) emiten halos verdes/rojos (`shadow-[0_0_40px_...]`); `AbstractField` añade 3 orbes `blur-3xl`. Además, los tokens actuales `#020617` (fondo) y `#071421` (tarjeta) tienen una diferencia de luminancia muy baja que dependía de esos degradados. | Definir primero en `DESIGN.md` una **escala de 3 superficies** con contraste comprobado (Nivel 0 canvas `#060a12`, Nivel 1 tarjeta `#0d1524` con borde hairline, Nivel 2 superficie elevada/inputs `#152033`), sustituir degradados por planos sólidos de token, retirar todos los `shadow-[0_0_...]` y `filter="url(#mobile-chart-glow)"`, y eliminar `AbstractField` en la landing. | bajo |
| **#31 Make it feel like one app** | `src/components/landing/landing-page.tsx:150-252`, `src/components/auth/recovery-shell.tsx:8-28`, `src/components/auth/password-recovery-request-form.tsx:33-124`, `src/app/login/page.tsx:66-132`, `src/components/dashboard/investment-dashboard.tsx:580-1015, 1345-1495, 1600-1820` | Conviven 4 lenguajes visuales distintos: acceso/recuperación en beige `#f7f5ef` con `rounded-full` y `rounded-[2rem]`, `/login` en dark navy, dashboards desktop en navy `rounded-lg`, e `/inversor` móvil en oliva-carbón (`#1b1e19`, `rgba(42,40,35,0.88)`) con radios `1.35–2.15rem` y dock flotante. | Unificar las 4 superficies sobre la escala oscura de 3 niveles de Oro Negro, radio base `--radius: 0.5rem` (`rounded-lg` contenedores, `rounded-md` controles) y mismos botones/inputs en `/`, `/login`, `/recuperar-contrasena`, `/auth/confirm`, `/inversor` (desktop y móvil) y `/admin`. En móvil mantener el dock inferior reestilizado con los mismos tokens oscuros, etiquetas `≥ 11–12 px` y área táctil mínima `44×44 px`. | medio |
| **#42 Beige is new AI slop** | `src/components/landing/landing-page.tsx:73-75, 150-153, 181`, `src/components/auth/recovery-shell.tsx:8, 12`, `src/components/auth/password-recovery-request-form.tsx:33, 37, 67`, `src/components/auth/password-recovery-confirm-page.tsx:104`, `src/components/auth/password-recovery-screen.tsx:268` | Todo el flujo de acceso y recuperación usa fondo beige `#f7f5ef`, selector `#e7e3da` y manchas `#f3ead2`/`#d9d0b8`, desconectado de la identidad oscura de Oro Negro. | Migrar el shell de acceso y recuperación al fondo `--background` y tarjetas `--card` con texto `--foreground` y botones del sistema (`Button`). | bajo |
| **#17 Use fewer font sizes** | `src/components/dashboard/investment-dashboard.tsx:611-835, 1447-1467, 1605-1812`, `src/components/dashboard/kpi-card.tsx:107, 118`, `src/components/landing/landing-page.tsx:96, 159, 250` | `investment-dashboard.tsx` mezcla más de 18 tamaños arbitrarios (`0.50rem` = `8 px` en el menú inferior móvil, `0.52rem`, `0.55rem`, `0.58rem`, `0.62rem`, `0.66rem`, `0.72rem`, `0.74rem`, `0.82rem`, `0.9rem`, `1.08rem`, `1.2rem`, `1.45rem`, `2.28rem`, `2.45rem`). | Fijar una escala de 5 pasos (`text-xs` 12 px mínimo legible, `text-sm` 14 px, `text-base` 16 px, `text-2xl` 24 px cifras/títulos, `text-3xl` 30 px titular principal) y subir la navegación móvil a mínimo `11–12 px`. | bajo |
| **#8 Make the full row clickable** | `src/components/admin/investor-table.tsx:557-579, 825-867`, `src/components/dashboard/monthly-summary-table.tsx:535-560`, `src/components/admin/weekly-profitability-panel.tsx:1232-1251` | En desktop, abrir la ficha de inversor exige acertar en un icono `Eye` de `32×32 px`, y desplegar meses en ambas tablas exige pulsar un chevrón de `28×28 px`, aunque toda la fila se ilumine en hover. En `MobileInvestorCard` solo es clicable el texto del nombre. | Hacer toda la fila clicable (`cursor-pointer`, navegación o toggle al hacer click, con soporte de teclado `Enter`/`Space`), **protegiendo siempre el handler** frente a controles interactivos internos (`target.closest('button, a, input, select, textarea, label, [role="button"]')`) para evitar plegados o navegaciones accidentales al editar inputs o pulsar botones dentro de la fila. | medio |
| **#24 Use color only for meaning** | `src/components/dashboard/kpi-card.tsx:36-49`, `src/components/dashboard/insights-panel.tsx:35-44, 169-174`, `src/components/admin/investor-detail-preview.tsx:379-388`, `src/components/admin/weekly-profitability-panel.tsx:85-89` | Cada KPI positivo/negativo pinta a la vez borde, halo, anillo, fondo del icono, icono, etiqueta y cifra; los iconos de `InsightsPanel` y movimientos van en cápsulas de color; y el estado `Borrador` en rentabilidad semanal está pintado en rojo `danger` como si fuera un error. | Mantener borde de tarjeta, etiqueta e iconos en gris neutro (`text-muted-foreground`), reservar verde/rojo únicamente para la cifra con signo, y cambiar `Borrador` a tono neutro/muted (`bg-muted text-muted-foreground`) en lugar de `danger`. | bajo |
| **#6 Badges are for exceptions** | `src/components/admin/investor-table.tsx:148-159, 580-582, 913-915`, `src/components/admin/weekly-profitability-panel.tsx:761-774` | Todas las filas de `InvestorTable` llevan píldora de color (incluido el estado normal `ACTIVO` en verde) y todas las semanas cerradas históricas se pintan en verde `Cerrada`. | Mostrar `Activo` y `Cerrada` en texto sobrio (`text-muted-foreground`) sin píldora ni borde; reservar badges solo para excepciones (`Pendiente`, `Seguimiento`, `Pausado`, `Borrador`). | bajo |
| **#32 No toast for the obvious** | `src/components/admin/admin-dashboard.tsx:96-123, 236-243`, `src/components/dashboard/investment-dashboard.tsx:1138-1140, 1568-1575, 1770-1777`, `src/components/admin/weekly-profitability-panel.tsx:1141-1145` | Tras entrar a `/admin` o `/inversor` aparece un toast flotante durante 3 s diciendo `"Sesión iniciada correctamente"` cuando el usuario ya está viendo el panel. | Eliminar el toast de inicio de sesión exitoso en ambos dashboards (manteniendo intacto el redirect sin cambiar rutas); en rentabilidad semanal, sustituir el banner superior genérico por feedback breve junto a la fila guardada. | bajo |
| **#47 Skip the greeting** | `src/components/landing/landing-page.tsx:247-252` | La columna derecha de `/` dedica la mitad del viewport desktop a un `"Welcome."` de `6.7rem` (`107 px`) en inglés sin función. | Eliminar `"Welcome."` y recomponer `/` en **una sola columna centrada (`max-w-md`)**: marca `Oro Negro`, formulario limpio de acceso y una banda discreta con la cotización del crudo WTI (evitando una segunda columna vacía). | bajo |
| **#23 Write dates and numbers one way** | `src/lib/formatters.ts:70-73`, `src/components/landing/live-oil-quote-card.tsx:14-17`, `src/components/dashboard/investment-dashboard.tsx:293-325, 1106-1117`, `src/components/dashboard/insights-panel.tsx:96`, `src/components/admin/investor-table.tsx:443, 869`, `src/app/admin/page.tsx:100-105` | Eje X desktop usa `en-US` (`May 24`, `Oct 25`) y la cotización usa punto decimal `en-US` (`72.45`), mientras el resto es `es-ES`; `"Máxima caída"` muestra `-2 %` (0 dec.) en KPI y `-2,20 %` (2 dec.) justo debajo en Insights; las fechas aparecen en 6 formatos distintos (`15 de mayo de 2024`, `15/05/2024`, `15 May`, `01-07 may`, `15 May 2024 - 21 May 2024`, `May 24`). | Unificar todo a `es-ES`: cambiar `axisMonthFormatter` y `priceFormatter` a `es-ES`, definir 2 formatos de fecha estándar (corto `15 may 2024` y mes `Mayo 2024`), y usar el mismo criterio de decimales para porcentajes entre KPIs, Insights y tablas. | bajo |

---

### P1 — Mejoras estructurales

| # Regla | Archivo y línea | Qué pasa hoy | Cambio propuesto | Riesgo |
| :--- | :--- | :--- | :--- | :--- |
| **#20 Reuse components** | `src/components/admin/admin-dashboard.tsx:188-235`, `src/components/dashboard/investment-dashboard.tsx:1291-1340, 1495-1545`, `src/components/admin/investor-table.tsx:55, 214-262`, `src/components/dashboard/monthly-summary-table.tsx:117-166`, `src/components/admin/weekly-profitability-panel.tsx:108, 249-297`, `src/components/auth/password-recovery-request-form.tsx:33-47`, `src/app/login/page.tsx:27`, `src/components/admin/create-investor-form.tsx:9` | Existen 3 copias idénticas de `SortableTableHead`, 2 copias del menú de cuenta `<details>`, 8 constantes locales `inputClassName` distintas, botones `<button>` sin usar `Button` en `/` y recuperación, y `PasswordRecoveryRequestForm` duplica manualmente `RecoveryShell`. | Crear `src/components/ui/input.tsx`, un `SortableTableHead` compartido, un `AccountMenu` compartido entre `/admin` y `/inversor`, unificar los formularios de `/` y `/login` con `Button` + `Input`, y hacer que `PasswordRecoveryRequestForm` use `RecoveryShell` y `BackToLogin`. | medio |
| **#28 Use fewer borders** | `src/components/dashboard/monthly-summary-table.tsx:194-243, 260-325`, `src/components/admin/investor-table.tsx:585-626`, `src/components/admin/weekly-profitability-panel.tsx:793-795, 871-922`, `src/components/admin/investor-detail-preview.tsx:148, 257, 379-388`, `src/components/dashboard/investment-dashboard.tsx:696-722` | Hay 3 y 4 niveles de cajas con borde dentro de cajas (`Card` → panel desplegado → contenedor de movimientos → tarjeta individual de cada movimiento; y 2–4 cajitas con borde dentro de cada fila móvil). | Mantener borde únicamente en contenedores principales y controles clicables/inputs; reemplazar las cajitas interiores de métricas móviles y subbloques desplegables por rejillas limpias separadas con `gap` y divisores suaves (`border-b`). | bajo |
| **#15 Fix your scrollbar** | `src/app/globals.css:139-146`, `src/components/dashboard/investment-dashboard.tsx:1376, 1784`, `src/components/dashboard/investment-chart.tsx:424`, `src/components/admin/admin-dashboard.tsx:261` | `.no-scrollbar` oculta completamente las barras de desplazamiento en contenedores con scroll vertical (panel inversor móvil y modal de ajustes) y en contenedores horizontales de escritorio. | Eliminar el uso de `.no-scrollbar` en tablas y contenedores de datos/contenido con scroll en escritorio y listas largas (aprovechando el estilo fino ya definido en `globals.css:118-137`); en barras compactas de pestañas/rangos en móvil, evaluar caso por caso y priorizar que quepan sin desbordar antes de ocultar la barra. | bajo |
| **#26 One primary button** | `src/components/admin/weekly-profitability-panel.tsx:635-647`, `src/components/admin/investor-table.tsx:839` | Al desplegar un mes en rentabilidad semanal, cada semana pinta un botón primario verde `Guardar` (`4–5` botones primarios simultáneos por mes abierto); en `InvestorTable` el icono `Eye` activo usa `variant="default"` (primario verde). | Cambiar el botón `Guardar` de cada fila semanal a `variant="outline"` o `variant="secondary"` (reservando el primario solo para la acción principal o fila modificada) y usar `variant="secondary"` para el estado activo del selector de vista previa. | bajo |
| **#34 Line up your numbers** | `src/components/dashboard/kpi-card.tsx:117-121`, `src/components/dashboard/insights-panel.tsx:184-189`, `src/components/landing/live-oil-quote-card.tsx:151-155`, `src/components/dashboard/investment-dashboard.tsx:611, 637, 680, 700-712, 790, 964-1007, 1617`, `src/components/admin/weekly-profitability-panel.tsx:1278` | Aunque las tablas desktop usan `tabular-nums`, faltan dígitos tabulares en KPIs, columna numérica derecha de `InsightsPanel`, todas las tarjetas móviles, la columna `Semanas` (`4/4 guardadas`) y la cotización en vivo (que vibra al refrescar cada 60 s). | Añadir `tabular-nums` en todas las cifras numéricas de `KpiCard`, `InsightsPanel`, `LiveOilQuoteCard`, vistas móviles de `InvestmentDashboard` y columna `Semanas` de `WeeklyProfitabilityPanel`. | bajo |
| **#30 Align everything exactly** | `src/components/admin/investor-detail-preview.tsx:524-538`, `src/components/admin/investor-table.tsx:464-480`, `src/components/landing/landing-page.tsx:167-237`, `src/components/auth/password-recovery-request-form.tsx:49-123` | En `Cronología` (`investor-detail-preview.tsx:524`), la rejilla `grid-cols-[5.5rem_minmax(0,1fr)]` deja ~80 px vacíos entre la línea vertical y el texto, y el `-mt-4` desalinea el primer nodo; en `InvestorEditPanel` los 3 botones de acción quedan en 3 filas/alineaciones distintas; en `/` y recuperación se mezcla texto centrado con campos alineados a la izquierda. | Reescribir `Cronología` con `relative border-l pl-5` y punto posicionado con `-left-[5px] top-1.5` sin columna fantasma ni márgenes negativos; alinear acciones de `InvestorEditPanel` en una sola barra inferior (`Eliminar` izquierda, `Generar credenciales` + `Guardar cambios` derecha); unificar alineación izquierda en formularios de acceso y recuperación. | bajo |
| **#36 Use words customers know** | `src/components/admin/investor-table.tsx:71-72, 465, 573, 861`, `src/components/dashboard/investment-dashboard.tsx:1156-1172`, `src/components/landing/landing-page.tsx:160`, `src/components/auth/recovery-shell.tsx:19`, `src/components/auth/password-recovery-request-form.tsx:44` | Se filtran detalles técnicos al usuario: `"falta configurar SUPABASE_SERVICE_ROLE_KEY"`, `"La ruta se actualiza automáticamente"`, `"ID db-12"` en cada fila, y `"CL1!"` sin contexto bajo el logo incluso en recuperación de contraseña. En el panel inversor, `"Maxima caida / drawdown"` y `"Rendimiento TWR acumulado"` requieren ajuste editorial. | Eliminar `SUPABASE_SERVICE_ROLE_KEY` del copy visible (`"Falta configurar el acceso automático en el servidor"`), quitar `"La ruta..."` e `"ID db-..."`, limitar `"Crudo WTI (CL1!)"` solo a la tarjeta de cotización y conservar rigor financiero claro en KPIs: `"Rentabilidad total (TWR)"`, `"Rentabilidad anualizada (TWR)"` y `"Máxima caída"` con su tooltip breve. | bajo |
| **#4 Write plain copy** | `src/components/landing/landing-page.tsx:21, 51, 58, 65, 234, 250`, `src/components/dashboard/insights-panel.tsx:124, 141, 157`, `src/components/dashboard/investment-dashboard.tsx:121, 1150, 1172, 1656, 1749`, `src/components/admin/investor-table.tsx:67, 74-77, 360, 710`, `src/components/admin/weekly-profitability-panel.tsx:70, 1080, 1176, 1216`, `src/components/landing/live-oil-quote-card.tsx:27, 142, 157` | Mezcla inglés/español (`"Login"`, `"Welcome."`, `"Insights"`, `"Live"`) y omite tildes y `ñ` de forma sistemática en toda la UI (`Sesion`, `Contrasena`, `Aportacion`, `Evolucion`, `Grafico`, `Maxima caida`, `Ultimos`, `Cotizacion`, `Anade`, `todavia`, `usara`, `calculo`, `perdida`, `Proximamente`). | Normalizar el copy al español natural con ortografía completa: `"Entrar"` / `"Iniciar sesión"`, `"Indicadores clave"` (o `"Resumen clave"` en lugar de `"Insights"`), y corregir todas las tildes y `ñ` en etiquetas, mensajes y tablas. | bajo |
| **#13 No fake live dots** | `src/components/landing/live-oil-quote-card.tsx:130, 160-167`, `src/components/admin/investor-detail-preview.tsx:537` | `LiveOilQuoteCard` muestra una píldora `"LIVE"` con icono `Eye` incluso cuando el feed tiene retraso (`quote.delayMinutes > 0`, anunciado justo al lado); `Cronología` usa puntos verdes brillantes en eventos pasados. | Mostrar `"En directo"` solo si `!quote?.delayMinutes`; si hay delay, mostrar `"Diferido {N} min"` en tono neutro sin icono `Eye`. Cambiar los puntos históricos de `Cronología` a gris neutro (`bg-muted-foreground/60`). | bajo |
| **#14 No eyebrow labels** | `src/components/landing/live-oil-quote-card.tsx:140-143`, `src/components/dashboard/investment-dashboard.tsx:785-787, 1447-1452, 1613-1615, 1749-1751`, `src/components/landing/landing-page.tsx:96, 159`, `src/components/auth/recovery-shell.tsx:18` | Uso repetido de etiquetas eyebrow en micro-mayúsculas muy espaciadas (`tracking-[0.18em]` hasta `tracking-[0.34em]`) sobre títulos y campos (`COTIZACION CRUDO`, `VALOR ACTUAL`, `AJUSTES`, `PROXIMAMENTE`). | Reemplazar los eyebrows super-espaciados por etiquetas estándar `text-xs font-medium text-muted-foreground` (sin `tracking-[0.2em+]` ni mayúsculas forzadas en títulos de modal como `Ajustes`). | bajo |
| **#46 Put controls next to what they change** | `src/components/admin/weekly-profitability-panel.tsx:1157-1170`, `src/components/admin/investor-table.tsx:464-480, 682` | En `WeeklyProfitabilityPanel`, un botón `"Reciente primero"` en la barra superior duplica la ordenación que ya tiene la columna `Mes`; en `InvestorTable`, `"Generar credenciales"` está desconectado del campo `Email inversor` y las credenciales generadas aparecen en un banner arriba de toda la tabla, lejos de la fila editada. | Eliminar el botón de orden duplicado en desktop (conservarlo solo en `md:hidden` donde no hay cabecera de tabla); colocar `"Generar credenciales"` junto al bloque de email/acciones del inversor y mostrar las credenciales recién generadas contextualizadas (o con mención destacada del inversor y botón de cierre). | medio |
| **#48 Group related things** | `src/components/admin/create-investor-form.tsx:53-118`, `src/components/admin/investor-table.tsx:408-462`, `src/components/admin/investor-detail-preview.tsx:445-568` | Los formularios de alta y edición ponen los 6 campos (`Nombre`, `Apellidos`, `Email`, `Fecha inicio`, `Aportación inicial`, `Estado`) en una sola rejilla uniforme de `gap-3`, mezclando datos personales/acceso con condiciones financieras. | Agrupar en dos bloques claros con mayor separación entre grupos (`gap-5` entre bloques, `gap-3` dentro): **Inversor y acceso** (`Nombre`, `Apellidos`, `Email`) e **Inversión inicial** (`Fecha inicio`, `Aportación inicial`, `Estado`). | bajo |

---

### P2 — Pulido fino

| # Regla | Archivo y línea | Qué pasa hoy | Cambio propuesto | Riesgo |
| :--- | :--- | :--- | :--- | :--- |
| **#1 No colored left borders** | `src/components/dashboard/investment-chart.tsx:135-143` | `AnnotationLabel` dibuja una barra vertical de color de `3 px` en el borde izquierdo interno de un callout SVG que ya tiene fondo coloreado. | Eliminar el `<rect width={3}>` decorativo interno y dejar el callout limpio con su borde y tipografía. | bajo |
| **#2 Delete extra text** | `src/components/landing/landing-page.tsx:177-179`, `src/components/auth/password-recovery-confirm-page.tsx:110-112`, `src/components/auth/password-recovery-screen.tsx:274-276`, `src/components/admin/create-investor-form.tsx:39-41`, `src/components/dashboard/investment-chart.tsx:419-421`, `src/components/dashboard/monthly-summary-table.tsx:448-450`, `src/components/admin/weekly-profitability-panel.tsx:1079-1081`, `src/components/admin/investor-table.tsx:359-362` | Subtítulos que repiten el titular o el propio formulario (`"Selecciona el panel y entra con tus credenciales"`, `"Pulsa el botón para continuar..."`, `"Alta rápida para el panel trader"`, `"Valor de la inversión (€)"`, `"Evolución detallada mes a mes"`). | Suprimir estos subtítulos redundantes y dejar que el titular, las etiquetas de campo y los ejes del gráfico se expliquen solos. | bajo |
| **#5 Critique it, then delete more** | `src/components/landing/landing-page.tsx:170-172`, `src/components/admin/investor-table.tsx:644`, `src/components/admin/weekly-profitability-panel.tsx:1085-1135` | El formulario de `/` abre con un círculo decorativo `UserRound` de `80×80 px`; `InvestorTable` repite el total de perfiles que ya aparece en la primera KPI card; `WeeklyProfitabilityPanel` mete 2 tarjetas resumen dentro del propio `CardHeader`. | Quitar el avatar genérico `UserRound` en `/`, retirar contadores redundantes y simplificar la cabecera de `WeeklyProfitabilityPanel` a título + dato compacto en línea (sin sub-tarjetas anidadas dentro del header). | bajo |
| **#7 No layout shift** / **#10 Use one skeleton** | `src/components/landing/live-oil-quote-card.tsx:99-115`, `src/components/dashboard/investment-dashboard.tsx:76-94` | `LiveOilQuoteInline` devuelve `null` en SSR y tras hidratar inyecta `, --.-- USD/BBL` al lado del título en móvil; `ChartLoadingCard` omite la fila de leyenda, provocando un pequeño salto vertical al montar Recharts. | Reservar hueco/altura fija o renderizar `LiveOilQuoteInline` en su propia línea fija en móvil (`lg:hidden`) desde el primer render; añadir los 2 elementos de leyenda en `ChartLoadingCard` para igualar exactamente la geometría final. | bajo |
| **#16 Buttons name the action** | `src/components/landing/landing-page.tsx:231-236`, `src/components/auth/password-recovery-confirm-page.tsx:113-120`, `src/components/admin/investor-detail-preview.tsx:86, 102`, `src/components/dashboard/monthly-summary-table.tsx:457-460`, `src/components/admin/weekly-profitability-panel.tsx:644` | Botones genéricos: `"Login"`, `"Continuar"`, `"Guardar"`, `"Exportar"`. | Nombrar la acción concreta: `"Entrar al panel"`, `"Elegir nueva contraseña"`, `"Añadir aportación"` / `"Añadir retirada"`, `"Exportar CSV"` y `"Guardar semana"` (o `"Guardar %"` en fila compacta). | bajo |
| **#25 Highlight rows on hover** | `src/components/admin/weekly-profitability-panel.tsx:738`, `src/components/admin/investor-detail-preview.tsx:376` | Las filas semanales editables (`DesktopWeeklyReturnForm`) y las filas de movimientos en `InvestorDetailPreview` carecen de resaltado hover, a diferencia de las tablas principales. | Añadir `transition-colors hover:bg-secondary/35` en filas semanales y filas de movimientos (y `cursor-pointer` en las filas clicables del hallazgo #8). | bajo |
| **#33 Say what went wrong** | `src/components/landing/landing-page.tsx:61-66`, `src/components/admin/investor-table.tsx:73-74, 667-668`, `src/components/admin/weekly-profitability-panel.tsx:70, 991`, `src/components/admin/password-change-form.tsx:46`, `src/components/landing/live-oil-quote-card.tsx:157` | Mensajes genéricos que no dicen qué falló ni qué hacer (`"No se pudo validar el acceso. Inténtalo de nuevo"`, `"No se pudo guardar el cambio"`, `"Cotizacion no disponible"`). | Mejorar el microcopy de error manteniendo los mismos códigos de error actuales, indicando causa probable y acción siguiente (p. ej. comprobar conexión/credenciales o formato del importe/porcentaje). | bajo |
| **#40 Match nested corners** | `src/components/dashboard/investment-dashboard.tsx:660/696, 779/829, 1435/1456`, `src/components/landing/live-oil-quote-card.tsx:135/137`, `src/components/auth/recovery-shell.tsx:10/12` | Radios no concéntricos: tarjetas `rounded-[1.65rem]` (`26 px`) con `p-4` (`16 px`) contienen bloques `rounded-[1.15rem]` (`18 px`); el modal móvil mezcla `2rem`, `1.55rem`, `1.1rem` y `rounded-md`. | Al unificar en `--radius: 0.5rem` (`8 px`), aplicar la fórmula concéntrica (`radio interior = radio exterior − padding` o `rounded-lg` exterior + `rounded-sm`/`rounded-md` interior según margen). | bajo |
| **#43 Keep filters in the URL** | `src/components/dashboard/investment-chart.tsx:307` | El rango seleccionado del gráfico principal (`3M`, `6M`, `12M`, `TODO`) vive solo en `useState` y se pierde al recargar. | Sincronizar únicamente el rango del gráfico principal mediante query param ligero (`?range=12M`) usando `window.history.replaceState` al cambiar (sin disparar recargas en App Router y sin meter paginación, pestañas ni sort en la URL). | bajo |
| **#44 No separator characters** | `src/components/landing/live-oil-quote-card.tsx:33, 144`, `src/components/dashboard/investment-dashboard.tsx:676, 1209-1211, 1466`, `src/components/dashboard/monthly-summary-table.tsx:231` | Metadatos cosidos en una sola cadena con `-` o `·` (`"{provider} - {delayText} - {updatedAt}"`, `"Aportado X - retirado Y"`, `"{finalValue} · {weeks}"`, `"{name} · {email}"`). | Separar los datos con espacio tipográfico (`flex gap-3` o dos líneas limpias) eliminando guiones y puntos separadores artificiales. | bajo |
| **#45 Don’t squeeze text** | `src/components/admin/weekly-profitability-panel.tsx:1071`, `src/components/admin/investor-table.tsx:730`, `src/components/dashboard/investment-dashboard.tsx:614-620` | En `WeeklyProfitabilityPanel`, `xl:grid-cols-[minmax(280px,1fr)_minmax(620px,auto)]` comprime el título a `280 px`; en `InvestorTable` el ancho mínimo `1108 px` junto al panel de detalle de `460 px` provoca scroll horizontal incluso en pantallas `2xl`; en móvil `MobileMetricCard` trunca cifras en 2 columnas estrechas. | Apilar o aligerar la cabecera de `WeeklyProfitabilityPanel` (ver #5), compactar columnas/paddings en `InvestorTable` cuando hay vista previa abierta y permitir que los KPIs móviles respiren sin truncar importes. | medio |
| **#49 Change the default font and icons** | `src/app/layout.tsx:1-23`, `src/app/globals.css:95-97`, `src/components/admin/admin-dashboard.tsx:180`, `src/components/dashboard/investment-dashboard.tsx:1556` | `globals.css` declara `Inter` sin importarla vía `next/font`, por lo que el navegador cae en fuentes del sistema; el icono de marca `OilDropIcon` solo aparece en acceso/recuperación y desaparece dentro de la app. | Cargar **`Inter`** mediante `next/font/google` en `layout.tsx` (`variable: "--font-sans"`, `display: "swap"`) garantizando nitidez en tablas y `tabular-nums` nativo, y colocar `OilDropIcon` de forma sobria junto a la cabecera de los paneles para dar identidad propia. | bajo |

---

## 3. Reglas que NO aplican o descartadas

| Regla | Motivo |
| :--- | :--- |
| **#3 Never nest modals** | **Ya cumplida.** No existen modales apilados sobre otros modales; los formularios internos usan `<details>` o expansión inline. |
| **#9 Study real apps** | **Cubierta de forma concreta** en los hallazgos específicos (#11, #17, #24, #31, #42); no añade un cambio separado. |
| **#12 Emoji are not icons** | **Ya cumplida.** Escaneo completo de `src/`: 0 emojis en la interfaz; toda la iconografía es SVG (`lucide-react` + `OilDropIcon`). |
| **#19 Don’t invent numbers** | **Ya cumplida.** No hay métricas de vanidad ni cifras inventadas; todos los valores provienen de Supabase, histórico real o `/api/oil-quote`. |
| **#21 Don’t draw your photos** | **No aplica.** La aplicación no muestra fotografías de producto ni paisajes simulados. |
| **#22 Never use the sparkles icon** | **Ya cumplida.** No se importa ni renderiza `Sparkles` en ningún componente. |
| **#27 Delete AI words** | **Ya cumplida.** No hay vocabulario tipo *"seamlessly"*, *"supercharge"*, *"potencia"* o *"revoluciona"*. |
| **#29 Keep every page the same width** | **Ya cumplida.** Ambos paneles principales (`/inversor` y `/admin`) comparten `max-w-[1780px]`; los formularios de acceso usan `max-w-md` por patrón funcional. |
| **#35 No arrows on buttons** | **Ya cumplida.** Ningún botón de acción usa flechas decorativas `→`; `ArrowLeft` solo aparece en el enlace de regreso al login. |
| **#38 Stop fading everything in** | **Ya cumplida.** No hay animaciones de entrada escalonadas ni `opacity-0` inicial. |
| **#39 Number only real steps** | **Ya cumplida.** No hay numeración decorativa `01 / 02 / 03`. |
| **#41 One strong visual anchor** | **Ya cumplida en dashboards** (el gráfico principal domina `/inversor`); el ruido de la landing ya se resuelve con #5 y #47. |
| **#50 Show logos, skip the names** | **No aplica.** El producto no incluye sección ni lista de integraciones con terceros. |

---

## 4. Plan de ejecución por lotes

Todos los lotes son **estrictamente de UI** (cero cambios en lógica de negocio, cálculo financiero, backend, endpoints, rutas o nombres de props públicas) y están divididos para que cada entrega sea pequeña, aislada y fácil de verificar:

- **Lote 1 — `DESIGN.md`, escala de 3 superficies, `Inter` vía `next/font` y limpieza de ruido base (P0/P2):** **[COMPLETADO — 2026-12-29]**
  - Crear un `DESIGN.md` mínimo en la raíz como fuente de verdad con:
    - **Escala de 3 niveles de superficie con contraste comprobado** (Nivel 0 canvas `#060a12`, Nivel 1 tarjeta `#0d1524` + borde `rgba(148,163,184,0.16)`, Nivel 2 superficie elevada/inputs/popover `#152033` + borde `rgba(148,163,184,0.22)`), evitando una UI plana al eliminar glows y degradados.
    - Tipografía fija **`Inter`** vía `next/font/google` (`--font-sans`) + escala de 5 pasos (`12 / 14 / 16 / 24 / 30 px`) + `tabular-nums` en cifras.
    - Radios concéntricos sobre `--radius: 0.5rem`, regla de color semántico solo en cifras, y formato `es-ES`.
  - Aplicar tokens en `globals.css` y `layout.tsx` (cargar `Inter`, quitar `.dashboard-grid`, sustituir `.glass-panel` por superficie Nivel 1 plana, retirar halos `shadow-[0_0_...]`).
  - Corregir `"Cambiar contrase¤a"` (`password-change-form.tsx`), quitar halos/colores excesivos en `button.tsx`, `kpi-card.tsx`, `insights-panel.tsx` y `investment-chart.tsx`, y añadir `OilDropIcon` discreto en cabeceras de paneles.

- **Lote 2A — Primitivos compartidos y unificación de acceso, `/login` y recuperación (P0/P1):** **[COMPLETADO — 2026-12-29]**
  - Extraer primitivos compartidos: `src/components/ui/input.tsx`, `AccountMenu` (compartido entre `/admin` y `/inversor`), `SortableTableHead`, y reutilizar `RecoveryShell` + `BackToLogin` en `PasswordRecoveryRequestForm`.
  - Unificar `/`, `/login`, `/recuperar-contrasena`, `/auth/confirm` y `PasswordRecoveryScreen` al tema oscuro sobrio de Oro Negro usando `Card`, `Input` y `Button`.
  - Recomponer `/` en **una sola columna centrada (`max-w-md`)** con marca `Oro Negro`, formulario limpio (Trader / Inversor) y una banda compacta/discreta con la cotización WTI (eliminando `#f7f5ef`, `AbstractField`, `"Welcome."` y el avatar `UserRound`).

- **Lote 2B — Unificación aislada de `/inversor` móvil (P0/P1):** **[COMPLETADO — 2026-12-29]**
  - Actuar de forma exclusiva sobre el bloque móvil de `investment-dashboard.tsx` (sin mezclar cambios de escritorio ni acceso), migrando superficies oliva-carbón (`#1b1e19`, `rgba(42,40,35,0.88)`) y radios `1.35–2.15rem` a los 3 niveles de superficie y radios concéntricos de `DESIGN.md`.
  - Eliminar los textos diminutos (`0.50–0.66rem`) ajustando la escala móvil a un mínimo legible de `12 px` (`11–12 px` en etiquetas del dock), quitar el filtro `feGaussianBlur` del SVG móvil y alinear el modal de ajustes.
  - **Mantener el dock inferior móvil** reestilizado con la paleta oscura sobria y garantizando un **área táctil mínima de `44×44 px`** (`min-h-11 min-w-11`) por pestaña.

- **Lote 3 — Tablas, filas clicables seguras, bordes y formularios (P0/P1):** **[COMPLETADO — 2026-12-29]**
  - Hacer clicables las filas completas en `InvestorTable`, `MonthlySummaryTable` y `WeeklyProfitabilityPanel` con soporte de teclado (`Enter`/`Space`) y **guarda explícita frente a controles internos** (`target.closest('button, a, input, select, textarea, label, [role="button"]')`) para impedir cualquier plegado o navegación accidental al interactuar con botones o inputs dentro de la fila.
  - Añadir resaltado hover coherente en filas semanales editables y filas de movimientos.
  - Eliminar cajas/bordes anidados en despliegues y vistas móviles; restringir badges únicamente a excepciones (`Pendiente`, `Seguimiento`, `Pausado`, `Borrador` en tono neutro).
  - Bajar botones `Guardar` repetidos por fila semanal a variante secundaria, retirar el botón de orden duplicado en desktop, corregir alineación de `Cronología`, agrupar campos en alta/edición de inversores y recuperar scrollbars visibles en tablas y contenedores de datos de escritorio (evaluando barras compactas móviles caso por caso).

- **Lote 4 — Consistencia numérica, fechas y rango del gráfico en URL (P0/P1/P2):** **[COMPLETADO — 2026-12-29]**
  - Unificar `src/lib/formatters.ts` y `live-oil-quote-card.tsx` a `es-ES` (fechas consistentes y decimales coherentes entre KPIs, Insights y tablas).
  - Añadir `tabular-nums` en todas las cifras que faltan (`KpiCard`, `InsightsPanel`, `LiveOilQuoteCard`, móvil y columna `Semanas`).
  - Corregir el indicador `"Live"` falso en `LiveOilQuoteCard` (mostrar `"Diferido X min"` si hay delay), eliminar layout shift en `LiveOilQuoteInline` y alinear skeleton de `ChartLoadingCard`.
  - Sincronizar únicamente el rango del gráfico principal mediante query param ligero (`?range=...` vía `window.history.replaceState`, sin recargas en App Router).

- **Lote 5 — Copy llano, errores claros y limpieza de micro-ruido (P0/P1/P2):** **[COMPLETADO — 2026-12-29]**
  - Eliminar toasts obvios de inicio de sesión (`AdminDashboard` e `InvestmentDashboard`), subtítulos redundantes (#2), separadores `-`/`·` (#44), fugas técnicas (`SUPABASE_SERVICE_ROLE_KEY`, `"La ruta..."`, `"ID db-..."`, `"CL1!"` fuera de cotización) y anglicismos (`"Login"`, `"Insights"`).
  - Aplicar ortografía completa con tildes/`ñ`, nombrar acciones específicas en botones (#16), afinar textos de error (#33) y mantener rigor financiero claro en `"Rentabilidad total (TWR)"`, `"Rentabilidad anualizada (TWR)"` y `"Máxima caída"` con tooltips breves.

---

## 5. Registro de ejecución y Handover

### Fase 1 (Lote 1) — Completada (2026-12-29)

**Objetivo cubierto:** establecer la fuente de verdad visual (`DESIGN.md`), la escala oscura de 3 niveles de superficie, la carga real de `Inter` mediante `next/font/google`, la retirada del ruido base (`.dashboard-grid`, degradados, halos `shadow-[0_0_...]`, colores redundantes en KPIs/Insights y borde izquierdo en anotaciones del gráfico), la corrección UTF-8 en `PasswordChangeForm` y la presencia discreta de `OilDropIcon` en las cabeceras de paneles. Sin cambios en lógica de negocio, backend, endpoints, rutas ni props públicas.

#### Cambios realizados por archivo

1. **`DESIGN.md` (nuevo):**
   - Documenta la escala de 3 niveles de superficie con contraste comprobado: Nivel 0 canvas (`--background: #060a12`), Nivel 1 tarjeta (`--card: #0d1524`, borde `--border: rgba(148,163,184,0.16)`), Nivel 2 superficie elevada/popovers/inputs/controles (`--popover`/`--secondary`/`--surface-elevated: #152033`, borde `--input: rgba(148,163,184,0.22)`).
   - Fija `Inter` vía `next/font/google` (`--font-sans`), escala tipográfica de 5 pasos (`12 / 14 / 16 / 24 / 30 px`), `tabular-nums`, radios concéntricos sobre `--radius: 0.5rem`, regla de color semántico solo en cifras, badges solo para excepciones, formato `es-ES`, dock móvil `≥ 44×44 px` y landing en una sola columna (`max-w-md`).
2. **`src/app/layout.tsx`:**
   - Importa `Inter` de `next/font/google` (`subsets: ["latin"]`, `variable: "--font-sans"`, `display: "swap"`), aplica `inter.variable` en `<html>` y `font-sans antialiased` en `<body>`.
3. **`src/app/globals.css`:**
   - Actualiza `:root` y `@theme inline` a la escala de 3 superficies (incluyendo `--surface-elevated` / `--color-surface-elevated`).
   - Sustituye los degradados apilados de `body` por `background-color: var(--background)` sólido y `font-family: var(--font-sans), ...`.
   - Elimina `.dashboard-grid`.
   - Sustituye `.glass-panel` (degradados + sombra pesada + inset glow) por superficie Nivel 1 plana (`background-color: var(--card)`).
   - Ajusta el track del scrollbar a la nueva superficie oscura.
4. **`src/components/ui/card.tsx`, `src/components/ui/button.tsx`, `src/components/ui/toggle-group.tsx`:**
   - `Card`: usa `bg-card` (Nivel 1) en lugar de `glass-panel`.
   - `Button`: retira halos `shadow-[0_0_24px_...]` en `default` y `destructive`, e inset glow en `outline` (usa `border-input bg-secondary/50 hover:bg-secondary`).
   - `ToggleGroup` / `ToggleGroupItem`: retira sombras inset y halo `shadow-[0_0_18px_...]`; usa fondo `bg-background` y estado activo `bg-secondary text-foreground`.
5. **`src/components/admin/password-change-form.tsx`:**
   - Corrige el literal corrupto `"Cambiar contrase¤a"` → `"Cambiar contraseña"` (verificado en todo `src/`: era el único carácter UTF-8 corrupto).
6. **`src/components/dashboard/kpi-card.tsx`:**
   - Elimina halos `shadow-[0_0_...]`, borde coloreado, cápsula de color en icono, etiqueta coloreada y `hover:-translate-y-0.5`.
   - Deja borde (`border-border`), contenedor de icono (`rounded-md border border-border bg-secondary`), icono (`text-muted-foreground`) y etiqueta (`text-xs font-medium text-muted-foreground`) en neutro; reserva `--positive`/`--danger` solo para la cifra.
   - Normaliza tamaños a la escala de 5 pasos (`text-xs`, `text-2xl tabular-nums`, `text-xs sm:text-sm`).
7. **`src/components/dashboard/insights-panel.tsx`:**
   - Neutraliza contenedores de iconos (`rounded-md border border-border bg-secondary`) e iconos (`text-muted-foreground`); reserva `--positive`/`--danger` únicamente a la cifra derecha (`text-base font-semibold tabular-nums`).
8. **`src/components/dashboard/investment-chart.tsx`:**
   - Retira halos `data-[state=on]:shadow-[0_0_18px_...]` en el selector de rango.
   - Elimina el borde izquierdo coloreado `<rect width={3}>` (#1) y el `drop-shadow` en `AnnotationLabel`.
   - Cambia `ChartTooltip` a superficie sólida Nivel 2 (`bg-popover border-input shadow-lg`, sin `backdrop-blur`).
9. **`src/app/login/page.tsx`:**
   - Retira la clase `.dashboard-grid` y aplica `bg-background`.
10. **`src/components/admin/admin-dashboard.tsx`:**
    - Retira `.dashboard-grid`, halo `shadow-[0_0_24px_...]` en pestaña activa y sombras inset; pasa el desplegable de cuenta a Nivel 2 (`bg-popover border-input shadow-xl`) y el contenedor de pestañas/resumen a Nivel 1 (`bg-card`).
    - Añade `OilDropIcon` discreto junto al titular y ajusta `h1` a `text-2xl sm:text-3xl` + subtítulo `text-sm text-muted-foreground`.
11. **`src/components/dashboard/investment-dashboard.tsx`:**
    - Retira `.dashboard-grid` en desktop y móvil; pasa el desplegable de cuenta a Nivel 2 (`bg-popover border-input shadow-xl`).
    - Añade `OilDropIcon` discreto junto al titular de escritorio y ajusta `h1` a `text-2xl sm:text-3xl` + subtítulo `text-sm text-muted-foreground`.
12. **`src/components/admin/investor-detail-preview.tsx`:**
    - Retira el halo `shadow-[0_0_18px_...]` del nodo de `Cronología` y lo pasa a tono neutro `bg-muted-foreground/60`.

#### Reglas cerradas o avanzadas en Fase 1

- **Cerradas:** `#1` (borde izquierdo en `AnnotationLabel`), `#18` (`Cambiar contraseña`), `#37` (`.dashboard-grid`), `#49` (`Inter` vía `next/font/google` + `OilDropIcon` en cabeceras).
- **Avanzadas (completan en lotes siguientes):** `#11` (solo queda `shadow-[0_0_14px_...]` y `feGaussianBlur` en bloque móvil para Lote 2B, y `AbstractField` en `/` para Lote 2A), `#17` (KPIs/Insights/cabeceras desktop alineados; móvil pendiente en Lote 2B), `#24` (`KpiCard` e `InsightsPanel` limpios; falta `Borrador` y cápsulas de movimientos en Lote 3), `#34` (`tabular-nums` añadido en `KpiCard` e `InsightsPanel`; pendiente `LiveOilQuoteCard`, móvil y `Semanas` en Lote 4).

#### Validación ejecutada

- `npx tsc --noEmit` — OK (0 errores).
- `npm run lint` — OK (0 errores, 0 warnings).
- `npm run build` — OK (compilación y generación de rutas limpias).

#### Handover para Fase 2 (Lote 2A y Lote 2B)

- **Autofill de inputs (`src/app/globals.css:99-105`):** se mantuvo intencionadamente con `#ffffff` / `#171b25` porque `/` y recuperación siguen en beige hasta Lote 2A. **En Lote 2A**, al migrar `/` y recuperación al tema oscuro de `DESIGN.md`, actualizar `input:-webkit-autofill` a fondo `#152033` (Nivel 2) y texto `#f8fafc`.
- **Primitivos a extraer en Lote 2A:**
  - `src/components/ui/input.tsx` (usar tokens Nivel 2 `bg-secondary/70` o `bg-background/60` con `border-input` y `rounded-md`, sustituyendo las 8 constantes locales `inputClassName`).
  - `AccountMenu` compartido entre `src/components/admin/admin-dashboard.tsx` y `src/components/dashboard/investment-dashboard.tsx` (ambos ya usan `bg-popover border-input shadow-xl` y `bg-card` en el trigger desktop).
  - `SortableTableHead` compartido (usado en `InvestorTable`, `MonthlySummaryTable` y `WeeklyProfitabilityPanel`).
  - Reutilizar `RecoveryShell` y `BackToLogin` en `PasswordRecoveryRequestForm`.
- **Landing `/` y `/login` en Lote 2A:**
  - Migrar `/`, `/recuperar-contrasena`, `/auth/confirm` y `PasswordRecoveryScreen` fuera de `#f7f5ef` a los 3 niveles de `DESIGN.md`; recomponer `/` en una sola columna centrada (`max-w-md`) + banda compacta WTI (sin `AbstractField`, sin `"Welcome."` ni círculo `UserRound`).
  - Revisar `OilDropIcon` (`src/components/landing/oil-drop-icon.tsx`) una vez eliminados los fondos blancos de `/` para garantizar buen contraste del trazo de brillo en todas las vistas oscuras.
  - Nota: `.glass-panel` en `src/app/globals.css:147` ya no tiene referencias en `src/`; puede eliminarse en Lote 2A o mantenerse como alias plano si se prefiere.
- **Bloque móvil de `/inversor` reservado intacto para Lote 2B (`src/components/dashboard/investment-dashboard.tsx`):**
  - Queda pendiente en bloque móvil: último halo `shadow-[0_0_14px_rgba(45,242,139,0.26)]` en línea `736`, degradados oliva-carbón (`#1b1e19`, `rgba(42,40,35,0.88)`), filtro SVG `feGaussianBlur`, radios `1.35–2.15rem`, tipografías `<12 px` (`0.50–0.68rem`), modal de ajustes y reestilizado del dock inferior manteniendo área táctil mínima `44×44 px` (`min-h-11 min-w-11`).
- **Pendiente para Lote 3 (no tocar en Fase 2):** reescritura del grid de `Cronología` en `investor-detail-preview.tsx:524-540` (`#30`), filas clicables seguras (`#8`), reducción de bordes anidados (`#28`) y estado `Borrador` neutro (`#6`/`#24`).

---

### Fase 2 (Lotes 2A y 2B) — Completada (2026-12-29)

**Objetivo cubierto:** extraer los primitivos compartidos (`Input`, `AccountMenu`, `SortableTableHead`), unificar todo el flujo de acceso y recuperación (`/`, `/login`, `/recuperar-contrasena`, `/auth/confirm` y `PasswordRecoveryScreen`) bajo la identidad oscura de Oro Negro en una sola columna centrada (`max-w-md`) + banda compacta de cotización WTI, y migrar íntegramente el bloque móvil de `/inversor` a los 3 niveles de superficie, escala tipográfica `≥ 12 px`, radios concéntricos y dock inferior con área táctil mínima de `44×44 px`. Sin cambios en lógica de negocio, backend, endpoints, rutas ni props públicas.

#### Cambios realizados por archivo

**Lote 2A — Primitivos compartidos y unificación de acceso/recuperación:**
1. **`src/components/ui/input.tsx` (nuevo):**
   - Crea `Input`, `inputClassName` y `selectClassName` sobre Nivel 2 (`border-input bg-secondary/70 rounded-md focus-visible:border-ring`).
   - Sustituye las constantes locales de input en `login/page.tsx`, `password-change-form.tsx`, `create-investor-form.tsx`, `investor-table.tsx`, `investor-detail-preview.tsx`, `weekly-profitability-panel.tsx`, `landing-page.tsx`, `password-recovery-request-form.tsx` y `password-recovery-screen.tsx`.
2. **`src/components/ui/sortable-table-head.tsx` (nuevo):**
   - Primitivo genérico `SortableTableHead<K>` reutilizado en `investor-table.tsx`, `monthly-summary-table.tsx` y `weekly-profitability-panel.tsx` (eliminando las 3 copias duplicadas e imports sobrantes).
3. **`src/components/dashboard/account-menu.tsx` (nuevo):**
   - Menú de cuenta compartido entre `admin-dashboard.tsx` (`/admin`) e `investment-dashboard.tsx` (`/inversor` desktop), usando trigger Nivel 1 (`bg-card`) y popover Nivel 2 (`bg-popover border-input`).
4. **`src/app/globals.css` y `src/components/landing/oil-drop-icon.tsx`:**
   - Actualiza `input:-webkit-autofill` a fondo `#152033` y texto `#f8fafc`; elimina la regla sin uso `.glass-panel`.
   - Ajusta el trazo de brillo interno de `OilDropIcon` (`stroke="var(--background)" strokeOpacity="0.4"`) para mantener contraste nítido sobre las superficies oscuras.
5. **`src/components/landing/landing-page.tsx` y `src/components/landing/live-oil-quote-card.tsx`:**
   - Recompone `/` en una sola columna centrada (`max-w-md`) sobre `bg-background`: cabecera `Oro Negro` con `OilDropIcon`, `Card` de acceso con selector `Trader` / `Inversor`, `Input`, `Button` (`"Entrar al panel"`) y banda compacta de cotización WTI debajo.
   - Elimina `#f7f5ef`, `AbstractField`, `"Welcome."`, el círculo `UserRound`, el subtítulo redundante, la etiqueta `CL1!` bajo el logo y los inputs/botones píldora.
   - Rediseña `LiveOilQuoteCard` como banda compacta Nivel 1 con formato `es-ES`, `tabular-nums`, sin glassmorphism, sin separadores `-` y sin píldora falsa `"Live"` (muestra `"Diferido X min"` o `"En directo"`).
6. **`src/app/login/page.tsx`, `src/components/auth/recovery-shell.tsx`, `src/components/auth/password-recovery-request-form.tsx`, `src/components/auth/password-recovery-confirm-page.tsx` y `src/components/auth/password-recovery-screen.tsx`:**
   - Unifica `/login` y todas las pantallas de recuperación al mismo shell oscuro (`max-w-md`, `Card`, `Input`, `Button`, alineación izquierda).
   - `PasswordRecoveryRequestForm` ahora reutiliza `RecoveryShell` y `BackToLogin`.
   - `PasswordRecoveryConfirmPage` usa `"Elegir nueva contraseña"` en lugar de `"Continuar"`.

**Lote 2B — Unificación aislada de `/inversor` móvil (`src/components/dashboard/investment-dashboard.tsx`):**
7. **Superficies, radios y tipografía móvil:**
   - Migra el `<main>` móvil, `MobileMetricCard`, `MobileInsightCard`, `MobileMonthlyCard`, `MobileInvestmentChartCard`, la tarjeta hero de resumen y el modal de ajustes fuera de los degradados oliva-carbón (`#1b1e19`, `rgba(42,40,35,0.88)`) y radios `1.25–2.15rem` hacia la escala oscura Nivel 0/1/2 y radios concéntricos `rounded-lg` / `rounded-md` / `rounded-sm`.
   - Elimina el último `shadow-[0_0_14px_...]` (barras semanales) y el filtro SVG `feGaussianBlur` (`#mobile-chart-glow`).
   - Sube todos los textos diminutos (`0.50–0.68rem`) a un mínimo de `12 px` (`text-xs`), aplica `tabular-nums` en todas las cifras móviles, neutraliza los iconos por tono (`mobileMetricToneStyles`), retira las 3 cajas interiores con borde en `MobileMonthlyCard`, elimina `·` en metadatos y evita el truncado de cifras en `MobileMetricCard`.
   - Mantiene el **dock inferior móvil** reestilizado en `bg-card border-input` con pestaña activa `bg-secondary text-foreground`, etiquetas `text-xs` (`12 px`) y área táctil mínima de `44×44 px` (`min-h-11 min-w-11`).
   - Retira `.no-scrollbar` del contenedor vertical principal móvil y del modal de ajustes.

#### Reglas cerradas o avanzadas en Fase 2

- **Cerradas:** `#11` (0 glows ni degradados decorativos en toda la app), `#17` (escala tipográfica consolidada en desktop y móvil), `#20` (`Input`, `AccountMenu`, `SortableTableHead`, `RecoveryShell`), `#31` (identidad única Oro Negro en las 4 superficies), `#40` (radios concéntricos), `#42` (0 beige), `#47` (sin `"Welcome."` y landing en una columna).
- **Avanzadas:** `#13` (`LiveOilQuoteCard` ya muestra `"Diferido X min"` / `"En directo"`), `#14` (eyebrows eliminados en acceso, recuperación y móvil), `#15` (`.no-scrollbar` retirada en móvil), `#23` (`priceFormatter` en `LiveOilQuoteCard` ya está en `es-ES`), `#34` (`tabular-nums` añadido en `LiveOilQuoteCard` y todo el bloque móvil).

#### Validación ejecutada

- Grep en `src/` de patrones eliminados (`#f7f5ef`, `#e7e3da`, `#1b1e19`, `rgba(42,40,35`, `feGaussianBlur`, `shadow-[0_0_`, `AbstractField`, `Welcome.`, `glass-panel`, `text-[0.50..0.66rem]`): **0 coincidencias**.
- `npx tsc --noEmit` — OK (0 errores).
- `npm run lint` — OK (0 errores, 0 warnings).
- `npm run build` — OK (compilación y generación de rutas limpias).

#### Handover para Fase 3 (Lote 3)

- **Filas clicables seguras (`#8`):** hacer clicables las filas completas (con `cursor-pointer` y soporte `Enter`/`Space`) en `src/components/admin/investor-table.tsx` (desktop + `MobileInvestorCard`), `src/components/dashboard/monthly-summary-table.tsx` y `src/components/admin/weekly-profitability-panel.tsx`, protegiendo siempre el handler con `target.closest('button, a, input, select, textarea, label, [role="button"]')`.
- **Hover en filas (`#25`):** añadir `transition-colors hover:bg-secondary/35` en filas semanales editables (`weekly-profitability-panel.tsx`) y filas de movimientos (`investor-detail-preview.tsx`).
- **Badges solo para excepciones (`#6`) y color semántico (`#24`):**
  - En `investor-table.tsx`: mostrar `Activo` en texto neutro (`text-muted-foreground`) sin píldora; dejar badges solo para `Pendiente`, `Seguimiento`, `Pausado`.
  - En `weekly-profitability-panel.tsx`: mostrar `Cerrada` en texto neutro sin píldora verde, y cambiar `Borrador` de `danger` rojo a tono neutro (`bg-muted text-muted-foreground`).
  - En `investor-detail-preview.tsx`: neutralizar cápsulas coloreadas de iconos en movimientos/acciones dejando color semántico solo en importes.
- **Bordes anidados (`#28`), botón primario único (`#26`) y controles próximos (`#46`):**
  - Reducir cajas con borde anidadas en `monthly-summary-table.tsx`, `investor-table.tsx` (`MobileInvestorCard`), `weekly-profitability-panel.tsx` y `investor-detail-preview.tsx`.
  - Bajar botones `Guardar` repetidos por fila semanal (`weekly-profitability-panel.tsx`) a `variant="outline"`/`"secondary"`, y el botón `Eye` activo en `investor-table.tsx` a `variant="secondary"`.
  - Ocultar el botón duplicado `"Reciente primero"` en desktop (`md:hidden`) en `weekly-profitability-panel.tsx`, simplificar el `CardHeader` (quitar sub-tarjetas anidadas `#5`/`#45`) y acercar `"Generar credenciales"` + resultado en `investor-table.tsx`.
- **Alineación y agrupación (`#30`, `#48`) y scrollbars (`#15`):**
  - Reescribir `Cronología` en `investor-detail-preview.tsx:524-540` con `relative border-l pl-5` sin columna fantasma ni `-mt-4` (el nodo ya está en `bg-muted-foreground/60`).
  - Agrupar los 6 campos en `create-investor-form.tsx` e `InvestorEditPanel` (`investor-table.tsx`) en dos bloques: **Inversor y acceso** e **Inversión inicial**, y alinear los 3 botones de edición en una sola barra inferior.
  - Revisar `.no-scrollbar` restantes en escritorio (`admin-dashboard.tsx`, `investment-chart.tsx`).
- **Nota de alcance:** dejar los cambios de `formatters.ts` y `?range=...` en URL para **Lote 4**, y la limpieza global de toasts de login y copy/tildes/anglicismos en dashboards para **Lote 5**.

---

### Fase 3 (Lote 3) — Completada (2026-12-29)

**Objetivo cubierto:** hacer clicables las filas completas con guarda segura frente a controles internos y soporte de teclado en todas las tablas principales, añadir resaltado hover en filas semanales y de movimientos, restringir badges únicamente a excepciones (con `Borrador` neutro y sin cápsulas coloreadas en iconos de movimientos), eliminar bordes/cajas anidadas, dejar un único botón primario por contexto, simplificar la cabecera de rentabilidad semanal y agrupar/alinear los formularios de inversores y `Cronología`, retirando `.no-scrollbar`. Sin cambios en lógica de negocio, backend, endpoints, rutas ni props públicas.

#### Cambios realizados por archivo

1. **`src/components/admin/investor-table.tsx`:**
   - **Filas clicables seguras (`#8`):** tanto las filas desktop (`TableRow`) como `MobileInvestorCard` navegan a `/admin?investor=<slug>` (o `/admin` para cerrar) con `cursor-pointer`, soporte de teclado (`Enter`/`Space`) y guarda `isInteractiveRowTarget` (`target.closest('button, a, input, select, textarea, label, [role="button"]')`). En móvil, `InvestorEditPanel` pasa a ser hermano del área clicable para impedir navegaciones accidentales al editar.
   - **Badges solo para excepciones (`#6`):** `InvestorStatusPill` muestra `Activo` en texto neutro (`text-muted-foreground`) sin píldora ni borde; reserva badges (`rounded-sm`, `text-xs`) solo para `Seguimiento`, `Pendiente` y `Pausado`.
   - **Botón primario único (`#26`) y ancho en `2xl` (`#45`):** baja el botón `Eye` activo a `variant="secondary"` y compacta los `min-w` y paddings de tabla (`min-w-[960px] [&_td]:px-2.5 [&_th]:px-2.5`) para encajar junto a la vista previa de `460 px` sin forzar scroll horizontal innecesario.
   - **Bordes anidados (`#28`), agrupación (`#48`), alineación (`#30`) y contexto (`#46`):** retira las 4 cajitas con borde de `MobileInvestorCard`, los bordes internos de `InvestorAccessCredentialsPanel` y el borde exterior de `InvestorEditPanel`; agrupa los 6 campos de edición en **Inversor y acceso** e **Inversión inicial** (`gap-5 xl:gap-8`); alinea las 3 acciones en una sola barra inferior (`Eliminar inversor` a la izquierda, `Generar credenciales` + `Guardar cambios` a la derecha mediante `formAction` + `formNoValidate` y `useFormStatus().action`); contextualiza `InvestorAccessCredentialsPanel` con el nombre del inversor y botón de cierre (`X`).
2. **`src/components/admin/create-investor-form.tsx`:**
   - Agrupa los 6 campos en los mismos dos bloques (**Inversor y acceso** e **Inversión inicial**) con separación clara (`gap-5 xl:grid-cols-2 xl:gap-8` entre bloques, `gap-3 sm:grid-cols-3` dentro).
3. **`src/components/dashboard/monthly-summary-table.tsx`:**
   - **Filas clicables seguras (`#8`):** las filas desktop despliegan/pliegan el detalle semanal al pulsar en cualquier punto de la fila o con `Enter`/`Space`, protegiendo los controles internos.
   - **Menos bordes anidados (`#28`):** retira los bordes de cada tarjeta semanal, del contenedor y tarjetas de movimientos en `WeeklyBreakdown`, de los `MobileMetric` y del contenedor del chevrón en `MobileMonthlyRow`, usando superficies suaves y divisores limpios (`border-t`, `gap`).
4. **`src/components/admin/investor-detail-preview.tsx`:**
   - **Color semántico (`#24`), menos bordes (`#28`) y hover (`#25`):** neutraliza iconos y contenedores de `MovementActionForm` y `MovementsSection` (color solo en el importe con signo), elimina el borde y sombra inset de `MovementEditForm`, sube `fieldLabelClassName` a `text-xs` y añade `transition-colors hover:bg-secondary/35` en filas de movimientos.
   - **Alineación exacta (`#30`):** reescribe `Cronología` con `relative border-l border-border pb-4 pl-5 last:pb-0` y nodo `absolute -left-[5px] top-1.5 size-2 rounded-full bg-muted-foreground/60`, eliminando la columna fantasma `grid-cols-[5.5rem_minmax(0,1fr)]` y el `-mt-4`.
5. **`src/components/admin/weekly-profitability-panel.tsx`:**
   - **Filas clicables seguras (`#8`) y hover (`#25`):** filas mensuales desktop clicables con teclado y guarda `isInteractiveRowTarget`; filas semanales editables (`DesktopWeeklyReturnForm`) con `transition-colors hover:bg-secondary/35`.
   - **Badges (`#6`), color (`#24`) y botón primario único (`#26`):** `Borrador` pasa a tono neutro (`bg-muted text-muted-foreground`), `Cerrada` en texto neutro sin píldora verde en `WeekStatusBadge` y select neutro en `WeeklyStatusSelect`; `SaveWeeklyButton` pasa a `variant="outline"`.
   - **Menos bordes (`#28`), cabecera limpia (`#5`/`#45`) y controles próximos (`#46`):** elimina la caja interior con borde de `MonthChildWeeks` y las 4 cajitas con borde de `MobileMonthRow`; sustituye las 2 tarjetas anidadas del `CardHeader` por una fila compacta de metadatos en línea sin comprimir el título; oculta el botón duplicado `"Reciente primero"` en desktop (`md:hidden`) y añade `tabular-nums` a la columna `Semanas`.
6. **`src/components/admin/admin-dashboard.tsx`, `src/components/dashboard/investment-chart.tsx` y `src/app/globals.css`:**
   - Elimina los últimos usos de `.no-scrollbar` (permitiendo wrap limpio en las 2 pestañas de `/admin` en móvil) y borra la clase sin uso `.no-scrollbar` de `globals.css` (`#15`).

#### Reglas cerradas o avanzadas en Fase 3

- **Cerradas:** `#6` (badges solo para excepciones), `#8` (filas clicables completas con teclado y guarda segura en las 3 tablas), `#15` (0 usos de `.no-scrollbar`), `#24` (color solo para significado en toda la app), `#25` (hover consistente en filas semanales y movimientos), `#26` (un único botón primario por contexto), `#28` (eliminación de bordes/cajas anidadas), `#30` (alineación exacta en `Cronología` y acciones de edición), `#45` (sin compresión en cabeceras/tablas), `#46` (sin controles duplicados y credenciales contextualizadas), `#48` (campos agrupados en alta y edición).
- **Avanzadas:** `#5` (cabecera de `WeeklyProfitabilityPanel` simplificada; queda retirar contador redundante en `InvestorTable` en Lote 5), `#34` (`tabular-nums` añadido en columna `Semanas` y fechas tabulares de despliegues).

#### Validación ejecutada

- Grep en `src/` de patrones eliminados (`no-scrollbar`, `text-[0.68rem]`, `grid-cols-[5.5rem`): **0 coincidencias**.
- `npx tsc --noEmit` — OK (0 errores).
- `npm run lint` — OK (0 errores, 0 warnings).
- `npm run build` — OK (compilación y generación de rutas limpias).

#### Handover para Fase 4 (Lote 4)

- **Unificación `es-ES` y decimales coherentes (`#23`):**
  - Revisar `src/lib/formatters.ts` (`axisMonthFormatter` actualmente en `en-US` → `es-ES`) y estandarizar los 2 formatos de fecha (`15 may 2024` y `Mayo 2024`) entre `formatters.ts`, `investment-dashboard.tsx`, `investor-table.tsx`, `weekly-profitability-panel.tsx` y `src/app/admin/page.tsx`.
  - Igualar el criterio de decimales para porcentajes entre KPIs (p. ej. `"Máxima caída"`), `InsightsPanel` y tablas.
- **Alineación numérica restante (`#34`):** auditar que todas las cifras en `src/components/dashboard/*`, `src/components/admin/*` y `LiveOilQuoteCard` lleven `tabular-nums`.
- **Sin layout shift ni skeleton desalineado (`#7`, `#10`) e indicador de cotización (`#13`):**
  - Corregir `LiveOilQuoteInline` en `src/components/landing/live-oil-quote-card.tsx` para que no devuelva `null` en SSR causando salto al hidratar en móvil, y verificar que el estado de retraso/directo sea consistente en todas sus variantes.
  - Añadir los 2 elementos de leyenda en `ChartLoadingCard` (`src/components/dashboard/investment-dashboard.tsx`) para igualar la altura final de `InvestmentChart`.
- **Rango del gráfico en URL (`#43`):**
  - Sincronizar únicamente el rango (`3M`, `6M`, `12M`, `TODO`) del gráfico principal en `src/components/dashboard/investment-chart.tsx` mediante `?range=...` usando `window.history.replaceState` al cambiar (sin disparar recargas en App Router ni meter paginación/sort/tabs en URL).
- **Nota de alcance:** dejar la eliminación de toasts de login (`#32`), subtítulos redundantes (`#2`), separadores `-`/`·` (`#44`), fugas técnicas (`#36`) y normalización global de copy/tildes/botones (`#4`, `#16`, `#33`) para **Lote 5**.

---

### Fase 4 (Lote 4) — Completada (2026-12-29)

**Objetivo cubierto:** unificar todo el formateo de fechas y porcentajes a `es-ES` con los 2 formatos de fecha estándar (`15 may 2024` y `Mayo 2024`) y decimales homogéneos entre KPIs, `InsightsPanel` y tablas, cerrar la auditoría de `tabular-nums`, evitar layout shift en la cotización WTI y en el skeleton del gráfico principal, y sincronizar únicamente el rango del gráfico principal (`3M`, `6M`, `12M`, `TODO`) mediante `?range=...` con `window.history.replaceState`. Sin cambios en lógica de negocio, backend, endpoints, rutas ni props públicas.

#### Cambios realizados por archivo

1. **`src/lib/formatters.ts`:**
   - Cambia `axisMonthFormatter` de `en-US` a `es-ES` (normalizando `sept.` → `sep` y capitalizando el mes abreviado, p. ej. `May 24`, `Sep 24`, `Ene 25`).
   - Estandariza los 2 formatos de fecha de `DESIGN.md`: `formatFullDate` en formato corto `15 may 2024`, `formatShortDate` en `15 may` y `formatMonthName` en `Mayo 2024` (sin `" de "`).
2. **`src/app/admin/page.tsx` y `src/components/admin/weekly-profitability-panel.tsx`:**
   - Sustituyen los formateadores de fecha locales (`dd/mm/yyyy` en `Cronología`, `periodDateFormatter` y `monthTitleFormatter` en rentabilidad semanal) por `formatFullDate` y `formatMonthName` de `src/lib/formatters.ts`.
3. **`src/components/dashboard/investment-dashboard.tsx`:**
   - Iguala el criterio de decimales entre KPIs, `InsightsPanel` y tablas (`#23`): `totalReturnDisplay`, `annualizedReturnDisplay` y `drawdownDisplay` pasan de `formatWholePercent` (0 dec.) a `formatPercent` (2 dec., `es-ES`, p. ej. `-2,20 %` en ambos sitios).
   - Simplifica `formatMobileWeekRange` reutilizando `formatShortDate` y retira formateadores locales redundantes.
   - Alinea `ChartLoadingCard` (`#10`) con la geometría real de `InvestmentChartCard` (mismo encabezado y fila de leyenda `Valor actual` / `Capital neto aportado` sobre el bloque del gráfico).
   - Sincroniza `mobileChartRange` con `?range=...` usando `useSyncExternalStore` + `window.history.replaceState` (`#43`, seguro en SSR y sin cascading renders).
4. **`src/components/dashboard/investment-chart.tsx`:**
   - Lee el valor inicial de `?range=...` (`3M`, `6M`, `12M`, `TODO`, por defecto `TODO`) y actualiza la URL mediante `window.history.replaceState` al cambiar el `ToggleGroup` (sin recargas de App Router ni parámetros extra).
5. **`src/components/landing/live-oil-quote-card.tsx`:**
   - Reserva ancho/alto estable en `LiveOilQuoteInline` (`min-w-[11ch] tabular-nums`, renderizado desde SSR sin devolver `null`) y en `LiveOilQuoteCard` (`min-h-4` en metadatos y `min-w-[5ch]` en el precio) para eliminar saltos de layout al hidratar o refrescar (`#7`, `#13`, `#34`).
6. **`src/components/dashboard/insights-panel.tsx` y `src/components/admin/investor-detail-preview.tsx`:**
   - Completa `tabular-nums` en el detalle de fechas de `InsightsPanel` y en el balance mensual del panel lateral (`#34`).

#### Reglas cerradas en Fase 4

- **Cerradas:** `#7` (sin layout shift en cotización/gráfico), `#10` (skeleton `ChartLoadingCard` alineado con la leyenda final), `#13` (indicador de cotización directo/diferido coherente sin puntos falsos), `#23` (0 usos de `en-US`, fechas estandarizadas y decimales coherentes entre KPIs, Insights y tablas), `#34` (`tabular-nums` en toda cifra numérica y fecha tabular), `#43` (rango del gráfico principal sincronizado con `?range=...` vía `replaceState`).

#### Validación ejecutada

- Grep de `"en-US"` en `src/`: **0 coincidencias**.
- `npx tsc --noEmit` — OK (0 errores).
- `npm run lint` — OK (0 errores, 0 warnings).
- `npm run build` — OK (compilación y generación de rutas limpias).

#### Handover para Fase 5 (Lote 5)

- **Toasts obvios (`#32`):** eliminar los toasts de `"Sesión iniciada correctamente"` al entrar en `src/components/admin/admin-dashboard.tsx` y `src/components/dashboard/investment-dashboard.tsx`, y refinar el feedback de guardado en `weekly-profitability-panel.tsx`.
- **Copy llano, ortografía completa y sin anglicismos (`#4`, `#36`):**
  - Corregir todas las tildes y `ñ` pendientes en dashboards y tablas (`Sesion`, `Grafico`, `Maxima caida`, `Aportacion`, `todavia`, `perdida`, `Proximamente`, etc.).
  - Reemplazar `"Insights"` / `"Insights principales"` por `"Indicadores clave"` (o `"Resumen clave"`), limpiar `"Máxima caída / drawdown"` → `"Máxima caída"`, `"Rentabilidad total (TWR)"`, `"Rentabilidad anualizada (TWR)"`, y eliminar fugas técnicas (`SUPABASE_SERVICE_ROLE_KEY`, `"La ruta..."`, `"ID db-..."`).
- **Botones con verbo de acción (`#16`), errores claros (`#33`), menos texto/ruido (`#2`, `#5`, `#44`):**
  - Nombrar acciones concretas (`"Exportar CSV"`, `"Añadir aportación"`, `"Añadir retirada"`, `"Guardar semana"` / `"Guardar %"`).
  - Quitar subtítulos y contadores redundantes (`"Evolución detallada mes a mes"`, `"Valor de la inversión (€)"`, `"Alta rápida para el panel trader"`, contador duplicado en `InvestorTable`).
  - Sustituir separadores artificiales `-` / `·` en cadenas de metadatos por separación tipográfica (`flex gap-3` o líneas separadas).
  - Afinar mensajes de error accionables manteniendo los mismos códigos de error.

---

### Fase 5 (Lote 5) — Completada (2026-12-29)

**Objetivo cubierto:** eliminar los toasts obvios de inicio de sesión, sustituir el banner superior de rentabilidad semanal por confirmación contextual junto a la fila guardada, suprimir subtítulos y contadores redundantes, retirar fugas técnicas y separadores artificiales, nombrar acciones específicas en botones y normalizar todo el copy visible a español completo con tildes/`ñ` y mensajes de error accionables. Sin cambios en lógica de negocio, backend, endpoints, rutas ni props públicas.

#### Cambios realizados por archivo

1. **`src/components/admin/admin-dashboard.tsx`:**
   - Elimina el toast flotante `"Sesión iniciada correctamente."` tras iniciar sesión (`#32`), manteniendo la limpieza silenciosa del query param `?login_status` en la URL.
2. **`src/components/dashboard/investment-dashboard.tsx`:**
   - Elimina los toasts `"Sesión iniciada correctamente."` en escritorio y móvil (`#32`).
   - Normaliza etiquetas KPI con rigor financiero claro (`#4`, `#36`): `"Rentabilidad total (TWR)"`, `"Rentabilidad anualizada (TWR)"` y `"Máxima caída"`, con tooltips con tildes completas.
   - Sustituye el separador `-` en `"Aportado X - retirado Y"` por redacción natural (`#44`), quita el subtítulo redundante de `ChartLoadingCard` (`#2`) y corrige todas las tildes y anglicismos en móvil (`"Gráfico"`, `"Indicadores"` / `"Indicadores clave"`, `"Evolución"`, `"Últimos 12 meses"`, `"Próximamente"`, `"Navegación"`).
3. **`src/components/dashboard/insights-panel.tsx`:**
   - Sustituye `"Insights principales"` por `"Indicadores clave"` y corrige `"Máxima caída"` y `"Rentabilidad últimos 12 meses"` (`#4`).
4. **`src/components/dashboard/investment-chart.tsx`:**
   - Retira el subtítulo redundante `"Valor de la inversión (€)"` (`#2`) y corrige `"Sin datos de inversión todavía."` (`#4`).
5. **`src/components/dashboard/monthly-summary-table.tsx`:**
   - Retira el subtítulo redundante `"Evolución detallada mes a mes"` (`#2`), renombra `"Exportar"` → `"Exportar CSV"` (`#16`), corrige `"Aportación"` (`#4`) y reemplaza el separador `-` en metadatos de movimientos por espaciado flex (`#44`).
6. **`src/components/admin/create-investor-form.tsx`:**
   - Retira el subtítulo redundante `"Alta rápida para el panel trader"` (`#2`).
7. **`src/components/admin/investor-table.tsx`:**
   - Elimina la fuga técnica `SUPABASE_SERVICE_ROLE_KEY` en `accessErrorCopy.auth_config` y los identificadores internos `"ID db-..."` en filas desktop y móvil (`#36`).
   - Retira el contador duplicado `"{investors.length} perfiles en cartera"` (`#5`), corrige todas las tildes (`#4`) y amplía los mensajes de error accionables en `investorErrorCopy` / `accessErrorCopy` (`#33`).
8. **`src/components/admin/investor-detail-preview.tsx`:**
   - Renombra los botones de movimientos a `"Añadir aportación"`, `"Añadir retirada"` y `"Guardar movimiento"` (`#16`) y corrige la interrogación de confirmación (`#4`).
9. **`src/components/admin/weekly-profitability-panel.tsx`:**
   - Sustituye el banner superior genérico `"Rentabilidad semanal guardada."` por confirmación inline `"Guardada"` junto a la fila semanal recién guardada (vía `sessionStorage` en cliente + limpieza silenciosa de `?weekly_status`, `#32`).
   - Retira el subtítulo redundante bajo `"Resumen mensual"` (`#2`), renombra `"Guardar"` → `"Guardar %"` (compacto) / `"Guardar semana"` (móvil) (`#16`), y corrige `"Beneficio / pérdida"`, `"todavía"` y mensajes de error (`#4`, `#33`).
10. **`src/components/admin/password-change-form.tsx`:**
    - Afina el mensaje de error `update` con causa y siguiente paso (`#33`).

#### Ajuste editorial adicional acordado (2026-12-29)

- **Opción A en acceso y recuperación (`/`, `/login`, `/recuperar-contrasena`, `/auth/confirm`):** tarjetas suaves `rounded-2xl` sin divisor `border-b` bajo el titular y controles tipo píldora (`rounded-full`) en selector `Trader / Inversor`, inputs, botón principal y distintivos de icono, manteniendo la paleta oscura de 3 niveles de Oro Negro. Documentado en `DESIGN.md`.

#### Reglas cerradas en Fase 5

- **Cerradas:** `#2` (sin subtítulos redundantes), `#4` (español natural con tildes/`ñ` y sin anglicismos), `#5` (sin contadores/elementos decorativos sobrantes), `#16` (botones con verbo de acción concreto), `#32` (sin toasts obvios de login y feedback contextual en semanas), `#33` (mensajes de error claros y accionables), `#36` (sin fugas técnicas), `#44` (sin separadores artificiales `-`/`·` en metadatos).
- **Estado global de la auditoría:** **50/50 reglas cerradas o verificadas** (Fases 1, 2A, 2B, 3, 4 y 5 completadas).

#### Validación ejecutada

- Grep de regresión en `src/components/` (`Sesión iniciada correctamente`, `SUPABASE_SERVICE_ROLE_KEY`, `Insights principales`, `Maxima caida`, `Ultimos 12`, `todavia`, `Proximamente`, `Beneficio / perdida`, `Grafico`): **0 coincidencias**.
- `npx tsc --noEmit` — OK (0 errores).
- `npm run lint` — OK (0 errores, 0 warnings).
- `npm run build` — OK (compilación y generación de rutas limpias).
