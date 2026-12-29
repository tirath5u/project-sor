import type { StudentForm } from "@/components/student/shared";
import type { Reading } from "./read-question";
import type { TopicId } from "./topics";

/** Pages Ed can point to under an answer. The server sends only a name from this list, never an address. */
export const NEXT_LINKS = {
  sameCredits: { to: "/student", label: "Change these credits in the student estimate" },
  estimate: { to: "/student", label: "Estimate your own limit" },
  schoolNumbers: { to: "/student/advanced", label: "Add your school's numbers" },
  exception: { to: "/student/loan-limit-exception", label: "Check the interim exception" },
  examples: { to: "/examples", label: "See worked examples" },
  halfTime: { to: "/guides/what-is-half-time-enrollment", label: "What counts as half time" },
  failedClass: { to: "/guides/failed-class-student-loan", label: "What a failed class does to your loan" },
  parentPlus: { to: "/guides/parent-plus-loan-limits-2026-27", label: "Parent PLUS limits" },
  graduate: { to: "/guides/graduate-student-loans-2026-27", label: "Graduate loan limits" },
  privateLoan: { to: "/guides/before-a-private-student-loan", label: "Before you take a private loan" },
  limits: { to: "/guides/federal-student-loan-limits-2026-27", label: "Loan limits for 2026-27" },
  formula: { to: "/guides/sor-calculation-formula", label: "How the percentage works" },
  howItWorks: { to: "/guides/less-than-full-time-student-loan-reduction", label: "How the reduction works" },
} as const;
export type NextLink = keyof typeof NEXT_LINKS;
/** The student's own level and credits, so the estimate page opens on their case and not on a sample. */
export type SameCredits = Pick<StudentForm, "programLevel" | "gradeLevel" | "dependency" | "fallCredits" | "springCredits" | "fullTimeCreditsPerTerm">;
export type Next = { links: NextLink[]; credits?: SameCredits };

const guides: Partial<Record<TopicId, NextLink>> = {
  belowHalfTime: "halfTime", failedClass: "failedClass", parentPlus: "parentPlus", parentPlusDenied: "parentPlus",
  gradPlus: "graduate", countedFullTime: "graduate", interimException: "exception", exceptionLength: "exception", transferOrProgramChange: "exception",
  privateLoans: "privateLoan", limitAmounts: "limits", lifetimeLimit: "limits", rounding: "formula", exactCredits: "formula", yearNotSemester: "formula",
};
/** Answers that need no next step here: another subject, a goodbye, or a privacy question. */
const alone = new Set<TopicId>(["outOfScope", "pell", "thanks", "sharedPrivacy"]);
/** Cases the student estimate cannot work out, so it is not offered. */
const notForEstimate = new Set<TopicId>(["clockHour", "nonterm", "unequalTerms", "equalNineWeekTerms", "calendarUnclear", "subscription", "remainingPeriod", "withdrawal", "stoppedGoing", "parentPlus", "parentPlusDenied", "codReporting"]);

/** The estimate page handles one fall and one spring with the same full-time number, and nothing else. */
function sameCredits(r: Reading, fullTimeYear: number): SameCredits | undefined {
  const { terms, level } = r;
  if (!level || terms?.length !== 2 || r.summer || r.singleTermLoan || r.interimException || r.loanWasPaid) return;
  if ([r.costOfAttendance, r.otherAid, r.financialNeed, r.gradPlusRequest, r.alreadyPaid, r.lifetimeLeft, r.owedBefore].some((x) => x !== undefined) || r.notSubsidized) return;
  const fullTime = fullTimeYear / 2;
  if (terms.some((t) => t.fullTime !== undefined && t.fullTime !== fullTime)) return;
  const undergraduate = level === "undergraduate";
  if (undergraduate && (!r.year || !r.dependency)) return;
  return {
    programLevel: undergraduate ? "undergraduate" : "graduate",
    gradeLevel: !undergraduate ? (level === "professional" ? "g10" : "g8") : r.year === "first" ? "g1" : r.year === "second" ? "g2" : "g3",
    dependency: undergraduate ? r.dependency! : "independent",
    fallCredits: String(terms[0]!.credits), springCredits: String(terms[1]!.credits), fullTimeCreditsPerTerm: String(fullTime),
  };
}

/** At most two links that fit the answer: one tool, then one page that explains it. */
export function nextFor(topics: readonly TopicId[], reading?: Reading, estimate?: { fullTimeYearCredits: number }): Next {
  if (topics.some((id) => alone.has(id))) return { links: [] };
  const guide = topics.map((id) => guides[id]).find(Boolean);
  if (reading && estimate) {
    const credits = sameCredits(reading, estimate.fullTimeYearCredits);
    const second = guide ?? (reading.level === "undergraduate" ? "formula" : "graduate");
    return credits ? { links: ["sameCredits", second], credits } : { links: ["schoolNumbers", second] };
  }
  if ((reading?.calendar && reading.calendar !== "standardTerms") || topics.some((id) => notForEstimate.has(id))) return { links: [guide ?? "howItWorks"] };
  if (!topics.length || topics.includes("start")) return { links: ["estimate", "examples"] };
  return { links: ["estimate", guide ?? "howItWorks"] };
}

/** Held in this page's memory only, from the click until the estimate opens. It is never in the address or saved. */
let held: SameCredits | undefined;
export const holdCredits = (credits: SameCredits | undefined) => { held = credits; };
export const heldCredits = () => held;
