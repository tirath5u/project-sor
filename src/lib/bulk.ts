import Papa from "papaparse";
import * as XLSX from "xlsx";
import {
  calendarGate,
  calculateSORWithChildTerms,
  defaultInputs,
  TERM_ORDER,
  type SORInputs,
} from "./sor";
import { CalculateV2InputSchema, normalizeV2Input } from "./sor-v2-contract";
import { SubsidizedCapReasonSchema } from "./sor-v2-contract";

export const required = [
  "awardYear",
  "gradeLevel",
  "dependency",
  "programLevel",
  "calType",
  "calendarCategory",
  "ayType",
  "ayFtCredits",
  "numStandardTerms",
  "distributionModel",
  "coa",
  "otherAid",
  "annualNeed",
  "loanLimitException",
];
const enums = new Set([
  "awardYear",
  "gradeLevel",
  "dependency",
  "programLevel",
  "calendarCategory",
  "ayType",
  "distributionModel",
  "parentPlusEligibilityBasis",
  "loanPeriodScope",
  "singleTermPaymentPeriod",
  "viewMode",
  "summerPosition",
  "traditionalProrationStatus",
  "coaScope",
  "loanType",
]);
const flags = new Set([
  "loanLimitException",
  "parentPlusDenied",
  "ayDenominatorVerified",
  "applySubUnsubShift",
  "disbursed",
  "enabled",
  "traditionalProrationApplies",
]);
export const optional = [
  "viewMode",
  "summerPosition",
  "loanPeriodScope",
  "singleTermPaymentPeriod",
  "parentPlusEligibilityBasis",
  "parentPlusAggregateUsed",
  "parentPlusDenied",
  "traditionalProrationStatus",
  "traditionalProrationApplies",
  "ayDenominatorOverride",
  "ayDenominatorVerified",
  "applySubUnsubShift",
  "coaScope",
  "requestedSub",
  "loanPeriodNeed",
  "requestedUnsub",
  "requestedGradPlus",
  "preSorCaps.sub",
  "preSorCaps.unsub",
  "preSorCaps.gradPlus",
  "preSorCaps.subReason",
  "preSorCaps.totalStillAvailable",
  "remainingAnnualSub",
  "remainingAnnualUnsub",
  "remainingAnnualCombined",
  "remainingAggregateSub",
  "remainingAggregateUnsub",
  "remainingAggregateCombined",
  "loanType",
  "requestedAmount",
  "preSorAggregateRemaining",
  "subPeriodIndex",
];
export const fields = [
  "ftCredits",
  "enrolledCredits",
  "disbursed",
  "actualCredits",
  "paidSub",
  "paidUnsub",
  "paidGradPlus",
  "refundSub",
  "refundUnsub",
  "refundGradPlus",
  "coaCapSub",
  "coaCapUnsub",
  "coaCapGradPlus",
  "moduleCredits",
];
const allowed = new Set([
  ...required,
  ...optional,
  ...TERM_ORDER.flatMap((k) => fields.map((f) => k + "." + f)),
]);
/** Sheet name the upload skips, so the Excel template can carry its own guide. */
export const GUIDE_SHEET = "Read me";
const starterHead = [
  ...required,
  ...["term1", "term2"].flatMap((k) => ["ftCredits", "enrolledCredits", "disbursed"].map((f) => k + "." + f)),
];
/** The short template most offices need: required columns, two terms, three made-up rows. */
export function starterRows(): (string | number)[][] {
  const undergraduate = ["2026-27", "g1", "dependent", "undergraduate", 1, "standardTerm", "SAY", 24, 2];
  return [
    starterHead,
    [...undergraduate, "equal", 18000, 4000, 9000, "N", 12, 9, "N", 12, 9, "N"],
    [...undergraduate, "proportional", 18000, 4000, 9000, "N", 12, 6, "N", 12, 12, "N"],
    ["2026-27", "g8", "independent", "graduate", 1, "standardTerm", "SAY", 18, 2, "equal", 40000, 0, 40000, "N", 9, 6, "N", 9, 6, "N"],
  ];
}
/** Every accepted term 1 and term 2 column, with one row per calendar type. */
export function template() {
  const head = [
    ...required,
    ...["term1", "term2"].flatMap((k) => fields.map((f) => k + "." + f)),
    ...optional,
  ];
  const samples = [
    [1, "standardTerm", "SAY"],
    [2, "standardTerm", "SAY"],
    [3, "nonstandardEqualNineWeeks", "BBAY1"],
    [3, "nonstandardNonSE9W", "BBAY3"],
    [1, "standardTerm", "BBAY2"],
    [1, "standardTerm", "SAY"],
    [4, "nontermCreditHour", "BBAY3"],
    [4, "clockHour", "BBAY3"],
    [4, "subscription", "SAY"],
    [3, "nonstandardNeedsReview", "BBAY2"],
  ];
  return Papa.unparse([
    head,
    ...samples.map(([code, category, ay], i) => {
      const values: Record<string, unknown> = {
        awardYear: "2026-27",
        gradeLevel: "g1",
        dependency: "dependent",
        programLevel: "undergraduate",
        calType: code,
        calendarCategory: category,
        ayType: ay,
        ayFtCredits: 24,
        numStandardTerms: 2,
        distributionModel: "proportional",
        coa: 18000,
        otherAid: 0,
        annualNeed: 5500,
        loanLimitException: false,
        "term1.ftCredits": 12,
        "term1.enrolledCredits": i === 0 ? 3 : 9,
        "term1.disbursed": false,
        "term2.ftCredits": 12,
        "term2.enrolledCredits": 12,
        "term2.disbursed": false,
        "term1.moduleCredits": i === 5 ? "3;6" : "",
        "term2.moduleCredits": i === 5 ? "6;6" : "",
        subPeriodIndex: i === 8 ? 1 : "",
      };
      return head.map((k) => values[k] ?? "");
    }),
  ]);
}

