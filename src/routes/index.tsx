import * as React from "react";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { CreditBar } from "@/components/site/CreditBar";
import { exampleFigures, findExample, usd } from "@/lib/examples/examples";
import { ldScript, webPageLd } from "@/lib/seo/jsonLd";
import { HUB } from "@/components/site/nav";

const URL_ = "https://sor.myproduct.life/";
const TITLE = "SOR Calculator 2026-27: Reduced Federal Loan Limits";
const DESC =
  "Free 2026-27 SOR calculator: see how taking fewer credits lowers a federal Direct Loan limit. Tools for students and aid offices, with every source shown.";

export const Route = createFileRoute("/")({
  // Links shared from the old home page meant the staff calculator, so they still open it.
  beforeLoad: ({ location }) => {
    if ((location.search as { utm_campaign?: string }).utm_campaign === "office_share")
      throw redirect({ href: `/calculator${location.searchStr}`, statusCode: 302 });
  },
  component: WelcomePage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL_ },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: URL_ }],
    scripts: [ldScript(webPageLd(URL_, TITLE, DESC))],
  }),
});

const QUESTIONS = ["graduate-6-credits-each-term", "one-class-in-spring", "senior-half-time", "credits-changed-after-fall-loan-paid"];

const GUIDES = [
  { slug: "graduate-student-loans-2026-27", title: "Graduate and professional limits", line: "What you can borrow at each credit load" },
  { slug: "what-is-half-time-enrollment", title: "What counts as half time", line: "And why a lighter term can pay $0" },
  { slug: "failed-class-student-loan", title: "Failed a class", line: "What an F does to your aid and your loan" },
  { slug: "financial-aid-suspension-sap-appeal", title: "Lost aid for grades", line: "How an appeal works, and how to get aid back" },
  { slug: "parent-plus-loan-limits-2026-27", title: "Parent PLUS limits", line: "The yearly and total limits for parents" },
  { slug: "nursing-professional-degree-loan-limits", title: "Nursing programs", line: "Which degrees get the professional limit" },
  { slug: "before-a-private-student-loan", title: "Before a private loan", line: "Three things to check with your school" },
  { slug: "sor-calculation-formula", title: "SOR formula for aid offices", line: "The steps, with worked examples" },
];

const focus = "outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary";
const primary = `inline-flex min-h-12 items-center gap-2 rounded-md bg-primary px-5 text-[17px] font-bold text-primary-foreground hover:bg-[#7a272f] ${focus}`;
const secondary = `inline-flex min-h-12 items-center gap-2 rounded-md border-2 border-primary px-5 text-[17px] font-bold text-primary hover:bg-[#faf4f4] ${focus}`;
const text = `font-semibold text-primary underline underline-offset-4 hover:text-[#7a272f] ${focus}`;
const h2 = "text-[26px] leading-[31px] sm:text-[32px] sm:leading-[38px]";

function Row({ to, title, line }: { to: string; title: string; line?: string }) {
  return (
    <li className="border-b border-border">
      <Link to={to as "/"} className={`group flex min-h-14 items-center justify-between gap-4 py-3 ${focus}`}>
        <span>
          <span className="block text-[17px] font-semibold leading-6 group-hover:text-primary">{title}</span>
          {line ? <span className="block text-[15px] leading-6 text-muted-foreground">{line}</span> : null}
        </span>
        <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
      </Link>
    </li>
  );
}

