import { createFileRoute } from "@tanstack/react-router";

const TITLE = "What ED Clarified at the December 2026 FSA Training Conference";
const DESCRIPTION =
  "Every clarification on reduced annual Direct Loan limits for less-than-full-time enrollment from the December 2026 FSA Training Conference, and whether each one is in written guidance yet.";
const PATH = "/guides/fsa-conference-december-2026";
const URL = "https://sor.myproduct.life" + PATH;
const rows = [
  [
    "The name",
    'ED now calls it the "reduction in annual loan limits for less-than-full-time enrollment," not the Schedule of Reductions.',
    "Said in session",
    "Uses both names",
  ],
  [
    "The Handbook",
    "The 2026-27 FSA Handbook Vol. 8 now covers the reduction in writing.",
    "In writing (Dec. 10, 2026)",
    "Policy snapshot Dec. 10",
  ],
  [
    "Terms below half time",
    "Credits in a term below half time count toward the yearly percentage. That term gets no disbursement, and its share is not moved to other terms by the proportional method.",
    "In writing (Vol. 8 Ch. 4)",
    "Shows the share as unavailable",
  ],
  [
    "Grad PLUS order",
    "The FAQ (questions 19 and 20) subtracts the reduced Unsub; the Handbook (Examples 1 and 2) subtracts the Unsub before reduction. ED said it would correct the Handbook.",
    "Conflict",
    "Shows both amounts",
  ],
  [
    "Requested amount",
    "A smaller request caps the award after the reduction, never before. The school must still run the calculation.",
    "In writing / said in session",
    "Applied after the reduction",
  ],
  [
    "Withdrawal and return",
    "After a fall withdrawal with R2T4 and a return for two remaining terms, use 24 full-time credits for the two terms, not 36. Withdrawal ends the original loan period; a return loan in that year is a single-term loan.",
    "Said in session",
    "Planned",
  ],
  [
    "Single-term loans",
    "A single-term loan cannot exceed 50% of the annual limit, even for a one-third summer term.",
    "In writing (Vol. 8 Ch. 4 Example 7)",
    "Supported",
  ],
  [
    "Mid-year transfer",
    "When a prior school disbursed more than half the year, March, June, and December guidance point to different methods for what the new school can award.",
    "Conflict",
    "Planned: show both amounts",
  ],
  [
    "Parent PLUS",
    "Parent PLUS is not reduced and is not capped at half in a single term.",
    "In writing (not reduced) / said in session (single term)",
    "Supported",
  ],
  [
    "Disbursement over 50%",
    "One proportional disbursement may exceed 50% of the loan.",
    "In writing (waiver)",
    "Supported",
  ],
  [
    "Rounding",
    "Examples: 87.5% rounds to 88%, 66.7% to 67%, $4,187.50 to $4,188.",
    "Consistent with written rule",
    "Supported",
  ],
  [
    "Modules",
    "With several disbursements in one payment period, the school may adjust at each change (ED does not recommend it) or wait for the next disbursement.",
    "Said in session",
    "Treats a semester's modules as one piece",
  ],
  [
    "Expected time to credential mid-year",
    "Separate loans, with a new single-term 50% cap that can be lower than the reduction result.",
    "Said in session",
    "Planned",
  ],
  [
    "Calendars",
    "Required for standard terms, SE9W nonstandard terms, BBAY 1 and 2, and modules outside nonterm programs. Not required for clock hours, nonterm credit hours, and BBAY 3 (including non-SE9W nonstandard terms).",
    "In writing (Vol. 8 Ch. 3, 4, 6)",
    'Returns "not required" or "review"',
  ],
  [
    "2027-28 COD reporting",
    "Three new fields: ReducedAnnualLimit (the percentage kept, for example 75), CreditHours, and FullTimeCreditHours. All three or none. COD stores them for auditors and does not do the math. Enrollment Intensity is rejected on 2027-28 Direct Loans. COD will reject a disbursement that sends ReducedAnnualLimit without both hours fields (Reject Edit 231).",
    "Said in session / ED post-session update",
    "Planned preview",
  ],
  [
    "A calculator from ED",
    "ED offered no calculator or software. Schools are recalculating by hand.",
    "Said in session",
    "This site, including bulk",
  ],
  [
    "More guidance",
    "Updated FAQs are waiting to be cleared; a vendor focus group is expected in mid-January 2027. ED began posting session recordings and slides on December 21, 2026.",
    "Said in session",
    "Tracked on What changed",
  ],
];

export const Route = createFileRoute("/guides/fsa-conference-december-2026")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: URL },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: ConferenceGuide,
});

function ConferenceGuide() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-10">
      <h1 className="text-3xl font-semibold">{TITLE}</h1>
      <p className="max-w-3xl">
        The Department of Education's December 2026 FSA Training Conference answered many open
        questions about reduced annual loan limits for less-than-full-time enrollment. Some answers
        are now in the 2026-27 FSA Handbook (published Dec. 10, 2026). Others were said in sessions
        and are not yet in writing; ED said updated FAQs are waiting to be cleared. This page lists
        each one, with its status.
      </p>
      <section>
        <h2 className="font-semibold">How to read the status:</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <strong>In writing:</strong> published in the FSA Handbook, an ED FAQ, or regulation.
          </li>
          <li>
            <strong>Said in session:</strong> stated by ED at the conference but not yet in written
            guidance. Strong, but confirm before you rely on it in an audit.
          </li>
          <li>
            <strong>Conflict:</strong> ED's own documents give different answers.
          </li>
        </ul>
      </section>
      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Conference clarifications"
      >
        <table className="w-full min-w-[42rem] text-left text-sm">
          <thead className="border-b bg-muted">
            <tr>
              {["Topic", "What ED said", "Status", "Calculator"].map((h) => (
                <th key={h} scope="col" className="p-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([topic, detail, status, calculator]) => (
              <tr key={topic} className="border-b align-top">
                <th scope="row" className="p-3 font-medium">
                  {topic}
                </th>
                <td className="p-3">{detail}</td>
                <td className="p-3">{status}</td>
                <td className="p-3">{calculator}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        This page is updated when ED publishes new guidance. Estimates on this site are decision
        support, not an official U.S. Department of Education calculator.
      </p>
    </main>
  );
}
