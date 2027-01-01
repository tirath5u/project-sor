import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/site/PageHeader";
import { StudentCalculator } from "@/components/student/StudentCalculator";
import { ldScript, webApplicationLd } from "@/lib/seo/jsonLd";
import { exampleFigures, findExample } from "@/lib/examples/examples";
import { GUIDE_FAQ, GUIDE_LAST_REVIEWED, GUIDE_URL, guideExamples } from "@/lib/guides/sorGuide";

const TITLE = "Free Schedule of Reductions Calculator 2026-27 | Direct Loans";
const DESC =
  "Taking fewer than full-time credits? Estimate your 2026-27 Direct Loan limit with the free SOR calculator, formula and worked examples. Not an aid award.";
const ECFR = "https://www.ecfr.gov/current/title-34/part-685/section-685.203";
const GEN_26_02 =
  "https://fsapartners.ed.gov/knowledge-center/library/dear-colleague-letters/2026-06-26/implementing-new-institutional-authority-set-program-level-federal-student-loan-limits";

export const Route = createFileRoute("/guides/schedule-of-reductions-calculator-2026-27")({
  component: GuidePage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: GUIDE_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: GUIDE_URL }],
    scripts: [
      ldScript(
        webApplicationLd(GUIDE_URL, DESC, [
          "Estimate a reduced federal Direct Loan limit from fall and spring credits",
          "Subsidized and unsubsidized amounts for the year",
          "Step-by-step breakdown of how the estimate is worked out",
        ]),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Calculators", item: "https://sor.myproduct.life/" },
            { "@type": "ListItem", position: 2, name: "Schedule of Reductions guide", item: GUIDE_URL },
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: GUIDE_FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      ),
    ],
  }),
});

