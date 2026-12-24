import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink, Link2 } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { ldScript, webPageLd } from "@/lib/seo/jsonLd";
import { UPDATE_TAGS, type UpdateEntry, type UpdateTag } from "@/lib/updates/types";
import {
  UPDATES,
  UPDATES_LAST_CHECKED,
  filterUpdatesByTag,
  parseTagParam,
  splitWhatsNew,
} from "@/lib/updates/updates";

const URL = "https://sor.myproduct.life/updates";
const TITLE = "Aid Rule Watch: Federal Student Aid News, Plain English";
const DESC =
  "Plain-English summaries of new federal student aid, COD, and 1098-T items, each linked to the official document. Public sources only, not legal advice.";
const DISCLAIMER =
  "These are public-source summaries, not legal advice. This site is not affiliated with or endorsed by the U.S. Department of Education or the IRS. Read the linked official document before you act.";

export const Route = createFileRoute("/updates")({
  validateSearch: (search: Record<string, unknown>): { tag?: UpdateTag } => {
    const tag = parseTagParam(search["tag"]);
    return tag ? { tag } : {};
  },
  component: UpdatesPage,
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
        title: "Aid Rule Watch",
        href: "/updates.xml",
      },
    ],
    scripts: [
      ldScript(
        {
          ...webPageLd(URL, "Aid Rule Watch", DESC),
          "@type": "CollectionPage",
          mainEntity: {
            "@type": "ItemList",
            itemListElement: UPDATES.map((e, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: e.title,
              url: `${URL}#${e.id}`,
            })),
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Calculators",
              item: "https://sor.myproduct.life/",
            },
            { "@type": "ListItem", position: 2, name: "Aid Rule Watch", item: URL },
          ],
        },
      ),
    ],
  }),
});

