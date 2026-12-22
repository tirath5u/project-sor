import { it, expect } from "vitest";
import { handleCalculateRequest } from "./api-calculate";
import { TERM_ORDER } from "./sor";
import { GUIDE_SHEET, runFile, starterRows, template, inputFor, readTable } from "./bulk";
import { calendarHelp, guideSheetRows, optionalHelp, requiredHelp, resultHelp } from "./bulk-help";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { required, optional, fields } from "./bulk";
import { columnGuide } from "./bulk-guide";
import { readFileSync } from "node:fs";

it("uses the official distribution and documents every accepted column", () => {
  expect(JSON.parse(readFileSync("package.json", "utf8")).dependencies.xlsx).toBe(
    "https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz",
  );
  expect(XLSX.version).toBe("0.20.3");
  expect(Object.keys(columnGuide).sort()).toEqual([...required, ...optional, ...fields].sort());
  for (const [meaning, values] of Object.values(columnGuide)) {
    expect(meaning).toBeTruthy();
    expect(values).toBeTruthy();
  }
  for (const code of [1, 2, 3, 4]) expect(columnGuide.calType[1]).toContain(code + " =");
});

function single(overrides: Record<string, string>) {
  const [head, row] = readTable(new TextEncoder().encode(template()).buffer, false);
  for (const [k, v] of Object.entries(overrides)) {
    expect(head).toContain(k);
    row[head.indexOf(k)] = v;
  }
  const out = runFile(new TextEncoder().encode(Papa.unparse([head, row])).buffer, false);
  return Papa.parse<Record<string, string>>(out.csv, { header: true }).data[0];
}
it("applies caps including explicit zero", () => {
  expect(single({ requestedSub: "0" }).reducedSub).toBe("0");
  expect(single({ requestedSub: "" }).reducedSub).toBe("2205");
  expect(single({ "preSorCaps.sub": "2000" }).status).toBe("review_required");
  expect(single({ "preSorCaps.sub": "2000", "preSorCaps.subReason": "subsidizedAggregate" }).reducedSub).toBe("1260");
  expect(
    single({ parentPlusEligibilityBasis: "adverseCreditDenied", parentPlusAggregateUsed: "65000" })
      .reducedUnsub,
  ).toBe("1260");
  expect(
    single({ parentPlusEligibilityBasis: "adverseCreditDenied", parentPlusAggregateUsed: "" })
      .status,
  ).toBe("needs_input");
});
it("labels the two Grad PLUS bases and preserves the alternate", () => {
  expect(
    single({
      programLevel: "graduate",
      gradeLevel: "g6",
      dependency: "independent",
      loanLimitException: "true",
      ayFtCredits: "18",
      coa: "40000",
      requestedGradPlus: "40000",
      "term1.ftCredits": "9",
      "term2.ftCredits": "9",
      "term1.enrolledCredits": "6",
      "term2.enrolledCredits": "6",
    }),
  ).toMatchObject({ status: "review_required", gradPlusFAQ: "17598", gradPlusHandbook: "13065" });
});
it("does not echo unexpected values, even in a mixed file", () => {
  const bad = single({ gradeLevel: "person@example.org" });
  expect(bad.status).toBe("invalid_input");
  expect(JSON.stringify(bad)).not.toContain("person");
});

