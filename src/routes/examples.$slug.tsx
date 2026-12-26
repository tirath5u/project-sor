import * as React from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight, ExternalLink, Play } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { Button } from "@/components/ui/button";
import { ldScript, webPageLd } from "@/lib/seo/jsonLd";
import { searchDescription } from "@/lib/seo/description";
import {
  CALENDAR_NOTES,
  EXAMPLES_DISCLAIMER,
  EXAMPLES_LAST_REVIEWED,
  EXAMPLES_URL,
  EXAMPLE_SOURCES,
  WORKED_EXAMPLES,
  exampleContent,
  findExample,
  termName,
  usd,
  type ExampleVideo,
  visibleVideo,
} from "@/lib/examples/examples";

export const Route = createFileRoute("/examples/$slug")({
  loader: ({ params }) => {
    const example = findExample(params.slug);
    if (!example) throw notFound();
    return { slug: params.slug, showVideo: Boolean(visibleVideo(example)) };
  },
  head: ({ params, loaderData }) => {
    const example = findExample(params.slug);
    if (!example)
      return { meta: [{ title: "Example not found" }, { name: "robots", content: "noindex" }] };
    const url = `${EXAMPLES_URL}/${example.slug}`;
    const { answer } = exampleContent(example);
    const video = loaderData?.showVideo && example.video && {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: example.question,
      description: answer,
      uploadDate: example.video.uploadDate,
      thumbnailUrl: `https://i.ytimg.com/vi/${example.video.youtubeId}/hqdefault.jpg`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${example.video.youtubeId}`,
    };
    return {
      meta: [
        { title: example.seoTitle ?? `${example.question} | Worked example` },
        { name: "description", content: searchDescription(answer) },
        { property: "og:title", content: example.question },
        { property: "og:description", content: answer },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: example.question },
        { name: "twitter:description", content: answer },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        ldScript(
          webPageLd(url, example.question, answer),
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "SOR Calculator",
                item: "https://sor.myproduct.life/",
              },
              { "@type": "ListItem", position: 2, name: "Worked examples", item: EXAMPLES_URL },
              { "@type": "ListItem", position: 3, name: example.question, item: url },
            ],
          },
          ...(video ? [video] : []),
        ),
      ],
    };
  },
  component: ExamplePage,
});

const h2 = "font-display text-xl font-semibold";
const linkClass = "text-primary underline-offset-2 hover:underline";

function VideoPlayer({ video, title }: { video: ExampleVideo; title: string }) {
  const [playing, setPlaying] = React.useState(false);
  return (
    <div className="aspect-video overflow-hidden rounded-lg border border-border bg-muted">
      {playing ? (
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&cc_load_policy=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="flex h-full w-full flex-col items-center justify-center gap-3 text-sm hover:text-primary"
        >
          <Play className="h-10 w-10" aria-hidden="true" />
          <span className="font-medium">Watch the video</span>
          <span className="text-xs text-muted-foreground">
            Plays from YouTube when you select it
          </span>
        </button>
      )}
    </div>
  );
}

function ExamplePage() {
  const { slug, showVideo } = Route.useLoaderData();
  const example = findExample(slug)!;
  const { figures, answer, why } = exampleContent(example);
  const graduate = example.audience === "Graduate";
  const others = WORKED_EXAMPLES.filter(
    (e) => e.audience === example.audience && e.slug !== slug,
  ).slice(0, 4);

  return (
    <main id="main">
      <PageHeader
        width="reading"
        title={example.question}
        crumbs={[
          { label: "Calculators", to: "/" },
          { label: "Worked examples", to: "/examples" },
          { label: example.audience },
        ]}
      />
      <div className="mx-auto max-w-[900px] space-y-10 px-4 py-10 sm:px-6">
        <section className="min-w-0">
          <h2 className={h2}>Short answer</h2>
          <p className="mt-3 text-lg leading-8">{answer}</p>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            <span className="font-medium text-foreground">The student in this example:</span>{" "}
            {example.student}
          </p>
        </section>

        {showVideo && example.video ? (
          <VideoPlayer key={slug} video={example.video} title={example.question} />
        ) : null}

        <section className="min-w-0">
          <h2 className={h2}>How the math works</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 leading-7">
            {why.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {example.showTerms === false ? null : (
            <div className="mt-6 overflow-x-auto">
              <table className={graduate ? "w-full text-sm" : "w-full min-w-[420px] text-sm"}>
                <caption className="sr-only">Loan amounts by term in this example</caption>
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th scope="col" className="py-2 pr-4 font-medium">
                      Term
                    </th>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      Credits
                    </th>
                    {graduate ? null : (
                      <th scope="col" className="py-2 pr-4 text-right font-medium">
                        Subsidized
                      </th>
                    )}
                    <th scope="col" className="py-2 text-right font-medium">
                      Unsubsidized
                    </th>
                  </tr>
                </thead>
                <tbody className="num">
                  {figures.terms.map((t, i) => (
                    <tr key={t.label} className="border-b border-border">
                      <th scope="row" className="py-2 pr-4 text-left font-medium">
                        {termName(example, i, t.label)}
                      </th>
                      <td className="py-2 pr-4">
                        {t.credits} of {t.fullTime}
                        {t.belowHalfTime ? ", below half time" : ""}
                      </td>
                      {graduate ? null : <td className="py-2 pr-4 text-right">{usd(t.sub)}</td>}
                      <td className="py-2 text-right">{usd(t.unsub)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-sm text-muted-foreground">
            Amounts are before loan fees. Your cost of attendance, other aid, and lifetime limits
            can lower them.
          </p>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>Ask your school</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
            {example.ask.map((q) => (
              <li key={q}>{q}</li>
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
          <h2 className={h2}>More {example.audience.toLowerCase()} questions</h2>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {others.map((e) => (
              <li key={e.slug}>
                <Link to="/examples/$slug" params={{ slug: e.slug }} className={linkClass}>
                  {e.question}
                </Link>
              </li>
            ))}
            {graduate ? (
              <li>
                <Link to="/guides/graduate-student-loans-2026-27" className={linkClass}>
                  All graduate and professional limits for 2026-27
                </Link>
              </li>
            ) : null}
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={h2}>Sources</h2>
          <ul className="mt-3 space-y-2 text-sm leading-6">
            {Object.values(EXAMPLE_SOURCES).map((s) => (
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
          <p className="mt-1">Last reviewed {example.reviewed ?? EXAMPLES_LAST_REVIEWED}</p>
        </footer>
      </div>
    </main>
  );
}