/** Formats YYYY-MM-DD as "December 2, 2026" in UTC so server and client agree. */
function formatDate(iso: string): string {
  if (!iso) return "";
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

const linkClass = "text-primary underline-offset-2 hover:underline";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const blockHeading = "text-sm font-semibold text-muted-foreground";

const AFFECTS: Record<UpdateEntry["affectsCalculator"], { label: string; cls: string }> = {
  yes: { label: "Yes", cls: "border-primary/30 bg-primary/10 text-primary" },
  no: { label: "No", cls: "border-border bg-muted text-foreground" },
  "under review": {
    label: "Under review",
    cls: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
};

function Ext({
  href,
  children,
  label,
}: {
  href: string;
  children: React.ReactNode;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${linkClass} ${focusRing} inline-flex items-baseline gap-1 rounded-sm`}
    >
      {children}
      <ExternalLink className="h-3.5 w-3.5 shrink-0 self-center" aria-hidden="true" />
      <span className="sr-only">({label})</span>
    </a>
  );
}

function TagChip({
  tag,
  count,
  active,
}: {
  tag: UpdateTag | null;
  count?: number;
  active: boolean;
}) {
  return (
    <Link
      to="/updates"
      search={tag ? { tag } : {}}
      resetScroll={false}
      activeOptions={{ exact: true, includeSearch: true, explicitUndefined: true }}
      // The router marks the matching chip with aria-current="page".
      className={`${focusRing} inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:bg-muted"
      }`}
    >
      {tag ?? "All"}
      {count !== undefined ? <span className="num text-xs opacity-80">{count}</span> : null}
    </Link>
  );
}

function UpdatesPage() {
  const { tag } = Route.useSearch();
  // Re-parse: the router can keep raw unknown values alongside validated ones.
  const active = parseTagParam(tag);
  const shown = filterUpdatesByTag(UPDATES, active);
  // "What's new" is measured from the last-checked date, so new items in updates.json land there automatically.
  const { whatsNew: newItems } = splitWhatsNew(UPDATES, UPDATES_LAST_CHECKED);
  const newSet = new Set(newItems.map((e) => e.id));
  const whatsNew = shown.filter((e) => newSet.has(e.id));
  const earlier = shown.filter((e) => !newSet.has(e.id));

  return (
    <main id="main">
      <PageHeader
        width="page"
        title="Aid Rule Watch"
        summary="New federal student aid items, explained in plain English. Each entry links to the official document and says what changed, what it means for schools, who it affects, and whether it changes this calculator."
        crumbs={[{ label: "Calculators", to: "/" }, { label: "Aid Rule Watch" }]}
      >
        <p className="text-sm text-muted-foreground">
          Last checked{" "}
          <time dateTime={UPDATES_LAST_CHECKED} className="font-semibold text-foreground">
            {formatDate(UPDATES_LAST_CHECKED)}
          </time>
          {" · "}
          <a href="/updates.xml" className={`${linkClass} ${focusRing} rounded-sm`}>
            RSS feed
          </a>
          {" · "}
          <Link to="/changes" className={`${linkClass} ${focusRing} rounded-sm`}>
            Calculator change log
          </Link>
        </p>
        <div
          role="note"
          className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-6 text-foreground"
        >
          {DISCLAIMER}
        </div>
      </PageHeader>

      <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
        <nav aria-label="Filter by tag">
          <ul className="flex flex-wrap gap-2">
            <li>
              <TagChip tag={null} count={UPDATES.length} active={active === null} />
            </li>
            {UPDATE_TAGS.map((t) => (
              <li key={t}>
                <TagChip
                  tag={t}
                  count={filterUpdatesByTag(UPDATES, t).length}
                  active={active === t}
                />
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
          Showing {shown.length} of {UPDATES.length} items
        </p>

        {shown.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-border bg-card p-6 text-sm">
            No items with this tag yet.{" "}
            <Link to="/updates" search={{}} className={`${linkClass} ${focusRing} rounded-sm`}>
              Show all items
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-10">
            {whatsNew.length > 0 ? (
              <section id="whats-new" aria-labelledby="whats-new-title" className="scroll-mt-24">
                <h2 id="whats-new-title" className="font-display text-2xl font-semibold">
                  {"What's new"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  The latest items, newest first. Items move to Earlier updates as newer ones
                  arrive.
                </p>
                <div className="mt-4 space-y-5">
                  {whatsNew.map((e) => (
                    <UpdateCard key={e.id} entry={e} />
                  ))}
                </div>
              </section>
            ) : null}
            {earlier.length > 0 ? (
              <section
                id="earlier-updates"
                aria-labelledby="earlier-updates-title"
                className="scroll-mt-24"
              >
                <h2 id="earlier-updates-title" className="font-display text-2xl font-semibold">
                  Earlier updates
                </h2>
                <div className="mt-4 space-y-5">
                  {earlier.map((e) => (
                    <UpdateCard key={e.id} entry={e} />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}

        <p className="mt-8 text-sm text-muted-foreground">
          Public-source summaries, not legal advice. Not affiliated with or endorsed by the U.S.
          Department of Education or the IRS.
        </p>

        <div className="mt-6 border-t border-border pt-6 text-sm text-muted-foreground">
          <p>
            Sources are official government pages only. NASFAA and other members-only material is
            not copied here.
          </p>
          <p className="mt-2">
            <Link to="/calculator" className={`${linkClass} ${focusRing} rounded-sm`}>
              Open the staff calculator
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

function UpdateCard({ entry: e }: { entry: UpdateEntry }) {
  const affects = AFFECTS[e.affectsCalculator];
  return (
    <article
      id={e.id}
      aria-labelledby={`${e.id}-title`}
      className="min-w-0 scroll-mt-24 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 font-semibold text-foreground">
          {e.sourceType}
        </span>
        <time dateTime={e.date} className="text-muted-foreground">
          {formatDate(e.date)}
        </time>
      </div>
      {e.dateNote ? (
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{e.dateNote}</p>
      ) : null}

      <h3 id={`${e.id}-title`} className="mt-3 font-display text-lg font-semibold break-words">
        <Ext href={e.url} label="opens official document">
          {e.title}
        </Ext>{" "}
        <a
          href={`#${e.id}`}
          className={`${focusRing} inline-flex rounded-sm align-middle text-muted-foreground hover:text-primary`}
        >
          <Link2 className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">Permalink to this item</span>
        </a>
      </h3>

      <p className="mt-2 max-w-[75ch] text-base leading-7">{e.whatChanged}</p>
      <details className="mt-3">
        <summary
          className={`${focusRing} cursor-pointer rounded-sm py-1 font-semibold text-primary underline underline-offset-4`}
        >
          What it means for schools
          <span className="sr-only">: {e.title}</span>
        </summary>
        <dl className="mt-3 space-y-4 text-base leading-7">
          <div>
            <dt className="sr-only">What it means for schools</dt>
            <dd className="max-w-[75ch]">{e.whatItMeans}</dd>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className={blockHeading}>Who it affects</dt>
              <dd className="mt-1">{e.whoItAffects.join(", ")}</dd>
            </div>
            <div>
              <dt className={blockHeading}>Affects the SOR calculator</dt>
              <dd className="mt-1 flex flex-wrap items-baseline gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${affects.cls}`}
                >
                  {affects.label}
                </span>
                {e.calculatorNote ? (
                  <span className="text-muted-foreground">{e.calculatorNote}</span>
                ) : null}
              </dd>
            </div>
          </div>
          <div>
            <dt className={blockHeading}>Tags</dt>
            <dd className="mt-1.5">
              <ul className="flex flex-wrap gap-1.5">
                {e.tags.map((t) => (
                  <li key={t}>
                    <Link
                      to="/updates"
                      search={{ tag: t }}
                      resetScroll={false}
                      className={`${focusRing} inline-flex rounded-full border border-border px-2.5 py-0.5 text-xs font-medium hover:bg-muted`}
                    >
                      {t}
                    </Link>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>

        {e.unclear.length > 0 ? (
          <section
            aria-label="Unclear or not yet stated"
            className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-6"
          >
            <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              Unclear or not yet stated
            </h4>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              {e.unclear.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          </section>
        ) : null}
      </details>

      <div className="mt-4 space-y-1 border-t border-border pt-3 text-sm break-words">
        <p>
          <span className="text-muted-foreground">Source: </span>
          <Ext href={e.url} label="opens official document">
            {e.sourceLabel}
          </Ext>
        </p>
        {e.relatedLinks.length > 0 ? (
          <p>
            <span className="text-muted-foreground">Also see: </span>
            {e.relatedLinks.map((l, i) => (
              <span key={l.url}>
                {i > 0 ? ", " : null}
                <Ext href={l.url} label="opens in a new tab">
                  {l.label}
                </Ext>
              </span>
            ))}
          </p>
        ) : null}
      </div>
    </article>
  );
}
