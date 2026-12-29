import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { CALENDAR_NOTES, EXAMPLES_DISCLAIMER, usd, visibleVideo } from "@/lib/examples/examples";
import { VideoPlayer } from "@/components/site/VideoPlayer";
import {
  GRAD_VIDEOS,
  GRAD_DESCRIPTION,
  GRAD_EXAMPLES,
  GRAD_GUIDE_URL,
  GRAD_LAST_REVIEWED,
  GRAD_LIMITS,
  GRAD_PLUS,
  GRAD_SOURCES,
  GRAD_TABLES,
  GRAD_TITLE,
} from "@/lib/guides/gradGuide";
import { ldScript, webPageLd } from "@/lib/seo/jsonLd";

export const Route = createFileRoute("/guides/graduate-student-loans-2026-27")({
  component: GradGuide,
  loader: () => ({ videoIds: GRAD_VIDEOS.filter((v) => visibleVideo({ video: v })).map((v) => v.youtubeId) }),
  head: ({ loaderData }) => ({
    meta: [
      { title: GRAD_TITLE },
      { name: "description", content: GRAD_DESCRIPTION },
      { property: "og:title", content: GRAD_TITLE },
      { property: "og:description", content: GRAD_DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: GRAD_GUIDE_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: GRAD_TITLE },
      { name: "twitter:description", content: GRAD_DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: GRAD_GUIDE_URL }],
    scripts: [
      ldScript(webPageLd(GRAD_GUIDE_URL, GRAD_TITLE, GRAD_DESCRIPTION), {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Calculators", item: "https://sor.myproduct.life/" },
          { "@type": "ListItem", position: 2, name: "Graduate and professional loans", item: GRAD_GUIDE_URL },
        ],
      },
      ...GRAD_VIDEOS.filter((v) => loaderData?.videoIds.includes(v.youtubeId)).map((v) => ({
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: v.title,
        description: v.description,
        uploadDate: v.uploadDate,
        thumbnailUrl: `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtubeId}`,
      }))),
    ],
  }),
});

const h2 = "font-display text-xl font-semibold";
const linkClass = "text-primary underline-offset-2 hover:underline";

function GradGuide() {
  const { videoIds } = Route.useLoaderData();
  const videos = GRAD_VIDEOS.filter((v) => videoIds.includes(v.youtubeId));
  return (
    <main id="main">
      <PageHeader
        width="reading"
        title="How much can graduate and professional students borrow?"
        summary="It depends on your program and your credits. These are the 2026-27 Direct Loan limits for one year, and what happens when you take fewer credits than full time."
        crumbs={[{ label: "Calculators", to: "/" }, { label: "Guides" }, { label: "Graduate and professional loans" }]}
      />
      <div className="mx-auto max-w-[900px] space-y-10 px-4 py-10 sm:px-6">
        <section className="min-w-0">
          <h2 className={h2}>Full-time limits for the year</h2>
          <dl className="mt-3 divide-y divide-border border-y border-border">
            <div className="py-4">
              <dt className="font-medium">Graduate program</dt>
              <dd className="mt-1 leading-7">
                <span className="num font-semibold">{usd(GRAD_LIMITS.graduate)}</span> in Direct Unsubsidized Loans
              </dd>
            </div>
            <div className="py-4">
              <dt className="font-medium">Professional program, such as law or medicine</dt>
              <dd className="mt-1 leading-7">
                <span className="num font-semibold">{usd(GRAD_LIMITS.professional)}</span> in Direct Unsubsidized Loans
              </dd>
            </div>
            <div className="py-4">
              <dt className="font-medium">Either one, with the loan limit exception</dt>
              <dd className="mt-1 leading-7">
                <span className="num font-semibold">{usd(GRAD_LIMITS.exception)}</span> in Direct Unsubsidized Loans, plus
                Grad PLUS. Some health programs allow more.
              </dd>
            </div>
          </dl>
          <p className="mt-3 leading-7">
            Ask your school whether your program counts as professional. The Department of Education's list may change
            because of court cases, and a school can set lower limits for some programs. In a nursing program? See{" "}
            <Link to="/guides/nursing-professional-degree-loan-limits" className={linkClass}>nursing loan limits</Link>.
          </p>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>What fewer credits do</h2>
          <p className="mt-3 leading-7">
            Your limit follows your share of full time for the year. These tables use the same credits in fall and spring.
          </p>
          <div className="mt-5 grid gap-8 sm:grid-cols-2">
            {GRAD_TABLES.map((table) => (
              <table key={table.id} className="w-full self-start text-sm">
                <caption className="pb-2 text-left text-base font-medium">{table.heading}</caption>
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th scope="col" className="py-2 pr-4 font-medium">Credits each term</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Share</th>
                    <th scope="col" className="py-2 text-right font-medium">Limit for the year</th>
                  </tr>
                </thead>
                <tbody className="num">
                  {table.rows.map((row) => (
                    <tr key={row.credits} className="border-b border-border">
                      <th scope="row" className="py-2 pr-4 text-left font-medium">{row.credits}</th>
                      <td className="py-2 pr-4">{row.share}</td>
                      <td className="py-2 text-right">{usd(row.limit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </div>
          <p className="mt-4 leading-7">
            A term below half time has no Direct Loan payment. Your school sets how many credits count as full time and
            half time.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Amounts are before loan fees. Your cost of attendance, other aid, and lifetime limits can lower them.
          </p>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>Can I still get Grad PLUS?</h2>
          {GRAD_PLUS.map((p) => (
            <p key={p} className="mt-3 leading-7">{p}</p>
          ))}
          <p className="mt-3 leading-7">
            Not sure if you qualify?{" "}
            <Link to="/student/loan-limit-exception" className={linkClass}>
              See what your school needs to confirm
            </Link>
            .
          </p>
        </section>

        {videos.length ? (
          <section className="min-w-0">
            <h2 className={h2}>Watch Ed explain it</h2>
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
              {videos.map((v) => (
                <figure key={v.youtubeId}>
                  <VideoPlayer video={v} title={v.title} />
                  <figcaption className="mt-2 text-sm font-medium">{v.title}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        <section className="min-w-0">
          <h2 className={h2}>Find a question like yours</h2>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {GRAD_EXAMPLES.map((e) => (
              <li key={e.slug}>
                <Link
                  to="/examples/$slug"
                  params={{ slug: e.slug }}
                  className="group flex items-center justify-between gap-4 py-3"
                >
                  <span className="min-w-0 font-medium group-hover:text-primary">{e.question}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/student">
              Try your own credits <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/ask">Ask Ed</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/calculator">Staff calculator</Link>
          </Button>
        </div>

        <section className="min-w-0">
          <h2 className={h2}>Does this apply to my school's calendar?</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-7 text-muted-foreground">
            {CALENDAR_NOTES.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>Sources</h2>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {GRAD_SOURCES.map((s) => (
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
          <p>{EXAMPLES_DISCLAIMER}</p>
          <p className="mt-1">Last reviewed {GRAD_LAST_REVIEWED}</p>
        </footer>
      </div>
    </main>
  );
}