export class FileIssue extends Error {}
class RowIssue extends Error {}
function invalid(column: string, reason = "has an invalid value"): never {
  throw new RowIssue(column + " " + reason);
}
function checkHeader(head: string[]) {
  const seen = new Set<string>();
  for (const [i, k] of head.entries()) {
    if (!allowed.has(k)) {
      const label =
        /^[a-zA-Z][a-zA-Z_.-]{0,47}$|^(student id|date of birth|first name|last name|full name|student name|social security number)$/i.test(
          k,
        )
          ? k
          : XLSX.utils.encode_col(i);
      throw new FileIssue(
        "Row 1: unknown column " + label + ". Remove it; keep IDs in your own copy.",
      );
    }
    if (seen.has(k)) throw new FileIssue("Row 1: duplicate column " + k);
    seen.add(k);
  }
  for (const k of required) if (!seen.has(k)) throw new FileIssue("Row 1: missing column " + k);
}
function numeric(s: string, key: string) {
  if (
    !/Credits$|^(calType|numStandardTerms|subPeriodIndex|ayDenominatorOverride)$/.test(key) &&
    /^\$?\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(s)
  ) {
    s = s.replace(/[$,\s]/g, "");
  }
  if (!/^(?:\d{1,8}(?:\.\d+)?|\.\d+)$/.test(s)) invalid(key, "must be a number, 0 or more");
  return Number(s);
}
function value(key: string, s: string, column = key) {
  if (!s) return null;
  if (enums.has(key)) return s;
  if (flags.has(key)) {
    if (/^(true|y|1)$/i.test(s)) return true;
    if (/^(false|n|0)$/i.test(s)) return false;
    invalid(column, "must be TRUE, FALSE, Y, N, 1 or 0");
  }
  return numeric(s, column);
}
export function inputFor(head: string[], cells: string[]) {
  if (cells.length < head.length) invalid(head[cells.length], "is missing from the row");
  if (cells.length > head.length)
    invalid(
      "column " + XLSX.utils.encode_col(head.length),
      "is extra. Quote CSV amounts containing commas.",
    );
  const base = defaultInputs();
  const raw: Record<string, unknown> = { ...base };
  const caps: Record<string, unknown> = { enabled: true };
  const parents: Record<string, { credits: number }[]> = {};
  let count = 0;
  const active = new Set<string>();
  const flagsSeen = new Set<string>();
  for (const [i, key] of head.entries()) {
    const s = cells[i].trim();
    const [prefix, field] = key.split(".");
    if (!s) {
      if (required.includes(key)) invalid(key, "is required");
      continue;
    }
    if (!field) {
      raw[key] = value(key, s);
      continue;
    }
    if (prefix === "preSorCaps") {
      if (field === "subReason") {
        const reason = SubsidizedCapReasonSchema.safeParse(s);
        if (!reason.success) invalid(key, "must be a supported Subsidized cap reason");
        caps[field] = s;
      } else caps[field] = numeric(s, key);
      continue;
    }
    active.add(prefix);
    const term = base.terms[prefix as keyof typeof base.terms];
    flagsSeen.add(key);
    if (field === "moduleCredits") {
      const modules = s.split(";").map((c) => ({ credits: numeric(c.trim(), key) }));
      if (modules.length > 4) invalid(key, "accepts up to four modules");
      count = Math.max(count, modules.length);
      parents[prefix] = modules;
    } else Object.assign(term, { [field]: value(field, s, key) });
  }
  if (Object.keys(caps).length > 1) raw.preSorCaps = caps;
  for (const k of TERM_ORDER) {
    const term = base.terms[k];
    const standard = k.startsWith("term");
    term.enabled = standard ? Number(k.slice(-1)) <= Number(raw.numStandardTerms) : active.has(k);
    if (!standard) raw["include" + k[0].toUpperCase() + k.slice(1)] = term.enabled;
    if (!term.enabled) {
      if (active.has(k))
        invalid(
          "numStandardTerms",
          "is " + raw.numStandardTerms + ", but " + k + " has values. Clear the " + k + " cells or change the number of terms",
        );
      term.enrolledCredits = 0;
      continue;
    }
    for (const f of ["ftCredits", "enrolledCredits", "disbursed"])
      if (!flagsSeen.has(k + "." + f)) invalid(k + "." + f, "is required");
    if (term.ftCredits <= 0) invalid(k + ".ftCredits", "must be positive");
    if (
      parents[k] &&
      Math.abs(parents[k].reduce((a, b) => a + b.credits, 0) - term.enrolledCredits) > 1e-7
    )
      invalid(k + ".moduleCredits", "must add up to enrolled credits");
  }
  if (count) raw.childTerms = { count, allocationMethod: "byChildCredits", parents };
  const { loanType, requestedAmount, preSorAggregateRemaining, subPeriodIndex } = raw;
  if (
    subPeriodIndex !== undefined &&
    (raw.calendarCategory !== "subscription" ||
      !Number.isInteger(subPeriodIndex) ||
      Number(subPeriodIndex) < 1)
  )
    invalid("subPeriodIndex", "requires a subscription calendar and a positive integer");
  if (
    loanType !== undefined ||
    requestedAmount !== undefined ||
    preSorAggregateRemaining !== undefined
  ) {
    if (loanType !== "Sub" && loanType !== "Unsub" && loanType !== "GradPlus")
      invalid("loanType", "must be Sub, Unsub or GradPlus");
    for (const [prefix, v] of [
      ["requested", requestedAmount],
      ["remainingAggregate", preSorAggregateRemaining],
    ] as const) {
      if (v === undefined) continue;
      if (prefix === "remainingAggregate" && loanType === "GradPlus")
        invalid("preSorAggregateRemaining", "does not support GradPlus");
      if (cells[head.indexOf(prefix + loanType)]?.trim())
        invalid(prefix + loanType, "duplicates a loan-specific amount");
      raw[prefix + loanType] = v;
    }
  }
  for (const k of ["loanType", "requestedAmount", "preSorAggregateRemaining", "subPeriodIndex"])
    delete raw[k];
  for (const k of [
    "requestedSub",
    "requestedUnsub",
    "remainingAnnualSub",
    "remainingAnnualUnsub",
    "remainingAnnualCombined",
    "remainingAggregateSub",
    "remainingAggregateUnsub",
    "remainingAggregateCombined",
    "ayDenominatorOverride",
  ])
    raw[k] ??= null;
  const parsed = CalculateV2InputSchema.safeParse(raw);
  if (!parsed.success) {
    const path = parsed.error.issues[0].path;
    invalid(
      path[0] === "childTerms"
        ? path[2] + ".moduleCredits"
        : path.join(".").replace(/^terms\./, ""),
    );
  }
  return parsed.data;
}

