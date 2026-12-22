/** Plain-language help for the bulk page and the "Read me" sheet in the Excel template. */
export type ColumnHelp = { name: string; column: string; type: string; example: string };

const yesNo = "Y or N";
const dollars = "A dollar amount";

export const requiredHelp: ColumnHelp[] = [
  { name: "Award year", column: "awardYear", type: "2025-26 or 2026-27", example: "2026-27" },
  {
    name: "Grade level",
    column: "gradeLevel",
    type: "g0 or g1 = first year, g2 = second year, g3 = third year, g4 = fourth year, g5 = fifth year or other undergraduate, g8 = graduate. See the full list on the bulk calculator page",
    example: "g1",
  },
  { name: "Dependency status", column: "dependency", type: "dependent or independent. Use independent for graduate students", example: "dependent" },
  { name: "Level of study", column: "programLevel", type: "undergraduate or graduate. Use graduate for professional students too", example: "undergraduate" },
  {
    name: "Calendar number",
    column: "calType",
    type: "1 = standard terms with a fixed academic year, 2 = standard terms with an academic year that follows the student, 3 = nonstandard terms, 4 = nonterm, clock hour, or subscription",
    example: "1",
  },
  {
    name: "Calendar type",
    column: "calendarCategory",
    type: "standardTerm for semesters, trimesters, or quarters. For other calendars, use the calendar table below",
    example: "standardTerm",
  },
  { name: "Academic year type", column: "ayType", type: "SAY = scheduled academic year. BBAY1, BBAY2, or BBAY3 = borrower-based academic year", example: "SAY" },
  { name: "Full-time credits for the year", column: "ayFtCredits", type: "The total your school calls full time for the whole academic year", example: "24" },
  { name: "Number of terms", column: "numStandardTerms", type: "1, 2, 3, or 4. Do not count summer or winter", example: "2" },
  {
    name: "How you split the loan",
    column: "distributionModel",
    type: "equal = the same amount each term. proportional = more in terms with more credits. Follow your school's policy",
    example: "equal",
  },
  { name: "Cost of attendance", column: "coa", type: dollars + " for the loan period", example: "18000" },
  { name: "Other aid", column: "otherAid", type: "Grants, scholarships, and other aid, not counting these loans. Enter 0 if none", example: "4000" },
  { name: "Financial need", column: "annualNeed", type: "The student's need for the year. Enter 0 if none", example: "9000" },
  { name: "Loan limit exception", column: "loanLimitException", type: yesNo + ". Y only if your school confirmed the student keeps the earlier loan limits", example: "N" },
  { name: "Full-time credits for the term", column: "term1.ftCredits", type: "The number your school calls full time for this term", example: "12" },
  { name: "Credits the student is taking", column: "term1.enrolledCredits", type: "Credits that count for federal aid in this term", example: "9" },
  { name: "Loan already paid", column: "term1.disbursed", type: yesNo + ". Y if loan funds for this term were already paid", example: "N" },
];

export const optionalHelp: ColumnHelp[] = [
  { name: "Subsidized amount requested", column: "requestedSub", type: "Only if the student asked for less than the maximum", example: "2000" },
  { name: "Unsubsidized amount requested", column: "requestedUnsub", type: "Only if the student asked for less than the maximum", example: "1500" },
  { name: "Grad PLUS amount requested", column: "requestedGradPlus", type: "Only for graduate students with a loan limit exception", example: "10000" },
  { name: "Loan covers one term", column: "loanPeriodScope", type: "singleTerm for a one-term loan. Leave blank for a full-year loan", example: "singleTerm" },
  { name: "Which term the loan covers", column: "singleTermPaymentPeriod", type: "Needed only with singleTerm", example: "term2" },
  { name: "Need for a one-term loan", column: "loanPeriodNeed", type: "If blank, half of the yearly need is used", example: "4500" },
  { name: "Cost of attendance period", column: "coaScope", type: "academicYear or singleTerm. Says which period your cost of attendance covers", example: "singleTerm" },
  { name: "Summer placement", column: "summerPosition", type: "header = summer starts the year. trailer = summer ends it", example: "trailer" },
  {
    name: "Parent PLUS reason",
    column: "parentPlusEligibilityBasis",
    type: "adverseCreditDenied or documentedExceptionalCircumstances. Leave blank if neither applies",
    example: "adverseCreditDenied",
  },
  { name: "Parent PLUS already used", column: "parentPlusAggregateUsed", type: "Needed when there is a Parent PLUS reason. Enter 0 if none", example: "0" },
  { name: "Use payment history", column: "viewMode", type: "disbursement if any loan funds were already paid. Leave blank if not", example: "disbursement" },
  { name: "Credits when the loan was paid", column: "term1.actualCredits", type: "Only for a term already paid", example: "9" },
  { name: "Subsidized amount paid", column: "term1.paidSub", type: "Amount before loan fees. Leave blank if unknown, 0 if none", example: "1312" },
  { name: "Unsubsidized amount paid", column: "term1.paidUnsub", type: "Amount before loan fees. Leave blank if unknown, 0 if none", example: "750" },
  { name: "Grad PLUS amount paid", column: "term1.paidGradPlus", type: "Amount before loan fees. Leave blank if unknown, 0 if none", example: "5000" },
];

