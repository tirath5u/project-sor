const DESCRIPTION_SUFFIXES = [
  " See each step of the math.",
  " Worked 2026-27 example with sources.",
];

/**
 * Search engines show about 160 characters and flag descriptions under about 140.
 * Start from the engine-computed answer so the numbers never drift, then pad a short
 * answer with a fixed line or cut a long one at a sentence or word boundary.
 */
export function searchDescription(answer: string, min = 140, max = 158): string {
  let text = answer.replace(/\s+/g, " ").trim();
  for (const suffix of DESCRIPTION_SUFFIXES) {
    if (text.length >= min) break;
    if ((text + suffix).length <= max) text += suffix;
  }
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sentenceEnd = cut.lastIndexOf(". ");
  if (sentenceEnd >= min - 40) return cut.slice(0, sentenceEnd + 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "") + "...";
}