it.each(["SSN", "TIN", "Date of Birth", "DOB", "Student_Name", "E-mail", "Student ID", "notes"])(
  "rejects %s by index only",
  (key) => {
    const [head, row] = readTable(new TextEncoder().encode(template()).buffer, false);
    const file = Papa.unparse([
      [...head, key],
      [...row, "private"],
    ]);
    expect(() => runFile(new TextEncoder().encode(file).buffer, false)).toThrow(
      "Row 1: unknown column " + key + ". Remove it; keep IDs in your own copy.",
    );
  },
);
it("keeps empty values distinct from explicit zero and rejects embedded identifiers", () => {
  const [head, row] = readTable(new TextEncoder().encode(template()).buffer, false);
  for (const key of ["term1.actualCredits", "term1.paidSub", "parentPlusAggregateUsed"]) {
    const values = [...row];
    values[head.indexOf(key)] = "123-45-6789";
    expect(() => inputFor(head, values)).toThrow();
    for (const v of ["", "0"]) {
      values[head.indexOf(key)] = v;
      const data = inputFor(head, values);
      expect(
        key.startsWith("term1")
          ? Reflect.get(data.terms.term1!, key.split(".")[1])
          : data.parentPlusAggregateUsed,
      ).toBe(v === "" ? null : 0);
    }
  }
});
it("rejects unsupported workbook headers before calculating", () => {
  const book = XLSX.utils.book_new();
  const [head, row] = readTable(new TextEncoder().encode(template()).buffer, false);
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([
      [...head, "email"],
      [...row, "private"],
    ]),
  );
  expect(() => runFile(XLSX.write(book, { type: "array", bookType: "xlsx" }), true)).toThrow(
    "Row 1: unknown column email.",
  );
});
it("names fields without returning unsafe content", () => {
  expect(single({ coa: "secret" }).explanation).toBe("Row 2: coa must be a number, 0 or more");
  expect(single({ "term1.disbursed": "unknown" }).explanation).toContain("term1.disbursed");
  expect(single({ gradeLevel: "private" }).explanation).toContain("gradeLevel");
  expect(single({ coa: "1,23" }).status).toBe("invalid_input");
  expect(() => runFile(new TextEncoder().encode("private@example.org\n0").buffer, false)).toThrow(
    /unknown column A\./,
  );
});
it("accepts formatted currency and flag spellings", () => {
  for (const flag of ["Y", "N", "TRUE", "FALSE", "y", "n"]) {
    expect(
      single({
        coa: "$18,000.00",
        annualNeed: "5,500",
        loanLimitException: flag,
        "preSorCaps.sub": "$2,000",
        "preSorCaps.subReason": "subsidizedAggregate",
      }).reducedSub,
    ).toBe("1260");
  }
  expect(single({ "term1.enrolledCredits": "$3" }).status).toBe("invalid_input");
});
it("uses formula caches without calculation and rejects errors or missing caches", () => {
  const [head, row] = readTable(new TextEncoder().encode(template()).buffer, false);
  function file(cell: XLSX.CellObject) {
    const book = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([head, row]);
    sheet[XLSX.utils.encode_cell({ r: 1, c: head.indexOf("annualNeed") })] = cell;
    XLSX.utils.book_append_sheet(book, sheet);
    return XLSX.write(book, { type: "array", bookType: "xlsx" });
  }
  expect(runFile(file({ t: "n", v: 0, f: "1+1" }), true).csv).toContain("63%");
  expect(readTable(file({ t: "n", v: 0, f: "1+1" }), true)[1][head.indexOf("annualNeed")]).toBe(
    "0",
  );
  expect(() => runFile(file({ t: "e", v: 7, f: "1/0" }), true)).toThrow(/Row 2: annualNeed/);
  expect(() => runFile(file({ t: "n", f: "1+1" }), true)).toThrow(/Row 2: annualNeed/);
});
it("separates warnings and explains the actual result, limits and decisions", () => {
  const result = single({});
  expect(result.explanation).toContain("63% (15 of 24 credits)");
  expect(result.explanation).toMatch(
    /Term 1.*below half time.*Sub \$441.*Unsub \$252.*Grad PLUS \$0/,
  );
  expect(result.notes).toContain("gross Direct Loan");
  expect(single({ requestedSub: "100" }).explanation).toContain("Sub request");
  expect(single({ requestedSub: "9000" }).explanation).not.toContain("Sub request");
  expect(single({ "preSorCaps.sub": "2000", "preSorCaps.subReason": "subsidizedAggregate" }).explanation).toContain("Sub cap");
  expect(single({ calendarCategory: "clockHour", calType: "4" }).explanation).toMatch(
    /clock.hour.*not required/i,
  );
});
it("uses readable labels for term caps and optional periods without changing CSV keys", () => {
  expect(single({ "term2.coaCapSub": "1" }).explanation).toContain("Term 2 Sub cap");
  const [head, row] = readTable(new TextEncoder().encode(template()).buffer, false);
  const csv = Papa.unparse([
    [...head, "summer1.ftCredits", "summer1.enrolledCredits", "summer1.disbursed"],
    [...row, "12", "3", "N"],
  ]);
  const result = runFile(new TextEncoder().encode(csv).buffer, false);
  const output = Papa.parse<Record<string, string>>(result.csv, { header: true }).data[0];
  expect(output.explanation).toContain("Summer 1");
  expect(output["summer1.Sub"]).toBe("0");
});

