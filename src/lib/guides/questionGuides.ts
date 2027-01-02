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
  /** Text shown above a list. */
  intro?: string[];
  paragraphs?: string[];
  steps?: string[];
  bullets?: string[];
  table?: GuideTable;
  /** Another guide that carries this question further. */
  related?: { slug: string; label: string };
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
  /** Shows a list of the questions near the top. For long guides. */
  jumpList?: boolean;
  /** Set when this guide was reviewed after the shared date. */
  reviewed?: string;
  /** Matching answers on myproduct.life, by address after /rules. */
  answers?: { path: string; label: string }[];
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
  title: "Less Than Half Time Student Loans: What Half Time Means",
  description:
    "Less than half time? How many credits half time is, who decides, and why a term below half time gets no federal Direct Loan payment, with 2026-27 examples.",
  question: "What is half-time enrollment?",
  crumb: "Half-time enrollment",
  answers: [
    { path: "/pell-grant#how-much", label: "How much Pell Grant do I get if I take fewer credits?" },
    { path: "/when-does-financial-aid-disburse", label: "When does financial aid disburse for spring 2027?" },
  ],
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
      related: { slug: "schedule-of-reductions-calculator-2026-27", label: "Schedule of Reductions (SOR) calculator" },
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

const online = figures("full-time-is-6-taking-3-credits");

export const PRIVATE_LOAN_GUIDE: QuestionGuide = {
  slug: "before-a-private-student-loan",
  title: "Before a Private Student Loan: 3 Things to Check First",
  description:
    "Federal loan smaller than you expected? Check three things with your school first, then see how private student loans differ and what rights you have.",
  question: "What should I check before I take a private student loan?",
  crumb: "Before a private loan",
  answer:
    "First, find out if you can still get more federal loan money. Taking fewer credits lowers your federal limit, but a wrong credit count or full-time number can lower it too.",
  sections: [
    {
      heading: "Three things to check with your school",
      steps: [
        "Have you been offered your full federal limit? Estimate it with your own credits, then compare it with your aid offer.",
        "Are you at least half time each term? A term below half time gets no Direct Loan payment. Adding a class could change that.",
        `Did your school use the right numbers? Ask which credits it counted and how many it uses for full time. Taking 3 credits is ${online.share} of full time when full time is 6, but only 25% when full time is 12.`,
      ],
    },
    {
      heading: "How private loans are different",
      bullets: [
        "Interest: federal loans have a fixed rate. Many private loans have a rate that can go up.",
        "Credit: Direct Subsidized and Unsubsidized Loans don't need a credit check or a cosigner. Private lenders usually check credit, and many students need a cosigner.",
        "Trouble paying: federal loans have ways to lower or pause payments. With a private loan, it depends on the lender.",
        "Limits: the federal reduction for taking fewer credits doesn't apply to private loans on any school calendar. The lender sets its own rules.",
      ],
      paragraphs: [
        "The Consumer Financial Protection Bureau says it's generally best to use grants, scholarships, and federal student loans before private loans.",
      ],
    },
    {
      heading: "Your rights with a private student loan",
      bullets: [
        "You must sign a self-certification form before the loan is final. Your school can help you with the numbers on it.",
        "After you're approved, you have 30 days to accept. The lender generally can't change the rate or terms during that time, except for changes the law allows.",
        "After you get the final loan disclosure, you have three business days to cancel. The lender can't send the money until that time is over.",
      ],
    },
    {
      heading: "What to ask your aid office",
      bullets: [
        "Is there any grant, scholarship, or work-study I haven't used?",
        "Have I reached my federal limit for this year?",
        "If I add credits, will you calculate my federal loan again?",
      ],
    },
  ],
  examples: ["full-time-is-6-taking-3-credits", "spring-loan-zero-below-half-time", "one-class-in-spring"].map(example),
  sources: [
    EXAMPLE_SOURCES.faq,
    {
      label: "Consumer Financial Protection Bureau: federal and private student loans",
      url: "https://www.consumerfinance.gov/ask-cfpb/what-are-the-main-differences-between-federal-student-loans-and-private-student-loans-en-545/",
    },
    {
      label: "Consumer Financial Protection Bureau: choose a student loan",
      url: "https://www.consumerfinance.gov/paying-for-college/choose-a-student-loan/",
    },
    {
      label: "12 CFR 1026.48 on eCFR (private student loan rights)",
      url: "https://www.ecfr.gov/current/title-12/chapter-X/part-1026/subpart-F/section-1026.48",
    },
  ],
  audience: "student",
};

