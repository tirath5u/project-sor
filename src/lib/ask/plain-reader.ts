import { Reading } from "./read-question";
import { factsInEnglish } from "./spanish";

// Reads an ordinary "how much can I borrow" question without the AI service, for when that service gives no usable form.
// It must account for every number the student wrote. If any number or detail is unclear, it returns null and Ed does not guess.

const season = "(?:fall|autumn|winter|spring|summer)";
const unit = "(?:\\s*-?\\s*(?:credit hours?|credits?|hours?|hrs?|units?))";
const small = "(\\d{1,2}(?:\\.\\d+)?)";
const numberWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen"];
const dollars = (text: string) => Number(text.replace(/[$,\s]/g, ""));

/** Cases the calculator does not cover, or wording that could change what a number means. */
const unclear = /\b(?:clock[- ]?hours?|non-?\s?terms?|non-?\s?standard|subscription|modules?|weeks?|last (?:year|yr)|previous|prior year|transfer\w*|withdr\w+|graduat(?:e|ing) in|remaining period|pell|parent plus|private loans?|if|instead|or|percent|unless|except for|not sure|don'?t know|a year)\b|[%?].*\bwhat about\b/i;

export function readPlainly(written: string[]): Reading | null {
  const messages = written.map(factsInEnglish);
  // A follow-up such as "thanks" or "is that right" is not asking for the amount again.
  if (messages.length > 1 && !/\d|\bdepend[ae]nt\b|\bindepend[ae]nt\b|^\s*(?:yes|yeah|yep|no|nope)\b[\s.!]*$|\b(?:freshman|sophomore|junior|senior|grad\w*|undergrad\w*)\b/i.test(messages.at(-1)!)) return null;
  let t = ` ${messages.join(" . ").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ")} `;
  // "Full time in fall 12 credits and half time in spring 6" labels the student's own credits, so the labels are dropped.
  const labeled = new RegExp(`\\b(full|half|part)[- ]?time (?:in |for )?(?:the )?(${season}),? (?:with |at )?${small}${unit}?(?![\\d.])`, "g");
  if ([...t.matchAll(labeled)].length > 1 && [...t.matchAll(labeled)].some((m) => m[1] !== "full")) t = t.replace(labeled, "$3 credits in $2");
  const all = t;
  const has = (pattern: RegExp) => pattern.test(all);
  // A second question in the same message needs more than an amount.
  if (has(/\bwhy\b|\bwho\b|\bwhen\b|\binterest\b|\brepay\w*|\bpay (?:it |them |my \w+ )?back\b/)) return null;

  // Dates that are not credits. The exception's own dates are read before they are removed.
  const datesOfException = has(/\bjune 30,? 2026\b/) && has(/\bloans? (?:was |were )?(?:made|disbursed)?[^.]*before july 1,? 2026\b/) && !has(/\b(?:not|never|no)\b[^.]*\bjune 30\b/);
  t = t.replace(/\b(?:june 30|july 1),? 2026\b/g, " ").replace(/\b20\d\d\s*[-/]\s*(?:20)?\d\d\b/g, " ").replace(/\b(fall|spring|summer|winter|in|for|year) 202[67]\b/g, "$1 ");

  const level = {
    professional: has(/\b(?:law|medical|med|dental|vet|veterinary|optometry) (?:student|school)\b|\bprofessional (?:student|degree)\b/) && !has(/\bnot (?:a |in a )?professional\b/),
    graduate: has(/\b(?:grad|graduate) (?:student|school|program)\b|(?:^|[\s,.:])(?:grad|graduate)[\s,.]|\bmaster'?s?\b|\bph\.?d\b|\bdoctoral\b|\bdoctorate\b|\bmba\b|\bmsw\b/) || /^\s*graduate (?:taking|with|enrolled)\b/.test(all),
    undergraduate: has(/\bunder-?grad(?:uate)?\b|\bfresh(?:man|men)\b|\bsophomore\b|\bjunior\b|\bsenior\b/),
  };
  // Only undergraduates are "dependent" for loan limits, so "first year, dependent" gives the level.
  if (!level.professional && !level.graduate && has(/\bdepend[ae]nt\b/) && has(/\b(?:first|second|third|fourth|fifth|1st|2nd|3rd|4th|5th)[- ]year\b/)) level.undergraduate = true;
  const levels = (Object.keys(level) as (keyof typeof level)[]).filter((k) => level[k]);
  if (levels.length !== 1) return null;
  const years = [
    has(/\bfresh(?:man|men)\b|\b(?:first|1st)[- ]year\b/) && "first",
    has(/\bsophomore\b|\b(?:second|2nd)[- ]year\b/) && "second",
    has(/\bjunior\b|\bsenior\b|\b(?:third|3rd|fourth|4th|fifth|5th)[- ]year\b/) && "thirdOrHigher",
  ].filter(Boolean);
  if (years.length > 1) return null;
  const dependent = has(/\bdepend[ae]nt\b/), independent = has(/\bindepend[ae]nt\b/);
  if (dependent && independent) return null;
  t = t.replace(/\b(?:first|second|third|fourth|fifth|1st|2nd|3rd|4th|5th)[- ]year\b/g, " ").replace(/\bfall loan\b/g, "loan");

  const exceptionNo = has(/\b(?:not|no|without|don'?t have)\b[^.,;]{0,30}\binterim exception\b/);
  const exceptionYes = !exceptionNo && (datesOfException || has(/\b(?:under|have|has|with|confirmed|qualif\w+ for)\b[^.,;]{0,25}\b(?:interim )?exception\b/));
  if (!exceptionNo && !exceptionYes && has(/\bexception\b|\bgrandfather\w*|\blegacy\b/)) return null;

  const facts: Record<string, unknown> = {};
  const take = (pattern: RegExp, use: (found: RegExpExecArray) => boolean | void) => {
    const found = pattern.exec(t);
    if (!found || use(found) === false) return false;
    t = t.slice(0, found.index) + " , " + t.slice(found.index + found[0].length);
    return true;
  };

  // Dollars.
  const money = "\\$\\s?(\\d[\\d,]*)";
  take(new RegExp(`\\b(?:disbursed|paid(?: out)?|received|got)\\s+(?:half|50%)\\s+(?:of\\s+)?(?:\\w+\\s+){0,3}?${money}(?:\\s+(?:annual|yearly))?`), (m) => { facts.alreadyPaid = Math.round(dollars(m[1]!) / 2); });
  take(new RegExp(`\\b(?:cost of attendance|coa|budget)\\s*(?:is|of|:|=)?\\s*${money}`), (m) => { facts.costOfAttendance = dollars(m[1]!); });
  take(new RegExp(`${money}[^.;$]{0,40}\\b(?:left|remain\\w*)\\b`), (m) => { facts.lifetimeLeft = dollars(m[1]!); }) ||
    take(new RegExp(`\\b(?:left|remaining|only)\\b[^.;$\\d]{0,25}${money}(?=[^.;$]{0,40}\\b(?:left|remain|aggregate|lifetime))`), (m) => { facts.lifetimeLeft = dollars(m[1]!); });
  if (facts.lifetimeLeft !== undefined && !has(/\baggregate\b|\blifetime\b|\bloan cap\b/)) return null;
  if (facts.alreadyPaid === undefined && !has(/\b(?:not|never|hasn'?t|haven'?t|isn'?t|wasn'?t) (?:been |yet )?(?:paid|disbursed|received|gotten)\b/)) {
    take(new RegExp(`\\bloan (?:of |for )?${money} (?:was|has been|got|is) (?:already )?(?:paid|disbursed)(?: out)?`), (m) => { facts.alreadyPaid = dollars(m[1]!); }) ||
      take(new RegExp(`\\b(?:already (?:got|received|paid|disbursed)|(?:was |were )?(?:paid out|disbursed)|received)\\s*${money}`), (m) => { facts.alreadyPaid = dollars(m[1]!); });
  }
  if (has(/\bno other aid\b|\bno other (?:grants|scholarships)\b/)) facts.otherAid = 0;
  if (/\$/.test(t)) return null;

  // Spelled-out numbers count only where they give credits or a number of terms.
  t = t.replace(new RegExp(`\\b(${numberWords.join("|")})\\b(?=${unit}|[- ]${season}|[- ]is full|[- ]${small}-credit|[- ]terms?\\b|[- ]semesters?\\b|[- ]quarters?\\b)`, "g"), (word) => String(numberWords.indexOf(word)));
  const howMany = new Set<number>();
  let fullTimes = 0;
  // "Two 12-credit semesters" gives the full-time number and the number of terms.
  take(/\b(?:([2-4])[- ])?(\d{1,2})-(?:credit|hour|unit) (?:terms?|semesters?|quarters?|trimesters?)\b/, (m) => { if (m[1]) howMany.add(Number(m[1])); facts.fullTimePerTerm = Number(m[2]); fullTimes++; });
  while (take(/\b([2-4])[- ](?:regular )?(?:terms?|semesters?|quarters?|trimesters?)(?: (?:academic )?year)?\b/, (m) => { howMany.add(Number(m[1])); })) { /* take each one */ }
  if (howMany.size > 1) return null;
  t = t.replace(/\b1[- ](?:term|semester)\b/g, " ");

  // Half time never changes the yearly percentage, and half of full time is the rule Ed already uses.
  take(new RegExp(`\\bhalf[- ]?time(?: is| =)? ${small}${unit}?`), () => {});

  // Full time, for a term or for the year.
  const gap = "(?:(?!\\b(?:fall|autumn|winter|spring|summer|and|but|taking|enrolled)\\b)[^\\d.,;?!$]){0,45}?";
  const fullTime = (n: number, after: string) => {
    if (n <= 0 || n > 60) return false;
    if (/^[^.,;?!]{0,30}\byear\b/.test(after) || n >= 24) facts.fullTimePerYear = n; else facts.fullTimePerTerm = n;
  };
  // "Full time is 12 each term"; also takes the words that follow, so "each term" is not read as enrolled credits.
  const span = "(?:\\s*(?:for the|per|a|an|each|every|in (?:a|each|every)))?(?:\\s*(?:regular|academic|school))?(?:\\s*(?:term|semester|quarter|trimester|year)s?\\b)?";
  while (take(new RegExp(`\\bfull[- ]?time${gap}${small}${unit}?${span}`), (m) => fullTime(Number(m[1]), m[0].slice(m[0].lastIndexOf(m[1]!)) + (/^\s*(?:for the )?[^.,;?!]{0,20}\byear\b/.test(t.slice(m.index + m[0].length)) ? " year" : "")))) fullTimes++;
  while (take(new RegExp(`${small}${unit}?(?: per term| a term)?(?: is| are| =| counts? as| for)? (?:considered )?full(?:[- ]?time|(?=\\s*[.,;]|\\s*$))${span}`), (m) => fullTime(Number(m[1]), m[0]))) fullTimes++;
  if (fullTimes > 1) return null;

  // What is left must be enrolled credits.
  if (unclear.test(t) || /\bfull[- ]?time\b/.test(t.replace(/\b(?:less than|not|under|below) full[- ]?time\b/g, ""))) return null;
  t = t.replace(/\bautumn\b/g, "fall");
  const credits = new Map<string, number>();
  let clash = false;
  const words = "(?:\\s*(?:in|for|during|this|next|the|to|a|my|required|of|at)\\b)*\\s*";
  // "Drops spring to 6 credits" replaces what was planned for that term, so it is read first and wins.
  const changed = new Set<string>();
  while (take(new RegExp(`\\b(?:drop\\w*|chang\\w*|cut\\w*|went|add\\w*)\\s+(?:my |the )?(${season})\\s+(?:down |up )?(?:from ${small}${unit}? )?to ${small}${unit}?`), (m) => {
    if (changed.has(m[1]!)) clash = true;
    changed.add(m[1]!); credits.set(m[1]!, Number(m[3]));
  })) { /* take each one */ }
  while (take(new RegExp(`\\b(${season}):\\s*${small}${unit}?`), (m) => {
    if (credits.has(m[1]!)) clash = true; else credits.set(m[1]!, Number(m[2]));
  })) { /* take each one */ }
  while (take(new RegExp(`${small}${unit}?${words}(${season})\\b`), (m) => {
    if (changed.has(m[2]!)) return;
    if (credits.has(m[2]!)) clash = true; else credits.set(m[2]!, Number(m[1]));
  })) { /* take each one */ }
  if (clash) return null;
  // Dropping a whole term or everything is not a change to a new number of credits.
  if (/\bdropp?\w*\s+(?:out|all|every\w*|my|the|both|fall|winter|spring|summer)\b/.test(t)) return null;

  const one = /\b(?:only|just)\b[^.;,]{0,25}\b(?:fall|winter|spring)\b(?: term| semester)?|\bjust (?:that |the )?one (?:term|semester)\b|\b(?:single|one)[- ](?:term|semester) loan\b/.test(all) && !credits.size;
  let terms: { credits: number }[] = [];
  if (credits.size) {
    terms = ["fall", "winter", "spring"].filter((name) => credits.has(name)).map((name) => ({ credits: credits.get(name)! }));
    if (credits.has("summer")) facts.summer = { credits: credits.get("summer") };
    const total = credits.size;
    if (terms.length < 2 || (howMany.size && ![terms.length, total].includes([...howMany][0]!))) return null;
  } else if (one) {
    if (!take(new RegExp(`${small}${unit}`), (m) => { terms = [{ credits: Number(m[1]) }]; })) return null;
    facts.singleTermLoan = true;
  } else if (!take(new RegExp(`${small}${unit}? (?:and|then) ${small}(?:${unit}|(?=\\s*[.,;]|\\s*$))`), (m) => { terms = [{ credits: Number(m[1]) }, { credits: Number(m[2]) }]; return !howMany.size || howMany.has(2); })
    && !take(new RegExp(`${small}${unit}?(?: in| for)? (?:(?:both|each|every|per|a) (?:of (?:the |my )?)?(?:term|semester|quarter|trimester)s?\\b|(?:each|both) of(?=\\s*(?:the\\s*)?,))`), (m) => {
    // Quarters can mean three or four in a year, so the student has to say how many.
    if (/quarter|trimester/.test(m[0]) && !howMany.size) return false;
    terms = Array.from({ length: [...howMany][0] ?? 2 }, () => ({ credits: Number(m[1]) }));
  })) return null;
  // Any number not used above means part of the question was not understood.
  if (/\d/.test(t) || terms.some((term) => term.credits > 30)) return null;

  return Reading.parse({
    topics: one ? ["singleTerm"] : changed.size || facts.alreadyPaid || has(/\bdropp?(?:ed|ing|s)?\b/) ? ["midYearChange"] : has(/\bhow many more (?:credits?|class(?:es)?|units?|hours?)\b/) ? ["fullAmount"] : [],
    wantsEstimate: true, level: levels[0], terms, ...facts,
    ...(levels[0] === "undergraduate" ? { year: years[0] || undefined, dependency: dependent ? "dependent" : independent ? "independent" : undefined } : {}),
    ...(exceptionYes ? { interimException: true } : exceptionNo ? { interimException: false } : {}),
    ...(has(/\b(?:no|not|without)\b[^.,;]{0,25}\bsub(?:sidized)?\b(?! and)/) ? { notSubsidized: true } : {}),
    ...(has(/\bproportional\w*/) ? { distribution: "proportional" } : has(/\bequal(?:ly)? (?:split|payments|disbursements)\b/) ? { distribution: "equal" } : {}),
  });
}
