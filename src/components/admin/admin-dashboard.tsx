"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import {
  BarChart3,
  Coins,
  Database,
  TrendingUp,
  UsersRound,
} from "lucide-react";

import { InvestorDetailPreview } from "@/components/admin/investor-detail-preview";
import { InvestorTable } from "@/components/admin/investor-table";
import { WeeklyProfitabilityPanel } from "@/components/admin/weekly-profitability-panel";
import { AccountMenu } from "@/components/dashboard/account-menu";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { OilDropIcon } from "@/components/landing/oil-drop-icon";
import {
  getAdminOverview,
  type MockInvestor,
} from "@/lib/admin-mock-data";
import { formatPercent, formatWholeCurrency } from "@/lib/formatters";
import type { InvestorAccessCredentials } from "@/lib/investor-access";
import { cn } from "@/lib/utils";
import type { WeeklyProfitabilityItem } from "@/lib/weekly-profitability";

type AdminTab = "panel" | "rentabilidad";

function getKpiTone(value: number) {
  if (value > 0) {
    return "positive" as const;
  }

  if (value < 0) {
    return "negative" as const;
  }

  return "neutral" as const;
}

export function AdminDashboard({
  accessCredentials,
  accessError,
  accessStatus,
  activeTab,
  databaseInvestors,
  investorError,
  loginStatus,
  openMonths,
  passwordError,
  passwordStatus,
  selectedInvestorSlug,
  userEmail,
  weeklyError,
  weeklyProfitability,
  weeklyStatus,
}: {
  accessCredentials?: InvestorAccessCredentials;
  accessError?: string;
  accessStatus?: string;
  activeTab: AdminTab;
  databaseInvestors: MockInvestor[];
  investorError?: string;
  loginStatus?: string;
  openMonths?: string;
  passwordError?: string;
  passwordStatus?: string;
  selectedInvestorSlug?: string;
  userEmail?: string;
  weeklyError?: string;
  weeklyProfitability: WeeklyProfitabilityItem[];
  weeklyStatus?: string;
}) {
  const investors = databaseInvestors;
  const currentWeekProfitability =
    weeklyProfitability.find((week) => week.isCurrent && week.isSaved)
      ?.returnPct ?? 0;
  const overview = useMemo(
    () => getAdminOverview(investors, currentWeekProfitability),
    [currentWeekProfitability, investors],
  );
  const selectedInvestor = investors.find(
    (investor) => investor.slug === selectedInvestorSlug,
  );
  const selectedInvestorId = selectedInvestor?.id ?? "";
  const traderEmail = userEmail ?? "Usuario autenticado";
  const traderInitial = traderEmail.trim().charAt(0).toUpperCase() || "T";
  const currentAdminPath =
    activeTab === "rentabilidad"
      ? "/admin?tab=rentabilidad"
      : selectedInvestor
        ? `/admin?investor=${selectedInvestor.slug}`
        : "/admin";

  useEffect(() => {
    if (loginStatus !== "success") {
      return;
    }

    const url = new URL(window.location.href);
    url.searchParams.delete("login_status");
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [loginStatus]);

  const kpis = [
    {
      label: "Total inversores",
      value: String(overview.totalInvestors),
      helper: "Perfiles gestionados",
      icon: UsersRound,
      tone: "neutral" as const,
    },
    {
      label: "Capital total invertido",
      value: formatWholeCurrency(overview.totalCapitalInvested),
      helper: "Capital neto aportado",
      icon: Database,
      tone: "neutral" as const,
    },
    {
      label: "Beneficio total",
      value: formatWholeCurrency(overview.totalProfit, { sign: true }),
      helper: "Beneficio agregado",
      icon: Coins,
      tone: getKpiTone(overview.totalProfit),
    },
    {
      label: "Rentabilidad total",
      value: formatPercent(overview.totalProfitability, { sign: true }),
      helper: "Beneficio sobre capital neto",
      icon: BarChart3,
      tone: getKpiTone(overview.totalProfitability),
    },
    {
      label: "Rentabilidad semana actual",
      value: formatPercent(overview.currentWeekProfitability, { sign: true }),
      helper: "Semana en borrador",
      icon: TrendingUp,
      tone: getKpiTone(overview.currentWeekProfitability),
    },
  ];

  const tabs = [
    {
      href: "/admin",
      label: "Panel trader",
      value: "panel",
      icon: UsersRound,
    },
    {
      href: "/admin?tab=rentabilidad",
      label: "% Rentabilidad semanal",
      value: "rentabilidad",
      icon: TrendingUp,
    },
  ] as const;

  return (
    <main className="min-h-screen bg-background px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto flex max-w-[1780px] flex-col gap-4 sm:gap-5">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-md border border-border bg-card text-foreground"
            >
              <OilDropIcon className="size-5" />
            </span>
            <div>
              <h1 className="text-2xl font-semibold leading-tight tracking-normal text-foreground sm:text-3xl">
                Panel trader
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Gestión de inversores y rentabilidad semanal
              </p>
            </div>
          </div>
          <div className="relative w-full sm:w-auto lg:shrink-0">
            <AccountMenu
              defaultOpen={Boolean(passwordError || passwordStatus)}
              email={traderEmail}
              initials={traderInitial}
              next={currentAdminPath}
              panelLabel="Cuenta trader"
              passwordError={passwordError}
              passwordStatus={passwordStatus}
              roleLabel="Sesión trader"
            />
          </div>
        </header>

        <nav aria-label="Secciones del panel trader">
          <div className="overflow-x-auto">
            <div className="inline-flex min-w-full flex-wrap gap-2 rounded-lg border border-border bg-card p-1 sm:min-w-0 sm:flex-nowrap">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.value;

                return (
                  <Link
                    key={tab.value}
                    href={tab.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors sm:flex-none",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4" strokeWidth={1.9} />
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {activeTab === "panel" ? (
          <>
            <section className="grid gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {kpis.map((kpi) => (
                <KpiCard key={kpi.label} {...kpi} />
              ))}
            </section>

            <section
              className={cn(
                "grid gap-4",
                selectedInvestor && "2xl:grid-cols-[minmax(0,1fr)_460px]",
              )}
            >
              <InvestorTable
                accessCredentials={accessCredentials}
                accessError={accessError}
                accessStatus={accessStatus}
                investorError={investorError}
                investors={investors}
                selectedInvestorId={selectedInvestorId}
              />
              {selectedInvestor ? (
                <InvestorDetailPreview
                  key={selectedInvestor.id}
                  investor={selectedInvestor}
                />
              ) : null}
            </section>
          </>
        ) : (
          <section>
            <WeeklyProfitabilityPanel
              investors={investors}
              next={currentAdminPath}
              openMonths={openMonths}
              weeklyError={weeklyError}
              weeklyStatus={weeklyStatus}
              weeks={weeklyProfitability}
            />
          </section>
        )}
      </div>
    </main>
  );
}
