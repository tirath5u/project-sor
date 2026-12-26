/**
 * Copy for /guides/federal-student-loan-limits-2026-27.
 * HARD RULE: only text supplied by the owner. No numbers, limits, dates or rules from memory.
 * Table amounts come from the calculator (lookupLimits); every other amount is a verbatim quote.
 */
import { lookupLimits, type Dependency, type GradeLevel } from "@/lib/loanLimits";

export const LL_GUIDE_PATH = "/guides/federal-student-loan-limits-2026-27";
export const LL_GUIDE_URL = `https://sor.myproduct.life${LL_GUIDE_PATH}`;
export const LL_LAST_REVIEWED = "December 26, 2026";

export const LL_TITLE = "New Federal Student Loan Limits 2026-27, With a Full Table";
export const LL_DESCRIPTION =
  "2026-27 federal student loan limits in one table: undergraduate, graduate, and professional, plus lifetime limits, Parent PLUS, Grad PLUS, and fewer credits.";

export const ECFR_685_200 =
  "https://www.ecfr.gov/current/title-34/subtitle-B/chapter-VI/part-685/subpart-B/section-685.200";
export const ECFR_685_203 =
  "https://www.ecfr.gov/current/title-34/subtitle-B/chapter-VI/part-685/subpart-B/section-685.203";
/** GEN-26-02 URL already used on /changes and the first guide. */
export const GEN_26_02_URL =
  "https://fsapartners.ed.gov/knowledge-center/library/dear-colleague-letters/2026-06-26/implementing-new-institutional-authority-set-program-level-federal-student-loan-limits";

const HANDBOOK_V8C4 =
  "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch4-annual-aggregate-and-lifetime-loan-limits";

export type Quote = { cite: string; text: string };
export type Table = { caption: string; head: string[]; rows: string[][] };
export type Section = {
  id: string;
  heading: string;
  paragraphs: string[];
  quotes: Quote[];
  table?: Table;
  source?: { label: string; url?: string };
};

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const cell = (g: GradeLevel, d: Dependency) => {
  const l = lookupLimits(g, d, false, false);
  return l.sub > 0 ? `${usd(l.sub + l.unsub)} (up to ${usd(l.sub)} subsidized)` : `${usd(l.unsub)} unsubsidized`;
};
const ANNUAL_ROWS: [string, GradeLevel][] = [
  ["Undergraduate, first year", "g1"],
  ["Undergraduate, second year", "g2"],
  ["Undergraduate, third year and beyond", "g3"],
];
export const LL_ANNUAL_TABLE: Table = {
  caption: "Yearly Direct Loan limits for full-time students, 2026-27",
  head: ["Student", "Dependent", "Independent"],
  rows: [
    ...ANNUAL_ROWS.map(([label, g]) => [label, cell(g, "dependent"), cell(g, "independent")]),
    ["Graduate", cell("g8", "independent"), cell("g8", "independent")],
    ["Professional", cell("g10", "independent"), cell("g10", "independent")],
  ],
};

export const LL_INTRO = [
  "Undergraduate limits did not change for 2026-27. Graduate and professional students have new yearly and lifetime limits, most can no longer get Grad PLUS, and Parent PLUS now has a yearly and total limit.",
  "Federal student loan rules changed for periods starting on or after July 1, 2026. This page quotes the regulation text and links to the official sources.",
  "It is general information, not advice, and the school's financial aid office makes the final determination.",
];