const professional = figures("professional-9-credits-each-term");
const profLimit = lookupLimits("g10", "independent", false, false).unsub;

export const NURSING_GUIDE: QuestionGuide = {
  slug: "nursing-professional-degree-loan-limits",
  title: "Is Nursing a Professional Degree for Student Loans?",
  description:
    "MSN, DNP, and DNAP nursing programs are on ED's interim professional degree list for 2026-27. See the loan limits and why the list could still change.",
  question: "Is nursing a professional degree for student loans?",
  crumb: "Nursing loan limits",
  answer: `For now, yes for programs that award an MSN, DNP, or DNAP. They're on the Department of Education's interim list, so the full-time limit is ${usd(profLimit)} a year instead of ${usd(gradLimit)}. The list could change because of a court case.`,
  sections: [
    {
      heading: "Which nursing programs are on the list?",
      table: {
        caption: "Department of Education interim list, last updated October 30, 2026",
        head: ["Degree", "Program", "Code"],
        rows: [
          ["MSN", "Registered Nursing", "51.3801"],
          ["DNP", "Nursing Practice", "51.3818"],
          ["DNAP", "Nurse Anesthetist", "51.3804"],
        ],
      },
      paragraphs: [
        "The MSN and DNP entries also cover other programs that award the same degree and share the first four digits of the code, 51.38.",
        "The list doesn't name nurse practitioner programs, nursing PhDs, post-master's certificates, or bachelor's degrees. A nurse practitioner program that awards an MSN or DNP under a 51.38 code appears to be covered. Ask your school for your program's code and how it's treated.",
      ],
    },
    {
      heading: "Why could this change?",
      paragraphs: [
        "On June 24, 2026, a federal court paused part of the rule that defines a professional degree while a lawsuit continues. The Department then made this interim list, and says it may change as the cases proceed.",
        "The Department also says schools may want to consider using the lower graduate limits during the lawsuit. Your school may offer less than the professional limit.",
      ],
    },
    {
      heading: "What if I take fewer credits?",
      paragraphs: [
        `The limit goes down with your credits. For example, at 9 credits a term when full time is 12, the professional limit becomes ${usd(professional.limit)} for the year.`,
        "If you have the loan limit exception, the earlier limits apply instead. Your school must confirm it.",
      ],
    },
    { heading: "Does this apply to my school's calendar?", bullets: CALENDAR_NOTES },
  ],
  examples: ["professional-9-credits-each-term", "graduate-6-credits-each-term"].map(example),
  sources: [
    {
      label: "Department of Education interim list of professional degrees (updated October 30, 2026)",
      url: "https://fsapartners.ed.gov/knowledge-center/library/electronic-announcements/2026-06-29/update-list-professional-degree-programs-due-court-order-updated-oct-30-2026",
    },
    {
      label: "Court opinion, June 24, 2026: American Association of Nurse Practitioners v. McMahon (copy hosted by Reuters)",
      url: "https://fingfx.thomsonreuters.com/gfx/legaldocs/egpbwybjyvq/06242026studentloan.pdf",
    },
    EXAMPLE_SOURCES.regulation,
    EXAMPLE_SOURCES.faq,
  ],
  audience: "student",
};

