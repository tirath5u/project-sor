/** Data for the Schedule of Reductions guide. Examples are computed by the engine at render time. */
import { calculateSOR } from "@/lib/sor";
import { PARITY_FIXTURES } from "@/lib/sor.fixtures";

export const GUIDE_PATH = "/guides/schedule-of-reductions-calculator-2026-27";
export const GUIDE_URL = `https://sor.myproduct.life${GUIDE_PATH}`;
export const GUIDE_LAST_REVIEWED = "2026-12-08";
export const GUIDE_EXAMPLE_IDS = ["fixture-v19-001", "fixture-v19-003"] as const;

export function guideExamples() {
  return GUIDE_EXAMPLE_IDS.map((id) => {
    const fixture = PARITY_FIXTURES.find((f) => f.id === id);
    if (!fixture) throw new Error(`Missing fixture ${id}`);
    const input = fixture.input;
    const r = calculateSOR(input);
    const terms = Object.values(input.terms)
      .filter((t) => t.enabled)
      .map((t) => ({ label: t.label, ftCredits: t.ftCredits, enrolledCredits: t.enrolledCredits }));
    return {
      id,
      description: fixture.description,
      input: {
        awardYear: input.awardYear,
        gradeLevel: input.gradeLevel,
        dependency: input.dependency,
        annualNeed: input.annualNeed,
        ayFtCredits: input.ayFtCredits,
        terms,
      },
      result: {
        enrolledSumAll: r.enrolledSumAll,
        ayFtUsed: r.ayFtUsed,
        enrollmentFractionRaw: r.enrollmentFractionRaw,
        sorPctRounded: r.sorPctRounded,
        subBaseline: r.subBaseline,
        unsubBaseline: r.unsubBaseline,
        reducedSub: r.reducedSub,
        reducedUnsub: r.reducedUnsub,
        sorApplicable: r.sorApplicable,
      },
    };
  });
}

/** Plain-text Q and A drawn from the student FAQ copy. Renders on the page and feeds FAQPage JSON-LD. */
export const GUIDE_FAQ: { q: string; a: string }[] = [
  {
    q: "Can a light fall be balanced by taking more credits in spring?",
    a: "Yes, in most standard academic years. The percentage is based on credits for the whole year, so a heavier spring can pull the percentage back up. The school still has to recalculate and may only be able to adjust the loan that has not been paid out yet.",
  },
  {
    q: "What happens if a student drops a class after the loan is paid?",
    a: "If credits drop, the school recalculates the reduced limit and may have to return money that was already paid out. That is a school-side recalculation, not something this estimator can tell you. Contact the aid office before dropping.",
  },
  {
    q: "Is there a minimum enrollment?",
    a: "Yes. A student must be enrolled at least half time in a term for any Direct Loan to be paid for that term. If half time at the school is 6 credits, a single 3-credit class is not enough, regardless of what percentage the calculator shows.",
  },
  {
    q: "Does this reduce a Parent PLUS loan?",
    a: "No. The Schedule of Reductions applies to Subsidized, Unsubsidized, and Grad PLUS. Parent PLUS is not reduced by this rule.",
  },
  {
    q: "Does the percentage get rounded?",
    a: "Yes, once, to a whole percent.",
  },
  {
    q: "Why might an aid offer show a different number?",
    a: "An aid offer also accounts for cost of attendance, grants and scholarships, satisfactory academic progress, lifetime limits, and loan fees. The calculator only shows the reduced yearly maximum before all of that. The school's number wins.",
  },
];
