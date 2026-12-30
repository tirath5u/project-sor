/**
 * Worked examples: one real student question per page.
 * Every dollar and percent is computed by the engine when the page renders.
 * Copy receives the computed figures, so no amount is ever typed by hand here.
 */
import {
  activeKeys,
  calculateSOR,
  defaultInputs,
  type DistributionModel,
  type SORInputs,
  type SORResults,
} from "@/lib/sor";
import { isGradOrProf, lookupLimits, type GradeLevel } from "@/lib/loanLimits";

export const EXAMPLES_PATH = "/examples";
export const EXAMPLES_URL = `https://sor.myproduct.life${EXAMPLES_PATH}`;
export const EXAMPLES_LAST_REVIEWED = "2026-12-22";

export const EXAMPLE_SOURCES = {
  handbook: {
    label: "2026-27 FSA Handbook, Volume 8, Chapter 4",
    url: "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch4-annual-aggregate-and-lifetime-loan-limits",
  },
  faq: {
    label:
      "Department of Education FAQ: reducing annual loan limits for less than full-time enrollment (July 2026)",
    url: "https://fsapartners.ed.gov/sites/default/files/2026-08/FAQReducingAnnualLoanLimitsLessthanFullTimeEnrollment.pdf",
  },
  regulation: {
    label: "34 CFR 685.203 on eCFR",
    url: "https://www.ecfr.gov/current/title-34/subtitle-B/chapter-VI/part-685/subpart-B/section-685.203",
  },
} as const;