const loans = ["Sub", "Unsub", "GradPlus"] as const;
const columns = [
  "rowIndex",
  "status",
  "calendarBasis",
  "ruleIdsUsed",
  "statusFlag",
  "explanation",
  "notes",
  "sorPctRounded",
  ...loans.map((l) => "reduced" + l),
  ...loans.map((l) => "unavailable" + l),
  ...TERM_ORDER.flatMap((k) => loans.map((l) => k + "." + l)),
  "gradPlusFAQ",
  "gradPlusHandbook",
];
const calendarNames = {
  standardTerm: "Standard term",
  nonstandardEqualNineWeeks: "Substantially equal nonstandard terms of at least nine weeks",
  nonstandardNonSE9W: "Other nonstandard terms",
  nonstandardNeedsReview: "Unclassified nonstandard terms",
  nontermCreditHour: "Nonterm credit-hour",
  clockHour: "Clock-hour",
  subscription: "Subscription",
};
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
});
const loanNames = ["Sub", "Unsub", "Grad PLUS"];
function termName(key: string) {
  return key[0].toUpperCase() + key.slice(1).replace(/\d+$/, " $&");
}

function describe(engine: SORInputs, data: ReturnType<typeof calculateSORWithChildTerms>) {
  const pct = Math.round(data.sorPctRounded * 100);
  const parts = [
    (data.sorApplicable ? "" : "SOR not applied: ") +
      pct +
      "% (" +
      Number(data.enrolledSumAll.toFixed(6)) +
      " of " +
      data.ayFtUsed +
      " credits)",
  ];
  const low = data.termResults.filter((t) => t.enabled && t.status === "below_half_time");
  if (low.length) {
    const totals = [data.unavailableSub, data.unavailableUnsub, data.unavailableGradPlus];
    parts.push(
      low.map((t) => termName(t.key)).join(", ") +
        " below half time, unavailable total: " +
        totals.map((v, i) => loanNames[i] + " " + money.format(v)).join(", "),
    );
  }
  const limits = engine.constraints;
  // Only describe binding constraints. Ask the same engine for the result without each one.
  if (limits || engine.requestedGradPlus) {
    const actual = [data.reducedSub, data.reducedUnsub, data.reducedGradPlus];
    for (const [key, amount] of Object.entries(limits ?? {})) {
      if (amount == null) continue;
      const next = { ...limits };
      delete next[key as keyof typeof next];
      const other = calculateSORWithChildTerms({ ...engine, constraints: next });
      const i =
        key === "requestedSub" || key === "sub"
          ? 0
          : key === "requestedUnsub" || key === "unsub"
            ? 1
            : 2;
      const alternative = [other.reducedSub, other.reducedUnsub, other.reducedGradPlus];
      if (key === "combined") {
        if (alternative[0] > actual[0] || alternative[1] > actual[1])
          parts.push("combined cap " + money.format(amount));
      } else if (alternative[i] > actual[i])
        parts.push(
          loanNames[i] +
            (key.startsWith("requested") ? " request " : " cap ") +
            money.format(amount),
        );
    }
    if (
      engine.requestedGradPlus &&
      data.initialGradPlus > 0 &&
      data.reducedGradPlus === Math.floor(engine.requestedGradPlus) &&
      calculateSORWithChildTerms({
        ...engine,
        requestedGradPlus: Math.max(engine.requestedGradPlus, engine.coa ?? 0),
      }).reducedGradPlus > data.reducedGradPlus
    )
      parts.push("Grad PLUS request " + money.format(engine.requestedGradPlus));
  }
  for (const t of data.termResults) {
    const term = engine.terms[t.key];
    for (const [i, limit] of [term.coaCapSub, term.coaCapUnsub, term.coaCapGradPlus].entries()) {
      if (limit && [t.calcSub, t.calcUnsub, t.calcGradPlus][i] > limit)
        parts.push(termName(t.key) + " " + loanNames[i] + " cap " + money.format(limit));
    }
  }
  if (data.gradPlusBasisConflict)
    parts.push("Grad PLUS: review the FAQ estimate and Handbook alternative");
  return parts.join("; ") + ".";
}
function calculate(input: ReturnType<typeof inputFor>) {
  const cal = calendarGate(input);
  const category = input.calendarCategory;
  const basis = [category, input.ayType, input.calType].join("/");
  const rules = ["R-010"];
  if (input.ayType !== "SAY") rules.push("R-040");
  if (category?.startsWith("nonstandard")) rules.push("R-012");
  if (input.calType === 4) rules.push("R-011");
  if (input.childTerms?.count || category === "subscription") rules.push("R-013", "R-014");
  const decision = () => [
    cal!.status,
    basis,
    rules.join(";"),
    "Published",
    calendarNames[category!] +
      " (" +
      input.ayType +
      "): " +
      (cal!.status === "blocked"
        ? "calculation blocked. "
        : cal!.status === "review_required"
          ? "review required. "
          : "") +
      cal!.reviewReasons[0],
    cal!.nextQuestions?.join(" ") ?? "",
  ];
  if (cal && category !== "standardTerm") return decision();
  const n = normalizeV2Input(input);
  if (n.awardReviewReasons.length)
    return ["review_required", basis, rules.join(";"), "", n.awardReviewReasons.join(" ")];
  if (n.missingRequiredInputs.length)
    return ["needs_input", basis, rules.join(";"), "", n.missingRequiredInputs[0].question];
  if (cal) return decision();
  const data = calculateSORWithChildTerms(n.engineInput as SORInputs);
  const conflict = data.gradPlusBasisConflict;
  const status = n.blocked
    ? "blocked"
    : conflict
      ? "review_required"
      : n.externalChecks.length
        ? "calculated_with_external_checks"
        : "calculated";
  rules.push("R-001");
  if (input.loanPeriodScope === "singleTerm") rules.push("R-036");
  if (input.distributionModel === "proportional") rules.push("R-035");
  if (input.requestedGradPlus) rules.push("R-032");
  if (
    input.preSorCaps ||
    n.structured.remainingAggregateCombined != null ||
    n.structured.remainingAggregateSub != null ||
    n.structured.remainingAggregateUnsub != null
  )
    rules.push("R-015");
  if (input.requestedSub != null || input.requestedUnsub != null) rules.push("R-046");
  if (input.parentPlusEligibilityBasis && input.parentPlusEligibilityBasis !== "none")
    rules.push("R-064");
  const unavailable = [data.unavailableSub, data.unavailableUnsub, data.unavailableGradPlus];
  const explanation = n.blocked
    ? "Conflicting inputs. Review before use."
    : describe(n.engineInput as SORInputs, data);
  const summary = [
    status,
    basis,
    rules.join(";"),
    conflict ? "Conflict" : "Published",
    explanation.replace(/[\r\n]+/g, " "),
    [...new Set([...data.warnings, ...n.warnings, ...n.externalChecks])]
      .join(" | ")
      .replace(/[\r\n]+/g, " "),
  ];
  if (n.blocked) return summary;
  const terms = new Map(data.termResults.map((t) => [t.key, t]));
  return [
    ...summary,
    data.sorPctRounded,
    data.reducedSub,
    data.reducedUnsub,
    data.reducedGradPlus,
    ...unavailable,
    ...TERM_ORDER.flatMap((k) => {
      const t = terms.get(k);
      return [t?.finalSub, t?.finalUnsub, t?.finalGradPlus];
    }),
    conflict?.primary.amount,
    conflict?.alternate.amount,
  ];
}

