import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { StudentHero } from "@/components/student/StudentHero";
import { StudentCalculator } from "@/components/student/StudentCalculator";
import { QuickAnswers } from "@/components/student/QuickAnswers";
import { StudentFaq } from "@/components/student/StudentFaq";
import { ScopeNotes } from "@/components/student/ScopeNotes";
import { heldCredits, holdCredits } from "@/lib/ask/next-links";
import { ldScript, webApplicationLd } from "@/lib/seo/jsonLd";

const STUDENT_URL = "https://sor.myproduct.life/student";
const STUDENT_TITLE = "Student Loan Estimate When Taking Fewer Credits 2026-27";
const STUDENT_DESC =
  "Taking fewer credits or going half time? Estimate your 2026-27 federal Direct Loan limit in a minute and see each step of the math. An estimate, not an award.";

export const Route = createFileRoute("/student/")({
  component: StudentEstimatePage,
  head: () => ({
    meta: [
      { title: STUDENT_TITLE },
      { name: "description", content: STUDENT_DESC },
      { property: "og:title", content: STUDENT_TITLE },
      { property: "og:description", content: STUDENT_DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: STUDENT_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: STUDENT_TITLE },
      { name: "twitter:description", content: STUDENT_DESC },
    ],
    links: [{ rel: "canonical", href: STUDENT_URL }],
    scripts: [
      ldScript(
        webApplicationLd(STUDENT_URL, STUDENT_DESC, [
          "Estimate a reduced federal Direct Loan limit for less than full-time enrollment",
          "Fall and spring credit inputs",
          "Step-by-step breakdown of how the estimate is worked out",
        ]),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Calculators", item: "https://sor.myproduct.life/" },
            { "@type": "ListItem", position: 2, name: "Student SOR estimate", item: STUDENT_URL },
          ],
        },
      ),
    ],
  }),
});

function StudentEstimatePage() {
  // Someone who came from an answer on Ask Ed starts with their own credits, not the sample.
  // They are set before the first draw, because the menus drop a value that changes right after it.
  const [initial] = React.useState(() => heldCredits());
  const fromEd = !!initial;
  React.useEffect(() => holdCredits(undefined), []);
  return (
    <div>
      <main id="main">
        <StudentHero />
        <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
          {fromEd ? (
            <p className="text-sm font-medium leading-6" role="status">
              Filled in with the credits you gave Ed. Change anything to see what happens.
            </p>
          ) : null}
          <StudentCalculator initial={initial} />

          <p className="text-sm leading-6">
            <Link to="/guides/schedule-of-reductions-calculator-2026-27" className="font-medium text-primary underline underline-offset-2">Schedule of Reductions (SOR) calculator for 2026-27</Link>
            {" "}and{" "}
            <Link to="/examples" className="font-medium text-primary underline underline-offset-2">worked examples</Link>
          </p>
          <QuickAnswers />
          <StudentFaq />
          <ScopeNotes />

          <section className="rounded-2xl border border-border bg-muted/40 p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold sm:text-2xl">Need more detail?</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              The advanced estimate takes your school's cost of attendance, other aid, summer and
              winter terms, and prior payments, using the same tested engine behind this page.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-sm font-medium">
              <Link to="/ask" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 hover:bg-muted">
                Ask Ed <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/student/advanced"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Advanced estimate <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/calculator"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 transition-colors hover:bg-muted"
              >
                Financial aid staff calculator <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/mcp-guide"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 transition-colors hover:bg-muted"
              >
                Ask in ChatGPT <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

        </div>
      </main>
    </div>
  );
}
