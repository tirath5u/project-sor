import { readFileSync, writeFileSync } from "node:fs";

const [source] = process.argv.slice(2);
if (!source) throw new Error("Pass the reviewed SOR rules registry path.");
const fsa = "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/";
const faq = "https://fsapartners.ed.gov/sites/default/files/2026-08/FAQReducingAnnualLoanLimitsLessthanFullTimeEnrollment.pdf";
const rules = readFileSync(source, "utf8").split(/\r?\n/).flatMap((line) => {
  if (!/^\| R-\d{3} \|/.test(line)) return [];
  const [id, rule, , , , citation, status] = line.split("|").slice(1, -1).map((cell) => cell.trim());
  if (!/^(Published|Conflict)\b/.test(status)) return [];
  const publicSource = /FAQ \d/.test(citation) ? faq :
    /CFR 685\.203/.test(citation) ? "https://www.ecfr.gov/current/title-34/section-685.203" : fsa + "ch4-annual-aggregate-and-lifetime-loan-limits";
  return [{ id, rule, status, citation, publicSource }];
});
if (rules.length < 40) throw new Error("Rules inventory is unexpectedly short.");
writeFileSync(new URL("../src/lib/ask/rules.json", import.meta.url), JSON.stringify(rules, null, 2) + "\n");