it("matches 50 single v2 calls through the exported CSV", async () => {
  const [head, ...samples] = readTable(new TextEncoder().encode(template()).buffer, false);
  const rows = Array.from({ length: 50 }, (_, i) => {
    const row = [...samples[i % samples.length]];
    row[head.indexOf("annualNeed")] = String(400 + i * 115);
    if (i === 0 || i === 1) {
      row[head.indexOf("viewMode")] = "disbursement";
      row[head.indexOf("term1.disbursed")] = "true";
      row[head.indexOf("term1.actualCredits")] = i ? "0" : "";
      row[head.indexOf("term1.paidSub")] = "100";
    }
    return row;
  });
  const output = runFile(new TextEncoder().encode(Papa.unparse([head, ...rows])).buffer, false);
  const results = Papa.parse<Record<string, string>>(output.csv, {
    header: true,
    skipEmptyLines: true,
  }).data;
  expect(results).toHaveLength(50);
  const seen = new Set();
  for (const [i, row] of rows.entries()) {
    const input = inputFor(head, row);
    const response = await handleCalculateRequest(
      new Request("http://localhost/api/public/v2/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2." + (i + 1) },
        body: JSON.stringify(input),
      }),
      "v2",
    );
    const { contract, status, data } = await response.json();
    const got = results[i];
    expect(got.status).toBe(status ?? contract.calculationStatus);
    seen.add(got.status);
    for (const name of [
      "sorPctRounded",
      "reducedSub",
      "reducedUnsub",
      "reducedGradPlus",
      "unavailableSub",
      "unavailableUnsub",
      "unavailableGradPlus",
    ]) {
      expect(got[name]).toBe(String(data?.[name] ?? ""));
    }
    for (const key of TERM_ORDER)
      for (const loan of ["Sub", "Unsub", "GradPlus"]) {
        const term = data?.termResults.find((t: { key: string }) => t.key === key);
        expect(got[key + "." + loan]).toBe(String(term?.["final" + loan] ?? ""));
      }
  }
  for (const s of ["needs_input", "not_required", "review_required", "blocked"])
    expect(seen.has(s)).toBe(true);
  expect(seen.size).toBeGreaterThan(4);
});

const bytesOf = (path: string) => {
  const f = readFileSync(path);
  return f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer;
};
it("ships templates that match the code and calculate as downloaded", () => {
  const rows = starterRows().map((r) => r.map(String));
  expect(readTable(bytesOf("public/bulk-template.csv"), false)).toEqual(rows);
  expect(readTable(bytesOf("public/bulk-template.xlsx"), true)).toEqual(rows);
  expect(readTable(bytesOf("public/bulk-template-all-columns.csv"), false)).toEqual(readTable(new TextEncoder().encode(template()).buffer, false));
  const guide = XLSX.read(bytesOf("public/bulk-template.xlsx"), { type: "array" }).Sheets[GUIDE_SHEET];
  expect(XLSX.utils.sheet_to_json(guide, { header: 1, blankrows: true })).toEqual(guideSheetRows());
  expect(runFile(bytesOf("public/bulk-template.xlsx"), true).counts).toEqual({ calculated: 3 });
});
it("explains every required column in plain words and uses only real column names", () => {
  const term = ["term1.ftCredits", "term1.enrolledCredits", "term1.disbursed"];
  expect(requiredHelp.map((h) => h.column)).toEqual([...required, ...term]);
  for (const h of optionalHelp) expect([...optional, ...fields.map((f) => "term1." + f)]).toContain(h.column);
  const header = runFile(bytesOf("public/bulk-template.csv"), false).csv.split("\r\n")[0].split(",");
  for (const c of resultHelp.flatMap((r) => r.column.split(", "))) expect(header).toContain(c);
});
it("says what really happens for each calendar type", () => {
  const status: Record<string, string> = { Calculated: "calculated", "Not required": "not_required", "Needs review": "review_required", "Not calculated": "blocked" };
  for (const c of calendarHelp) {
    const ayType = c.category === "nonstandardNonSE9W" ? "BBAY3" : c.calType === "3" ? "BBAY1" : "SAY";
    expect([c.category, single({ calType: c.calType[0], calendarCategory: c.category, ayType }).status]).toEqual([c.category, status[c.result]]);
  }
});
it("returns the user's rows in order, and blanks a rejected row", () => {
  const [head, a] = starterRows().map((r) => r.map(String));
  const bad = [...a];
  bad[head.indexOf("coa")] = "123-45-6789";
  const out = runFile(new TextEncoder().encode(Papa.unparse([head, a, bad, a])).buffer, false);
  const rows = Papa.parse<Record<string, string>>(out.csv, { header: true }).data;
  expect(rows.map((r) => r.rowIndex)).toEqual(["2", "3", "4"]);
  expect(head.map((k) => rows[2][k])).toEqual(a);
  expect(head.map((k) => rows[1][k]).join("")).toBe("");
  expect(out.csv).not.toContain("123-45-6789");
});
it("says how to fix credits in a term the row does not use", () => {
  const [head, a] = starterRows().map((r) => r.map(String));
  const file = Papa.unparse([[...head, "term3.ftCredits", "term3.enrolledCredits", "term3.disbursed"], [...a, "12", "12", "N"], [...a, "", "", ""]]);
  const out = runFile(new TextEncoder().encode(file).buffer, false);
  expect(out.csv).toContain("numStandardTerms is 2, but term3 has values. Clear the term3 cells or change the number of terms");
  expect(out.counts).toEqual({ invalid_input: 1, calculated: 1 });
});
