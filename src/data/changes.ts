/** Rule and calculator change log for /changes and /changes.xml. Newest first. */
export const LAST_CHECKED = "2026-12-23";

export type ChangeEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  summary: string; // max 3 sentences
  affectsCalculator: "yes" | "no" | "under review";
  status: "live" | "planned" | "under review" | "no change needed";
  sources: { label: string; url: string; asOf: string }[];
  guidePath?: string;
};

export const CHANGES: ChangeEntry[] = [
  {
    id: "grade-level-guide",
    date: "2026-12-25",
    title: "Clearer student level codes, and an API warning when a typed limit isn't used",
    summary:
      "The API guide now says what each student level code means and which yearly limit it sets. Version 2 of the API warns when you send a limit that the calculator didn't use. We also corrected the names of codes 6, 7, 9, and 10 in the staff calculator; no amounts changed.",
    affectsCalculator: "no",
    status: "live",
    sources: [
      { label: "FSA Handbook, Vol. 8 Ch. 4", url: "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch4-annual-aggregate-and-lifetime-loan-limits", asOf: "2026-12-10" },
    ],
  },
  {
    id: "grad-plus-method",
    date: "2026-12-22",
    title: "Choose the FAQ or Handbook method for a reduced Grad PLUS loan",
    summary:
      "ED's July 2026 FAQ and the 2026-27 FSA Handbook give different Grad PLUS amounts when a student is enrolled less than full time. The staff calculator, API, and MCP now let you choose which method sets the term payouts. FAQ stays the default, and both amounts still show.",
    affectsCalculator: "yes",
    status: "live",
    sources: [
      { label: "FSA Handbook, Vol. 8 Ch. 4", url: "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch4-annual-aggregate-and-lifetime-loan-limits", asOf: "2026-12-10" },
      { label: "ED FAQ, questions 19 and 20", url: "https://fsapartners.ed.gov/sites/default/files/2026-08/FAQReducingAnnualLoanLimitsLessthanFullTimeEnrollment.pdf", asOf: "2026-12-22" },
    ],
  },
  {
    id: "wave-1-1-calendar",
    date: "2026-12-18",
    title: "API and plugin change: some calendars now return a decision instead of dollars",
    summary:
      "Unclassified nonstandard terms need clarification, and confirmed nonstandard terms outside SE9W on BBAY 3, nonterm credit-hour and clock-hour programs return not_required. Subscription programs require school review. Check the response status before reading amounts: missing dollars do not mean zero eligibility.",
    affectsCalculator: "yes",
    status: "live",
    sources: [{label:"FSA Handbook, Vol. 8 Ch. 4",url:"https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch4-annual-aggregate-and-lifetime-loan-limits",asOf:"2026-12-10"}],
  },
  {
    id: "site-2026-12-08-search",
    date: "2026-12-08",
    title: "Search and sharing metadata updated across the site",
    summary:
      "Updated page titles and descriptions, added structured data, set page-specific sitemap dates, resized the social share image, and marked 404 pages as noindex. These changes affect how pages appear in search and when shared. They do not touch the calculation engine.",
    affectsCalculator: "no",
    status: "live",
    sources: [{ label: "Project commit history (GitHub)", url: "https://github.com/tirath5u/project-sor/commits/main", asOf: "2026-12-08" }],
  },
  {
    id: "site-2026-12-08-guides",
    date: "2026-12-08",
    title: "Added three public guides, this change log, Aid Rule Watch, and a share-with-your-office control",
    summary:
      "Published guides on the Schedule of Reductions calculator, 2026-27 federal student loan limits, and the less than full-time reduction. Added this change log with its RSS feed, the Aid Rule Watch page with its own feed, and a control to share the calculator with an office. No math change: the calculator results are the same as before.",
    affectsCalculator: "no",
    status: "live",
    sources: [{ label: "Project commit history (GitHub)", url: "https://github.com/tirath5u/project-sor/commits/main", asOf: "2026-12-08" }],
    guidePath: "/guides/schedule-of-reductions-calculator-2026-27",
  },
  {
    id: "v57-online-update",
    date: "2026-10-26",
    title: "V57 online update: ChatGPT access and public scenario correction",
    summary:
      "Made the public ChatGPT plugin easier to find from the calculator, student estimate, and navigation. Corrected the program level in two published Grad PLUS examples without changing their calculated amounts or the calculation engine.",
    affectsCalculator: "no",
    status: "live",
    sources: [{ label: "Release history: V57 online update", url: "/releases", asOf: "2026-10-26" }],
  },
  {
    id: "v57",
    date: "2026-10-02",
    title: "V57: Single-term payment period and eligibility review controls",
    summary:
      "Added a specific payment-period selector for a one-term loan without changing the academic-year term count, and separated supported term calendars from excluded nonterm and review-only program types. Corrected Parent PLUS aggregate-boundary treatment and required verified paid-term credits for recalculation. Aligned REST and MCP follow-up questions, calculation explanations, and source-backed release metadata.",
    affectsCalculator: "yes",
    status: "live",
    sources: [{ label: "Release history: V57", url: "/releases", asOf: "2026-10-02" }],
  },
  {
    id: "v56-2",
    date: "2026-08-03",
    title: "V56.2: Contract safety correction",
    summary:
      "Corrected structured Parent PLUS basis normalization so only adverse-credit denial maps to the legacy denial flag. Conflicting proration or COA scope inputs are now non-authoritative and clearly surfaced for review.",
    affectsCalculator: "no",
    status: "live",
    sources: [{ label: "Release history: V56.2", url: "/releases", asOf: "2026-08-03" }],
  },
  {
    id: "v56-1",
    date: "2026-08-03",
    title: "V56.1: Structured V2 contract hardening",
    summary:
      "Added explicit V2 fields for Parent PLUS context, proration status, AY denominator review, requests, caps, remaining limits, and COA scope, plus structured policy decisions, warnings, and explicit external checks. Aligned REST V2 and MCP normalization while preserving V1 compatibility and the existing V56 numeric engine behavior. No math change.",
    affectsCalculator: "no",
    status: "live",
    sources: [{ label: "Release history: V56.1", url: "/releases", asOf: "2026-08-03" }],
  },
  {
    id: "v56",
    date: "2026-08-02",
    title: "V56: Online parity, applicability guard, and student estimate",
    summary:
      "Aligned the web, REST API, and MCP metadata with the V56 engine release and added a traditional proration guard so a valid traditional undergraduate proration path does not receive a second SOR reduction. Corrected single-term Grad PLUS sizing to use the scoped COA gap without halving it twice. Added structured stages, warnings, exact MCP follow-up questions, and the standard Fall and Spring student estimate.",
    affectsCalculator: "yes",
    status: "live",
    sources: [{ label: "Release history: V56", url: "/releases", asOf: "2026-08-02" }],
  },
  {
    id: "v55",
    date: "2026-07-23",
    title: "V55: Child and module allocation",
    summary:
      "Added optional child-term allocation by child credits or equal across active credited children. Parent SOR stays the authority and paid child amounts stay locked.",
    affectsCalculator: "yes",
    status: "live",
    sources: [{ label: "Release history: V55", url: "/releases", asOf: "2026-07-23" }],
  },
  {
    id: "gen-26-02",
    date: "2026-06-26",
    title:
      "Dear Colleague Letter GEN-26-02: schools may set lower, program-level annual loan limits (effective July 1, 2026)",
    summary:
      "FSA's letter says that, effective July 1, 2026, under 34 CFR 685.203(m)(2), schools may set lower, program-specific annual loan limits, applied consistently to all students in the program. We have not yet confirmed what this means for the calculator.",
    affectsCalculator: "under review",
    status: "under review",
    sources: [
      {
        label: "FSA Partner Connect: GEN-26-02",
        url: "https://fsapartners.ed.gov/knowledge-center/library/dear-colleague-letters/2026-06-26/implementing-new-institutional-authority-set-program-level-federal-student-loan-limits",
        asOf: "2026-06-26",
      },
      {
        label: "34 CFR 685.203 (eCFR)",
        url: "https://www.ecfr.gov/current/title-34/part-685/section-685.203",
        asOf: "2026-11-16",
      },
    ],
  },
  {
    id: "final-rule-91-fr-23768",
    date: "2026-05-01",
    title: "Final rule (91 FR 23768): less than full-time reduction of annual Direct Loan limits, effective July 1, 2026",
    summary:
      "The Department published its final student loan regulations on May 1, 2026, effective July 1, 2026. They add the less than full-time reduction of annual Direct Loan limits at 34 CFR 685.203(m)(1), which is the reduction this calculator computes. The same text bars new Direct PLUS Loans for graduate and professional students from July 1, 2026 (34 CFR 685.200(b)(2)) and sets a $20,000 annual Parent PLUS limit per dependent student (34 CFR 685.203(f)(2)), each with an exception for students enrolled as of June 30, 2026.",
    affectsCalculator: "yes",
    status: "live",
    sources: [
      {
        label: "Federal Register: Reimagining and Improving Student Education final regulations (91 FR 23768)",
        url: "https://www.federalregister.gov/documents/2026/05/01/2026-08556/reimagining-and-improving-student-education-federal-student-loan-program-final-regulations",
        asOf: "2026-05-01",
      },
      {
        label: "34 CFR 685.203 (eCFR)",
        url: "https://www.ecfr.gov/current/title-34/part-685/section-685.203",
        asOf: "2026-12-09",
      },
      {
        label: "34 CFR 685.200 (eCFR)",
        url: "https://www.ecfr.gov/current/title-34/part-685/section-685.200",
        asOf: "2026-12-09",
      },
    ],
    guidePath: "/guides/less-than-full-time-student-loan-reduction",
  },
  {
    id: "v42",
    date: "2026-05-01",
    title: "V42: Net display and child-term foundation",
    summary:
      "Added gross-to-net display using configurable Direct Loan fee percentages. Added the first child-term ledger foundation and clearer paid-history handling.",
    affectsCalculator: "yes",
    status: "live",
    sources: [{ label: "Release history: V42", url: "/releases", asOf: "2026-05-01" }],
  },
  {
    id: "v41",
    date: "2026-04-01",
    title: "V41: Loan-period scope and balance-forward engine",
    summary:
      "Added annual and single-term scope, COA and OFA controls, a Grad PLUS preview, and balance-forward disbursement history.",
    affectsCalculator: "yes",
    status: "live",
    sources: [{ label: "Release history: V41", url: "/releases", asOf: "2026-04-01" }],
  },
];