export function readTable(bytes: ArrayBuffer, xlsx: boolean) {
  if (!bytes.byteLength || bytes.byteLength > 32 * 1024 * 1024)
    throw new FileIssue("Choose a nonempty file up to 32 MB.");
  if (!xlsx) {
    const result = Papa.parse<string[]>(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes).trimEnd(),
      { delimiter: "," },
    );
    if (result.errors.length) {
      const i = result.errors[0].row ?? 0;
      const c = Math.max(0, (result.data[i]?.length ?? 1) - 1);
      const key = result.data[0]?.[c];
      throw new FileIssue(
        "Row " +
          (i + 1) +
          ": malformed CSV in " +
          (allowed.has(key) ? key : "column " + XLSX.utils.encode_col(c)),
      );
    }
    return result.data;
  }
  const view = new DataView(bytes);
  if (view.getUint32(0, true) !== 0x04034b50) throw new FileIssue("Unable to read workbook.");
  // Bound decompressed workbook size before allocating worksheet data.
  let size = 0;
  for (let p = 0; p + 46 <= bytes.byteLength; p++) {
    if (view.getUint32(p, true) !== 0x02014b50) continue;
    size += view.getUint32(p + 24, true);
    if (size > 128 * 1024 * 1024) throw new FileIssue("Workbook exceeds the expanded size limit.");
  }
  if (!size) throw new FileIssue("Unable to read workbook.");
  const book = XLSX.read(bytes, {
    type: "array",
    dense: true,
    cellHTML: false,
    cellFormula: true,
    cellDates: true,
    sheetRows: 15002,
  });
  const names = book.SheetNames.filter((n) => n !== GUIDE_SHEET);
  if (names.length !== 1) throw new FileIssue("Keep your rows on one worksheet and remove the others.");
  const sheet = book.Sheets[names[0]];
  const range = XLSX.utils.decode_range(sheet["!fullref"] ?? sheet["!ref"] ?? "A1");
  if (range.s.r || range.s.c) throw new FileIssue("Row 1: start headers in column A.");
  if (range.e.r > 15000 || range.e.c > 512)
    throw new FileIssue("Workbook exceeds the row or column limit.");
  const rows: string[][] = [];
  for (let r = 0; r <= range.e.r; r++) {
    const row = [];
    for (let c = 0; c <= range.e.c; c++) {
      const cell = sheet["!data"]?.[r]?.[c];
      if (cell?.t === "d" || cell?.t === "e" || (cell?.f && (r === 0 || cell.v == null))) {
        const label = r ? rows[0][c].trim() : "column " + XLSX.utils.encode_col(c);
        throw new FileIssue(
          "Row " +
            (r + 1) +
            ": " +
            label +
            (cell.t === "e"
              ? " contains an Excel error"
              : cell.t === "d"
                ? " cannot be a date"
                : " needs a saved formula result"),
        );
      }
      row.push(String(cell?.v ?? ""));
    }
    if (r === 0) checkHeader(row.map((k) => k.trim()));
    rows.push(row);
  }
  return rows;
}