function WelcomePage() {
  const navigate = useNavigate();
  React.useEffect(() => {
    if (window.location.hash === "#results-region") void navigate({ to: "/calculator", hash: "results-region", replace: true });
  }, [navigate]);
  const f = exampleFigures(findExample("first-year-9-credits-each-term")!.input);

  return (
    <main className="text-[17px] leading-[27px]">
      <section className="mx-auto max-w-[1120px] px-5 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-8">
        <p className="text-[15px]"><a href={`${HUB}/`} className={text}>myproduct.life</a> <span aria-hidden="true">/</span> Calculators</p>
        <h1 className="mt-6 max-w-[21ch] text-[34px] leading-[38px] sm:text-[52px] sm:leading-[56px]">
          How much can you borrow if you're not full time?
        </h1>
        <p className="mt-5 max-w-[62ch] text-lg leading-[27px] sm:text-xl sm:leading-[30px]">
          For 2026-27, taking fewer credits can lower your yearly federal Direct Loan limit. This is the Reduced Annual
          Loan Limit, previously called Schedule of Reductions (SOR).
        </p>
        <p className="mt-3 max-w-[62ch]">
          <Link to="/guides/schedule-of-reductions-calculator-2026-27" className={text}>Schedule of Reductions (SOR) calculator for 2026-27</Link>
        </p>
        <div className="mt-9 grid gap-x-12 gap-y-8 md:grid-cols-[7fr_5fr]">
          <div className="border-t-4 border-primary pt-5">
            <h2 className={h2}>I'm a student or parent</h2>
            <p className="mt-2 max-w-[46ch]">Enter your credits for each term and see an estimate for the year.</p>
            <p className="mt-5"><Link to="/student" className={primary}>Estimate my limit</Link></p>
          </div>
          <div className="border-t-4 border-foreground pt-5">
            <h2 className={h2}>I work in financial aid</h2>
            <p className="mt-2">Work through one student, or upload a whole list.</p>
            <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link to="/calculator" className={secondary}>Open the staff calculator</Link>
              <Link to="/bulk" reloadDocument className={text}>Upload a list</Link>
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#faf4f4]">
        <div className="mx-auto max-w-[1120px] px-5 py-12 sm:px-8 sm:py-16">
          <h2 className={h2}>One example</h2>
          <p className="mt-2 max-w-[62ch]">
            A first-year dependent student takes 9 credits each term. Their school counts 12 as full time, so that is{" "}
            {f.credits} of {f.fullTimeCredits} credits for the year.
          </p>
          <div className="mt-6"><CreditBar taken={f.credits} full={f.fullTimeCredits} /></div>
          <p className="mt-5 text-2xl font-extrabold leading-8 tabular-nums sm:text-[32px] sm:leading-10">
            {f.share} of the yearly limit: {usd(f.fullLimit)} becomes {usd(f.limit)}
          </p>
          <p className="mt-3"><Link to="/examples/$slug" params={{ slug: "first-year-9-credits-each-term" }} className={text}>See how the math works</Link></p>
        </div>
      </section>

      <section className="bg-[#8fd0f5] text-[#14235a]">
        <div className="mx-auto flex max-w-[1120px] items-end gap-6 px-5 sm:gap-10 sm:px-8">
          <img src="/ed/ed.webp" alt="Ed, the Ask Ed hedgehog in a navy suit" width={190} height={235} className="h-40 w-auto shrink-0 pt-5 sm:h-60" />
          <div className="self-center py-8">
            <h2 className={h2}>Not sure? Ask Ed.</h2>
            <p className="mt-2 max-w-[48ch]">Ed answers questions about reduced yearly loan limits in plain words, and shows the source.</p>
            <p className="mt-4"><Link to="/ask" className="inline-flex min-h-12 items-center rounded-md bg-[#14235a] px-5 text-[17px] font-bold text-white hover:bg-[#0d1840] outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#14235a]">Ask Ed</Link></p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1120px] gap-x-14 gap-y-12 px-5 pt-12 sm:px-8 sm:pt-20 md:grid-cols-[7fr_5fr]">
        <div>
          <h2 className={h2}>Find a question like yours</h2>
          <ul className="mt-5 border-t border-border">
            {QUESTIONS.map((slug) => <Row key={slug} to={`/examples/${slug}`} title={findExample(slug)!.question} />)}
          </ul>
          <p className="mt-4"><Link to="/examples" className={text}>See all worked examples</Link></p>
        </div>
        <div>
          <h2 className={h2}>More tools</h2>
          <ul className="mt-5 border-t border-border">
            <Row to="/student/advanced" title="Estimate with school numbers" line="Add costs, other aid, and past payments" />
            <Row to="/student/loan-limit-exception" title="Exception check" line="What your school needs to confirm" />
            <Row to="/lifecycle" title="Borrowing tracker" line="Undergraduate loans, year by year" />
            <Row to="/compare" title="Compare two scenarios" line="See what changes between two cases" />
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-[1120px] px-5 pt-12 sm:px-8 sm:pt-20">
        <h2 className={h2}>Short guides</h2>
        <ul className="mt-5 grid border-t border-border md:grid-cols-3 md:gap-x-10">
          {GUIDES.map((g) => <Row key={g.slug} to={`/guides/${g.slug}`} title={g.title} line={g.line} />)}
        </ul>
      </section>

      <section className="mx-auto max-w-[1120px] px-5 pt-12 sm:px-8 sm:pt-20">
        <h2 className={h2}>Know the rules</h2>
        <ul className="mt-5 grid border-t border-border md:grid-cols-3 md:gap-x-10">
          <Row to="/guides/schedule-of-reductions-calculator-2026-27" title="How the reduction works" line="The rule, the steps, and examples" />
          <Row to="/guides/fsa-conference-december-2026" title="December 2026 conference" line="What ED clarified" />
          <Row to="/methodology" title="Our method and sources" line="How the calculators reach a number" />
        </ul>
        <p className="mt-10 max-w-[66ch]">
          Looking for a different federal student aid rule? <a href={`${HUB}/query-reg`} className={text}>Query Reg</a> searches
          the wider rules and links to the official text.
        </p>
      </section>
    </main>
  );
}