export const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`;

export interface ExampleTerm {
  label: string;
  credits: number;
  fullTime: number;
  belowHalfTime: boolean;
  sub: number;
  unsub: number;
  total: number;
}

export interface ExampleFigures {
  credits: number;
  fullTimeCredits: number;
  rawShare: string;
  share: string;
  fullLimit: number;
  limit: number;
  sub: number;
  unsub: number;
  unavailable: number;
  terms: ExampleTerm[];
  gradPlus: number;
  gradPlusHandbook?: number;
}

/**
 * A video for a worked example. Nothing loads from YouTube until the visitor presses play.
 * publicAt is the scheduled YouTube release time (UTC, from the channel's own schedule):
 * the page shows the video only from then on, so a scheduled video can be added ahead of time.
 * Add a video only once its YouTube ID is final: a replaced ID stays private and the player breaks.
 */
export interface ExampleVideo {
  youtubeId: string;
  uploadDate: string;
  publicAt?: string;
}

/** The example's video if it is public at `now`, otherwise undefined. */
export const visibleVideo = (e: { video?: ExampleVideo }, now: number = Date.now()): ExampleVideo | undefined =>
  e.video && (!e.video.publicAt || Date.parse(e.video.publicAt) <= now) ? e.video : undefined;

const scheduled = (youtubeId: string, publicAt: string): ExampleVideo => ({
  youtubeId,
  uploadDate: publicAt.slice(0, 10),
  publicAt,
});

export interface WorkedExample {
  slug: string;
  /** Short search title, 60 characters or fewer. The page H1 stays the student question. */
  seoTitle?: string;
  audience: "Undergraduate" | "Graduate";
  question: string;
  /** Who the example student is. Facts only. */
  student: string;
  input: SORInputs;
  /** The same student before a credit change, when the page compares two points in time. */
  before?: SORInputs;
  answer: (f: ExampleFigures, before?: ExampleFigures) => string;
  why: (f: ExampleFigures, before?: ExampleFigures) => string[];
  ask: string[];
  /** False when only the year's limit is shown. */
  showTerms?: boolean;
  /** Set when this page was reviewed after EXAMPLES_LAST_REVIEWED. */
  reviewed?: string;
  video?: ExampleVideo;
}

interface CaseOptions {
  grade: GradeLevel;
  credits: number[];
  fullTime?: number;
  dependency?: "dependent" | "independent";
  split?: DistributionModel;
  patch?: Partial<SORInputs>;
}

const TERM_KEYS = ["term1", "term2", "term3"] as const;

function studentCase({
  grade,
  credits,
  fullTime = 12,
  dependency = "dependent",
  split = "equal",
  patch,
}: CaseOptions): SORInputs {
  const input = defaultInputs();
  Object.assign(input, {
    gradeLevel: grade,
    dependency,
    programLevel: isGradOrProf(grade) ? "graduate" : "undergraduate",
    distributionModel: split,
    numStandardTerms: credits.length,
    ayFtCredits: fullTime * credits.length,
    annualNeed: 30000,
    coa: 40000,
    otherAid: 0,
    ...patch,
  });
  TERM_KEYS.forEach((key, i) => {
    const on = i < credits.length;
    Object.assign(input.terms[key], {
      enabled: on,
      ftCredits: on ? fullTime : 0,
      enrolledCredits: on ? credits[i] : 0,
    });
  });
  return input;
}

const graduate = (credits: number[], extra: Partial<CaseOptions> = {}) =>
  studentCase({ grade: "g8", dependency: "independent", fullTime: 9, credits, ...extra });

export function exampleFigures(input: SORInputs): ExampleFigures {
  const r: SORResults = calculateSOR(input);
  const active = new Set(activeKeys(input));
  return {
    credits: r.enrolledSumAll,
    fullTimeCredits: r.ayFtUsed,
    rawShare: pct(r.enrollmentFractionRaw, 2),
    share: pct(r.sorPctRounded),
    fullLimit: r.subBaseline + r.unsubBaseline,
    limit: r.reducedSub + r.reducedUnsub,
    sub: r.reducedSub,
    unsub: r.reducedUnsub,
    unavailable: r.unavailableSub + r.unavailableUnsub,
    gradPlus: r.reducedGradPlus,
    gradPlusHandbook: r.gradPlusBasisConflict?.alternate.amount,
    terms: r.termResults
      .filter((t) => active.has(t.key))
      .map((t) => ({
        label: t.label,
        credits: t.enrolledCredits,
        fullTime: t.ftCredits,
        belowHalfTime: t.status === "below_half_time",
        sub: t.finalSub,
        unsub: t.finalUnsub,
        total: t.finalSub + t.finalUnsub,
      })),
  };
}

const ASK_SPLIT = "Do you split the reduced limit equally between terms, or by credits?";
const ASK_FULL_TIME = "How many credits count as full time for my program each term?";
const ASK_RECALC = "If my credits change, when will you calculate my loan again?";

const yearShare = (f: ExampleFigures) =>
  f.rawShare === `${f.share.slice(0, -1)}.00%`
    ? `${f.credits} of ${f.fullTimeCredits} credits is exactly ${f.share}.`
    : `${f.credits} of ${f.fullTimeCredits} credits is ${f.rawShare}, which rounds to ${f.share}.`;
const yearLimit = (f: ExampleFigures) =>
  `${f.share} of ${usd(f.fullLimit)} is ${usd(f.limit)} for the year.`;

const PAID_FALL = { disbursed: true, paidSub: 1540, paidUnsub: 880 };
function afterFallPaid(actualFallCredits: number): SORInputs {
  const input = studentCase({ grade: "g1", credits: [12, 9], patch: { viewMode: "disbursement" } });
  Object.assign(input.terms.term1, PAID_FALL, { actualCredits: actualFallCredits });
  return input;
}

export const WORKED_EXAMPLES: WorkedExample[] = [
  {
    slug: "spring-loan-zero-below-half-time",
    seoTitle: "Why Is My Spring Student Loan $0? Below Half Time",
    audience: "Graduate",
    question: "Why does my Spring loan show $0 when I'm taking 9 credits in Fall and 4 in Spring?",
    student:
      "New graduate student. Full time is 9 credits a term. The school splits the limit by credits.",
    input: graduate([9, 4], { split: "proportional" }),
    video: { youtubeId: "vSZumvIzx1A", uploadDate: "2026-12-24" },
    answer: (f) =>
      `Spring is below half time, so it can't have a loan payment. Its credits still count toward the year, which sets a limit of ${usd(f.limit)}. In this example, Fall is ${usd(f.terms[0].total)} and Spring is ${usd(f.terms[1].total)}.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      `Fall has ${f.terms[0].credits} of the ${f.credits} credits, so its share is ${usd(f.terms[0].total)}.`,
      `Spring's share would be ${usd(f.unavailable)}, but a term below half time has no Direct Loan payment. That share doesn't move to Fall under the split by credits.`,
    ],
    ask: [
      ASK_SPLIT,
      "If I add a Spring class and reach half time, will you calculate my loan again?",
      ASK_FULL_TIME,
    ],
  },
  {
    slug: "graduate-6-credits-each-term",
    seoTitle: "Grad School Loans at 6 Credits a Term: How Much?",
    audience: "Graduate",
    question: "I'm a graduate student taking 6 credits a term. How much can I borrow?",
    student:
      "New graduate student. Full time is 9 credits a term. The school splits the limit equally.",
    input: graduate([6, 6]),
    answer: (f) =>
      `The year's limit is ${usd(f.limit)} instead of ${usd(f.fullLimit)}, because 6 credits each term is ${f.share} of full time for the year.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      `Split equally, that's ${usd(f.terms[0].total)} for Fall and ${usd(f.terms[1].total)} for Spring. The school picks which term gets the extra dollar.`,
    ],
    ask: [ASK_FULL_TIME, ASK_SPLIT, ASK_RECALC],
  },
  {
    slug: "masters-6-credits-full-time-12",
    seoTitle: "Master's Loan Cut in Half at 6 Credits a Term?",
    audience: "Graduate",
    reviewed: "2026-12-26",
    question: "My master's loan looks cut in half. I'm taking 6 credits a term and full time is 12. Is that right?",
    student:
      "New graduate student. Full time is 12 credits a term. The school splits the limit by credits.",
    input: graduate([6, 6], { fullTime: 12, split: "proportional" }),
    answer: (f) =>
      `Yes. 6 credits each term is ${f.share} of full time for the year, so the limit is ${usd(f.limit)} instead of ${usd(f.fullLimit)}. Exactly half time still counts for a loan payment.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      `Split by credits, Fall is ${usd(f.terms[0].total)} and Spring is ${usd(f.terms[1].total)}.`,
      "If either term drops below 6 credits, that term has no Direct Loan payment.",
    ],
    ask: [ASK_FULL_TIME, ASK_SPLIT, ASK_RECALC],
    video: scheduled("eOpm8fOTdz4", "2027-01-21T17:00:00Z"),
  },
  {
    slug: "professional-9-credits-each-term",
    seoTitle: "Professional Degree at 9 Credits: What's My Loan Limit?",
    audience: "Graduate",
    reviewed: "2026-12-25",
    question: "I'm in a professional degree program taking 9 credits a term. What's my loan limit?",
    student:
      "New student whose school confirmed the program counts as professional. Full time is 12 credits a term. The school splits the limit by credits. Cost of attendance is $80,000, with no other aid.",
    input: studentCase({
      grade: "g10",
      dependency: "independent",
      credits: [9, 9],
      split: "proportional",
      patch: { coa: 80000 },
    }),
    answer: (f) =>
      `The year's limit is ${usd(f.limit)} instead of ${usd(f.fullLimit)}, because 9 of 12 credits each term is ${f.share} of full time.`,
    why: (f) => [
      `The full-time limit for a professional program is ${usd(f.fullLimit)} a year. For other graduate programs, it's ${usd(lookupLimits("g8", "independent").unsub)}.`,
      yearShare(f),
      yearLimit(f),
      `Both terms have the same credits, so Fall is ${usd(f.terms[0].total)} and Spring is ${usd(f.terms[1].total)}.`,
      `If you have the loan limit exception, the earlier ${usd(lookupLimits("g10", "independent", false, true).unsub)} limit applies instead. Some health programs allow more.`,
    ],
    ask: ["Does my program count as professional for federal loans?", ASK_FULL_TIME, ASK_SPLIT],
    video: scheduled("99t6YV_BycI", "2027-01-23T17:00:00Z"),
  },
  {
    slug: "graduate-7-credits-not-half",
    seoTitle: "Fewer Credits = Half Your Loan? Not at 7 of 9",
    audience: "Graduate",
    question: "Does taking fewer credits mean I only get half my loan?",
    student:
      "New graduate student taking 7 credits a term. Full time is 9 credits a term. The school splits the limit equally.",
    input: graduate([7, 7]),
    answer: (f) =>
      `No. The limit follows your actual share of full time. At 7 of 9 credits each term, that's ${f.share}, or ${usd(f.limit)} for the year.`,
    why: (f) => [
      "There are no fixed steps such as half or three-quarters. The rule uses your exact credits, rounded to a whole percent.",
      yearShare(f),
      yearLimit(f),
      `Split equally, each term is ${usd(f.terms[0].total)}.`,
    ],
    ask: [
      "Which percentage did you use for my loan, and which credits did you count?",
      ASK_FULL_TIME,
      ASK_SPLIT,
    ],
    video: scheduled("eOXZekIjjbM", "2027-01-29T17:00:00Z"),
  },
  {
    slug: "does-my-percentage-round-up",
    seoTitle: "Does the Loan Percentage Round Up? 12 of 18 Credits",
    audience: "Graduate",
    question:
      "I'm taking 6 credits each term and full time is 9. Does my percentage round up or down?",
    student:
      "New graduate student. Full time is 9 credits a term. The school splits the limit by credits.",
    input: graduate([6, 6], { split: "proportional" }),
    video: scheduled("LuaMK1E85Rg", "2026-12-26T17:00:00Z"),
    answer: (f) =>
      `It rounds to the nearest whole percent, so ${f.rawShare} becomes ${f.share}. That makes the year's limit ${usd(f.limit)}.`,
    why: (f) => [
      yearShare(f),
      "A decimal of .5 or higher rounds up. Anything lower rounds down.",
      yearLimit(f),
      `Both terms have the same credits, so the split is even: ${usd(f.terms[0].total)} for Fall and ${usd(f.terms[1].total)} for Spring. The school picks which term gets the extra dollar.`,
    ],
    ask: [
      "What percentage did you use, and how did you round it?",
      "If my letter shows a lower percentage, which credits did you count?",
      ASK_FULL_TIME,
    ],
  },
  {
    slug: "full-time-is-6-taking-3-credits",
    seoTitle: "Online Master's at 3 Credits: Can I Get a Loan?",
    audience: "Graduate",
    question:
      "My online master's says full time is 6 credits. If I take 3 each term, can I still get a loan?",
    student:
      "New graduate student. The school sets full time at 6 credits a term and half time at 3. It splits the limit equally.",
    input: studentCase({
      grade: "g8",
      dependency: "independent",
      fullTime: 6,
      credits: [3, 3],
      patch: { coa: 30000 },
    }),
    answer: (f) =>
      `Yes. Three credits is exactly half time here, and half time is enough for a loan payment. The year's limit is ${usd(f.limit)}.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      `Split equally, each term is ${usd(f.terms[0].total)}.`,
      "If you drop below 3 credits in a term, that term has no Direct Loan payment.",
    ],
    ask: ["How many credits count as half time for my program?", ASK_FULL_TIME, ASK_SPLIT],
    video: scheduled("HL3HV8Qq--4", "2027-01-25T17:00:00Z"),
  },
  {
    slug: "first-year-9-credits-each-term",
    seoTitle: "Freshman at 9 Credits: What Is My Loan Limit?",
    audience: "Undergraduate",
    question: "I'm a freshman taking 9 credits a term. What's my loan limit?",
    student:
      "Dependent first-year undergraduate with enough financial need for the full Subsidized amount. Full time is 12 credits a term.",
    input: studentCase({ grade: "g1", credits: [9, 9] }),
    answer: (f) =>
      `The year's limit is ${usd(f.limit)}: ${usd(f.sub)} Subsidized and ${usd(f.unsub)} Unsubsidized. The full-time limit is ${usd(f.fullLimit)}.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      `Split equally, Fall is ${usd(f.terms[0].total)} and Spring is ${usd(f.terms[1].total)}.`,
    ],
    ask: [
      "How much of my loan is Subsidized, and what need amount did you use?",
      ASK_SPLIT,
      ASK_RECALC,
    ],
    video: scheduled("N_tspwMQtng", "2027-01-31T17:00:00Z"),
  },
  {
    slug: "half-time-fall-full-time-spring",
    seoTitle: "Half Time Fall, Full Time Spring: Same Loan?",
    audience: "Undergraduate",
    question:
      "I'm half time in Fall and full time in Spring. Why is my loan about the same both terms?",
    student:
      "Dependent second-year undergraduate taking 6 credits in Fall and 12 in Spring. Full time is 12 credits a term. The school splits the limit equally.",
    input: studentCase({ grade: "g2", credits: [6, 12] }),
    video: scheduled("nNRzvrr-f1c", "2026-12-28T17:00:00Z"),
    answer: (f) =>
      `The limit is set for the whole year, not for each term. This school splits ${usd(f.limit)} equally, so Fall is ${usd(f.terms[0].total)} and Spring is ${usd(f.terms[1].total)}.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      "Your full-time Spring still helps. Those credits raise your share of the year, and that raises the limit for both terms.",
      "A school that splits by credits would show a smaller Fall and a larger Spring from the same yearly limit.",
    ],
    ask: [ASK_SPLIT, "Can you show me the yearly limit you split?", ASK_RECALC],
  },
  {
    slug: "senior-half-time",
    seoTitle: "Senior at Half Time: How Much Can I Borrow?",
    audience: "Undergraduate",
    question: "I'm a senior taking 6 credits a term. How does half time change my loan?",
    student:
      "Dependent fourth-year undergraduate, half time in both terms, with enough financial need for the full Subsidized amount. This isn't a final single-term loan.",
    input: studentCase({ grade: "g4", credits: [6, 6] }),
    answer: (f) =>
      `Half time all year means ${f.share} of the full-time limit: ${usd(f.limit)} instead of ${usd(f.fullLimit)}.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      `That's ${usd(f.sub)} Subsidized and ${usd(f.unsub)} Unsubsidized, or ${usd(f.terms[0].total)} each term when split equally.`,
      "Six credits is still half time here, so both terms can have a loan payment.",
    ],
    ask: [
      "Is this my last year, and does a different calculation apply to a shorter final period?",
      ASK_FULL_TIME,
      ASK_SPLIT,
    ],
  },
  {
    slug: "one-class-in-spring",
    seoTitle: "One Class in Spring: What Happens to My Loan?",
    audience: "Undergraduate",
    question: "I'm full time in Fall but taking one class in Spring. What happens to my loan?",
    student:
      "Dependent second-year undergraduate taking 12 credits in Fall and 3 in Spring. The school splits the limit by credits.",
    input: studentCase({ grade: "g2", credits: [12, 3], split: "proportional" }),
    answer: (f) =>
      `The year's limit is ${usd(f.limit)}. In this example, Fall is ${usd(f.terms[0].total)} and Spring is ${usd(f.terms[1].total)}, because 3 credits is below half time.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      `Fall has 12 of the ${f.credits} credits, so its share is ${usd(f.terms[0].total)}.`,
      `Spring's share of ${usd(f.unavailable)} isn't available, because a term below half time has no Direct Loan payment.`,
    ],
    ask: [
      "How many credits would make me half time in Spring?",
      ASK_SPLIT,
      "If Fall was already paid, will anything change for Fall?",
    ],
  },
  {
    slug: "independent-9-credits-each-term",
    seoTitle: "Independent Junior at 9 Credits: Loan Limit",
    audience: "Undergraduate",
    question: "I'm an independent junior taking 9 credits a term. What's my limit?",
    student:
      "Independent third-year undergraduate with enough financial need for the full Subsidized amount. Full time is 12 credits a term.",
    input: studentCase({ grade: "g3", dependency: "independent", credits: [9, 9] }),
    answer: (f) =>
      `The year's limit is ${usd(f.limit)}: ${usd(f.sub)} Subsidized and ${usd(f.unsub)} Unsubsidized.`,
    why: (f) => [
      yearShare(f),
      `The full-time limit for an independent third-year student is ${usd(f.fullLimit)}. ${yearLimit(f)}`,
      `Split equally, Fall is ${usd(f.terms[0].total)} and Spring is ${usd(f.terms[1].total)}.`,
    ],
    ask: ["Do you have me as independent for this award year?", ASK_SPLIT, ASK_RECALC],
    video: scheduled("331HPKl9kgM", "2027-01-27T17:00:00Z"),
  },
  {
    slug: "light-fall-heavier-spring",
    seoTitle: "Light Fall, Heavy Spring: Is My Loan Reduced?",
    audience: "Undergraduate",
    question: "Can a heavier Spring make up for a light Fall?",
    student:
      "Dependent first-year undergraduate taking 9 credits in Fall and 15 in Spring. Full time is 12 credits a term.",
    input: studentCase({ grade: "g1", credits: [9, 15] }),
    answer: (f) =>
      `Yes, in this example. The credits add up to a full-time year, so the limit stays at ${usd(f.limit)}.`,
    why: (f) => [
      `${f.credits} of ${f.fullTimeCredits} credits is ${f.share}, so there's no reduction.`,
      "The rule looks at credits across the whole academic year, not one term at a time.",
      "Your school confirms your credits before each payment. If you end up taking fewer in Spring, the limit is calculated again.",
    ],
    ask: [
      "Will you use my planned Spring credits now, or wait until I enroll?",
      ASK_RECALC,
      ASK_SPLIT,
    ],
  },
  {
    slug: "credits-changed-after-fall-loan-paid",
    seoTitle: "Dropped a Class After My Loan Paid: What Now?",
    audience: "Undergraduate",
    question: "Can dropping a Fall class after my loan was paid change what I can borrow?",
    student:
      "Dependent first-year undergraduate who planned 12 credits in Fall and 9 in Spring, then dropped to 9 in Fall after the Fall loan was paid.",
    before: afterFallPaid(12),
    input: afterFallPaid(9),
    showTerms: false,
    answer: (f, b) =>
      `Yes. The year's limit goes from ${usd(b!.limit)} to ${usd(f.limit)}, and your school uses the new limit before it pays the next term.`,
    why: (f, b) => [
      `Before the change: ${yearShare(b!)} The limit was ${usd(b!.limit)}.`,
      `After the change: ${yearShare(f)} The limit is ${usd(f.limit)}.`,
      "The school subtracts what it already paid from the new limit to find what's left for Spring.",
      "A Fall payment that was correct when it was made doesn't have to be redone. A school may choose to adjust it.",
    ],
    ask: [
      "Will you leave my Fall loan as it is, or adjust it?",
      "What is my new Spring amount?",
      "Does dropping this class affect my other aid?",
    ],
  },
  {
    slug: "grad-plus-full-time",
    seoTitle: "Can I Still Get Grad PLUS? Full-Time Example",
    audience: "Graduate",
    reviewed: "2026-12-25",
    question: "I'm a full-time graduate student with the loan limit exception. How much can I borrow?",
    student:
      "Graduate student whose school confirmed the loan limit exception. Takes 9 credits a term, and full time is 9. Cost of attendance is $48,000, with no other aid and Grad PLUS requested up to the limit.",
    input: graduate([9, 9], {
      patch: { loanLimitException: true, coa: 48000, requestedGradPlus: 48000 },
    }),
    answer: (f) =>
      `Up to ${usd(f.unsub + f.gradPlus)} in this example: ${usd(f.unsub)} in Direct Unsubsidized Loans and ${usd(f.gradPlus)} in Grad PLUS. Full time means no reduction.`,
    why: (f) => [
      `${f.credits} of ${f.fullTimeCredits} credits is ${f.share}, so there's no reduction.`,
      `The Unsubsidized limit is ${usd(f.unsub)}.`,
      `Grad PLUS can cover the rest of the cost of attendance: $48,000 minus ${usd(f.unsub)} is ${usd(f.gradPlus)}. Other aid would lower it.`,
      "Grad PLUS is open only to students with the exception. A new graduate student without it can't borrow Grad PLUS.",
    ],
    ask: [
      "Do I have the loan limit exception, and when does it end?",
      "What cost of attendance and other aid did you use?",
      "What happens to my loans if I drop below full time?",
    ],
  },
  {
    slug: "loan-limit-exception-part-time",
    seoTitle: "Loan Limit Exception: Do Fewer Credits Still Count?",
    audience: "Graduate",
    question: "I have the loan limit exception. Does taking fewer credits still lower my loans?",
    student:
      "Graduate student whose school confirmed the loan limit exception. Takes 9 credits in Fall and 6 in Spring, with a $48,000 cost of attendance, no other aid, and Grad PLUS requested up to the limit.",
    input: graduate([9, 6], {
      split: "proportional",
      patch: { loanLimitException: true, coa: 48000, requestedGradPlus: 48000 },
    }),
    answer: (f) =>
      `Yes. The exception keeps the earlier loan limits, including Grad PLUS, but taking fewer credits than full time still reduces them. The Unsubsidized limit here is ${usd(f.unsub)} instead of ${usd(f.fullLimit)}.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      `Split by credits, the Unsubsidized Loan is ${usd(f.terms[0].total)} for Fall and ${usd(f.terms[1].total)} for Spring.`,
      `Grad PLUS has two published answers. The FSA Handbook method gives ${usd(f.gradPlusHandbook!)}. The Department's July 2026 FAQ method gives ${usd(f.gradPlus)}. They subtract a different Unsubsidized amount from the cost of attendance.`,
    ],
    ask: [
      "Which method do you use for Grad PLUS: the FSA Handbook or the July 2026 FAQ?",
      "When does my loan limit exception end?",
      ASK_SPLIT,
    ],
    video: scheduled("WazD4B2BX0U", "2027-01-09T17:00:00Z"),
  },
  {
    slug: "grad-plus-smaller-request",
    seoTitle: "Grad PLUS: Is a $10,000 Request Reduced Too?",
    audience: "Graduate",
    question: "I only asked for $10,000 in Grad PLUS. Is my request reduced too?",
    student:
      "Graduate student with the loan limit exception, 6 credits a term, a $40,000 cost of attendance, and no other aid.",
    input: graduate([6, 6], { patch: { loanLimitException: true, requestedGradPlus: 10000 } }),
    answer: (f) =>
      `No. The reduction applies to your maximum, not to your request. Your reduced maximum is still above $10,000, so you can be offered ${usd(f.gradPlus)}.`,
    why: (f) => [
      yearShare(f),
      "The school finds the most you could borrow, applies the percentage, and only then compares it with what you asked for.",
      "In this example, both published Grad PLUS methods give a reduced maximum above $10,000, so the request decides the amount.",
    ],
    ask: [
      "What was my reduced Grad PLUS maximum before you applied my request?",
      "Which Grad PLUS method did you use?",
      ASK_RECALC,
    ],
  },
  {
    slug: "low-financial-need-subsidized",
    seoTitle: "Why Is My Subsidized Loan Smaller Than Expected?",
    audience: "Undergraduate",
    question: "Why is my Subsidized Loan smaller than the percentage of the limit?",
    student:
      "Dependent first-year undergraduate with $1,000 of remaining financial need, half time in both terms.",
    input: studentCase({ grade: "g1", credits: [6, 6], patch: { annualNeed: 1000 } }),
    answer: (f) =>
      `Financial need is applied first, then the percentage. With $1,000 of need at ${f.share}, the Subsidized amount is ${usd(f.sub)}.`,
    why: (f) => [
      "A Subsidized Loan can't be more than your remaining financial need. That sets a $1,000 starting point here, not the yearly maximum.",
      `${yearShare(f)} Applied to $1,000, that's ${usd(f.sub)} Subsidized.`,
      `The rest of the full-time limit is Unsubsidized, which is reduced to ${usd(f.unsub)}. The year's total is ${usd(f.limit)}.`,
    ],
    ask: [
      "What financial need amount did you use?",
      "Did a grant or scholarship change my need?",
      ASK_SPLIT,
    ],
  },
  {
    slug: "quarter-school-three-terms",
    seoTitle: "Quarter School: How Is My Student Loan Reduced?",
    audience: "Undergraduate",
    question: "My school is on quarters. How is my loan limit reduced?",
    student:
      "Independent second-year undergraduate taking 12, 8, and 8 credits over three quarters. Full time is 12 credits a quarter. The school splits the limit by credits.",
    input: studentCase({
      grade: "g2",
      dependency: "independent",
      credits: [12, 8, 8],
      split: "proportional",
    }),
    answer: (f) =>
      `The same way, with three terms in the year instead of two. Here the limit is ${usd(f.limit)} instead of ${usd(f.fullLimit)}.`,
    why: (f) => [
      yearShare(f),
      yearLimit(f),
      `Split by credits, that's ${f.terms.map((t) => usd(t.total)).join(", ")} for the three quarters.`,
    ],
    ask: ["Which quarters are in my loan period?", ASK_FULL_TIME, ASK_SPLIT],
  },
];

