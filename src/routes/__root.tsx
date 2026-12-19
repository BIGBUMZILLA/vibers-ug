import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ErrorComponentProps,
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { ThemeProvider } from "@/lib/theme";
import { UrbanDoodles } from "@/components/UrbanDoodles";
import { CatBrand } from "@/components/CatBrand";
import { SeasonalProvider } from "@/components/SeasonalDecor";
import { GlobalHolidayCountdown } from "@/components/HolidayCountdown";
import { Button } from "@/components/ui/button";
import { MessageNotifier } from "@/components/MessageNotifier";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { InstallAppProvider } from "@/components/InstallApp";
import appleIcon from "@/assets/vibers-circle-180.png.asset.json";
import { OfflineAccess } from "@/components/OfflineAccess";
import { registerOfflineApp } from "@/lib/offline-registration";
import { setOfflineOwner } from "@/lib/offline-cache";
import { CallProvider } from "@/components/CallProvider";

function GlobalGarry() {
  const [open, setOpen] = useState(false);
  return <><Button variant="outline" onClick={() => setOpen(true)} title="Ask Garry AI" aria-label="Ask Garry AI" className="fixed bottom-20 right-4 z-30 h-12 gap-2 rounded-full border-primary/40 bg-card px-3 shadow-lg md:bottom-5"><CatBrand compact/><span className="font-display text-xs font-bold">GARRY AI</span></Button>{open && <Suspense fallback={null}><LazyGarryModal onClose={() => setOpen(false)}/></Suspense>}</>;
}

const LazyGarryModal = lazy(() => import("@/components/GarryModal"));


function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#A3FF12" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "VIBERS" },
      { title: "VIBERS UG 256 — The Pearl, connected" },
      {
        name: "description",
        content:
          "VIBERS UG 256 is an urban Kampala messenger for real-time chats, groups and photos.",
      },
      { name: "author", content: "VIBERS UG" },
      { property: "og:title", content: "VIBERS UG 256 — The Pearl, connected" },
      {
        property: "og:description",
        content: "Chat one-to-one or in groups, share photos, and switch between light and dark.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap",
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: appleIcon.url, sizes: "180x180" },
    ],

  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('viber-ug-theme');if(t!=='light')document.documentElement.classList.add('dark')}catch(e){}})()`,
          }}
        />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    void registerOfflineApp().catch(() => {});
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "SIGNED_OUT") void setOfflineOwner(session?.user.id ?? null).catch(() => {});
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") queryClient.clear();
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => sub.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SeasonalProvider>
        <InstallAppProvider>
        <CallProvider>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <UrbanDoodles />
        <OfflineAccess><Outlet /></OfflineAccess>
        <GlobalGarry />
        <GlobalHolidayCountdown />
        <MessageNotifier />
        <Toaster position="top-center" />
        </CallProvider>
        </InstallAppProvider>
        </SeasonalProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