export const resultHelp: { name: string; column: string; meaning: string }[] = [
  { name: "Status", column: "status", meaning: "Whether the row was calculated or needs attention. Check this first" },
  { name: "Explanation", column: "explanation", meaning: "How the result was reached, or what to fix" },
  { name: "Warnings", column: "notes", meaning: "Anything your office should confirm" },
  { name: "Percentage", column: "sorPctRounded", meaning: "Share of the yearly limit. 0.75 means 75%" },
  { name: "Reduced yearly limit", column: "reducedSub, reducedUnsub, reducedGradPlus", meaning: "The yearly amount for each loan type" },
  { name: "Not available", column: "unavailableSub, unavailableUnsub, unavailableGradPlus", meaning: "Money tied to a term below half time. It does not move to another term" },
  { name: "Amount for each term", column: "term1.Sub, term1.Unsub, term1.GradPlus", meaning: "What each term can pay, with the same columns for every term" },
  { name: "Grad PLUS, both methods", column: "gradPlusFAQ, gradPlusHandbook", meaning: "Filled in only when the Department's FAQ and Handbook give different amounts. Term amounts use the FAQ" },
];

export const calendarHelp: { calendar: string; calType: string; category: string; result: string }[] = [
  { calendar: "Semesters, trimesters, or quarters", calType: "1 or 2", category: "standardTerm", result: "Calculated" },
  { calendar: "Nonstandard terms, about equal in length and at least 9 weeks each", calType: "3", category: "nonstandardEqualNineWeeks", result: "Calculated" },
  { calendar: "Other nonstandard terms, with academic year type BBAY3", calType: "3", category: "nonstandardNonSE9W", result: "Not required" },
  { calendar: "Nonstandard terms you have not classified", calType: "3", category: "nonstandardNeedsReview", result: "Needs review" },
  { calendar: "Nonterm, credit hours", calType: "4", category: "nontermCreditHour", result: "Not required" },
  { calendar: "Clock hours", calType: "4", category: "clockHour", result: "Not required" },
  { calendar: "Subscription", calType: "4", category: "subscription", result: "Not calculated" },
];

export const PRIVACY_LINE = "Don't include names, student IDs, dates of birth, or contact details.";

/** Rows for the "Read me" sheet in the Excel template. */
export function guideSheetRows(): string[][] {
  const table = (rows: ColumnHelp[]) => rows.map((r) => [r.name, r.column, r.type, r.example]);
  return [
    ["How to use this template"],
    ["1. Go to the first sheet. Replace the three made-up rows with your own, one row per student."],
    ["2. Keep the column headers exactly as they are. Delete any optional column you do not need."],
    ["3. Save the file, then upload it on the Bulk SOR calculator page."],
    [PRIVACY_LINE + " Keep a row number in your own copy so you can match results."],
    [],
    ["Required columns"],
    ["What it is", "Column header", "What to type", "Example"],
    ...table(requiredHelp),
    ["Repeat the three term columns for each term: term2.ftCredits, term2.enrolledCredits, term2.disbursed, and so on."],
    [],
    ["Optional columns (add only if they apply)"],
    ["What it is", "Column header", "What to type", "Example"],
    ...table(optionalHelp),
    [],
    ["Calendar types"],
    ["Your calendar", "calType", "calendarCategory", "What happens"],
    ...calendarHelp.map((c) => [c.calendar, c.calType, c.category, c.result]),
  ];
}
