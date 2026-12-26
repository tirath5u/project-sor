import * as React from "react";
import {
  Outlet,
  Link,
  createRootRoute,
  HeadContent,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { startAnalytics } from "@/lib/analytics/siteAnalytics";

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

export const Route = createRootRoute({
  head: ({ matches }) => {
    const isNotFound = matches.some((match) => match._notFound || match.status === "notFound");

    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        {
          title: isNotFound
            ? "Page not found | SOR Calculator"
            : "SOR Calculator - Schedule of Reductions",
        },
        {
          name: "description",
          content: isNotFound
            ? "The requested page could not be found."
            : "Free calculator for OBBBA Schedule of Reductions. Compute reduced Sub/Unsub loan limits for less-than-full-time students, 2026-27 award year.",
        },
        { name: "author", content: "Tirath Chhatriwala" },
        {
          name: "robots",
          content: isNotFound ? "noindex, follow" : "index, follow",
        },
        { property: "og:title", content: "SOR Calculator - Schedule of Reductions" },
        {
          property: "og:description",
          content:
            "Free calculator for OBBBA Schedule of Reductions. Compute reduced Sub/Unsub loan limits for less-than-full-time students, 2026-27 award year.",
        },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "SOR Calculator" },
        { property: "og:image", content: "https://sor.myproduct.life/og-image.png" },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        {
          property: "og:image:alt",
          content: "SOR Calculator - Schedule of Reductions for OBBBA 2026-27",
        },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: "SOR Calculator - Schedule of Reductions" },
        {
          name: "twitter:description",
          content:
            "Free calculator for OBBBA Schedule of Reductions. Compute reduced Sub/Unsub loan limits for less-than-full-time students, 2026-27 award year.",
        },
        { name: "twitter:image", content: "https://sor.myproduct.life/og-image.png" },
      ],
      links: [
        {
          rel: "stylesheet",
          href: appCss,
        },
        { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
        { rel: "icon", href: "/favicon.png", type: "image/png" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..800;1,9..40,400&display=swap",
        },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Keep both owners' tags outside metadata deduplication by name. */}
        <meta name="google-site-verification" content="oviwtu7Z9B8da0VF04ENUjzz6_rh6Gf49FJm3WO86h8" />
        <meta name="google-site-verification" content="opTE2zSCnofPyLCtrf6d5-wJMAZvJsWJLJw59hDizfM" />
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
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const askEd = pathname === "/ask";
  React.useEffect(() => { void startAnalytics(pathname); }, [pathname]);
  return (
    <TooltipProvider delayDuration={200} skipDelayDuration={100}>
      <div className={`theme-brand flex min-h-screen flex-col ${askEd ? "theme-ed" : ""}`}>
        <SiteHeader quickLinks={!askEd} />
        <div id="content" tabIndex={-1} className="flex-1 outline-none">
          <Outlet />
        </div>
        <SiteFooter />
        <Toaster />
      </div>
    </TooltipProvider>
  );
}
