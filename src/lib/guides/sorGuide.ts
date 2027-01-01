/** Data for the Schedule of Reductions guide. Examples are computed by the engine at render time. */
import { activeKeys, calculateSOR } from "@/lib/sor";
import { PARITY_FIXTURES } from "@/lib/sor.fixtures";
import { GRADE_LABELS, type GradeLevel } from "@/lib/loanLimits";

const SHORT_GRADE: Partial<Record<GradeLevel, string>> = {
  g0: "first-year undergraduate",
  g1: "first-year undergraduate",
  g2: "second-year undergraduate",
  g3: "third-year undergraduate",
  g4: "fourth-year undergraduate",
  g5: "fifth-year undergraduate",
};
const COUNT_WORD = ["no", "one", "two", "three", "four", "five", "six"];

/** Neutral label built only from inputs, e.g. "Dependent first-year undergraduate, two terms". */
export function exampleLabel(dependency: string, grade: GradeLevel, termCount: number): string {
  const g = SHORT_GRADE[grade] ?? GRADE_LABELS[grade];
  const d = dependency.charAt(0).toUpperCase() + dependency.slice(1);
  const n = COUNT_WORD[termCount] ?? String(termCount);
  return `${d} ${g}, ${n} term${termCount === 1 ? "" : "s"}`;
}

export const GUIDE_PATH = "/guides/schedule-of-reductions-calculator-2026-27";
export const GUIDE_URL = `https://sor.myproduct.life${GUIDE_PATH}`;
export const GUIDE_LAST_REVIEWED = "2027-01-01";
export const GUIDE_EXAMPLE_IDS = ["fixture-v19-001", "fixture-v19-003"] as const;

export function guideExamples() {
  return GUIDE_EXAMPLE_IDS.map((id) => {
    const fixture = PARITY_FIXTURES.find((f) => f.id === id);
    if (!fixture) throw new Error(`Missing fixture ${id}`);
    const input = fixture.input;
    const r = calculateSOR(input);
    // Same term set the engine counts (standard terms up to numStandardTerms plus included modules).
    const terms = activeKeys(input)
      .map((k) => input.terms[k])
      .map((t) => ({ label: t.label, ftCredits: t.ftCredits, enrolledCredits: t.enrolledCredits }));
    return {
      id,
      label: exampleLabel(input.dependency, input.gradeLevel, terms.length),
      input: {
        awardYear: input.awardYear,
        gradeLevel: input.gradeLevel,
        gradeLabel: GRADE_LABELS[input.gradeLevel],
        dependency: input.dependency,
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

/** Plain-text Q and A drawn from the student FAQ copy and questions people ask on Google. Renders on the page and feeds FAQPage JSON-LD. */
export const GUIDE_FAQ: { q: string; a: string }[] = [
  {
    q: "What is an SOR in financial aid?",
    a: "SOR stands for Schedule of Reductions. It lowers your yearly federal Direct Loan limit when you take fewer than full-time credits. It is now called the Reduced Annual Loan Limit, and it started with the 2026-27 award year.",
  },
  {
    q: "Can a light fall be balanced by taking more credits in spring?",
    a: "Often yes, because the percentage is based on credits for the whole year. A heavier spring can pull the percentage back up. The school still has to recalculate and may only be able to adjust the loan that has not been paid out yet.",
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
