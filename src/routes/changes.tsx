import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { CHANGES, LAST_CHECKED, type ChangeEntry } from "@/data/changes";

const URL = "https://sor.myproduct.life/changes";
const TITLE = "SOR Rule Changes 2026-27 and Calculator Updates";
const DESC =
  "Every federal rule or guidance change that touches the 2026-27 Schedule of Reductions, and what the SOR calculator does about each one, with sources linked.";

export const Route = createFileRoute("/changes")({
  component: ChangesPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [
      { rel: "canonical", href: URL },
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "SOR Calculator: what changed",
        href: "/changes.xml",
      },
    ],
  }),
});

const STATUS_STYLE: Record<ChangeEntry["status"], string> = {
  live: "border-primary/30 bg-primary/10 text-primary",
  planned: "border-border bg-muted text-foreground",
  "under review": "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  "no change needed": "border-border bg-muted text-muted-foreground",
};

function ChangesPage() {
  return (
    <main id="main">
      <PageHeader
        width="page"
        title={TITLE}
        summary="This page lists federal rule and guidance changes that touch the Schedule of Reductions and what the calculator does about them. It is not legal advice. Check the sources. This is an independent project, not affiliated with or endorsed by the U.S. Department of Education."
        crumbs={[{ label: "Calculators", to: "/" }, { label: "What changed" }]}
      >
        <p className="text-sm text-muted-foreground">
          Last checked: <span className="num font-semibold text-foreground">{LAST_CHECKED}</span>
          {" · "}
          <a href="/changes.xml" className="text-primary underline-offset-2 hover:underline">
            RSS feed
          </a>
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          New federal aid items, in plain English:{" "}
          <Link to="/updates" className="text-primary underline-offset-2 hover:underline">
            Aid Rule Watch
          </Link>
        </p>
      </PageHeader>

      <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
        <ol className="space-y-4">
          {CHANGES.map((e) => (
            <li key={e.id} id={e.id} className="min-w-0 rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`rounded-full border px-2.5 py-0.5 font-semibold capitalize ${STATUS_STYLE[e.status]}`}>
                  {e.status}
                </span>
                <time dateTime={e.date} className="num text-muted-foreground">
                  {e.date}
                </time>
                <span className="text-muted-foreground">Affects calculator: {e.affectsCalculator}</span>
              </div>
              <h2 className="mt-3 font-display text-lg font-semibold break-words">{e.title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{e.summary}</p>
              <ul className="mt-3 space-y-1 text-sm">
                {e.sources.map((s) => (
                  <li key={s.url + s.label} className="min-w-0 break-words">
                    {s.url.startsWith("/") ? (
                      <Link to="/releases" className="text-primary underline-offset-2 hover:underline">
                        {s.label}
                      </Link>
                    ) : (
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
                      >
                        {s.label} <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    )}{" "}
                    <span className="text-xs text-muted-foreground">as of {s.asOf}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
