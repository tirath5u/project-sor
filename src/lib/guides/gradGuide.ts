/** Data for the graduate and professional guide. Every reduced amount is computed by the calculator. */
import { EXAMPLE_SOURCES, WORKED_EXAMPLES, exampleFigures, pct, type ExampleFigures, type ExampleVideo } from "@/lib/examples/examples";
import { lookupLimits, type GradeLevel } from "@/lib/loanLimits";
import { defaultInputs, type SORInputs } from "@/lib/sor";

export const GRAD_GUIDE_PATH = "/guides/graduate-student-loans-2026-27";
export const GRAD_GUIDE_URL = `https://sor.myproduct.life${GRAD_GUIDE_PATH}`;
export const GRAD_LAST_REVIEWED = "2026-12-25";
export const GRAD_TITLE = "Graduate Student Loan Limits 2026-27, With Examples";
export const GRAD_DESCRIPTION =
  "How much graduate and professional students can borrow in 2026-27, what taking fewer credits does to the limit, and who can still get Grad PLUS.";

const limit = (grade: GradeLevel, exception: boolean) => lookupLimits(grade, "independent", false, exception).unsub;
export const GRAD_LIMITS = {
  graduate: limit("g8", false),
  professional: limit("g10", false),
  exception: limit("g10", true),
};

/** Same credits in two terms, a cost of attendance high enough not to matter, split equally. */
function twoTerms(grade: GradeLevel, fullTime: number, credits: number): SORInputs {
  const input = defaultInputs();
  Object.assign(input, {
    gradeLevel: grade,
    dependency: "independent",
    programLevel: "graduate",
    distributionModel: "equal",
    numStandardTerms: 2,
    ayFtCredits: fullTime * 2,
    annualNeed: 0,
    coa: 100000,
    otherAid: 0,
  });
  for (const key of ["term1", "term2"] as const) {
    Object.assign(input.terms[key], { enabled: true, ftCredits: fullTime, enrolledCredits: credits });
  }
  return input;
}

export interface CreditRow {
  credits: number;
  share: string;
  limit: number;
}

function rows(grade: GradeLevel, fullTime: number, loads: number[]): CreditRow[] {
  return loads.map((credits) => {
    const f: ExampleFigures = exampleFigures(twoTerms(grade, fullTime, credits));
    return { credits, share: pct(credits / fullTime), limit: f.limit };
  });
}

export const GRAD_TABLES = [
  { id: "graduate", heading: "Graduate, when 9 credits is full time", fullTime: 9, rows: rows("g8", 9, [9, 8, 7, 6, 5]) },
  { id: "professional", heading: "Professional, when 12 credits is full time", fullTime: 12, rows: rows("g10", 12, [12, 10, 9, 8, 6]) },
];

export const GRAD_EXAMPLES = WORKED_EXAMPLES.filter((e) => e.audience === "Graduate");

export const GRAD_PLUS = [
  "Grad PLUS is available only if you qualify for the loan limit exception. You must have been enrolled in the program on June 30, 2026, with a Direct Loan made for that program before July 1, 2026.",
  "If you qualify, Grad PLUS can go up to your cost of attendance minus other aid, including your Unsubsidized Loan. Taking fewer credits than full time reduces it too.",
  "The exception lasts 3 academic years or what remained of your program on July 1, 2026, whichever is less. Your school must confirm that you qualify.",
];

export const GRAD_SOURCES = [
  EXAMPLE_SOURCES.handbook,
  EXAMPLE_SOURCES.faq,
  EXAMPLE_SOURCES.regulation,
  {
    label: "34 CFR 685.200 on eCFR (Grad PLUS and the exception)",
    url: "https://www.ecfr.gov/current/title-34/subtitle-B/chapter-VI/part-685/subpart-B/section-685.200",
  },
  {
    label: "Department of Education interim list of professional degrees (updated October 30, 2026)",
    url: "https://fsapartners.ed.gov/knowledge-center/library/electronic-announcements/2026-06-29/update-list-professional-degree-programs-due-court-order-updated-oct-30-2026",
  },
];

/** Ask Ed videos for this guide, shown from their YouTube release time (read from the channel Dec. 26, 2026). */
export const GRAD_VIDEOS: (ExampleVideo & { title: string; description: string })[] = [
  {
    youtubeId: "FQix2yVYsDw",
    uploadDate: "2026-12-30",
    publicAt: "2026-12-30T17:00:00Z",
    title: "Law school loans: why does my friend get Grad PLUS and I don't?",
    description: "Why two law students can take the same classes and get different federal student loans in 2026-27.",
  },
  {
    youtubeId: "hNrcROzBxpQ",
    uploadDate: "2027-01-15",
    publicAt: "2027-01-15T17:00:00Z",
    title: "Loans for grad school without Grad PLUS: an MBA student",
    description: "How much a new MBA student can borrow in 2026-27 now that Grad PLUS loans are gone for new students.",
  },
];