const PROGRESS_RULE = {
  label: "34 CFR 668.34 on eCFR (satisfactory academic progress)",
  url: "https://www.ecfr.gov/current/title-34/subtitle-B/chapter-VI/part-668/subpart-C/section-668.34",
};
const PROGRESS_HANDBOOK = {
  label: "2026-27 FSA Handbook, Volume 1, Chapter 1 (academic progress, appeals, and retaking classes)",
  url: "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol1/ch1-school-determined-requirements",
};
/** Credits finished out of credits attempted, as schools count pace. */
const pace = (finished: number, attempted: number) => `${Math.round((finished / attempted) * 100)}%`;
const PACE_CALENDARS = [
  "Credit-hour programs with standard or nonstandard terms: your school checks both your GPA and your pace.",
  "Nonterm, clock-hour, and subscription-based programs: the pace check described here isn't required. Your school still has a grade standard and a maximum time to finish.",
];

export const FAILED_CLASS_GUIDE: QuestionGuide = {
  slug: "failed-class-student-loan",
  title: "Will I Lose Financial Aid If I Fail a Class?",
  description:
    "Not automatically. See how an F affects your FAFSA aid, Pell Grant, and student loans, when you'd pay money back, and if aid covers a retake.",
  question: "Will I lose financial aid if I fail a class?",
  crumb: "Failed a class",
  jumpList: true,
  answers: [
    { path: "/withdraw-from-college-financial-aid", label: "What happens to my financial aid if I withdraw from college?" },
    { path: "/pell-grant#pay-back", label: "Do I have to pay back a Pell Grant?" },
  ],
  reviewed: "2027-01-02",
  answer:
    "Not automatically. Your school checks your GPA and how many of your credits you finish. If one F drops you below its standard, you can lose federal aid until you fix it or win an appeal. If you're still above it, your aid continues.",
  sections: [
    {
      heading: "I just failed a class. What should I do first?",
      intro: ["One bad term doesn't have to end your aid. Start here:"],
      steps: [
        "Find your school's satisfactory academic progress policy. It lists the GPA and pace you need, and when your school checks.",
        "Put your numbers in the checker above.",
        "Look for an email or portal message about your aid status. If you lost aid, it may give an appeal deadline.",
        "Talk to your aid office before you drop, add, or retake a class. Any of those can change your aid.",
      ],
    },
    {
      heading: "Can I still get FAFSA money after failing a class?",
      intro: [
        "Yes, if you still meet your school's satisfactory academic progress standard. It covers federal grants, loans, and work-study. Schools check it after each term or at least once a year. There are two parts.",
      ],
      bullets: [
        "Your grades. Your school sets the GPA you need. In a program longer than two years, you generally need at least a C average, or the standing your school requires to graduate, by the end of your second year.",
        "Your pace. This is the credits you finished divided by the credits you tried. An F counts as tried, but not finished.",
      ],
    },
    {
      heading: "My GPA dropped. Is it too low for financial aid?",
      paragraphs: [
        "Your federal aid doesn't shrink a little each time your GPA drops. What matters is whether you still meet your school's standard at its next check, and each school sets its own.",
        "In the federal handbook's own examples, one four-year school asks for only a 1.50 GPA after the first year. Another always asks for 2.0. So a first-year student who drops from 2.95 to 1.95 is fine on GPA at the first school and below the standard at the second.",
        "State aid and scholarships can have their own GPA rules, so check those too.",
      ],
    },
    {
      heading: "I failed my first semester. When does it count?",
      paragraphs: [
        "At your school's next progress check. Some schools check after every term. In programs longer than a year, others check once a year, so a bad fall may not be judged until spring ends. That gives you a term to bring your numbers up.",
      ],
    },
    {
      heading: "How many classes can you fail before losing financial aid?",
      table: {
        caption: "Example: 24 credits tried in your first year, 3 credits a class, at a school that requires a 67% pace",
        head: ["Classes failed", "Credits finished", "Pace", "Meets 67%?"],
        rows: [
          ["1", "21 of 24", pace(21, 24), "Yes"],
          ["2", "18 of 24", pace(18, 24), "Yes"],
          ["3", "15 of 24", pace(15, 24), "No"],
        ],
      },
      paragraphs: [
        "No federal rule gives a number of classes. Each school sets its own standard, so 67% is only an example. Your GPA is checked too, and even one F can pull it below the minimum, most of all in your first term.",
      ],
    },
    {
      heading: "Do I have to pay back financial aid if I fail a class?",
      intro: [
        "An F you earned by staying in the class to the end doesn't, by itself, mean you owe back your Pell Grant. Federal loans are different: you borrowed that money, so you generally repay it whether you pass or fail.",
        "You could owe money back sooner in these cases:",
      ],
      bullets: [
        "You never started the class. Your school has to refigure your Pell Grant without it.",
        "You withdrew from all your classes, or stopped going to all of them, before finishing more than 60% of the term. Your school works out how much aid you earned, and the rest goes back.",
      ],
    },
    {
      heading: "What if I failed all my classes?",
      paragraphs: [
        "Your school has to find out if you finished the term or stopped going. If you have no passing grades and it can't show you finished, federal guidance tells it to treat you as withdrawn. Some aid may have to go back.",
        "If you did attend to the end, the record of your last day matters. Exams, papers, and other graded work can help show it, so ask your aid office what it accepts.",
      ],
    },
    {
      heading: "Will financial aid pay for me to retake a class?",
      bullets: [
        "You failed it: federal aid can pay for the retake while you still meet your school's standard.",
        "You withdrew from it: same answer. That retake doesn't use up your one repeat of a passed class.",
        "You passed it, even with a D: in a program with terms, aid can pay for one more try. If you fail that try, aid can't pay for a third.",
      ],
    },
    {
      heading: "Does retaking a class erase the F?",
      paragraphs: [
        "Not always for financial aid. Your school's policy says how a retake counts in your GPA and pace, and the retake can count as more credits tried. If your school wipes old grades through academic renewal or amnesty, federal aid rules don't recognize that. Classes that count toward your program still have to be included.",
      ],
    },
    {
      heading: "Does a W or an incomplete affect financial aid?",
      bullets: [
        "A W after the add/drop period counts as credits tried but not finished. It can lower your pace without touching your GPA.",
        "An incomplete counts the way your school's policy says. If you finish the work next term, those credits don't count toward that term's enrollment, and aid can't pay for them again.",
      ],
    },
    {
      heading: "Will the F follow me if I transfer or change majors?",
      paragraphs: [
        "It depends on the school. A new school must count the credits it accepts toward your program as both tried and finished, but it doesn't have to count your old grades in your GPA. If you change majors, your school may leave out classes that don't count toward the new one. Ask before you decide.",
      ],
    },
    {
      heading: "Does failing a class shrink my student loan?",
      paragraphs: [
        "Not by itself. The 2026-27 loan limit follows the credits you were enrolled in, not the credits you passed. The Department of Education says a school \"may not need to reduce the Spring disbursement solely because the student received an earned 'F', incomplete, or no-credit grade in the prior semester.\"",
        "Say full time is 12 credits. You take 12 in fall and fail one 3-credit class. Fall generally still counts as 12, not 9. If you take only 9 in spring, you have 21 of 24, or 88%, for the year. That drop comes from the lighter spring, not from the F.",
        "An F for not attending isn't the same as an F you earned. Your school may not count a class you never started.",
      ],
    },
    {
      heading: "If I lose financial aid, can I get it back?",
      paragraphs: [
        "Yes. You can appeal, if your school takes appeals, or bring your GPA and pace back up to the standard. Federal guidance says that paying for a term yourself or sitting one out isn't enough on its own.",
      ],
      related: { slug: "financial-aid-suspension-sap-appeal", label: "What an appeal needs to say, with a sample letter" },
    },
    {
      heading: "Is academic probation the same as financial aid probation?",
      paragraphs: [
        "No. Academic probation is about staying enrolled. Financial aid probation means you lost aid, appealed, and got it back for a term. You can have one without the other, so check both.",
      ],
    },
    {
      heading: "Can I get financial aid after academic dismissal?",
      paragraphs: [
        "Not while you're out of school. If your school lets you back in, that alone doesn't bring your aid back. Your earlier credits generally still count, so you need to meet the aid standard or win an aid appeal too. Ask if that is a separate form from the one that got you back in.",
      ],
    },
    {
      heading: "My child failed a semester. Does it affect my Parent PLUS loan?",
      paragraphs: [
        "It can. A student either meets the school's standard for all federal aid or for none of it, and that includes a Parent PLUS loan. Ask your child to check their aid status and the next check date, or to give the school permission to talk with you.",
      ],
    },
    {
      heading: "What to ask your aid office",
      bullets: [
        "What GPA and pace do I need, and where am I now?",
        "Is my F recorded as earned, or as not attending?",
        "When is my next progress check?",
        "If I retake this class, will aid cover it?",
        "Will my spring loan change? If so, what percentage did you use?",
      ],
    },
    { heading: "Does the progress check apply to my school's calendar?", bullets: PACE_CALENDARS },
    { heading: "Does the loan reduction apply to my school's calendar?", bullets: CALENDAR_NOTES },
  ],
  examples: ["credits-changed-after-fall-loan-paid", "one-class-in-spring", "first-year-9-credits-each-term"].map(example),
  sources: [
    PROGRESS_RULE,
    PROGRESS_HANDBOOK,
    {
      label: "2026-27 FSA Handbook, Volume 5, Chapter 2 (failing grades and withdrawal)",
      url: "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol5/ch2-steps-return-title-iv-aid-calculation-part-1",
    },
    {
      label: "34 CFR 690.80 on eCFR (Pell Grant changes when you don't start a class)",
      url: "https://www.ecfr.gov/current/title-34/subtitle-B/chapter-VI/part-690/subpart-G/section-690.80",
    },
    { ...EXAMPLE_SOURCES.faq, label: `${EXAMPLE_SOURCES.faq.label}, question 18` },
  ],
  audience: "student",
};

