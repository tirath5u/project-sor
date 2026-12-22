const money = "Nonnegative dollars, such as 1250 or $1,250.50";
const flag = "TRUE / FALSE, Y / N or 1 / 0";
const terms = "term1, term2, term3, term4, summer1, summer2, winter1, winter2";
const guide: Record<string, [string, string]> = {
  awardYear: ["Federal aid year", "2025-26 or 2026-27"],
  gradeLevel: ["School-reported Direct Loan grade code", "g0 through g13"],
  dependency: ["Student dependency status", "dependent or independent"],
  programLevel: ["Level of study", "undergraduate or graduate"],
  calType: [
    "Calculator calendar code",
    "1 = standard term, scheduled academic year; 2 = standard term, borrower-based academic year; 3 = nonstandard terms; 4 = nonterm credit hours, clock hours or subscription",
  ],
  calendarCategory: [
    "Program calendar classification",
    "1 or 2: standardTerm. 3: nonstandardEqualNineWeeks (substantially equal, at least nine weeks), nonstandardNonSE9W (other, BBAY3), nonstandardNeedsReview (unknown). 4: nontermCreditHour, clockHour, subscription.",
  ],
  ayType: ["Academic year structure", "SAY (scheduled) or BBAY1, BBAY2, BBAY3 (borrower-based)"],
  ayFtCredits: ["Full-time credits for the academic year", "More than 0 through 200"],
  numStandardTerms: ["Number of standard terms in the year", "1, 2, 3 or 4"],
  distributionModel: ["How to split the loan across terms", "equal or proportional"],
  coa: ["Cost of attendance for the selected scope", money],
  otherAid: ["Other aid excluding these loans", money],
  annualNeed: ["Annual financial need", "$0 to $1,000,000"],
  loanPeriodNeed: ["Verified need for a single-term loan; otherwise half of annual need is used", money],
  loanLimitException: ["School-confirmed loan limit exception", flag],
  viewMode: ["Planning or payment history", "plan (default) or disbursement"],
  summerPosition: ["Summer placement in the year", "none, header or trailer"],
  loanPeriodScope: ["Loan duration", "annualMultiTerm or singleTerm"],
  singleTermPaymentPeriod: ["Term covered by a single-term loan", terms],
  parentPlusEligibilityBasis: [
    "Reason for considering additional unsubsidized eligibility",
    "none, adverseCreditDenied, documentedExceptionalCircumstances or otherOrUnverified",
  ],
  parentPlusAggregateUsed: ["Parent PLUS borrowing already counted toward the aggregate", money],
  parentPlusDenied: ["Parent PLUS adverse credit denial; the explicit basis takes priority", flag],
  traditionalProrationStatus: [
    "Reason for traditional loan proration",
    "notApplied, shortProgram or remainingPeriodShorterThanAcademicYear",
  ],
  traditionalProrationApplies: ["Traditional proration applies", flag],
  ayDenominatorOverride: ["Verified replacement full-time credit total", "Positive credits"],
  ayDenominatorVerified: ["School verified the academic-year denominator", flag],
  applySubUnsubShift: ["Allow unused subsidized eligibility to shift to unsubsidized", flag],
  coaScope: ["Period covered by cost of attendance", "academicYear or singleTerm"],
  "preSorCaps.subReason": ["Why Subsidized is limited", "subsidizedAggregate, priorAcademicYearBorrowing, schoolSubsidizedOnly, schoolCombined or multiple"],
  "preSorCaps.totalStillAvailable": ["School-verified combined Subsidized and Unsubsidized still available", money],
  loanType: ["Loan for the two shorthand amount fields", "Sub, Unsub or GradPlus"],
  requestedAmount: ["Amount requested for loanType instead of a named request", money],
  preSorAggregateRemaining: [
    "Remaining aggregate for Sub or Unsub instead of a named aggregate",
    money,
  ],
  subPeriodIndex: [
    "Subscription payment period number; calculation remains blocked",
    "Positive integer for subscription only",
  ],
  ftCredits: ["Full-time term credits", "More than 0 through 60"],
  enrolledCredits: ["Planned eligible term credits", "0 to 60"],
  actualCredits: ["Actual eligible credits for paid history", "0 to 60"],
  disbursed: ["Funds have already been disbursed", flag],
  moduleCredits: [
    "Credits per module within this term",
    "Up to four numbers from 0 to 60 separated by semicolons, totaling enrolled credits",
  ],
};
for (const [code, label] of Object.entries({
  Sub: "subsidized",
  Unsub: "unsubsidized",
  GradPlus: "Grad PLUS",
})) {
  guide["requested" + code] = ["Requested " + label + " amount", money];
  guide["preSorCaps." + code[0].toLowerCase() + code.slice(1)] = [
    "School-verified " + label + " ceiling before reduction",
    money,
  ];
  guide["paid" + code] = ["Gross " + label + " funds paid", money];
  guide["refund" + code] = ["Returned " + label + " funds", money];
  guide["coaCap" + code] = ["Final term " + label + " ceiling; zero means no cap", money];
}
for (const [code, label] of Object.entries({
  Sub: "subsidized",
  Unsub: "unsubsidized",
  Combined: "combined",
})) {
  guide["remainingAnnual" + code] = ["Unused " + label + " annual eligibility", money];
  guide["remainingAggregate" + code] = ["Unused " + label + " aggregate eligibility", money];
}
export const columnGuide = guide;
export const termPrefixes = terms;
