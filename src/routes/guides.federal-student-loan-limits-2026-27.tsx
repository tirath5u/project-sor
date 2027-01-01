import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { HUB } from "@/components/site/nav";
import { Button } from "@/components/ui/button";
import { ldScript, webPageLd } from "@/lib/seo/jsonLd";
import {
  LL_DESCRIPTION,
  LL_DISCLAIMER,
  LL_GUIDE_URL,
  LL_INTRO,
  LL_LAST_REVIEWED,
  LL_NOT_COVERED,
  LL_SECTIONS,
  LL_SOURCES,
  LL_TITLE,
} from "@/lib/guides/loanLimitsGuide";

export const Route = createFileRoute("/guides/federal-student-loan-limits-2026-27")({
  component: LoanLimitsGuide,
  head: () => ({
    meta: [
      { title: LL_TITLE },
      { name: "description", content: LL_DESCRIPTION },
      { property: "og:title", content: LL_TITLE },
      { property: "og:description", content: LL_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: LL_GUIDE_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: LL_TITLE },
      { name: "twitter:description", content: LL_DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: LL_GUIDE_URL }],
    scripts: [
      ldScript(webPageLd(LL_GUIDE_URL, LL_TITLE, LL_DESCRIPTION), {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Calculators", item: "https://sor.myproduct.life/" },
          { "@type": "ListItem", position: 2, name: "Federal student loan limits 2026-27", item: LL_GUIDE_URL },
        ],
      }),
    ],
  }),
});

const linkClass = "text-primary underline-offset-2 hover:underline";

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-1`}>
      {children} <ExternalLink className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

function LoanLimitsGuide() {
  return (
    <main id="main">
      <PageHeader
        width="reading"
        title={LL_TITLE}
        summary={LL_INTRO.join(" ")}
        crumbs={[{ label: "Calculators", to: "/" }, { label: "Guides" }, { label: "Federal loan limits 2026-27" }]}
      >
        <p className="text-sm text-muted-foreground">Last reviewed {LL_LAST_REVIEWED}</p>
      </PageHeader>

      <div className="mx-auto max-w-[900px] space-y-12 px-4 py-10 sm:px-6">
        {LL_SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="min-w-0">
            <h2 className="font-display text-xl font-semibold">{s.heading}</h2>
            {s.table ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-sm">
                  <caption className="mb-2 text-left text-xs text-muted-foreground">{s.table.caption}</caption>
                  <thead>
                    <tr className="border-b-2 border-border text-left">
                      {s.table.head.map((h) => (
                        <th key={h} scope="col" className="py-2 pr-4 font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.table.rows.map((r) => (
                      <tr key={r[0]} className="border-b border-border">
                        <th scope="row" className="py-2 pr-4 text-left font-medium">{r[0]}</th>
                        {r.slice(1).map((c, i) => (
                          <td key={i} className="py-2 pr-4">{c}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {s.quotes.map((q) => (
              <figure key={q.cite} className="mt-4">
                <blockquote
                  data-testid="regulation-quote"
                  className="border-l-4 border-primary/40 bg-muted/40 px-4 py-3 text-sm leading-7 break-words"
                >
                  "{q.text}"
                </blockquote>
                <figcaption className="mt-1 text-xs text-muted-foreground">{q.cite}</figcaption>
              </figure>
            ))}
            {s.paragraphs.map((p) => (
              <p key={p} className="mt-4 text-sm leading-7 text-muted-foreground">{p}</p>
            ))}
            {s.source ? (
              <p className="mt-3 text-xs text-muted-foreground break-words">
                Source: {s.source.url ? <Ext href={s.source.url}>{s.source.label}</Ext> : s.source.label}
              </p>
            ) : null}
          </section>
        ))}

        <section className="min-w-0">
          <h2 className="font-display text-xl font-semibold">What this page does not cover</h2>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm leading-7 text-muted-foreground">
            {LL_NOT_COVERED.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            For the schedule of reductions for students enrolled less than full time, use the{" "}
            <Link to="/guides/schedule-of-reductions-calculator-2026-27" className={linkClass}>
              calculator guide
            </Link>{" "}
            or the{" "}
            <Link to="/guides/less-than-full-time-student-loan-reduction" className={linkClass}>
              less than full-time reduction guide
            </Link>
            .
          </p>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            For amounts at common credit loads, see{" "}
            <Link to="/guides/graduate-student-loans-2026-27" className={linkClass}>
              graduate and professional loans
            </Link>
            . For parents, see{" "}
            <Link to="/guides/parent-plus-loan-limits-2026-27" className={linkClass}>
              Parent PLUS limits
            </Link>
            .
          </p>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            Rule and calculator updates are tracked on{" "}
            <Link to="/changes" className={linkClass}>
              What changed
            </Link>
            .
          </p>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            Asking about a grant instead? See <a href={`${HUB}/rules/pell-grant`} className={linkClass}>how the Pell Grant works</a> or{" "}
            <a href={`${HUB}/rules`} className={linkClass}>all aid questions</a>.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/calculator">
                Open the staff calculator <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/student">Student estimate</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/ask">Ask Ed</Link>
            </Button>
          </div>
        </section>

        <section className="min-w-0">
          <h2 className="font-display text-xl font-semibold">Sources</h2>
          <ul className="mt-4 space-y-2 text-sm leading-6">
            {LL_SOURCES.map((src) => (
              <li key={src.label} className="break-words">
                {src.url ? <Ext href={src.url}>{src.label}</Ext> : src.label}{" "}
                <span className="text-muted-foreground">(as of {src.asOf})</span>
              </li>
            ))}
          </ul>
        </section>

        <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
          <p>{LL_DISCLAIMER}</p>
          <p className="mt-1">Last reviewed {LL_LAST_REVIEWED}</p>
        </footer>
      </div>
    </main>
  );
}