export const PROGRESS_APPEAL_GUIDE: QuestionGuide = {
  slug: "financial-aid-suspension-sap-appeal",
  title: "SAP Appeal: Letter Example, Form, and What to Say",
  description:
    "Lost financial aid for grades? See what a SAP appeal letter needs to say, a sample letter, what the form asks for, and what to do if you're denied.",
  question: "How does a SAP appeal work, and what should my letter say?",
  crumb: "SAP appeal",
  answers: [
    { path: "/withdraw-from-college-financial-aid", label: "What happens to my financial aid if I withdraw from college?" },
    { path: "/pell-grant#not-eligible", label: "Why am I not eligible for a Pell Grant?" },
  ],
  reviewed: "2027-01-01",
  answer:
    "A SAP appeal asks your school to give back your federal aid after you fell below its standard for grades or finished credits, called satisfactory academic progress (SAP). Your letter needs to say why it happened and what has changed. Not every school takes appeals. If yours doesn't, you can get aid back by meeting the standard again.",
  sections: [
    {
      heading: "Warning, suspension, or probation: what does my status mean?",
      table: {
        caption: "Satisfactory academic progress (SAP) statuses. Your school may use slightly different names.",
        head: ["Status", "Can I get federal aid?", "What happens next"],
        rows: [
          ["Warning", "Yes, for one more term", "Meet the standard by the end of the term. You don't have to appeal to get this status."],
          ["Suspension", "No", "Appeal, if your school allows it, or meet the standard again."],
          ["Probation", "Yes, for one term", "Your appeal was approved. Meet the standard, or follow the academic plan your school set."],
        ],
      },
      paragraphs: [
        "Not every school gives a warning. Only schools that check progress every term can use it, and they don't have to. At other schools, you can go straight to losing aid.",
      ],
    },
    {
      heading: "What are good reasons for a SAP appeal?",
      intro: ["Federal rules name three:"],
      bullets: ["The death of a relative", "Your own injury or illness", "Other special circumstances, which your school decides"],
    },
    {
      heading: "What does a SAP appeal letter need to say?",
      intro: [
        "Two things, under federal rules: why you didn't meet the standard, and what has changed so you can meet it at the next check. The second part is easy to leave out. In a federal handbook example, a school turns down a student who had trouble concentrating after high school but showed nothing that had changed.",
        "Your school picks the form, the deadline, and the proof it wants. A clear letter usually covers:",
      ],
      steps: [
        "What happened, and when. Match the dates to the terms where your grades dropped.",
        "How it affected your classes.",
        "What is different now, such as treatment, a new work schedule, or tutoring.",
        "Your plan for the next term: which classes, how many credits, and what help you'll use.",
        "The proof your school asks for.",
      ],
    },
    {
      heading: "SAP appeal letter example",
      intro: ["This is a made-up sample. Use it to see the order, then write your own facts in your own words."],
      paragraphs: [
        "\"I am asking for a review of my financial aid suspension for spring 2027. In fall 2026 I tried 12 credits and finished 6. In October I had surgery and missed four weeks of class. I could not catch up in two courses.\"",
        "\"My doctor cleared me to return on December 10. My letter from the clinic is attached. I have also met with my advisor.\"",
        "\"This spring I plan to take 9 credits, including one of the courses I did not finish. I will use the tutoring center each week. With this plan I expect to meet the school's GPA and credit standard at the next check.\"",
        "The first part says why it happened. The second says what has changed. The third shows how you'll meet the standard.",
      ],
    },
    {
      heading: "Where do I get the SAP appeal form?",
      paragraphs: [
        "From your own school. Each school that takes appeals decides what you have to send, so another school's form won't work. Look on the financial aid page for \"SAP appeal\" or \"satisfactory academic progress,\" or ask the aid office.",
        "Before you start, ask for three things: the deadline, the proof they accept, and whether you owe tuition while you wait for a decision.",
      ],
    },
    {
      heading: "What if my appeal is approved?",
      paragraphs: [
        "You're usually on probation and can get aid for one term. Then your school checks again. If it will take longer than a term to catch up, the school can set an academic plan, and you keep aid while you follow it.",
      ],
    },
    {
      heading: "What if my appeal is denied, or my school doesn't take appeals?",
      paragraphs: [
        "You can still get aid back by meeting your school's GPA and pace again. Your school's policy has to explain how.",
        "Federal guidance says that paying for classes yourself or sitting out a term isn't enough on its own. What counts is where your GPA and pace end up.",
      ],
    },
    {
      heading: "Can I run out of time to finish?",
      paragraphs: [
        "Yes. For an undergraduate credit-hour program, federal aid stops once you can't finish within 150% of its published length. For a 120-credit degree, that's 180 credits tried. Graduate programs set their own limit. If your school takes appeals, you can appeal this too.",
      ],
    },
    {
      heading: "Not sure how one F affects you?",
      related: { slug: "failed-class-student-loan", label: "Will I lose financial aid if I fail a class?" },
    },
    { heading: "Does this apply to my school's calendar?", bullets: PACE_CALENDARS },
  ],
  examples: [],
  sources: [PROGRESS_RULE, PROGRESS_HANDBOOK],
  audience: "student",
};

export const QUESTION_GUIDES = [HALF_TIME_GUIDE, PARENT_PLUS_GUIDE, FORMULA_GUIDE, PRIVATE_LOAN_GUIDE, NURSING_GUIDE, FAILED_CLASS_GUIDE, PROGRESS_APPEAL_GUIDE];
export const guideUrl = (g: QuestionGuide) => `https://sor.myproduct.life/guides/${g.slug}`;
