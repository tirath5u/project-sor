// Students sometimes write their facts in Spanish. These are the words the fact checks look for, turned into English.
// Only plain, one-meaning words are listed. The question itself still goes to the reader as written.
const swaps: [RegExp, string][] = [
  [/tiempo completo/gi, "full time"],
  [/medio tiempo/gi, "half time"],
  [/primer(?:o)?(?= a[nñ]o)/gi, "first"], [/segundo(?= a[nñ]o)/gi, "second"], [/tercer(?:o)?(?= a[nñ]o)/gi, "third"], [/cuarto(?= a[nñ]o)/gi, "fourth"],
  [/(first|second|third|fourth) a[nñ]o/gi, "$1 year"],
  [/\bindependiente\b/gi, "independent"], [/\bdependiente\b/gi, "dependent"],
  [/\bcr[eé]ditos?\b/gi, "credits"], [/ (?:en el|en la|en) /gi, " in "], [/ y /gi, " and "], [/ (?:es|son) /gi, " is "],
  [/\bcada (?:semestre|trimestre)\b/gi, "each semester"], [/\bpor semestre\b/gi, "per semester"], [/\bsemestres?\b/gi, "semester"],
  [/\boto[nñ]o\b/gi, "fall"], [/\bprimavera\b/gi, "spring"], [/\bverano\b/gi, "summer"],
  [/\b(?:estudiante de )?(?:posgrado|maestr[ií]a)\b/gi, "graduate student"],
];
const spanish = /\b(?:cr[eé]ditos?|semestres?|oto[nñ]o|primavera|dependiente|independiente|tiempo completo|pr[eé]stamos?|a[nñ]o|posgrado|maestr[ií]a)\b/i;
export const factsInEnglish = (text: string) => spanish.test(text) ? swaps.reduce((t, [from, to]) => t.replace(from, to), text) : text;
