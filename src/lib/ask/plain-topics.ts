import type { TopicId } from "./topics";

// Picks a reviewed answer by the words in the question, for when the AI service gives nothing usable.
// Only plain matches are listed. Anything else returns null, and Ed says it could not read the question.
const matches: [TopicId, RegExp, RegExp?][] = [
  ["sharedPrivacy", /\b(?:need|send|share|give|upload)\b.*\b(?:ssn|social security|transcript|student id)\b/],
  ["parentPlusDenied", /\b(?:denied|turned down|rejected)\b.*\bplus\b|\bplus\b.*\b(?:denied|turned down|rejected)\b/],
  ["parentPlus", /\bparent plus\b/],
  ["whichLoans", /\b(?:which|what (?:types?|kinds?) of) loans?\b.*\b(?:reduc\w*|cut|affected|lower\w*)\b|\bsubsidized\b.*\b(?:or|and)\b.*\bunsubsidized\b|\bunsubsidized\b.*\b(?:or|and)\b.*\bsubsidized\b/, /\bhow much\b|\bdifference\b|\bamounts?\b/],
  ["privateLoans", /\b(?:private|state) (?:student )?loans?\b/],
  ["pell", /\bpell\b/],
  ["outOfScope", /\b(?:interest rate|repay\w*|forgive\w*|pslf|default(?:ed)?|consolidat\w*|weather|pizza|fafsa|work[- ]study|scholarships?)\b/],
  ["clockHour", /\bclock[- ]?hours?\b/],
  ["nonterm", /\bnon-?\s?term\b/],
  ["subscription", /\bsubscription\b/],
  ["withdrawal", /\bwithdr[ae]w\w*\b|\bdrop(?:ped|ping)? out\b|\b(?:drop\w*|leave) (?:all|every\w*)\b/, /exception|grandfather|legacy/],
  ["transferOrProgramChange", /\b(?:transfer\w*|(?:switch\w*|chang\w*)\b.{0,30}\b(?:schools?|programs?|majors?|colleges?))\b/],
  ["exceptionLength", /\b(?:how long|when)\b.*\b(?:last|end|expire|run out)\w*\b.*|\bexception\b.*\b(?:last|end|expire)s?\b/, /^(?!.*\b(?:exception|grandfather\w*|legacy)\b)/],
  ["gradPlus", /\bgrad(?:uate)? plus\b/],
  ["interimException", /\bexception\b|\bgrandfather\w*\b|\blegacy\b/],
  ["subVsUnsub", /\bdifference\b.*\bsub(?:sidized)?\b.*\bunsub|\bdifference\b.*\bunsub\w*\b.*\bsub|\bwhat (?:is|are|does) (?:an? )?(?:un)?subsidized\b/],
  ["winterSession", /\b(?:winter|january|j)[- ]?(?:session|term|class(?:es)?|intersession)\b.*\bcounts?\b|\bcounts?\b.*\b(?:winter session|j[- ]?term)\b|\b(?:intersession|mini-?session)s?\b/],
  ["separatePeople", /\b(?:wife|husband|spouse|brother|sister|sibling|twins?)\b.*\b(?:limits?|share|separate|each|both)\b/],
  ["fullAmount", /\bhow many more (?:credits?|class(?:es)?|units?|hours?)\b.*\b(?:full|max\w*|whole)\b/],
  ["stoppedGoing", /\bstop(?:ped|ping)? (?:going|attending|showing up)\b|\bnever (?:went|attended)\b|\bquit going\b/, /\b(?:one|a|1|my \w+) class\b/],
  ["repeatedClass", /\b(?:repeat\w*|retak\w*|retook)\b/],
  ["auditedClass", /\baudit(?:ed|ing|s)?\b.*\b(?:class(?:es)?|courses?|credits?|count\w*)\b/],
  ["failedClass", /\bfail(?:ed|ing)?\b|\bincompletes?\b/],
  ["alreadyPaid", /\b(?:give|pay|send) (?:the |my |any |some )?(?:money|it|loan)?\s*back\b/],
  ["singleTerm", /\b(?:one|single)[- ](?:term|semester) loan\b/],
  ["belowHalfTime", /\b(?:below|less than|under) half[- ]?time\b|\benough (?:credits )?to get (?:a|any) loan\b/],
  ["lowerOffer", /\b(?:school|college|aid office)\b.*\b(?:offer\w*|gave|giving|says?)\b.*\b(?:less|lower|smaller|different)\b.*\b(?:than|from)\b/, /\bplus\b/],
  ["familyIncome", /\b(?:parents?'?|family|household|mom|dad)\b.*\b(?:income|money|earn\w*|salary|make|makes)\b|\bfinancial need\b/, /\bplus\b|\bback\b|\bgiv(?:e|es|ing)\b|\bgift\b/],
  ["noWaiver", /\b(?:way around|get around|avoid|appeal|waive[rd]?|fight|opt out)\b/, /\bclass(?:es)?\b|\bcredits?\b|\bsap\b/],
  ["unusedAmount", /\b(?:rest|part|unused|leftover|money)\b.*\b(?:next year|carr(?:y|ies) over|roll over|later)\b|\blose the (?:money|rest)\b/],
  ["schoolChecks", /\b(?:do|should) i (?:have|need) to (?:tell|report|do anything)\b|\bhow (?:does|will) (?:the|my) school know\b/],
  ["whoIsCovered", /\b(?:apply|applies|reduced|happen)\b.*\b(?:online|grad(?:uate)?|law|med(?:ical)?|dental|returning)\b|\b(?:online|grad(?:uate)?|law|med(?:ical)?|dental|returning) (?:students?|school|classes)\b.*\b(?:reduced|apply|too|same)\b|\bis it the same for\b/, /\bplus\b|\bcounts?\b/],
  ["startDate", /\bwhen did (?:this|it|the rule)\b.*\bstart|\b(?:affect|reduce|change)s?\b.*\bloans? (?:that )?i (?:already|took|got|had)\b|\blast year'?s? loans?\b/],
  ["creditsThatCount", /\bonline (?:class(?:es)?|courses?)\b.*\bcount\b/],
  ["creditsThatCount", /\b(?:co-?ops?|internships?|electives?|remedial)\b.*\b(?:count|credits?|full[- ]?time)\b|\bdo\b.*\belective\b.*\bcount\b/],
  ["midYearChange", /\b(?:go (?:back )?up|increase|get more)\b.*\b(?:more|add\w*|extra) (?:class(?:es)?|courses?|credits?)\b/],
  ["checkMySchool", /\bwho (?:do|should|can) i (?:call|ask|talk to|contact|email)\b/],
  ["futureChange", /\b(?:permanent|temporary|go away|going away|forever|every year|next year too)\b/],
  ["belowHalfTime", /\b(?:least|minimum|fewest|lowest|how many)\b.*\b(?:credits?|class(?:es)?|units?)\b.*\bloans?\b/, /\bfull\b/],
  ["fullAmount", /\bhow (?:do|can) i (?:get|keep) (?:the |my )?(?:full|whole|max\w*)\b/, /\bexception\b/],
  ["rounding", /\bround(?:s|ed|ing)?\b/],
  ["exactCredits", /\bbrackets?\b|\bthree[- ]quarter/],
  ["fullTimeDefinition", /\bhow many (?:credits?|hours|units|classes)\b.*\bfull[- ]?time\b/, /\bhow much\b|\bif\b/],
  ["fullTimeDefinition", /\b(?:who|what)\b.*\b(?:counts? as|decides?|sets?|considered|is)\b.*\bfull[- ]?time\b/, /\bhow much\b|\bif\b/],
  ["codReporting", /\bcod\b|\bcommon origination\b/],
  ["costOfAttendance", /\bcost of attendance\b|\bcoa\b/],
  ["lifetimeLimit", /\b(?:lifetime|aggregate)\b/],
  ["midYearChange", /\b(?:add|drop|change)(?:s|ped|ed|ing|ping)?\b.*\b(?:class(?:es)?|courses?|credits?|enrollment)\b/],
  ["summer", /\bsummer\b/, /2025|last/],
  ["yearNotSemester", /\bper (?:semester|term)\b.*\byear\b|\beach (?:semester|term)\b.*\bor\b.*\byear\b/],
  ["distribution", /\b(?:split|divided?|spread)\b|\b(?:spring|fall)\b.*\b(?:smaller|less|lower)\b.*\b(?:than )?(?:spring|fall)\b/],
  ["checkMySchool", /\b(?:school|aid office)\b.*\b(?:right|correct\w*|wrong|mistake)\b/],
  ["limitAmounts", /\bwhat(?:'?s| is| are)\b.*\blimits?\b/, /reduced|\bsor\b/],
  ["whyReduced", /\bwhy\b.*\b(?:loans?|cut|less|smaller|reduc\w*)\b|\b(?:legal|allowed to do (?:this|that))\b/],
  ["overview", /\bschedule of reductions?\b|\bsor\b|\breduced (?:annual )?loan limits?\b|\bwhat(?:'?s| is) this\b.*\b(?:rule|reduction|limit)\b/],
];

export function pickTopic(latest: string): TopicId | null {
  const t = latest.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
  // These carry numbers but ask how a rule works, not for an amount.
  if (!/\bhow much\b|\bborrow\b|\$/.test(t) && t.length <= 300) {
    if (/\b(?:first|second|last) (?:\d{1,2}|seven|eight|five)[- ]weeks?\b|\b(?:\d{1,2}|seven|eight|five)[- ]week (?:class(?:es)?|courses?|sessions?)\b|\bmini-?mesters?\b/.test(t)) return /\bfull[- ]?time\b/.test(t) && !/\breduc|\bapply\b/.test(t) ? "sessionsFullTime" : "modules";
    if (/\b(?:still|be|am i|considered|counted? as) (?:be |considered )?full[- ]?time\b/.test(t) && /\?|\bright\b|\bcan i\b|\bam i\b/.test(t) && !/\bloan (?:amount|limit)\b|\b(?:fall|spring)\b/.test(t)) return "fullTimeDefinition";
  }
  // These give credits, but the answer is the same whatever the amount.
  if (/\b(?:dissertation|thesis)\b.*\bfull[- ]?time\b|\bfull[- ]?time\b.*\b(?:dissertation|thesis)\b/.test(t) && !/\bfull[- ]?time (?:is|=) \d|\b\d+ (?:credits? )?is full[- ]?time\b|\bhow much\b/.test(t)) return "countedFullTime";
  if (/\b(?:1[3-9]|2\d) (?:credits?|units?|hours?)\b.*\b(?:get|borrow|receive) (?:any |even )?(?:more|extra|a (?:bigger|larger|higher))\b/.test(t) && !/\b(?:grad\w*|masters?|phd|law|summer|fall|spring|less|fewer|year)\b/.test(t)) return "moreThanFullTime";
  // Someone who gave credits or dollars asked about their own case, which a general answer could miss.
  if (/\d\s*(?:credits?|hours?|units?)\b|\$\s?\d|(?<![\d-])\d{1,2}(?![\d-])\D+(?<![\d-])\d{1,2}(?![\d-])/.test(t) || t.length > 300) return null;
  if (/^(?:hi|hello|hey)(?: there| ed)?[\s.!]*$/.test(t)) return "start";
  if (/^(?:thanks|thank you|thx|ty)(?: so much| ed)?[\s.!]*$/.test(t)) return "thanks";
  const found = matches.filter(([, yes, no]) => yes.test(t) && !no?.test(t)).map(([id]) => id);
  return found[0] ?? null;
}

export const couldNotRead = "I could not read that question just now. You can send it again, or give me the facts in this order and I will work out your limit:\n- Your level (for example, dependent sophomore or graduate student)\n- Your credits for each term\n- How many credits your school counts as full time\n\nFor example: graduate student, 6 credits in fall and 6 in spring, 9 is full time.";
