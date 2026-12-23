// Reviewed answers. The model picks a topic ID and never writes the text.
const FAQ = "ED FAQ on reducing annual loan limits, July 2026";
const HANDBOOK = "2026-27 FSA Handbook, Volume 8";
export const FAQ_URL = "https://fsapartners.ed.gov/sites/default/files/2026-08/FAQReducingAnnualLoanLimitsLessthanFullTimeEnrollment.pdf";
export const HANDBOOK_URL = "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch4-annual-aggregate-and-lifetime-loan-limits";
type Topic = { when: string; rules: string[]; text: string; source?: string };

export const topics = {
  whyReduced: { when: "why the loan is smaller than last year, what this rule is, or what the percentage means", rules: ["R-001", "R-007"], source: `${FAQ}, questions 1 and 4`,
    text: "A new federal rule started with enrollment periods beginning on or after July 1, 2026. If you are enrolled less than full time for the academic year, your annual Direct Loan limit is reduced to match. The percentage is your credits for the year divided by full-time credits for the year. Last year there was no reduction like this." },
  exactCredits: { when: "whether schools may use half-time or three-quarter-time brackets instead of actual credits", rules: ["R-001"], source: `${FAQ}, questions 1 and 9`,
    text: "The percentage uses your actual credits, not brackets such as half time or three-quarter time. It is your credits for the year divided by full-time credits for the year, rounded to a whole percent. If your school used a bracket, ask it to show you the credits it counted." },
  yearNotSemester: { when: "whether it is figured per semester or per year; how a lighter or fuller term affects the other term", rules: ["R-001"], source: `${FAQ}, question 1`,
    text: "The percentage is figured across the academic year, not one semester at a time. Being full time in one term does not protect you if the other term is below full time." },
  belowHalfTime: { when: "a term below half time, why a term pays zero, or whether a number of credits is enough to get any loan", rules: ["R-034", "R-035"], source: `${FAQ}, question 8; ${HANDBOOK}, Chapter 4`,
    text: "You must be enrolled at least half time in a term to get a Direct Loan payment for it. A term below half time pays $0. Its credits can still count in the yearly percentage, but its share of the money does not move to another term." },
  fullTimeDefinition: { when: "what counts as full time, or who decides it", rules: ["R-008"], source: `${FAQ}, question 5`,
    text: "Your school sets the number of credits that counts as full time. For undergraduates in standard terms it is at least 12 credits. For graduate students there is no federal minimum, so ask your school for its number." },
  creditsThatCount: { when: "which specific courses count toward enrollment, such as electives, repeats, or undergraduate courses", rules: ["R-008"],
    text: "Your school decides which of your courses count toward your enrollment for federal aid. Ask the aid office which credits it counted for each term and which it left out." },
  rounding: { when: "rounding of the percentage or dollars", rules: ["R-016", "R-017"], source: `${FAQ}, question 11`,
    text: "The percentage rounds to the nearest whole percent, so 66.67% becomes 67%. Dollar results round to the nearest whole dollar." },
  parentPlus: { when: "Parent PLUS only: whether it is reduced", rules: ["R-003"], source: `${FAQ}, questions 2 and 3`,
    text: "No. Parent PLUS Loans are not reduced for less-than-full-time enrollment. Other limits, such as cost of attendance, still apply." },
  parentPlusDenied: { when: "a parent was denied a PLUS loan and the student wants more", rules: ["R-064"],
    text: "If your parent is denied a PLUS loan, you may qualify for additional Direct Unsubsidized. This chat does not estimate that extra amount, because it depends on how much your parent has already borrowed for you. Ask your aid office to calculate it." },
  gradPlus: { when: "Grad PLUS (Graduate PLUS): whether it is still available, included, or reduced", rules: ["R-006", "R-064"], source: `${FAQ}, questions 3, 19, and 20`,
    text: "Grad PLUS is available only to students who qualify for the interim exception. For them, it is reduced for less-than-full-time enrollment too." },
  interimException: { when: "who qualifies for the interim exception, legacy, or grandfathering; whether old limits still apply to someone who started before July 2026", rules: ["R-062", "R-005"], source: `ED loan limits FAQ on the interim exception; ${HANDBOOK}, Chapters 1 and 4`,
    text: "The interim exception (also called the loan limit exception) needs both of these: you were enrolled in the program on June 30, 2026, and a Direct Loan was made for that program before July 1, 2026. It does not have to have been a Grad PLUS loan.\n\nWhat you keep if you qualify:\n- Graduate and professional students: the earlier Direct Unsubsidized limit of $20,500 a year (some health programs allow more), and Grad PLUS up to your cost of attendance minus other aid.\n- Dependent undergraduates: your parents keep the earlier Parent PLUS limit, which is your cost of attendance minus other aid.\n\nIt lasts 3 academic years or what remained of the program's published length on July 1, 2026, whichever is less.\n\nIt ends early if you withdraw, even if you come back later. Changing to a different program or school generally ends it too. An approved leave of absence or an optional summer off does not. If your schools have a formal transfer agreement, or your program combines two degrees, ask how it applies to you.\n\nIt does not protect you from the less-than-full-time reduction. If you qualify, you cannot opt out to use the newer limits. Your school must confirm that you qualify." },
  exceptionLength: { when: "how long the interim exception lasts or when it ends", rules: ["R-062"], source: `ED loan limits FAQ on the interim exception; ${HANDBOOK}, Chapter 1`,
    text: "The exception lasts for your expected time to finish: 3 academic years or what remains of the program's published length, whichever is less. It ends no later than June 30, 2029. The clock follows continuous enrollment and the published length, not your own pace, so students taking fewer credits can run out before they finish." },
  transferOrProgramChange: { when: "changing schools or programs", rules: ["R-037", "R-062"],
    text: "Changing schools or programs can affect both your remaining loan amount for the year and the interim exception. ED's guidance on transfers has changed over time, so I can't give you a dependable number. Ask the new school how it counts loans you already received this year and whether your exception still applies." },
  singleTerm: { when: "a loan that covers only one term", rules: ["R-036", "R-002"], source: `${FAQ}, questions 1 and 19; ${HANDBOOK}, Chapter 4`,
    text: "A single-term loan is capped at 50% of the annual limit first. Then the reduction uses only that term: your credits divided by full-time credits for the term. If you are full time in that term, there is no further reduction." },
  remainingPeriod: { when: "undergraduate finishing in a final period shorter than an academic year, or a program shorter than a year; whether both reductions apply", rules: ["R-026"], source: `${FAQ}, question 14; ${HANDBOOK}, Chapters 4 and 5`,
    text: "No, the two are not stacked. When an undergraduate's program or final period is shorter than an academic year, the school uses standard proration and does not also apply the less-than-full-time reduction. Ask your aid office for its proration calculation. This chat does not calculate it." },
  midYearChange: { when: "adding, dropping, or changing credits during the year", rules: ["R-022", "R-024", "R-025"], source: `${FAQ}, questions 12, 13, 16, and 17`,
    text: "Your school checks your enrollment before each loan payment. If your credits change, it must recalculate the year's limit before the next payment and subtract what was already paid. It can adjust right away or wait until that next payment." },
  alreadyPaid: { when: "whether a loan payment already made must be returned after enrollment changes", rules: ["R-023", "R-024"], source: `${FAQ}, questions 13 and 17`,
    text: "A payment that was correct when it was made does not have to be recalculated when your credits change later. Your school may choose to adjust it, and that can leave a balance on your account. It must recalculate before any later payment." },
  withdrawal: { when: "leaving school or withdrawing from ALL classes (not one class), or returning after a withdrawal", rules: ["R-038", "R-044"], source: `${FAQ}, question 8; ${HANDBOOK}, Chapter 4`,
    text: "If you withdraw from all classes, a separate rule called Return of Title IV Funds decides what must go back. It is not the same as this reduction. Ask your aid office for that calculation, and how it would treat a loan if you return later this year." },
  failedClass: { when: "an F, an incomplete, a no-credit grade, or not completing a class", rules: ["R-029"], source: `${FAQ}, question 18`,
    text: "An F, an incomplete, or a no-credit grade does not reduce your next loan payment by itself. This calculation uses the credits you were enrolled in, not the credits you completed. Your school may still check whether you stopped attending." },
  summer: { when: "how summer affects the year", rules: ["R-001", "R-007"], source: `${FAQ}, questions 1 and 4`,
    text: "If your school includes summer in the academic year, summer adds to both your credits and the full-time credits for the year. It does not raise your annual limit. A period that began before July 1, 2026 and belongs to 2025-26 is not reduced. Ask your school which year your summer belongs to." },
  startDate: { when: "when the rule starts or whether a past loan is affected", rules: ["R-007"], source: `${FAQ}, question 4`,
    text: "The reduction applies to enrollment periods that begin on or after July 1, 2026. Payments for a 2025-26 loan period that began before that date are not reduced. Any loan for 2026-27 or later is." },
  futureChange: { when: "whether the rule is permanent or will change", rules: ["R-007"], source: `${FAQ}, question 4`,
    text: "I can't predict future changes. The current federal rule applies to 2026-27 and later years, with no end date in the guidance I use." },
  limitAmounts: { when: "what the annual or total loan limits are, without a specific enrollment", rules: ["R-064"], source: `ED loan limits FAQ; ${HANDBOOK}, Chapter 4`,
    text: "From July 1, 2026, the full-time Direct Unsubsidized limit is $20,500 a year for graduate students ($100,000 total) and $50,000 a year for professional students ($200,000 total). Undergraduate limits did not change and depend on your year and dependency status. There is also a $257,500 lifetime limit." },
  lifetimeLimit: { when: "aggregate or lifetime limits, or having already borrowed a lot", rules: ["R-046"], source: `${FAQ}, questions 8 and 9`,
    text: "Your total borrowing can lower this year's limit before the reduction is applied. There is a $257,500 lifetime limit for students, and separate totals by loan type. This chat does not check your borrowing history. Ask your aid office how much you have left." },
  distribution: { when: "how money is split between terms, or unequal payments", rules: ["R-019", "R-020"], source: `${FAQ}, question 10; ${HANDBOOK}, Chapter 4`,
    text: "When the reduction applies, your school can split the loan equally or in proportion to your credits. Payments do not have to be equal. In a proportional split, the term with more credits gets more." },
  costOfAttendance: { when: "how cost of attendance or other aid limits the loan", rules: ["R-033", "R-015"], source: `${FAQ}, questions 8 and 9`,
    text: "Your cost of attendance minus your other aid still caps your loans, and that budget is based on your actual enrollment. The school applies that cap first, then the less-than-full-time percentage." },
  checkMySchool: { when: "whether the school did it right or is allowed to do this, or what to ask the aid office", rules: ["R-001", "R-008"],
    text: "Ask your aid office for four things: the credits it counted in each term, the number it uses for full time, the terms your loan covers, and the percentage it applied. Tell me the credits and full-time number and I can estimate the result so you can compare." },
  modules: { when: "shorter sessions or modules inside a semester", rules: ["R-010"], source: `${FAQ}, question 6`,
    text: "Yes, the reduction applies to standard-term programs, including shorter sessions inside a semester. Those sessions usually count together as one term, so add up your credits for the whole semester. Ask your school how it counts sessions you have not started yet." },
  clockHour: { when: "clock-hour programs", rules: ["R-011"], source: `${FAQ}, question 6`,
    text: "This reduction is not required for clock-hour programs. Your school's other loan rules still apply, so ask the aid office for your limit." },
  nonterm: { when: "nonterm credit-hour programs", rules: ["R-011"], source: `${FAQ}, question 6`,
    text: "This reduction is not required for nonterm credit-hour programs, including modules inside them. Your school's other loan rules still apply, so ask the aid office for your limit." },
  unequalTerms: { when: "nonstandard terms that are unequal in length or shorter than 9 weeks", rules: ["R-011", "R-012"], source: `${FAQ}, question 6; ${HANDBOOK}, Chapters 3, 4, and 6`,
    text: "This reduction is not required for nonstandard terms that are unequal in length or shorter than 9 weeks. Those programs use an academic year type called BBAY 3, which is on ED's not-required list. Ask your school to confirm its calendar." },
  equalNineWeekTerms: { when: "nonstandard terms that are substantially equal and at least 9 weeks", rules: ["R-010", "R-009"], source: `${FAQ}, questions 5 and 6`,
    text: "Yes, the reduction applies to nonstandard terms that are substantially equal in length and at least 9 weeks long. Full time for those terms is figured from the weeks of instruction, so this chat can't estimate it. Ask your school for its full-time number for each term." },
  calendarUnclear: { when: "a nonstandard calendar without enough detail", rules: ["R-010", "R-011"], source: `${FAQ}, question 6`,
    text: "It depends on your calendar. The reduction applies to standard terms and to nonstandard terms that are substantially equal and at least 9 weeks long. It is not required for clock-hour, nonterm credit-hour, or other nonstandard-term programs. Which one does your school say you are in?" },
  subscription: { when: "subscription-based programs", rules: ["R-013", "R-014"], source: `${FAQ}, question 7`,
    text: "Subscription-based programs follow their own steps. In the first two subscription periods, the school uses your enrollment status and the credits you must complete. From the third period on, you must meet the completion requirement before your next loan amount is set. Ask your school for your number." },
  sharedPrivacy: { when: "whether personal information is needed", rules: [],
    text: "No. Please do not share your name, ID numbers, Social Security number, or school name. I only need your level, your credits for each term, and your school's full-time credits." },
  outOfScope: { when: "Pell, repayment, forgiveness, interest rates, private loans, FAFSA help, or any subject other than loan limits and enrollment, such as the weather", rules: [],
    text: "I can't help with that here. I only cover how less-than-full-time enrollment changes federal Direct Loan limits. For other federal aid questions, use studentaid.gov or ask your aid office." },
  thanks: { when: "only thanks or goodbye", rules: [],
    text: "You're welcome. If your credits change, send me the new numbers and I will run the estimate again." },
  start: { when: "only a greeting, or a question about loan limits too vague to place", rules: [],
    text: "I can estimate how your enrollment changes your federal Direct Loan limit. Tell me your level, your credits for each term, and how many credits your school counts as full time. For example: graduate student, 6 credits in fall and 6 in spring, 9 is full time." },
} satisfies Record<string, Topic>;

export type TopicId = keyof typeof topics;
export const topicIds = Object.keys(topics) as [TopicId, ...TopicId[]];
export function topicText(id: TopicId) {
  const topic: Topic = topics[id];
  if (!topic.source) return topic.text;
  const links = [...(topic.source.includes(FAQ) ? [FAQ_URL] : []), ...(/Chapters? (?:\d, )*(?:\d and )?4|Chapters 4/.test(topic.source) ? [HANDBOOK_URL] : [])];
  return [topic.text, `Source: ${topic.source}.`, ...links].join("\n");
}
