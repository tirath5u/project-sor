/**
 * One menu for myproduct.life and sor.myproduct.life. Keep this file identical in both repositories.
 * Addresses are full so the same list works on either site. Order is most used first.
 */
export const HUB = "https://myproduct.life";
export const SOR = "https://sor.myproduct.life";

export type NavItem = { href: string; label: string; blurb: string };
export type NavSection = { heading?: string; items: NavItem[] };
export type NavEntry = { label: string; href: string } | { label: string; sections: NavSection[] };

export const NAV: NavEntry[] = [
  { label: "Ask Ed", href: `${SOR}/ask` },
  { label: "Query Reg", href: `${HUB}/query-reg` },
  {
    label: "Calculators",
    sections: [
      {
        heading: "For students and families",
        items: [
          { href: `${SOR}/student`, label: "Student estimate", blurb: "Your loan limit when you take fewer credits" },
          { href: `${SOR}/examples`, label: "Worked examples", blurb: "Find a question like yours, with the math" },
          { href: `${SOR}/student/advanced`, label: "Estimate with school numbers", blurb: "Add costs, other aid, and past payments" },
          { href: `${SOR}/student/loan-limit-exception`, label: "Exception check", blurb: "What your school needs to confirm" },
          { href: `${SOR}/lifecycle`, label: "Borrowing tracker", blurb: "Undergraduate loans, year by year" },
        ],
      },
      {
        heading: "For financial aid offices",
        items: [
          { href: `${SOR}/calculator`, label: "Staff calculator", blurb: "One student, term by term, with every step" },
          { href: `${SOR}/bulk`, label: "Bulk calculator", blurb: "A whole list from a CSV or Excel file" },
          { href: `${SOR}/compare`, label: "Compare two scenarios", blurb: "See what changes between two cases" },
          { href: `${SOR}/`, label: "All calculators", blurb: "Not sure which one? Start here" },
        ],
      },
    ],
  },
  {
    label: "Rules and guides",
    sections: [
      {
        heading: "For students and families",
        items: [
          { href: `${HUB}/rules`, label: "Aid questions", blurb: "Payment dates, refunds, and more" },
          { href: `${HUB}/rules/pell-grant`, label: "Pell Grant", blurb: "Who gets it and when you pay it back" },
          { href: `${SOR}/guides/failed-class-student-loan`, label: "Failed a class", blurb: "What an F does to your aid" },
          { href: `${SOR}/guides/financial-aid-suspension-sap-appeal`, label: "SAP appeal", blurb: "What to say, with a sample letter" },
          { href: `${SOR}/guides/what-is-half-time-enrollment`, label: "Half-time enrollment", blurb: "How many credits it takes" },
          { href: `${SOR}/guides/federal-student-loan-limits-2026-27`, label: "2026-27 loan limits", blurb: "What changed on July 1, 2026" },
        ],
      },
      {
        heading: "For financial aid offices",
        items: [
          { href: `${SOR}/updates`, label: "Aid Rule Watch", blurb: "New federal aid notices in plain English" },
          { href: `${SOR}/guides/fsa-conference-december-2026`, label: "December 2026 conference", blurb: "What ED clarified about reduced loan limits" },
          { href: `${SOR}/guides/schedule-of-reductions-calculator-2026-27`, label: "How the reduction works", blurb: "The rule, the steps, and examples" },
          { href: `${SOR}/methodology`, label: "Our method and sources", blurb: "How the calculators reach a number" },
          { href: `${SOR}/changes`, label: "What changed", blurb: "Rule changes and what we updated" },
        ],
      },
    ],
  },
  {
    label: "AI and developers",
    sections: [
      {
        items: [
          { href: `${SOR}/mcp-guide`, label: "Loan limits in ChatGPT", blurb: "Ask about a scenario in a chat" },
          { href: `${HUB}/mcp`, label: "Connect your own AI app", blurb: "Get cited answers inside the AI you use" },
          { href: `${SOR}/api-docs`, label: "Public API", blurb: "Use the calculator in your own software" },
          { href: "https://github.com/tirath5u/project-sor", label: "Source code", blurb: "Read it, test it, or report a problem" },
        ],
      },
    ],
  },
  { label: "About", href: `${SOR}/about` },
];

export const FOOTER: { heading: string; links: { href: string; label: string }[] }[] = [
  {
    heading: "Ask",
    links: [
      { href: `${SOR}/ask`, label: "Ask Ed" },
      { href: `${HUB}/query-reg`, label: "Query Reg" },
      { href: `${SOR}/mcp-guide`, label: "Ask in ChatGPT" },
    ],
  },
  {
    heading: "Calculators",
    links: [
      { href: `${SOR}/student`, label: "Student estimate" },
      { href: `${SOR}/calculator`, label: "Staff calculator" },
      { href: `${SOR}/bulk`, label: "Bulk calculator" },
      { href: `${SOR}/examples`, label: "Worked examples" },
      { href: `${SOR}/`, label: "All calculators" },
    ],
  },
  {
    heading: "Rules and guides",
    links: [
      { href: `${HUB}/rules`, label: "Aid questions" },
      { href: `${SOR}/updates`, label: "Aid Rule Watch" },
      { href: `${SOR}/guides/fsa-conference-december-2026`, label: "December 2026 conference" },
      { href: `${SOR}/guides/schedule-of-reductions-calculator-2026-27`, label: "How the reduction works" },
      { href: `${SOR}/guides/less-than-full-time-student-loan-reduction`, label: "Less than full-time guide" },
      { href: `${SOR}/guides/federal-student-loan-limits-2026-27`, label: "2026-27 loan limits" },
      { href: `${SOR}/methodology`, label: "Our method and sources" },
    ],
  },
  {
    heading: "About",
    links: [
      { href: `${SOR}/about`, label: "Who makes this" },
      { href: `${SOR}/work`, label: "Case studies" },
      { href: `${SOR}/releases`, label: "Releases" },
      { href: `${SOR}/support`, label: "Support" },
      { href: "https://github.com/tirath5u/project-sor/issues/new?template=scenario-challenge.yml", label: "Report a problem" },
      { href: "https://github.com/tirath5u", label: "GitHub" },
      { href: "https://www.linkedin.com/in/tirath-c-7228b814/", label: "LinkedIn" },
    ],
  },
];
