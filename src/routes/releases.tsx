import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/releases")({
  head: () => ({
    meta: [
      { title: "Project SOR Release History" },
      {
        name: "description",
        content: "Version history for the Project SOR engine, web calculator, API, and MCP.",
      },
      { property: "og:title", content: "Project SOR Release History" },
      { property: "og:description", content: "Version history for the Project SOR engine, web calculator, API, and MCP." },
      { property: "og:url", content: "https://sor.myproduct.life/releases" },
      { name: "twitter:title", content: "Project SOR Release History" },
      { name: "twitter:description", content: "Version history for the Project SOR engine, web calculator, API, and MCP." },
    ],
    links: [{ rel: "canonical", href: "https://sor.myproduct.life/releases" }],
  }),
  component: ReleasesPage,
});

const releases = [
  {
    version: "V60 (engine 1.6.0)",
    date: "2026-12-22",
    title: "Choose the FAQ or Handbook method for Grad PLUS",
    items: [
      "Added a Grad PLUS method switch to the staff calculator for graduate students with the loan limit exception. The API and MCP accept the same choice as gradPlusBasis (faq or handbook).",
      "FAQ stays the default, so existing results don't change.",
      "When the two amounts differ, both still show and the result still asks for school review. The chosen method sets the term payouts.",
    ],
  },
  {
    version: "Bulk calculator",
    date: "2026-12-19",
    title: "Calculate whole files in your browser",
    items: [
      "Added a free bulk calculator for CSV and Excel files up to 15,000 rows. Files are processed in your browser and never uploaded.",
      "Each result row has a plain-language explanation, the calendar decision, rule IDs, and amounts unavailable for terms below half time.",
      "Errors name the column to fix and never repeat the value in it.",
    ],
  },
  {
    version: "1.5.0 (Wave 1.1)",
    date: "2026-12-19",
    title: "Updated after the December 2026 FSA Training Conference",
    items: [
      "Terms below half time count toward the yearly percentage, are not paid, and their share is shown as unavailable instead of moving to other terms (FSA Handbook Vol. 8 Ch. 4).",
      "A requested amount caps the award after the reduction, never before. A $10,000 Grad PLUS request stays $10,000, not $6,700.",
      "When ED's FAQ and Handbook give different Grad PLUS amounts, both are shown and labeled.",
      "Nonterm, clock-hour, and BBAY 3 programs return 'not required' instead of dollars. Unclassified nonstandard and subscription calendars ask for review.",
      "Policy snapshot updated to the Dec. 10, 2026 FSA Handbook.",
    ],
  },
  {
    version: "V57 online update",
    date: "2026-10-26",
    title: "ChatGPT access and public scenario correction",
    items: [
      "Made the public ChatGPT plugin easier to find from the calculator, student estimate, and navigation.",
      "Corrected the program level in two published Grad PLUS examples without changing their calculated amounts or the calculation engine.",
    ],
  },
  {
    version: "V57",
    date: "2026-10-02",
    title: "Single-term payment period and eligibility review controls",
    items: [
      "Added a specific payment-period selector for a one-term loan without changing the academic-year term count.",
      "Separated supported term calendars from excluded nonterm and review-only program types.",
      "Corrected Parent PLUS aggregate-boundary treatment and required verified paid-term credits for recalculation.",
      "Aligned REST and MCP follow-up questions, calculation explanations, and source-backed release metadata.",
    ],
  },
  {
    version: "V56.2",
    date: "2026-08-03",
    title: "Contract safety correction",
    items: [
      "Corrected structured Parent PLUS basis normalization so only adverse-credit denial maps to the legacy denial flag.",
      "Conflicting proration or COA scope inputs are now non-authoritative and clearly surfaced for review.",
    ],
  },
  {
    version: "V56.1",
    date: "2026-08-03",
    title: "Structured V2 contract hardening",
    items: [
      "Added explicit V2 fields for Parent PLUS context, proration status, AY denominator review, requests, caps, remaining limits, and COA scope.",
      "Added structured policy decisions, eligibility stages, stable warning objects, input-presence reporting, and explicit external checks so unsupported inputs are never silently ignored.",
      "Aligned REST V2 and MCP normalization while preserving V1 compatibility and the existing V56 numeric engine behavior.",
    ],
  },
  {
    version: "V56",
    date: "2026-08-02",
    title: "Online parity, applicability guard, and student estimate",
    items: [
      "Aligned the web, REST API, and MCP metadata with the V56 engine release.",
      "Added a traditional proration guard so a valid traditional undergraduate proration path does not receive a second SOR reduction.",
      "Corrected single-term Grad PLUS sizing to use the scoped COA gap without halving it twice.",
      "Added structured stages, warnings, modeled and external checks, exact MCP follow-up questions, and the standard Fall and Spring student estimate.",
    ],
  },
  {
    version: "V55",
    date: "2026-07-23",
    title: "Child and module allocation",
    items: [
      "Added optional child-term allocation by child credits or equal across active credited children.",
      "Preserved parent SOR as the authority and kept paid child amounts locked.",
    ],
  },
  {
    version: "V42",
    date: "2026-05-01",
    title: "Net display and child-term foundation",
    items: [
      "Added gross-to-net display using configurable Direct Loan fee percentages.",
      "Added the first child-term ledger foundation and clearer paid-history handling.",
    ],
  },
  {
    version: "V41",
    date: "2026-04-01",
    title: "Loan-period scope and balance-forward engine",
    items: [
      "Added annual and single-term scope, COA and OFA controls, Grad PLUS preview, and balance-forward disbursement history.",
    ],
  },
];

function ReleasesPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/70">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="text-sm font-semibold">
            Project SOR
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Calculator
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
        <div>
          <p className="text-sm font-medium text-primary">Version history</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-normal">Project SOR releases</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
            A compact record of the tested engine, web, API, and MCP changes. The live release
            metadata is available from the public health endpoints.
          </p>
        </div>
        <div className="space-y-4">
          {releases.map((release) => (
            <article key={release.version} className="rounded-lg border border-border bg-card p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-lg font-semibold">{release.version}</span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" /> {release.date}
                </span>
              </div>
              <h2 className="mt-2 font-medium">{release.title}</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {release.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <a
            className="inline-flex items-center gap-2 text-primary hover:underline"
            href="https://sor.myproduct.life/api/public/v2/health"
            target="_blank"
            rel="noreferrer"
          >
            V2 health <ExternalLink className="h-4 w-4" />
          </a>
          <a
            className="inline-flex items-center gap-2 text-primary hover:underline"
            href="https://github.com/tirath5u/project-sor/releases"
            target="_blank"
            rel="noreferrer"
          >
            GitHub releases <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </main>
  );
}
