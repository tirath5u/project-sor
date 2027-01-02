import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { HUB } from "@/components/site/nav";
import { Button } from "@/components/ui/button";
import { QUESTION_GUIDES, QUESTION_GUIDES_REVIEWED, guideUrl, type QuestionGuide } from "@/lib/guides/questionGuides";
import { ldScript, webPageLd } from "@/lib/seo/jsonLd";

const h2 = "font-display text-xl font-semibold";
const anchor = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const linkClass = "text-primary underline-offset-2 hover:underline";

export function questionGuideHead(guide: QuestionGuide) {
  const url = guideUrl(guide);
  return {
    meta: [
      { title: guide.title },
      { name: "description", content: guide.description },
      { property: "og:title", content: guide.title },
      { property: "og:description", content: guide.description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: guide.title },
      { name: "twitter:description", content: guide.description },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      ldScript(webPageLd(url, guide.title, guide.description), {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Calculators", item: "https://sor.myproduct.life/" },
          { "@type": "ListItem", position: 2, name: guide.crumb, item: url },
        ],
      }),
    ],
  };
}

/** `tool` is an optional checker shown right after the short answer. */
export function QuestionGuidePage({ guide, tool }: { guide: QuestionGuide; tool?: ReactNode }) {
  const staff = guide.audience === "staff";
  return (
    <main id="main">
      <PageHeader
        width="reading"
        title={guide.question}
        summary={guide.answer}
        crumbs={[{ label: "Calculators", to: "/" }, { label: "Guides" }, { label: guide.crumb }]}
      />
      <div className="mx-auto max-w-[900px] space-y-10 px-4 py-10 sm:px-6">
        {tool}
        {guide.jumpList ? (
          <nav aria-labelledby="find-question">
            <h2 id="find-question" className={h2}>Find your question</h2>
            <ul className="mt-3 grid gap-x-8 gap-y-2 leading-7 sm:grid-cols-2">
              {guide.sections.map((s) => (
                <li key={s.heading}><a href={`#${anchor(s.heading)}`} className={linkClass}>{s.heading}</a></li>
              ))}
            </ul>
          </nav>
        ) : null}
        {guide.sections.map((s) => (
          <section key={s.heading} id={anchor(s.heading)} className="min-w-0 scroll-mt-28">
            <h2 className={h2}>{s.heading}</h2>
            {s.intro?.map((x) => <p key={x} className="mt-3 leading-7">{x}</p>)}
            {s.steps ? (
              <ol className="mt-3 list-decimal space-y-2 pl-5 leading-7">
                {s.steps.map((x) => <li key={x}>{x}</li>)}
              </ol>
            ) : null}
            {s.bullets ? (
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
                {s.bullets.map((x) => <li key={x}>{x}</li>)}
              </ul>
            ) : null}
            {s.table ? (
              <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label={s.table.caption}>
                <table className="w-full text-sm">
                  <caption className="pb-2 text-left text-muted-foreground">{s.table.caption}</caption>
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      {s.table.head.map((x) => <th key={x} scope="col" className="py-2 pr-3 font-medium last:pr-0">{x}</th>)}
                    </tr>
                  </thead>
                  <tbody className="num">
                    {s.table.rows.map((row) => (
                      <tr key={row[0]} className="border-b border-border">
                        <th scope="row" className="py-2 pr-3 text-left font-medium">{row[0]}</th>
                        {row.slice(1).map((x, i) => <td key={i} className="py-2 pr-3 last:pr-0">{x}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {s.paragraphs?.map((x) => <p key={x} className="mt-3 leading-7">{x}</p>)}
            {s.related ? (
              <p className="mt-3 leading-7">
                <Link to={`/guides/${s.related.slug}` as "/guides/what-is-half-time-enrollment"} className={linkClass}>{s.related.label}</Link>
              </p>
            ) : null}
          </section>
        ))}

        {guide.examples.length ? (
          <section className="min-w-0">
            <h2 className={h2}>See the full math</h2>
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {guide.examples.map((e) => (
                <li key={e.slug}>
                  <Link to="/examples/$slug" params={{ slug: e.slug }} className="group flex items-center justify-between gap-4 py-3">
                    <span className="min-w-0 font-medium group-hover:text-primary">{e.question}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to={staff ? "/calculator" : "/student"}>
              {staff ? "Open the staff calculator" : "Try your own credits"} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={staff ? "/methodology" : "/ask"}>{staff ? "Method and sources" : "Ask Ed"}</Link>
          </Button>
        </div>

        {guide.answers ? (
          <section className="min-w-0">
            <h2 className={h2}>Related aid questions</h2>
            <ul className="mt-3 space-y-2 leading-7">
              {guide.answers.map((a) => (
                <li key={a.path}><a href={`${HUB}/rules${a.path}`} className={linkClass}>{a.label}</a></li>
              ))}
              <li><a href={`${HUB}/rules`} className={linkClass}>All aid questions</a></li>
            </ul>
          </section>
        ) : null}

        <section className="min-w-0">
          <h2 className={h2}>More guides</h2>
          <ul className="mt-3 space-y-2 leading-7">
            {QUESTION_GUIDES.filter((g) => g.slug !== guide.slug).map((g) => (
              <li key={g.slug}>
                <Link to={`/guides/${g.slug}` as "/guides/what-is-half-time-enrollment"} className={linkClass}>{g.question}</Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>Sources</h2>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {guide.sources.map((s) => (
              <li key={s.url} className="break-words">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {s.label} <ExternalLink className="inline h-3 w-3" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
          <p>Not official guidance. Built from the federal sources above. Your school makes the final decision.</p>
          <p className="mt-1">Last reviewed {guide.reviewed ?? QUESTION_GUIDES_REVIEWED}</p>
        </footer>
      </div>
    </main>
  );
}
