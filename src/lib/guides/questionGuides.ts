/** Short guides that answer one search question each. Every calculated amount comes from the calculator. */
import {
  CALENDAR_NOTES,
  EXAMPLE_SOURCES,
  exampleFigures,
  findExample,
  usd,
  type WorkedExample,
} from "@/lib/examples/examples";
import { lookupLimits } from "@/lib/loanLimits";

export const QUESTION_GUIDES_REVIEWED = "2026-12-25";

export interface GuideTable {
  caption: string;
  head: string[];
  rows: string[][];
}
export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  steps?: string[];
  bullets?: string[];
  table?: GuideTable;
}
export interface QuestionGuide {
  slug: string;
  title: string;
  description: string;
  question: string;
  crumb: string;
  answer: string;
  sections: GuideSection[];
  examples: WorkedExample[];
  sources: { label: string; url: string }[];
  audience: "student" | "staff";
}

const example = (slug: string): WorkedExample => {
  const found = findExample(slug);
  if (!found) throw new Error(`Missing example ${slug}`);
  return found;
};
const figures = (slug: string) => exampleFigures(example(slug).input);

const DEFINITIONS = {
  label: "34 CFR 668.2 on eCFR (full-time and half-time student)",
  url: "https://www.ecfr.gov/current/title-34/subtitle-B/chapter-VI/part-668/subpart-A/section-668.2",
};

const FORMULA_ROWS: [string, string][] = [
  ["First-year dependent", "first-year-9-credits-each-term"],
  ["Graduate", "graduate-6-credits-each-term"],
  ["Professional", "professional-9-credits-each-term"],
  ["Graduate, spring below half time", "spring-loan-zero-below-half-time"],
];

const zero = figures("spring-loan-zero-below-half-time");
const gradLimit = lookupLimits("g8", "independent", false, false).unsub;

export const HALF_TIME_GUIDE: QuestionGuide = {
  slug: "what-is-half-time-enrollment",
  title: "What Is Half-Time Enrollment for Student Loans?",
  description:
    "How many credits is half time, who decides, and why a term below half time gets no federal Direct Loan payment, with examples for 2026-27.",
  question: "What is half-time enrollment?",
  crumb: "Half-time enrollment",
  answer:
    "Half time means at least half of the credits your school counts as full time. If full time is 12 credits a term, half time is 6. You need to be at least half time in a term to get a Direct Loan payment for it.",
  sections: [
    {
      heading: "How many credits is half time?",
      table: {
        caption: "Half of each full-time number",
        head: ["If full time is", "Half time is at least"],
        rows: [["12 credits", "6 credits"], ["9 credits", "4.5 credits"], ["6 credits", "3 credits"]],
      },
      paragraphs: [
        "Your school sets the full-time number for your program. For undergraduates in semesters, trimesters, or quarters, it must be at least 12 credits a term. There's no federal minimum for graduate students.",
        "Your school may set half time higher than these numbers. Ask for its number before you change your classes.",
      ],
    },
    {
      heading: "What happens below half time?",
      paragraphs: [
        "That term gets no Direct Loan payment. Its credits still count toward your percentage for the year. If your school splits the loan by credits, that term's share doesn't move to another term.",
        `For example, a graduate student takes ${zero.terms[0].credits} credits in fall and ${zero.terms[1].credits} in spring, and full time is ${zero.terms[0].fullTime}. Spring is below half time, so it pays ${usd(zero.terms[1].total)}.`,
      ],
    },
    {
      heading: "Does half time mean half the loan?",
      paragraphs: [
        "Not always. Your limit follows your credits for the whole year, not a half-time label. If you're half time in fall and full time in spring, your limit is higher than half.",
      ],
    },
  ],
  examples: ["spring-loan-zero-below-half-time", "one-class-in-spring", "senior-half-time", "half-time-fall-full-time-spring"].map(example),
  sources: [DEFINITIONS, EXAMPLE_SOURCES.faq, EXAMPLE_SOURCES.handbook],
  audience: "student",
};