export const LL_SECTIONS: Section[] = [
  {
    id: "at-a-glance",
    heading: "2026-27 federal student loan limits at a glance",
    paragraphs: [
      "These are the most a full-time student can borrow in Direct Subsidized and Unsubsidized Loans for one academic year. A dependent undergraduate whose parent is denied a PLUS Loan can get the independent amount.",
      "If you take fewer credits than full time, your yearly limit goes down with your credits. The student estimate shows your amount.",
      "If you have the loan limit exception, the earlier limits still apply. Your school must confirm it. Parent PLUS limits are in their own section below.",
    ],
    quotes: [],
    table: LL_ANNUAL_TABLE,
    source: {
      label: "Amounts from the staff calculator, which follows the 2026-27 FSA Handbook, Volume 8, Chapter 4",
      url: HANDBOOK_V8C4,
    },
  },
  {
    id: "fafsa",
    heading: "Does the FAFSA change my loan limit?",
    paragraphs: [
      "No. You fill out the FAFSA to get federal student loans, but the limits are set by law. Your year in school, whether you are dependent or independent, and your credits decide your limit.",
      "Your FAFSA answers do decide whether you are dependent or independent. For undergraduates, that changes the yearly limit, as the table above shows.",
      "Your school can offer less than the limit, for example when your cost of attendance minus other aid is lower. Ask your financial aid office how it set your amount.",
    ],
    quotes: [],
  },
  {
    id: "lifetime-limits",
    heading: "Total and lifetime limits",
    paragraphs: [
      "Undergraduate totals did not change. Graduate and professional totals are new for periods starting on or after July 1, 2026, unless the student has the loan limit exception.",
    ],
    quotes: [
      {
        cite: "34 CFR 685.203(e)(1)",
        text: "For a dependent undergraduate student, $31,000 minus any Direct Subsidized Loan and Subsidized Federal Stafford Loan amounts, unless the student qualifies under paragraph (c) of this section for additional eligibility or qualified for that additional eligibility under the Federal SLS Program.",
      },
      {
        cite: "34 CFR 685.203(e)(2)",
        text: "For an independent undergraduate or a dependent undergraduate who qualifies for additional eligibility under paragraph (c) of this section or qualified for this additional eligibility under the Federal SLS Program, $57,500 minus any Direct Subsidized Loan and Subsidized Federal Stafford Loan amounts.",
      },
      {
        cite: "2026-27 FSA Handbook, Volume 8, Chapter 4 (graduate)",
        text: "Graduate students who have never been professional students may borrow up to $100,000.",
      },
      {
        cite: "2026-27 FSA Handbook, Volume 8, Chapter 4 (professional)",
        text: "Professional students may borrow up to $200,000 for periods of enrollment beginning on or after July 1, 2026.",
      },
      {
        cite: "34 CFR 685.203(j)(2)",
        text: "Effective July 1, 2026, the lifetime maximum aggregate amount of loans made, insured, or guaranteed under the Act that a student may borrow, shall be $257,500, excluding Federal Direct PLUS or Federal PLUS loans made to that student as a parent on behalf of another dependent undergraduate student.",
      },
    ],
    source: {
      label: "34 CFR 685.203 (eCFR, December 1, 2026) and the 2026-27 FSA Handbook, Volume 8, Chapter 4 (read December 26, 2026)",
      url: HANDBOOK_V8C4,
    },
  },
  {
    id: "graduate-professional-limits",
    heading: "Graduate and professional yearly limits",
    paragraphs: [
      "Whether a program counts as professional decides which limit applies. ED keeps an interim list of professional degrees under two court orders, last updated October 30, 2026 (Electronic Announcement GENERAL-26-42). Ask your school which limit applies to your program.",
    ],
    quotes: [
      {
        cite: "2026-27 FSA Handbook, Volume 8, Chapter 4",
        text: "Graduate students may continue to borrow up to $20,500 for any academic year under the Direct Unsubsidized Loan Program, while professional students may borrow up to $50,000 for any academic year.",
      },
    ],
    source: { label: "2026-27 FSA Handbook, Volume 8, Chapter 4 (read December 23, 2026)", url: HANDBOOK_V8C4 },
  },
  {
    id: "grad-plus",
    heading: "Graduate and professional students and Direct PLUS Loans",
    paragraphs: [],
    quotes: [
      {
        cite: "34 CFR 685.200(b)(2)(i)",
        text: "Beginning on July 1, 2026, a graduate student or professional student may not borrow a Direct PLUS Loan.",
      },
      {
        cite: "34 CFR 685.200(b)(2)(ii)",
        text: "The limitation for making new Federal Direct PLUS Loan awards described in paragraph (b)(2)(i) of this section shall not be applicable to student borrowers during the period of the student's expected time to credential, if- (A) the student is enrolled in a program of study at an institution as of June 30, 2026; and (B) a Direct Loan was made for such program of study prior to July 1, 2026.",
      },
    ],
    source: { label: "34 CFR 685.200(b)(2), eCFR, point-in-time 2026-11-16", url: ECFR_685_200 },
  },
  {
    id: "parent-plus",
    heading: "Parent PLUS Loans for dependent undergraduates",
    paragraphs: [
      "Under 34 CFR 685.203(f)(1), for periods of enrollment beginning before July 1, 2026, the PLUS annual limit was the cost of attendance minus other financial assistance.",
      "From July 1, 2026, there is also a total limit for each student. It counts what all parents borrowed for that student, and paying a loan back does not free up room. If the student qualifies for the loan limit exception, the earlier limits still apply during the student's expected time to credential.",
    ],
    quotes: [
      {
        cite: "34 CFR 685.203(f)(2)(i)",
        text: "... the total amount of all Direct PLUS Loans that all parents may borrow on behalf of each dependent student for any academic year of study may not exceed $20,000.",
      },
      {
        cite: "34 CFR 685.203(f)(2)(ii)",
        text: "The limitation for annual loan limits described in paragraph (f)(2)(i) of this section shall not be applicable to parent borrowers, who borrow a loan on behalf of a dependent student, during the period of the student's expected time to credential, if- (A) the student is enrolled in a program of study at an institution as of June 30, 2026; and (B) a Direct Loan was made to the parent borrower for such program of study on behalf of the dependent student, or a Direct Loan was made to the dependent student for such program of study.",
      },
      {
        cite: "34 CFR 685.203(g)(2)",
        text: "For periods of enrollment beginning on or after July 1, 2026, the total amount of all Direct PLUS Loans that all parents may borrow on behalf of each dependent student may not exceed $65,000, without regard to any amounts repaid, forgiven, canceled, or otherwise discharged on any such loan.",
      },
    ],
    source: { label: "34 CFR 685.203(f) (eCFR, point-in-time 2026-11-16) and (g) (eCFR, December 8, 2026 issue)", url: ECFR_685_203 },
  },
  {
    id: "cod",
    heading: "How the COD system applies the new limits",
    paragraphs: [
      "According to the 2026-27 COD Technical Reference, the COD System implements new loan limits for Direct PLUS Loans for parent borrowers and Direct Unsubsidized Loans for graduate or professional students with an earliest disbursement date on or after July 1, 2026, unless the student is eligible for the loan limit exception (grandfathering).",
    ],
    quotes: [],
    source: { label: "2026-27 COD Technical Reference, Volume 1, Direct Loan and TEACH changes" },
  },
  {
    id: "school-limits",
    heading: "School-set lower limits",
    paragraphs: [
      "Dear Colleague Letter GEN-26-02, dated June 26, 2026, says that effective July 1, 2026, under 34 CFR 685.203(m)(2), schools may set lower, program-specific annual loan limits that apply consistently to all students in the program.",
    ],
    quotes: [],
    source: { label: "GEN-26-02" },
  },
];

