function tokens(text: string) {
  return [...text.matchAll(/(?:\$\s*|USD\s*)[+-]?\d[\d,]*(?:\.\d+)?|[+-]?\d[\d,]*(?:\.\d+)?\s*%/gi)]
    .map(([value]) => ({ unit: value.includes("%") ? "%" : "$", value: Number(value.replace(/[^\d.+-]/g, "")) }));
}

function collect(value: unknown, evidence: { unit: string; value: number }[], key = "") {
  if (typeof value === "string") evidence.push(...tokens(value));
  if (typeof value === "number" && Number.isFinite(value)) {
    if (/sorPercent|sorPct|^percentage$/i.test(key)) evidence.push({ unit: "%", value: value * 100 });
    else if (/sub|plus|annual|unavailable|amount|cap|gross|net|need|coa|aid|limit|term\d/i.test(key) &&
      !/credit|count|status|eligible/i.test(key)) evidence.push({ unit: "$", value });
  }
  if (Array.isArray(value)) for (const item of value) collect(item, evidence, key);
  else if (value && typeof value === "object") for (const [name, entry] of Object.entries(value)) collect(entry, evidence, name);
}

export function unsupportedNumbers(answer: string, results: unknown[]) {
  const observed: { unit: string; value: number }[] = [];
  collect(results, observed);
  return tokens(answer).filter((claim) =>
    !observed.some((item) => item.unit === claim.unit && Math.abs(item.value - claim.value) < 1e-8));
}
