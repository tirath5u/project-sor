import { Link } from "@tanstack/react-router";
import { exampleFigures, findExample, usd } from "@/lib/examples/examples";

const linkClass = "font-medium text-primary underline underline-offset-2";
const figures = (slug: string) => exampleFigures(findExample(slug)!.input);

/** Always visible, so the answers are in the page source. Amounts come from the calculator. */
export function QuickAnswers() {
  const first = figures("first-year-9-credits-each-term");
  const grad = figures("graduate-6-credits-each-term");
  return (
    <section aria-labelledby="quick-answers">
      <h2 id="quick-answers" className="font-display text-xl font-semibold sm:text-2xl">Quick answers for 2026-27</h2>
      <dl className="mt-4 divide-y divide-border border-y border-border">
        <div className="py-4">
          <dt className="font-medium">How much can a first-year student borrow at 9 credits a term?</dt>
          <dd className="mt-1 max-w-[75ch] leading-7">
            {usd(first.limit)} for the year instead of {usd(first.fullLimit)}, for a dependent student when full time is 12.
            That is {first.share} of full time.{" "}
            <Link to="/examples/$slug" params={{ slug: "first-year-9-credits-each-term" }} className={linkClass}>See the math</Link>
          </dd>
        </div>
        <div className="py-4">
          <dt className="font-medium">How much can a graduate student borrow at 6 credits a term?</dt>
          <dd className="mt-1 max-w-[75ch] leading-7">
            {usd(grad.limit)} for the year instead of {usd(grad.fullLimit)}, when full time is 9. That is {grad.share} of
            full time. <Link to="/guides/graduate-student-loans-2026-27" className={linkClass}>See more graduate amounts</Link>
          </dd>
        </div>
        <div className="py-4">
          <dt className="font-medium">Can I get a loan if I take one class?</dt>
          <dd className="mt-1 max-w-[75ch] leading-7">
            Only if that class makes you at least half time for the term.{" "}
            <Link to="/guides/what-is-half-time-enrollment" className={linkClass}>See what counts as half time</Link>
          </dd>
        </div>
        <div className="py-4">
          <dt className="font-medium">What are the federal student loan limits for 2026-27?</dt>
          <dd className="mt-1 max-w-[75ch] leading-7">
            At full time, a dependent first-year student can borrow up to {usd(first.fullLimit)} for the year, and a graduate
            student up to {usd(grad.fullLimit)}. Undergraduate limits did not change.{" "}
            <Link to="/guides/federal-student-loan-limits-2026-27" className={linkClass}>See every 2026-27 limit</Link>
          </dd>
        </div>
        <div className="py-4">
          <dt className="font-medium">How much can my parents borrow?</dt>
          <dd className="mt-1 max-w-[75ch] leading-7">
            Parent PLUS Loans now have a yearly and a total limit for each student. The reduction for taking fewer credits does not apply to Parent PLUS.{" "}
            <Link to="/guides/parent-plus-loan-limits-2026-27" className={linkClass}>See the Parent PLUS limits</Link>
          </dd>
        </div>
        <div className="py-4">
          <dt className="font-medium">Should I take a private student loan?</dt>
          <dd className="mt-1 max-w-[75ch] leading-7">
            Check with your school first that you have your full federal amount.{" "}
            <Link to="/guides/before-a-private-student-loan" className={linkClass}>See the three things to check</Link>
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">
        Source: 34 CFR 685.203(m) and the Department of Education's July 2026 FAQ. Your school confirms the final amount.
      </p>
    </section>
  );
}