export function runFile(
  bytes: ArrayBuffer,
  xlsx: boolean,
  progress?: (n: number, total: number) => void,
) {
  const rows = readTable(bytes, xlsx);
  const head = rows[0]?.map((k) => k.trim()) ?? [];
  checkHeader(head);
  const total = rows.length - 1;
  if (total < 1 || total > 15000) throw new FileIssue("Use 1 to 15,000 data rows.");
  const counts: Record<string, number> = {};
  const chunks = [Papa.unparse([[columns[0], ...head, ...columns.slice(1)]])];
  let batch: unknown[][] = [];
  for (let i = 1; i <= total; i++) {
    let result: unknown[];
    let own = rows[i];
    try {
      result = calculate(inputFor(head, rows[i]));
    } catch (e) {
      if (!(e instanceof RowIssue)) throw e;
      result = ["invalid_input", "", "", "", "Row " + (i + 1) + ": " + e.message];
      // A rejected cell can hold anything, so its row is not repeated.
      own = head.map(() => "");
    }
    const status = String(result[0]);
    counts[status] = (counts[status] ?? 0) + 1;
    const line = [i + 1, ...own, ...result];
    line.length = columns.length + head.length;
    batch.push(line);
    if (i % 1000 === 0 || i === total) {
      chunks.push(Papa.unparse(batch, { escapeFormulae: true }));
      batch = [];
      progress?.(i, total);
    }
  }
  return { csv: chunks.join("\r\n"), counts, total };
}
