/**
 * Copy for /guides/less-than-full-time-student-loan-reduction.
 * HARD RULE: only text supplied by the owner. No numbers, examples, dates or rules from memory.
 */
export const LTFT_GUIDE_PATH = "/guides/less-than-full-time-student-loan-reduction";
export const LTFT_GUIDE_URL = `https://sor.myproduct.life${LTFT_GUIDE_PATH}`;
export const LTFT_LAST_REVIEWED = "December 8, 2026";

export const LTFT_TITLE =
  "Taking Fewer Credits? How Less Than Full-Time Enrollment Reduces a Federal Student Loan";
export const LTFT_DESCRIPTION =
  "What 34 CFR 685.203(m) says about reducing a Direct Loan when a student is enrolled less than full time, with a link to a free calculator.";

export const ECFR_685_203 =
  "https://www.ecfr.gov/current/title-34/subtitle-B/chapter-VI/part-685/subpart-B/section-685.203";

export const LTFT_INTRO = [
  "When a student is enrolled less than full time, federal regulations can reduce how much of an annual Direct Loan the student may borrow.",
  "This page quotes the rule and points to the official source.",
  "General information, not advice; the school's financial aid office makes the final determination.",
];

export const LTFT_QUOTE = {
  cite: "34 CFR 685.203(m)(1)",
  text: "Notwithstanding any provision of 34 CFR parts 682 or 685, in any case in which a student is enrolled in an eligible program (except for a non-term program) at an institution on a less than a full-time basis during any academic year, the amount of any Direct Loan that student may borrow for an academic year or its equivalent shall be reduced in direct proportion to the degree to which that student is not so enrolled on a full-time basis, as of the date the institution determined the student's eligibility for the disbursement in accordance with 34 CFR 668.164(b)(3), rounded to the nearest whole percentage point ...",
  sourceLabel: "34 CFR 685.203(m)(1), eCFR, point-in-time 2026-11-16",
};

export const LTFT_PLAIN_WORDS = [
  "The reduction is proportional to how far the student is from full time.",
  "It is measured as of the date the school determined the student's eligibility for the disbursement.",
  "The result is rounded to the nearest whole percentage point.",
  "Non-term programs are excluded from this rule, per the quote.",
];

export const LTFT_SUBSCRIPTION =
  "34 CFR 685.203(m) has separate wording for subscription-based programs as defined in 34 CFR 668.2, and this page does not cover them.";

export const LTFT_TRY_IT =
  "The free SOR Calculator applies the schedule of reductions to a student's credits.";

export const LTFT_NOT_COVERED = [
  "How a school treats a mid-term enrollment change.",
  "Financial aid eligibility for other programs.",
  "Loan fees.",
  "Interest rates.",
];

export const LTFT_SOURCES = [{ label: "34 CFR 685.203 (eCFR)", url: ECFR_685_203, asOf: "2026-11-16" }];

export const LTFT_DISCLAIMER =
  "Not affiliated with or endorsed by the U.S. Department of Education. This is general information, not advice.";
