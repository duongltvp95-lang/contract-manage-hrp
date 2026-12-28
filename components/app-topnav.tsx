"use client";

import {
  Building2,
  ChevronDown,
  FileText,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  User2,
} from "lucide-react";
import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { recordLogoutAction } from "@/app/login/actions";
import { ThemePalettePopover } from "@/components/theme-palette-popover";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Main navigation items — preserving the owner's order:
 * Tổng quan · Hợp đồng · Đối tác · Nhật ký (admin) · Cài đặt.
 */
const NAV_ITEMS: {
  title: string;
  url: string;
  icon: typeof FileText;
  admin?: boolean;
}[] = [
  { title: "Tổng quan", url: "/dashboard", icon: LayoutDashboard },
  { title: "Hợp đồng", url: "/contracts", icon: FileText },
  { title: "Đối tác", url: "/partners", icon: Building2 },
  { title: "Nhật ký", url: "/admin/logs", icon: ScrollText, admin: true },
  { title: "Cài đặt", url: "/settings", icon: Settings },
];

export type TopNavAccountInfo = {
  accountLabel: string | null;
  isAdmin: boolean;
  accentColor: string | null;
  backgroundColor: string | null;
  sidebarColor: string | null;
};

function NavPendingIndicator() {
  const { pending } = useLinkStatus();
  return (
    <Loader2
      aria-hidden="true"
      data-testid="sidebar-nav-pending"
      data-pending={pending ? "true" : "false"}
      className={
        pending
          ? "h-3.5 w-3.5 shrink-0 animate-spin opacity-85 transition-opacity"
          : "hidden"
      }
    />
  );
}

/**
 * Sticky horizontal top navigation bar styled after bi.hrpartner.vn (`data-bi-layout="topnav"`).
 */