const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`;

const linkClass = "text-primary underline-offset-2 hover:underline";

function GuidePage() {
  const examples = guideExamples();
  const quick = exampleFigures(findExample("first-year-9-credits-each-term")!.input);
  return (
    <main id="main">
      <PageHeader
        width="page"
        title="Schedule of Reductions (SOR) calculator for 2026-27"
        summary="Enter your fall and spring credits to see your reduced yearly federal Direct Loan limit. It's an estimate, not an award: your school decides the final amount."
        crumbs={[{ label: "Calculators", to: "/" }, { label: "Schedule of Reductions calculator" }]}
      />

      <div className="mx-auto max-w-[1100px] px-4 pt-8 sm:px-6">
        <StudentCalculator />
        <p className="mt-6 text-sm leading-7">
          Work in financial aid? Open the <Link to="/calculator" className={linkClass}>staff calculator</Link> or{" "}
          <Link to="/bulk" reloadDocument className={linkClass}>upload a list</Link>.
        </p>
      </div>

      <div className="mx-auto max-w-[1100px] space-y-12 px-4 py-10 sm:px-6 [&>section]:max-w-[820px]">
        <section className="min-w-0">
          <h2 className="font-display text-xl font-semibold">How to calculate the SOR percentage</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-7">
            <li>Add up your credits for the academic year.</li>
            <li>Divide by your school's full-time credits for the same year.</li>
            <li>Round to the nearest whole percent.</li>
            <li>Multiply your yearly Direct Loan limit by that percent.</li>
          </ol>
          <p className="mt-3 text-sm leading-7">
            Example: a first-year dependent student takes 9 credits in fall and 9 in spring, and 12 is full time.
            That is {quick.credits} of {quick.fullTimeCredits} credits, or {quick.share}. A {usd(quick.fullLimit)} yearly limit
            becomes {usd(quick.limit)}.
          </p>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            You also need to be at least half time in a term to get a Direct Loan for it. See{" "}
            <Link to="/guides/what-is-half-time-enrollment" className={linkClass}>what counts as half time</Link>.
          </p>
        </section>

        <section className="min-w-0">
          <h2 className="font-display text-xl font-semibold">What the rule says</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            The annual Direct Loan amount is reduced in direct proportion to how far the student is from
            full time. Enrollment is measured as of the date the school determined the student's
            eligibility for the disbursement, under 34 CFR 668.164(b)(3). The result is rounded to the
            nearest whole percentage point, under 34 CFR 685.203(m)(1).
          </p>
          <blockquote className="mt-4 border-l-4 border-primary/40 bg-muted/40 px-4 py-3 text-sm leading-7 break-words">
            "Notwithstanding any provision of 34 CFR parts 682 or 685, in any case in which a student is
            enrolled in an eligible program (except for a non-term program) at an institution on a less
            than a full-time basis during any academic year, the amount of any Direct Loan that student may
            borrow for an academic year or its equivalent shall be reduced in direct proportion to the
            degree to which that student is not so enrolled on a full-time basis, as of the date the
            institution determined the student's eligibility for the disbursement in accordance with 34
            CFR 668.164(b)(3), rounded to the nearest whole percentage point"
          </blockquote>
          <p className="mt-2 text-xs text-muted-foreground">
            <a href={ECFR} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-1`}>
              34 CFR 685.203(m)(1) on eCFR <ExternalLink className="h-3 w-3" aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>{" "}
            as of 2026-11-16
          </p>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            The full calculation, rounding policy and caveats are on the{" "}
            <Link to="/methodology" className={linkClass}>methodology page</Link>. Have a question? You can{" "}
            <Link to="/ask" className={linkClass}>ask Ed</Link> in plain words.
          </p>
        </section>

        <section className="min-w-0">
          <h2 className="font-display text-xl font-semibold">Worked examples</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            These come from the public parity scenarios and are computed by the calculation engine each
            time this page loads.
          </p>
          <div className="mt-4 space-y-5">
            {examples.map((ex, i) => (
              <article key={ex.id} className="min-w-0 rounded-2xl border border-border bg-card p-5">
                <h3 className="font-display text-base font-semibold">Example {i + 1}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{ex.label}</p>
                <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  <div><dt className="text-muted-foreground">Award year</dt><dd className="num">{ex.input.awardYear}</dd></div>
                  <div><dt className="text-muted-foreground">Grade level</dt><dd>{ex.input.gradeLabel}</dd></div>
                  <div><dt className="text-muted-foreground">Dependency</dt><dd className="capitalize">{ex.input.dependency}</dd></div>
                  <div className="sm:col-span-2">
                    <dt className="text-muted-foreground">Enrolled and full-time credits per term</dt>
                    <dd className="num">
                      {ex.input.terms.map((t) => `${t.label}: ${t.enrolledCredits} of ${t.ftCredits}`).join(", ")}
                    </dd>
                  </div>
                </dl>
                <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm leading-6">
                  <li>
                    Enrolled credits divided by full-time credits:{" "}
                    <span className="num">{ex.result.enrolledSumAll} / {ex.result.ayFtUsed} = {pct(ex.result.enrollmentFractionRaw, 2)}</span>
                  </li>
                  <li>
                    Rounded to a whole percent: <span className="num font-semibold">{pct(ex.result.sorPctRounded)}</span>
                  </li>
                  <li>
                    Baselines before reduction: Subsidized <span className="num">{usd(ex.result.subBaseline)}</span>, Unsubsidized{" "}
                    <span className="num">{usd(ex.result.unsubBaseline)}</span>
                  </li>
                  <li>
                    Reduced annual limits: Subsidized <span className="num font-semibold">{usd(ex.result.reducedSub)}</span>, Unsubsidized{" "}
                    <span className="num font-semibold">{usd(ex.result.reducedUnsub)}</span>
                  </li>
                </ol>
                <p className="mt-4 text-xs text-muted-foreground">
                  Estimate only. Your school's full-time definition, cost of attendance and eligibility decide the final amount.
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="min-w-0">
          <h2 className="font-display text-xl font-semibold">Common questions</h2>
          <dl className="mt-4 space-y-5">
            {GUIDE_FAQ.map((f) => (
              <div key={f.q}>
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1 text-sm leading-7 text-muted-foreground">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="min-w-0">
          <h2 className="font-display text-xl font-semibold">Sources</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6">
            <li className="break-words">
              <a href={ECFR} target="_blank" rel="noopener noreferrer" className={linkClass}>34 CFR 685.203 on eCFR</a>{" "}
              <span className="text-muted-foreground">(as of 2026-11-16)</span>
            </li>
            <li className="break-words">
              <a href={GEN_26_02} target="_blank" rel="noopener noreferrer" className={linkClass}>
                Dear Colleague Letter GEN-26-02 on FSA Partner Connect
              </a>
              <span className="text-muted-foreground">
                {" "}GEN-26-02, June 26, 2026: effective July 1, 2026, under 34 CFR 685.203(m)(2), schools may set
                lower, program-specific annual loan limits applied consistently to all students in the program.
              </span>
            </li>
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            Developers can run the same engine through the <Link to="/api-docs" className={linkClass}>public API</Link>.
            Rule and calculator updates are tracked on <Link to="/changes" className={linkClass}>What changed</Link>.
            FSA's 2026-27 Handbook Volume 8, Chapter 4 covers the less than full-time reduction. See our <Link to="/updates" className={linkClass}>Aid Rule Watch summary</Link>.
            For the wider 2026-27 Direct Loan changes, see the{" "}
            <Link to="/guides/federal-student-loan-limits-2026-27" className={linkClass}>federal student loan limits guide</Link>.
            For the rule text on its own, see the{" "}
            <Link to="/guides/less-than-full-time-student-loan-reduction" className={linkClass}>less than full-time reduction guide</Link>.
            For the steps and worked rows, see the{" "}
            <Link to="/guides/sor-calculation-formula" className={linkClass}>SOR calculation formula</Link>.
          </p>
        </section>

        <footer className="border-t border-border pt-6 text-sm text-muted-foreground">
          <p>Not affiliated with or endorsed by the U.S. Department of Education. This is an estimating tool, not an award decision.</p>
          <p className="mt-1">Last reviewed: <span className="num">{GUIDE_LAST_REVIEWED}</span></p>
        </footer>
      </div>
    </main>
  );
}
