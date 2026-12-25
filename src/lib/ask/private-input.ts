/** Names, school names, and identifiers that should not be sent or saved. */
export const privateInput = /\b(?:\d{3}-\d{2}-\d{4}|\d{9}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:student\s*id|ssn|social security number|date of birth|dob)\b|(?:my name is|i attend\b(?!\s+(?:(?:part|half|full)[ -]time|less[ -]than[ -]full[ -]time)\b(?!\s+at\b))|i study at|my school is\b(?!\s+(?:\d{1,2}(?!\d)|on|a|an|not|using|doing|saying|telling|making|cutting|reducing|clock|nonterm|non-term|term|standard|semester|quarter)\b))\b)/i;

const month = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*";
const school = "(?:University|College|Institute|Polytechnic|Academy)";
/**
 * Takes out personal details before a question goes to the AI service. It only needs credits, level, and dollars.
 * Patterns cannot catch every name, so the page still asks people not to type one.
 */
export const scrub = (text: string) => text
  .replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, "[removed]")
  .replace(/\S+@\S+/g, "[removed]")
  // Card numbers, SSNs, and phone numbers, with or without spaces or dashes.
  .replace(/(?<![\d$,.])(?:\d[ -]?){12,18}\d\b/g, "[removed]")
  .replace(/(?<![\d$,.])\d{3}[ .-]\d{2}[ .-]\d{4}\b/g, "[removed]")
  .replace(/(?<![\d$,.])(?:\+?1[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}\b/g, "[removed]")
  // Student numbers. Dollar amounts this large are not loan limits.
  .replace(/\b[a-z]{0,3}\d{7,}\b/gi, "[removed]")
  .replace(/\b\d{1,2}[/.-]\d{1,2}[/.-](?:19|20)\d{2}\b/g, "[removed]")
  .replace(new RegExp("\\b(born|birthday|birth date|birthdate)\\b(?:\\s+(?:is|was|on|in))*\\s+(?:\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|" + month + "\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?(?:\\s+\\d{4})?|\\d{4})", "gi"), "$1 [removed]")
  .replace(/\b\d{1,6}\s+(?:[A-Z][\w.'-]*\s+){1,4}(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd|Court|Ct|Way|Place|Pl|Apt|Highway|Hwy)\b\.?/g, "[removed]")
  .replace(new RegExp("\\b" + school + " of (?:[A-Z][\\w'-]+(?:\\s+|\\b)){1,4}", "g"), "[school] ")
  .replace(new RegExp("\\b(?!(?:My|The|Our|A|Is|In|At|Community)\\b)(?:[A-Z][\\w&'.-]*\\s+){1,4}(?:" + school + "|State)\\b", "g"), "[school]")
  .replace(/\b((?:I'm|I’m|Im|I am|this is|name's|name is|call me)\s+)(?!(?:Dependent|Independent|Graduate|Grad|Undergraduate|Undergrad|Freshman|Sophomore|Junior|Senior|Master|Masters|PhD|MBA|Law|Med|Medical|Doctoral|Professional|Full|Half|Less|Taking|In|A|An|Not|Enrolled)\b)[A-Z][a-z]+(?:\s+[A-Z][a-z'-]+)+/g, "$1[removed]");