export const LL_NOT_COVERED = [
  "Limits for teacher certification and preparatory coursework.",
  "Loan fees.",
  "Interest rates.",
  "Repayment plans.",
];

export const LL_SOURCES: { label: string; url?: string; asOf: string }[] = [
  { label: "2026-27 FSA Handbook, Volume 8, Chapter 4", url: HANDBOOK_V8C4, asOf: "2026-12-23" },
  {
    label: "GENERAL-26-42, interim list of professional degrees",
    url: "https://fsapartners.ed.gov/knowledge-center/library/electronic-announcements/2026-06-29/update-list-professional-degree-programs-due-court-order-updated-oct-30-2026",
    asOf: "2026-10-30",
  },
  { label: "34 CFR 685.200 (eCFR)", url: ECFR_685_200, asOf: "2026-11-16" },
  { label: "34 CFR 685.203 (eCFR)", url: ECFR_685_203, asOf: "2026-11-16" },
  { label: "Dear Colleague Letter GEN-26-02 (FSA Partner Connect)", url: GEN_26_02_URL, asOf: "2026-06-26" },
  { label: "2026-27 COD Technical Reference, Volume 1, Direct Loan and TEACH changes", asOf: "2026-27 edition" },
];

export const LL_DISCLAIMER =
  "Not affiliated with or endorsed by the U.S. Department of Education. This is general information, not advice.";
