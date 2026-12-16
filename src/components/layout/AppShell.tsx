"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Wallet,
  Receipt,
  Package,
  CalendarClock,
  SlidersHorizontal,
  BarChart3,
  ShieldCheck,
  Settings,
  Menu,
  X,
  LogOut,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { NAV_GROUPS, ROLE_META } from "@/lib/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import type { NavIconName, NavItem } from "@/types/pharmacy";

const ICON_MAP: Record<NavIconName, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  pos: ShoppingCart,
  shift: Wallet,
  sales: Receipt,
  inventory: Package,
  expiry: CalendarClock,
  adjustments: SlidersHorizontal,
  reports: BarChart3,
  users: ShieldCheck,
  settings: Settings,
};

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/pos") return pathname === "/pos";
  if (href === "/inventory") {
    return (
      pathname === "/inventory" ||
      (pathname.startsWith("/inventory/") &&
        !pathname.startsWith("/inventory/adjustments"))
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNavLink({
  item,
  isCompact,
  onNavigate,
}: {
  item: NavItem;
  isCompact: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const active = isActiveRoute(pathname, item.href);
  const Icon = ICON_MAP[item.icon];

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={isCompact ? item.label : undefined}
      className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
        active
          ? "bg-[#ebf3fe] font-semibold text-[#1d6fe2]"
          : "font-medium text-slate-600 hover:bg-[#f4f8fc] hover:text-slate-900"
      }`}
    >
      <span className="flex items-center gap-3 overflow-hidden">
        <Icon
          className={`h-4 w-4 shrink-0 ${
            active ? "text-[#1d6fe2]" : "text-slate-400"
          }`}
        />
        {!isCompact ? <span className="truncate">{item.label}</span> : null}
      </span>
      {!isCompact && item.badge ? (
        <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

function StaticNavLinkFallback({
  item,
  isCompact,
}: {
  item: NavItem;
  isCompact: boolean;
}) {
  const Icon = ICON_MAP[item.icon];
  return (
    <Link
      href={item.href}
      className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-600"
    >
      <span className="flex items-center gap-3 overflow-hidden">
        <Icon className="h-4 w-4 shrink-0 text-slate-400" />
        {!isCompact ? <span className="truncate">{item.label}</span> : null}
      </span>
      {!isCompact && item.badge ? (
        <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

function HeaderSectionTitle() {
  const pathname = usePathname();
  const currentNavLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((item) =>
      isActiveRoute(pathname, item.href)
    )?.label ?? "ViaCare Pharmacy";

  return (
    <p className="truncate text-sm font-semibold text-slate-900">
      {currentNavLabel}
    </p>
  );
}

function HeaderOpenPosButton() {
  const pathname = usePathname();
  if (pathname === "/pos") return null;

  return (
    <Link
      href="/pos"
      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#155bc0]"
    >
      <ShoppingCart className="h-3.5 w-3.5" />
      Open POS
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, error, refreshUser, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [compactSidebar, setCompactSidebar] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f8fc] p-6">
        <div className="flex items-center gap-3 rounded-xl border border-[#dce7f3] bg-white px-5 py-3.5 text-sm font-medium text-slate-600 shadow-xs">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#1d6fe2] border-t-transparent" />
          Verifying session...
        </div>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f8fc] p-6">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#dce7f3] bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-900">
            Session check failed
          </p>
          <p className="text-xs text-slate-600">{error}</p>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => void refreshUser()}
              className="rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
            >
              Retry
            </button>
            <Link
              href="/login"
              className="rounded-lg border border-[#dce7f3] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#f8fbff]"
            >
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const role = user.role;
  const isCompact = compactSidebar;
  const activeRoleMeta = ROLE_META[role];

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(role)),
  })).filter((group) => group.items.length > 0);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-[#dce7f3] px-4">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1d6fe2] text-white shadow-xs">
            <Plus className="h-5 w-5 stroke-[2.75]" />
          </div>
          {!isCompact ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
                ViaCare Pharmacy
              </p>
            </div>
          ) : null}
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {visibleGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!isCompact ? (
              <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                {group.title}
              </p>
            ) : null}
            {group.items.map((item) => (
              <Suspense
                key={item.href}
                fallback={
                  <StaticNavLinkFallback item={item} isCompact={isCompact} />
                }
              >
                <SidebarNavLink
                  item={item}
                  isCompact={isCompact}
                  onNavigate={() => setMobileOpen(false)}
                />
              </Suspense>
            ))}
          </div>
        ))}
      </nav>

      {/* Role footer */}
      <div className="border-t border-[#dce7f3] p-3">
        <div
          className={`flex items-center ${
            isCompact ? "justify-center" : "justify-between"
          } gap-2 rounded-lg border border-[#e6eff8] bg-[#f8fbff] px-3 py-2.5`}
        >
          {!isCompact ? (
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {activeRoleMeta.label}
              </p>
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => void logout()}
            title="Sign out / Switch account"
            aria-label="Sign out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-[#ebf3fe] hover:text-[#1d6fe2]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f8fc] text-slate-900">
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#dce7f3] bg-white transition-all duration-200 lg:block ${
          isCompact ? "w-[74px]" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-[#dce7f3] bg-white shadow-xl">
            {sidebarContent}
          </div>
        </div>
      ) : null}

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#dce7f3] bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#dce7f3] p-2 text-slate-600 hover:bg-[#f4f8fc] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setCompactSidebar((prev) => !prev)}
              className="hidden rounded-lg border border-[#dce7f3] p-2 text-slate-500 hover:bg-[#f4f8fc] hover:text-slate-900 lg:inline-flex"
              title={isCompact ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCompact ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <div className="min-w-0">
              <Suspense
                fallback={
                  <p className="truncate text-sm font-semibold text-slate-900">
                    ViaCare Pharmacy
                  </p>
                }
              >
                <HeaderSectionTitle />
              </Suspense>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Neutral shift status indicator */}
            <Link
              href="/pos/shift"
              className="hidden items-center gap-2 rounded-full border border-[#dce7f3] bg-[#f8fbff] px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-[#bfd6f2] hover:text-[#1d6fe2] md:inline-flex"
            >
              <span className="h-2 w-2 rounded-full bg-slate-300" />
              No Shift
            </Link>

            <Suspense fallback={null}>
              <HeaderOpenPosButton />
            </Suspense>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
