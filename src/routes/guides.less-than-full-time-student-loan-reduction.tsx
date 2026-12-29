import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { ldScript, webPageLd } from "@/lib/seo/jsonLd";
import {
  ECFR_685_203,
  LTFT_DESCRIPTION,
  LTFT_DISCLAIMER,
  LTFT_GUIDE_URL,
  LTFT_INTRO,
  LTFT_LAST_REVIEWED,
  LTFT_NOT_COVERED,
  LTFT_PLAIN_WORDS,
  LTFT_QUOTE,
  LTFT_SOURCES,
  LTFT_SUBSCRIPTION,
  LTFT_TITLE,
  LTFT_TRY_IT,
} from "@/lib/guides/ltftGuide";

export const Route = createFileRoute("/guides/less-than-full-time-student-loan-reduction")({
  component: LtftGuide,
  head: () => ({
    meta: [
      { title: LTFT_TITLE },
      { name: "description", content: LTFT_DESCRIPTION },
      { property: "og:title", content: LTFT_TITLE },
      { property: "og:description", content: LTFT_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: LTFT_GUIDE_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: LTFT_TITLE },
      { name: "twitter:description", content: LTFT_DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: LTFT_GUIDE_URL }],
    scripts: [
      ldScript(webPageLd(LTFT_GUIDE_URL, LTFT_TITLE, LTFT_DESCRIPTION), {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Calculators", item: "https://sor.myproduct.life/" },
          { "@type": "ListItem", position: 2, name: "Less than full-time loan reduction", item: LTFT_GUIDE_URL },
        ],
      }),
    ],
  }),
});

const linkClass = "text-primary underline-offset-2 hover:underline";
const h2 = "font-display text-xl font-semibold";

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-1`}>
      {children} <ExternalLink className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

function LtftGuide() {
  return (
    <main id="main">
      <PageHeader
        width="reading"
        title={LTFT_TITLE}
        summary={LTFT_INTRO.join(" ")}
        crumbs={[{ label: "Calculators", to: "/" }, { label: "Guides" }, { label: "Less than full-time reduction" }]}
      >
        <p className="text-sm text-muted-foreground">Last reviewed {LTFT_LAST_REVIEWED}</p>
      </PageHeader>

      <div className="mx-auto max-w-[900px] space-y-12 px-4 py-10 sm:px-6">
        <section className="min-w-0">
          <h2 className={h2}>What the regulation says</h2>
          <figure className="mt-4">
            <blockquote className="border-l-4 border-primary/40 bg-muted/40 px-4 py-3 text-sm leading-7 break-words">
              "{LTFT_QUOTE.text}"
            </blockquote>
            <figcaption className="mt-1 text-xs text-muted-foreground">{LTFT_QUOTE.cite}</figcaption>
          </figure>
          <p className="mt-3 text-xs text-muted-foreground break-words">
            Source: <Ext href={ECFR_685_203}>{LTFT_QUOTE.sourceLabel}</Ext>
          </p>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>In plain words</h2>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm leading-7 text-muted-foreground">
            {LTFT_PLAIN_WORDS.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>Subscription-based programs</h2>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">{LTFT_SUBSCRIPTION}</p>
          <p className="mt-2 text-xs text-muted-foreground break-words">
            Source: <Ext href={ECFR_685_203}>34 CFR 685.203 on eCFR</Ext>
          </p>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>Try it</h2>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            {LTFT_TRY_IT} See{" "}
            <Link to="/guides/schedule-of-reductions-calculator-2026-27" className={linkClass}>
              worked examples
            </Link>
            .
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
          <h2 className={h2}>What this page does not cover</h2>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm leading-7 text-muted-foreground">
            {LTFT_NOT_COVERED.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            Related:{" "}
            <Link to="/guides/federal-student-loan-limits-2026-27" className={linkClass}>
              federal student loan limits for 2026-27
            </Link>{" "}
            and{" "}
            <Link to="/guides/what-is-half-time-enrollment" className={linkClass}>
              what half-time enrollment means
            </Link>
            . For the steps in order, see the{" "}
            <Link to="/guides/sor-calculation-formula" className={linkClass}>
              SOR calculation formula with worked examples
            </Link>
            . Before you borrow privately, see{" "}
            <Link to="/guides/before-a-private-student-loan" className={linkClass}>
              what to check first
            </Link>
            . If you got an F or an incomplete, see{" "}
            <Link to="/guides/failed-class-student-loan" className={linkClass}>
              if a failed class shrinks your loan
            </Link>
            .
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Rule and calculator updates are tracked on{" "}
            <Link to="/changes" className={linkClass}>
              What changed
            </Link>
            .
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            FSA's 2026-27 Handbook Volume 8, Chapter 4 covers the less than full-time reduction. See our{" "}
            <Link to="/updates" className={linkClass}>
              Aid Rule Watch summary
            </Link>
            .
          </p>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>Sources</h2>
          <ul className="mt-4 space-y-2 text-sm leading-6">
            {LTFT_SOURCES.map((src) => (
              <li key={src.label} className="break-words">
                <Ext href={src.url}>{src.label}</Ext> <span className="text-muted-foreground">(as of {src.asOf})</span>
              </li>
            ))}
          </ul>
        </section>

        <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
          <p>{LTFT_DISCLAIMER}</p>
          <p className="mt-1">Last reviewed {LTFT_LAST_REVIEWED}</p>
        </footer>
      </div>
    </main>
  );
}
