/** Writes the downloadable bulk templates. Run: bun scripts/build-bulk-templates.ts */
import { writeFileSync } from "node:fs";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { GUIDE_SHEET, starterRows, template } from "../src/lib/bulk";
import { guideSheetRows } from "../src/lib/bulk-help";

const rows = starterRows();
writeFileSync("public/bulk-template.csv", Papa.unparse(rows) + "\r\n");
writeFileSync("public/bulk-template-all-columns.csv", template() + "\r\n");
const book = XLSX.utils.book_new();
const students = XLSX.utils.aoa_to_sheet(rows);
students["!cols"] = rows[0].map((h) => ({ wch: Math.max(12, String(h).length + 2) }));
XLSX.utils.book_append_sheet(book, students, "Students");
const guide = XLSX.utils.aoa_to_sheet(guideSheetRows());
guide["!cols"] = [{ wch: 34 }, { wch: 32 }, { wch: 90 }, { wch: 24 }];
XLSX.utils.book_append_sheet(book, guide, GUIDE_SHEET);
writeFileSync("public/bulk-template.xlsx", XLSX.write(book, { type: "buffer", bookType: "xlsx", compression: true }));