/** Generic term names read wrong on a quarter page. */
export function termName(example: WorkedExample, index: number, label: string): string {
  return example.slug === "quarter-school-three-terms" ? `Quarter ${index + 1}` : label;
}

export const CALENDAR_NOTES = [
  "Standard semesters, trimesters, and quarters: calculated as shown, using the terms in your academic year.",
  "Nonstandard terms that are substantially equal and at least nine weeks long: the reduction applies in the same way.",
  "Other nonstandard terms, nonterm programs, and clock-hour programs: schools aren't required to make this reduction.",
  "Subscription-based programs: the regulation has separate wording. Ask your school.",
];

export const EXAMPLES_DISCLAIMER =
  "Not official guidance. Built from published Department of Education sources. Your school makes the final decision.";

export function findExample(slug: string): WorkedExample | undefined {
  return WORKED_EXAMPLES.find((e) => e.slug === slug);
}

/** The next few examples for the same audience, wrapping around, so every example gets links from others. */
export function moreExamples(example: WorkedExample, count = 4): WorkedExample[] {
  const same = WORKED_EXAMPLES.filter((e) => e.audience === example.audience);
  const at = same.findIndex((e) => e.slug === example.slug);
  return [...same.slice(at + 1), ...same.slice(0, at)].slice(0, count);
}

export function exampleContent(example: WorkedExample) {
  const figures = exampleFigures(example.input);
  const before = example.before ? exampleFigures(example.before) : undefined;
  return {
    figures,
    before,
    answer: example.answer(figures, before),
    why: example.why(figures, before),
  };
}