export function AppTopNav({
  initialAccount,
}: {
  initialAccount?: TopNavAccountInfo | null;
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [fallbackAccountLabel, setFallbackAccountLabel] = useState<string | null>(null);
  const [fallbackIsAdmin, setFallbackIsAdmin] = useState(false);
  const [fallbackColors, setFallbackColors] = useState<{
    accent: string | null;
    background: string | null;
    sidebar: string | null;
  }>({
    accent: null,
    background: null,
    sidebar: null,
  });

  const [navIntent, setNavIntent] = useState<{
    fromPathname: string;
    targetUrl: string;
  } | null>(null);

  const serverColorsKey =
    initialAccount !== undefined
      ? `${initialAccount?.accentColor ?? ""}|${initialAccount?.backgroundColor ?? ""}|${initialAccount?.sidebarColor ?? ""}`
      : "client-fallback";

  const [optimisticColors, setOptimisticColors] = useState<{
    baseKey: string;
    accent: string | null;
    background: string | null;
    sidebar: string | null;
  } | null>(null);

  useEffect(() => {
    if (initialAccount !== undefined) {
      return;
    }

    const supabase = createClient();

    supabase.auth
      .getUser()
      .then(async ({ data }) => {
        const user = data.user;
        if (!user) {
          setFallbackAccountLabel(null);
          setFallbackIsAdmin(false);
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, role, accent_color, background_color, sidebar_color")
          .eq("id", user.id)
          .maybeSingle();

        const typed = profile as {
          full_name: string | null;
          role: string;
          accent_color: string | null;
          background_color: string | null;
          sidebar_color: string | null;
        } | null;
        setFallbackAccountLabel(typed?.full_name?.trim() || user.email || null);
        setFallbackIsAdmin(typed?.role === "admin");
        setFallbackColors({
          accent: typed?.accent_color ?? null,
          background: typed?.background_color ?? null,
          sidebar: typed?.sidebar_color ?? null,
        });
      })
      .catch(() => {
        setFallbackAccountLabel(null);
        setFallbackIsAdmin(false);
      });
  }, [initialAccount]);

  const accountLabel =
    initialAccount !== undefined ? initialAccount?.accountLabel ?? null : fallbackAccountLabel;
  const isAdmin =
    initialAccount !== undefined ? Boolean(initialAccount?.isAdmin) : fallbackIsAdmin;
  const resolvedColors =
    optimisticColors && optimisticColors.baseKey === serverColorsKey
      ? optimisticColors
      : initialAccount !== undefined
        ? {
            accent: initialAccount?.accentColor ?? null,
            background: initialAccount?.backgroundColor ?? null,
            sidebar: initialAccount?.sidebarColor ?? null,
          }
        : fallbackColors;

  const effectiveTargetUrl =
    navIntent && navIntent.fromPathname === pathname ? navIntent.targetUrl : null;

  const visibleItems = NAV_ITEMS.filter((item) => !item.admin || isAdmin);

  const handleSignOut = async () => {
    try {
      await recordLogoutAction();
    } catch {
      // Swallowed by design
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    url: string,
    closeMobile?: boolean,
  ) => {
    if (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      !pathname.startsWith(url)
    ) {
      setNavIntent({
        fromPathname: pathname,
        targetUrl: url,
      });
    }
    if (closeMobile) {
      setMobileOpen(false);
    }
  };

  return (
    <div
      role="banner"
      data-bi-chrome="topnav"
      className="sticky top-0 z-30 border-b border-[hsl(var(--sidebar-border)/0.7)] bg-[hsl(var(--sidebar-background)/0.88)] text-[hsl(var(--sidebar-foreground))] backdrop-blur-md shadow-hrp-header print:hidden"
    >
      <div className="mx-auto flex min-h-14 w-full max-w-[1440px] items-center justify-between gap-2 px-3 py-2 sm:px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Mở menu điều hướng"
                className="h-9 w-9 rounded-full hover:bg-[hsl(var(--sidebar-accent))] hover:text-[var(--hrp-nav-ink)] md:hidden"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetHeader className="border-b px-4 py-3.5 text-left">
                <SheetTitle className="flex items-center gap-2.5">
                  <Image
                    src="/hrp-logo.webp"
                    alt="HRP"
                    width={32}
                    height={32}
                    className="h-8 w-8 shrink-0 object-contain"
                  />
                  <div className="flex flex-col">
                    <span className="text-sm font-bold tracking-tight text-[var(--hrp-navy)]">
                      HRPartner
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Quản lý hợp đồng
                    </span>
                  </div>
                </SheetTitle>
              </SheetHeader>
              <nav aria-label="Điều hướng di động" className="flex flex-col gap-1 p-3">
                {visibleItems.map((item) => {
                  const isActive = effectiveTargetUrl
                    ? effectiveTargetUrl === item.url
                    : pathname.startsWith(item.url);
                  return (
                    <Link
                      key={item.url}
                      href={item.url}
                      data-active={isActive ? "true" : undefined}
                      onClick={(event) => handleNavClick(event, item.url, true)}
                      className={cn(
                        "flex h-11 items-center gap-2.5 rounded-full px-4 text-sm transition-colors",
                        isActive
                          ? "bg-primary font-semibold text-primary-foreground shadow-[0_6px_16px_-6px_hsl(var(--primary))]"
                          : "font-medium text-muted-foreground hover:bg-[var(--hrp-surface-muted)] hover:text-[var(--hrp-navy)]",
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{item.title}</span>
                      <NavPendingIndicator />
                    </Link>
                  );
                })}
              </nav>
            </SheetContent>
          </Sheet>

          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2.5 rounded-full pr-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Image
              src="/hrp-logo.webp"
              alt="HRP"
              width={36}
              height={36}
              priority
              data-testid="app-logo"
              className="h-8 w-8 shrink-0 object-contain"
            />
            <span className="hidden text-[15px] font-bold tracking-tight text-[var(--hrp-nav-ink)] sm:inline">
              HRPartner
            </span>
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-1 ml-1">
            {visibleItems.map((item) => {
              const isActive = effectiveTargetUrl
                ? effectiveTargetUrl === item.url
                : pathname.startsWith(item.url);

              return (
                <Link
                  key={item.url}
                  href={item.url}
                  data-active={isActive ? "true" : undefined}
                  onClick={(event) => handleNavClick(event, item.url)}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13.5px] whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-primary font-semibold text-primary-foreground shadow-[0_6px_16px_-6px_hsl(var(--primary))]"
                      : "font-medium text-[hsl(var(--sidebar-foreground)/0.75)] hover:bg-[hsl(var(--sidebar-accent))] hover:text-[var(--hrp-nav-ink)]",
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span>{item.title}</span>
                  <NavPendingIndicator />
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeSwitcher />
          <ThemePalettePopover
            accent={resolvedColors.accent}
            background={resolvedColors.background}
            sidebar={resolvedColors.sidebar}
            onChanged={({ accent, background, sidebar }) => {
              setOptimisticColors({
                baseKey: serverColorsKey,
                accent,
                background,
                sidebar,
              });
            }}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-9 max-w-[185px] items-center gap-2 rounded-full border border-border/80 bg-card px-3 text-[13px] font-medium text-[var(--hrp-navy)] shadow-sm transition-colors hover:border-primary/40 hover:bg-[var(--hrp-surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <User2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span data-testid="sidebar-account" className="truncate">
                  {accountLabel ?? "Tài khoản"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-52 rounded-[18px] border border-border/80 bg-card p-1.5 shadow-hrp-card-hover"
            >
              <DropdownMenuItem asChild className="rounded-xl px-3 py-2 cursor-pointer">
                <Link href="/settings" className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-muted-foreground" />
                  <span>Cài đặt</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleSignOut}
                className="rounded-xl px-3 py-2 text-destructive focus:text-destructive cursor-pointer flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                <span>Đăng xuất</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