export const PARENT_PLUS_GUIDE: QuestionGuide = {
  slug: "parent-plus-loan-limits-2026-27",
  title: "Parent PLUS Loan Limits 2026-27: What Parents Can Borrow",
  description:
    "Parent PLUS limits from July 1, 2026: $20,000 a year and $65,000 in total for each student, who keeps the earlier limit, and what fewer credits do.",
  question: "How much can parents borrow with Parent PLUS?",
  crumb: "Parent PLUS limits",
  answer:
    "From July 1, 2026, parents can borrow up to $20,000 a year for each dependent student, and $65,000 in total for that student. It can never be more than the cost of attendance minus other aid.",
  sections: [
    {
      heading: "How the limits work",
      bullets: [
        "The limits are for each student, not each parent. If two parents borrow for the same student, their loans count together.",
        "Paying a loan back doesn't free up room. Amounts that were repaid, forgiven, or discharged still count toward the $65,000.",
        "Money returned to the Department of Education by the school or the borrower doesn't count toward the $65,000.",
      ],
    },
    {
      heading: "Who keeps the earlier limit?",
      paragraphs: [
        "Some families qualify for the loan limit exception. For them, the earlier limit still applies: the cost of attendance minus other aid.",
        "The student must have been enrolled in the program on June 30, 2026. A Direct Loan must also have been made for that program before July 1, 2026, either to the parent for that student or to the student.",
        "The exception lasts 3 academic years or what remained of the program on July 1, 2026, whichever is less. It ends early if the student withdraws. The school must confirm it.",
      ],
    },
    {
      heading: "Do fewer credits lower a Parent PLUS Loan?",
      paragraphs: [
        "No. The reduction for taking fewer credits than full time doesn't apply to Parent PLUS on any school calendar. It does apply to the student's own Direct Loans.",
        "The student must still be enrolled at least half time. Fewer credits can also lower the cost of attendance, and that can lower what a parent can borrow.",
      ],
    },
    {
      heading: "What if a parent is denied?",
      paragraphs: [
        "If a parent is denied because of credit, the student may qualify for more in Direct Unsubsidized Loans. A parent who doesn't want to borrow, or who has reached the Parent PLUS limit, doesn't count as a denial. Ask the school to work out the amount.",
      ],
    },
  ],
  examples: [],
  sources: [EXAMPLE_SOURCES.regulation, EXAMPLE_SOURCES.faq, EXAMPLE_SOURCES.handbook],
  audience: "student",
};

export const FORMULA_GUIDE: QuestionGuide = {
  slug: "sor-calculation-formula",
  title: "SOR Calculation Formula 2026-27, With Worked Examples",
  description:
    "The Schedule of Reductions (SOR) calculation for 2026-27 in steps: the percentage, rounding, term split, single-term loans, and Grad PLUS, with worked examples.",
  question: "How do you calculate the Schedule of Reductions (SOR)?",
  crumb: "SOR calculation formula",
  answer:
    "Divide the student's credits for the academic year by full-time credits for the year. Round to the nearest whole percent. Multiply that by the annual loan limit.",
  sections: [
    {
      heading: "The steps",
      steps: [
        "Find the annual limit for the student's level, dependency, and loan limit exception status.",
        "Apply cost of attendance minus other aid, and financial need for Subsidized Loans.",
        "Add the credits for every term in the academic year. Include terms below half time.",
        "Divide by the full-time credits for those same terms. Round once, to the nearest whole percent.",
        "Multiply the limit from step 2 by that percent. Round to the nearest dollar.",
        "Split the result across the terms, in proportion to credits or equally among the terms at half time or more. A term below half time is paid $0.",
      ],
    },
    {
      heading: "Worked examples",
      table: {
        caption: "Every row is calculated by the staff calculator",
        head: ["Student", "Credits", "Percent", "Annual limit", "Reduced limit"],
        rows: FORMULA_ROWS.map(([label, slug]) => {
          const f = figures(slug);
          return [label, `${f.credits} of ${f.fullTimeCredits}`, f.share, usd(f.fullLimit), usd(f.limit)];
        }),
      },
      paragraphs: [
        `In the last row, spring is below half time and the school splits by credits. The student can receive ${usd(zero.limit - zero.unavailable)} of the ${usd(zero.limit)}, because the spring share isn't moved to fall.`,
      ],
    },
    {
      heading: "Loans for one term",
      paragraphs: [
        `Cap the loan at 50% of the annual limit first. Then divide the credits for that term by full-time credits for the term. For a graduate student, the starting point is ${usd(gradLimit / 2)}, which is half of ${usd(gradLimit)}.`,
        "When an undergraduate's program or final period is shorter than an academic year, use standard proration instead. Don't apply both.",
      ],
    },
    {
      heading: "Grad PLUS",
      paragraphs: [
        "Grad PLUS is reduced too, for students who still qualify for it. The July 2026 FAQ subtracts the reduced Unsubsidized Loan from the cost of attendance. The Handbook examples subtract the full Unsubsidized Loan. ED said at its December 2026 conference that it would correct the Handbook. The staff calculator uses the FAQ method and shows both amounts.",
        "Parent PLUS isn't reduced.",
      ],
    },
    { heading: "Which calendars does it apply to?", bullets: CALENDAR_NOTES },
  ],
  examples: FORMULA_ROWS.map(([, slug]) => example(slug)),
  sources: [EXAMPLE_SOURCES.regulation, EXAMPLE_SOURCES.faq, EXAMPLE_SOURCES.handbook],
  audience: "staff",
};

export const QUESTION_GUIDES = [HALF_TIME_GUIDE, PARENT_PLUS_GUIDE, FORMULA_GUIDE];
export const guideUrl = (g: QuestionGuide) => `https://sor.myproduct.life/guides/${g.slug}`;
