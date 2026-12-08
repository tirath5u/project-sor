/** Rule and calculator change log for /changes and /changes.xml. Newest first. */
export const LAST_CHECKED = "2026-12-08";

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
];
