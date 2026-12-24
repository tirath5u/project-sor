import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileSpreadsheet, LockKeyhole, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { columnGuide, termPrefixes } from "@/lib/bulk-guide";
import {
  PRIVACY_LINE,
  calendarHelp,
  optionalHelp,
  requiredHelp,
  resultHelp,
  type ColumnHelp,
} from "@/lib/bulk-help";
import { GRADE_LABELS } from "@/lib/loanLimits";

const DESCRIPTION =
  "Run the Schedule of Reductions (SOR) calculation for a whole list of students at once. Upload a CSV or Excel file; student data never leaves your browser.";

export const Route = createFileRoute("/bulk")({
  headers: () => ({
    "Content-Security-Policy":
      "connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'",
  }),
  head: () => ({
    meta: [
      { title: "Bulk SOR Calculator: Schedule of Reductions by CSV" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Bulk SOR Calculator: Schedule of Reductions by CSV" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: "https://sor.myproduct.life/bulk" },
    ],
    links: [{ rel: "canonical", href: "https://sor.myproduct.life/bulk" }],
  }),
  component: Bulk,
});
const labels: Record<string, [string, string]> = {
  calculated: ["Calculated", "Ready for your office to review."],
  calculated_with_external_checks: ["Calculated, with checks", "Read the notes column and confirm those items."],
  needs_input: ["Missing information", "The explanation column says what to add."],
  review_required: ["Needs review", "Read the explanation before using any amount."],
  blocked: ["Not calculated", "The calculator can't handle this row. See the explanation."],
  not_required: ["Reduction not required", "This calendar type does not use the reduction."],
  invalid_input: ["Entry error", "The explanation names the row and column to fix."],
};
const advanced = Object.entries(columnGuide).filter(
  ([key]) =>
    ![...requiredHelp, ...optionalHelp].some((h) => h.column === key || h.column === "term1." + key),
);
const isTermColumn = (key: string) =>
  /^(ftCredits|enrolledCredits|actualCredits|disbursed|moduleCredits|paid|refund|coaCap)/.test(key);

function HelpList({ rows }: { rows: ColumnHelp[] }) {
  return (
    <dl className="mt-3 divide-y border-y">
      {rows.map((r) => (
        <div key={r.column} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,2fr)_3fr] sm:gap-4">
          <dt className="min-w-0">
            <span className="block font-medium">{r.name}</span>
            <code className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{r.column}</code>
          </dt>
          <dd className="min-w-0 [overflow-wrap:anywhere]">
            {r.type}.
            <span className="block text-muted-foreground">Example: {r.example}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
function Section({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="border-b py-4 text-sm">
      <summary className="cursor-pointer text-base font-semibold">{title}</summary>
      <div className="mt-3 space-y-3">{children}</div>
    </details>
  );
}
function Bulk() {
  const worker = React.useRef<Worker | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [results, setResults] = React.useState<{ url: string; counts: Record<string, number> }>();
  const picker = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => () => worker.current?.terminate(), []);
  React.useEffect(
    () => () => {
      if (results) URL.revokeObjectURL(results.url);
    },
    [results],
  );
  function stop(text: string) {
    worker.current?.terminate();
    worker.current = null;
    setBusy(false);
    setMessage(text);
  }
  function start(file: File) {
    if (worker.current) return;
    setResults(undefined);
    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      stop("Choose a CSV or Excel (.xlsx) file.");
      return;
    }
    setBusy(true);
    setMessage("Reading your file in this browser...");
    try {
      const w = new Worker("/bulk-worker.js", { type: "module" });
      worker.current = w;
      w.onerror = (e) => {
        e.preventDefault();
        if (worker.current === w) stop("Processing stopped. Check the file and try again.");
      };
      w.onmessage = ({ data }) => {
        if (worker.current !== w) return;
        if (data.error) {
          stop(data.error);
          return;
        }
        if (data.done) {
          setMessage("Processed " + data.done + " of " + data.total);
          return;
        }
        const url = URL.createObjectURL(new Blob([data.csv], { type: "text/csv;charset=utf-8" }));
        setResults({ url, counts: data.counts });
        stop(data.total.toLocaleString() + " rows processed. Your results are ready below.");
      };
      w.postMessage(file);
    } catch {
      stop("Unable to start local processing.");
    }
  }
  return (
    <main className="mx-auto max-w-4xl px-5 py-10 text-foreground">
      <h1 className="text-3xl font-semibold">Bulk SOR calculator</h1>
      <p className="mt-2 text-muted-foreground">
        Calculate reduced annual Direct Loan amounts and term payments for up to 15,000 rows.
      </p>
      <p className="mt-4 flex items-center gap-2 text-sm font-medium">
        <LockKeyhole size={16} className="shrink-0" />
        Your file stays in this browser. Nothing is uploaded, and no account is needed.
      </p>
      <p className="mt-3 rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 text-sm font-semibold">
        {PRIVACY_LINE}
      </p>
      <div className="my-6 grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border p-5">
          <h2 className="font-semibold">Option 1: Start with our template</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-6">
            <li>Download the template.</li>
            <li>Replace the example rows with one row per student.</li>
            <li>Choose the file below.</li>
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button variant="outline" asChild>
              <a href="/bulk-template.xlsx" download="SOR-template.xlsx">
                <Download />
                Download Excel template
              </a>
            </Button>
            <a href="/bulk-template.csv" download="SOR-template.csv" className="text-sm font-medium text-primary underline">
              CSV template
            </a>
          </div>
        </section>
        <section className="rounded-lg border p-5">
          <h2 className="font-semibold">Option 2: Use your own file</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-6">
            <li>Save your list as CSV or Excel (.xlsx), with headers in row 1.</li>
            <li>Rename your column headers to match the template.</li>
            <li>Remove any other columns.</li>
            <li>Choose the file below.</li>
          </ol>
        </section>
      </div>
      <div className="rounded-lg border border-dashed border-primary/50 bg-muted/40 px-4 py-9 text-center">
        <FileSpreadsheet className="mx-auto mb-3 text-primary" size={36} />
        <h2 className="font-semibold">Choose your file</h2>
        <p className="mt-1 mb-4 text-sm">CSV or Excel, one sheet of rows, up to 15,000 rows and 32 MB.</p>
        <input
          ref={picker}
          hidden
          type="file"
          accept=".csv,.xlsx"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) start(f);
          }}
        />
        {busy ? (
          <Button variant="outline" onClick={() => stop("Canceled.")}>
            <X />
            Cancel
          </Button>
        ) : (
          <Button onClick={() => picker.current?.click()}>Choose file</Button>
        )}
        <p role="status" className="mt-3 text-sm">
          {message}
        </p>
      </div>
      {results && (
        <section className="my-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Results</h2>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <a href={results.url} download="SOR-results.csv">
                  <Download />
                  Download results
                </a>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setResults(undefined);
                  setMessage("");
                }}
              >
                Clear
              </Button>
            </div>
          </div>
          <dl className="my-3 divide-y">
            {Object.entries(results.counts).map(([k, v]) => (
              <div key={k} className="flex justify-between py-2">
                <dt>
                  <span className="font-medium">{labels[k][0]}</span>
                  <span className="block text-sm text-muted-foreground">{labels[k][1]}</span>
                </dt>
                <dd>{v.toLocaleString()}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm">
            Row numbers count the header as row 1. A blank amount means it was not calculated. It does
            not mean zero.
          </p>
        </section>
      )}
      <section className="my-8">
        <h2 className="text-xl font-semibold">What you get back</h2>
        <p className="mt-2 text-sm leading-6">
          You download one CSV file that opens in Excel. Your rows stay in the same order, with new
          columns added after yours. If a row has an entry error, its own columns are left blank. Use
          the row number to find it in your file.
        </p>
        <dl className="mt-3 divide-y border-y text-sm">
          {resultHelp.map((r) => (
            <div key={r.column} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,2fr)_3fr] sm:gap-4">
              <dt className="min-w-0">
                <span className="block font-medium">{r.name}</span>
                <code className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{r.column}</code>
              </dt>
              <dd>{r.meaning}.</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="my-8">
        <h2 className="text-xl font-semibold">Column guide</h2>
        <p className="mt-2 text-sm">The Excel template has this guide on its second sheet.</p>
        <div className="mt-3 border-t">
          <Section title="Required columns" open>
            <p>Every row needs these. The template already has them for two terms.</p>
            <HelpList rows={requiredHelp} />
            <p>
              Each term needs its own three columns. For a second term, use term2.ftCredits,
              term2.enrolledCredits, and term2.disbursed. Other terms start with one of these:{" "}
              {termPrefixes}.
            </p>
          </Section>
          <Section title="Optional columns">
            <p>Add a column only if it applies. Leave a cell blank if it does not apply to that student.</p>
            <HelpList rows={optionalHelp} />
          </Section>
          <Section title="Grade level codes">
            <dl className="divide-y border-y">
              {Object.entries(GRADE_LABELS).map(([code, label]) => (
                <div key={code} className="grid grid-cols-[4rem_1fr] py-2">
                  <dt><code>{code}</code></dt>
                  <dd>{label.replace(/^\d+ - /, "")}{/^g[67]$/.test(code) ? " (2025-26 only)" : ""}</dd>
                </div>
              ))}
            </dl>
          </Section>
          <Section title="Calendar types">
            <dl className="divide-y border-y">
              {calendarHelp.map((c) => (
                <div key={c.category} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,2fr)_3fr] sm:gap-4">
                  <dt className="font-medium">{c.calendar}</dt>
                  <dd className="min-w-0 [overflow-wrap:anywhere]">
                    calType {c.calType}, calendarCategory {c.category}
                    <span className="block text-muted-foreground">Result: {c.result}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </Section>
          <Section title="Tips for Excel files">
            <ul className="list-disc space-y-1 pl-5">
              <li>Put your rows on one sheet, with headers in row 1 starting in column A.</li>
              <li>If you use formulas, save the file in Excel first so the results are stored.</li>
              <li>In a CSV file, put quotes around amounts with commas, such as "18,000".</li>
            </ul>
          </Section>
          <Section title="Advanced (most offices can skip)">
            <p>
              For unusual cases, such as verified loan caps, returned funds, or modules.{" "}
              <a href="/bulk-template-all-columns.csv" download="SOR-template-all-columns.csv" className="font-medium text-primary underline">
                Download the template with every column
              </a>
              .
            </p>
            <dl className="divide-y border-y">
              {advanced.map(([key, [meaning, values]]) => (
                <div key={key} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,2fr)_3fr] sm:gap-4">
                  <dt className="font-mono text-xs font-semibold [overflow-wrap:anywhere]">
                    {isTermColumn(key) ? "term1." : ""}
                    {key}
                  </dt>
                  <dd className="min-w-0 [overflow-wrap:anywhere]">
                    {meaning}
                    <span className="block text-muted-foreground">{values}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </Section>
        </div>
      </section>
      <p className="text-sm text-muted-foreground">
        Estimate for decision support only. Not an official U.S. Department of Education calculator
        and not legal or compliance advice. Confirm institutional policies, calendar classification,
        aggregate limits, and COD rules before disbursing Title IV funds.
      </p>
    </main>
  );
}
