import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { ldScript, webPageLd } from "@/lib/seo/jsonLd";
import {
  EXAMPLES_DISCLAIMER,
  EXAMPLES_URL,
  WORKED_EXAMPLES,
  exampleContent,
  usd,
} from "@/lib/examples/examples";

const TITLE = "Student Loan Examples: Fewer Credits, Smaller Loan";
const DESCRIPTION =
  "Eighteen real student questions about smaller federal loans for 2026-27: half time, one class in spring, dropped classes, grad school, and the math for each.";

export const Route = createFileRoute("/examples/")({
  component: ExamplesIndex,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: EXAMPLES_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: EXAMPLES_URL }],
    scripts: [ldScript(webPageLd(EXAMPLES_URL, TITLE, DESCRIPTION))],
  }),
});

function ExamplesIndex() {
  return (
    <main id="main">
      <PageHeader
        width="reading"
        title="Find a question like yours"
        summary="Each page answers one question about taking fewer credits and your 2026-27 Direct Loan, with the math shown and questions to ask your school."
        crumbs={[{ label: "Calculators", to: "/" }, { label: "Worked examples" }]}
      />
      <div className="mx-auto max-w-[900px] space-y-10 px-4 py-10 sm:px-6">
        {(["Undergraduate", "Graduate"] as const).map((audience) => (
          <section key={audience} className="min-w-0">
            <h2 className="font-display text-xl font-semibold">{audience} students</h2>
            {audience === "Graduate" ? (
              <p className="mt-2">
                New here? Start with{" "}
                <Link to="/guides/graduate-student-loans-2026-27" className="text-primary underline-offset-2 hover:underline">
                  graduate and professional loan limits
                </Link>
                .
              </p>
            ) : null}
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {WORKED_EXAMPLES.filter((e) => e.audience === audience).map((example) => {
                const { figures } = exampleContent(example);
                return (
                  <li key={example.slug}>
                    <Link
                      to="/examples/$slug"
                      params={{ slug: example.slug }}
                      className="group flex items-center justify-between gap-4 py-4"
                    >
                      <span className="min-w-0">
                        <span className="block font-medium group-hover:text-primary">
                          {example.question}
                        </span>
                        <span className="num mt-1 block text-sm text-muted-foreground">
                          {figures.credits} of {figures.fullTimeCredits} credits, {figures.share},{" "}
                          {usd(figures.limit)} for the year
                        </span>
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <p className="text-sm text-muted-foreground">
          Don't see your credits?{" "}
          <Link to="/student" className="text-primary underline-offset-2 hover:underline">
            Try the student estimate
          </Link>{" "}
          or{" "}
          <Link to="/ask" className="text-primary underline-offset-2 hover:underline">
            ask Ed
          </Link>
          .
        </p>
        <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
          {EXAMPLES_DISCLAIMER}
        </footer>
      </div>
    </main>
  );
}
