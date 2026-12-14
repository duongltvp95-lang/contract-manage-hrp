import { Suspense } from "react";

import { AppTopNav, type TopNavAccountInfo } from "@/components/app-topnav";
import { getCurrentUser } from "@/lib/auth";

async function AppTopNavServer() {
  const user = await getCurrentUser();
  const initialAccount: TopNavAccountInfo | null = user
    ? {
        accountLabel: user.fullName?.trim() || user.email || null,
        isAdmin: user.role === "admin",
        accentColor: user.accentColor,
        backgroundColor: user.backgroundColor,
        sidebarColor: user.sidebarColor,
      }
    : null;

  return <AppTopNav initialAccount={initialAccount} />;
}

/**
 * Application shell for every authenticated route
 * (/dashboard, /contracts, /partners, /admin/logs, /settings).
 *
 * Uses the HRPartner top-navigation layout (`bi.hrpartner.vn` style) scoped under
 * `data-ui-surface="hrp-internal"` so `/login` stays visually untouched.
 */
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      data-ui-surface="hrp-internal"
      data-bi-layout="topnav"
      className="flex min-h-svh flex-1 flex-col bg-background text-foreground"
    >
      <Suspense fallback={<AppTopNav initialAccount={null} />}>
        <AppTopNavServer />
      </Suspense>

      <main className="mx-auto w-full max-w-[1440px] flex-1 min-w-0">
        {children}
      </main>
    </div>
  );
}
