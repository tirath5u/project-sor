import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, FileSpreadsheet, LockKeyhole, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { columnGuide, termPrefixes } from "@/lib/bulk-guide";

export const Route = createFileRoute("/bulk")({
  headers: () => ({
    "Content-Security-Policy":
      "connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'",
  }),
  head: () => ({ meta: [{ title: "Bulk SOR calculator | Schedule of Reductions" }] }),
  component: Bulk,
});
const labels: Record<string, string> = {
  calculated: "Calculated",
  calculated_with_external_checks: "External checks",
  needs_input: "Missing information",
  review_required: "Review required",
  blocked: "Blocked",
  not_required: "Not required",
  invalid_input: "Invalid input",
};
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
  function start(file: File | null) {
    if (worker.current) return;
    if (file) setResults(undefined);
    if (file && !/\.(csv|xlsx)$/i.test(file.name)) {
      stop("Choose a CSV or XLSX file.");
      return;
    }
    setBusy(true);
    setMessage(file ? "Reading file locally..." : "Preparing template...");
    try {
      const w = new Worker(new URL("../lib/bulk.worker.ts", import.meta.url), { type: "module" });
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
        if (file) {
          setResults({ url, counts: data.counts });
          stop(data.total.toLocaleString() + " rows processed.");
        } else {
          const link = document.createElement("a");
          link.href = url;
          link.download = "SOR-template.csv";
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          stop("Template downloaded.");
        }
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
      <div className="my-6 flex flex-wrap items-center justify-between gap-4">
        <p className="flex items-center gap-2 text-sm font-medium">
          <LockKeyhole size={16} />
          Files stay in this browser. No account required.
        </p>
        <Button variant="outline" disabled={busy} onClick={() => start(null)}>
          <Download />
          Download template
        </Button>
      </div>
      <div className="rounded-lg border border-dashed border-primary/50 bg-muted/40 px-4 py-9 text-center">
        <FileSpreadsheet className="mx-auto mb-3 text-primary" size={36} />
        <h2 className="font-semibold">Select a de-identified file</h2>
        <p className="mt-1 mb-4 text-sm">
          CSV or single-sheet XLSX, up to 32 MB. No names, IDs, dates of birth or contact details.
        </p>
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
                <dt>{labels[k]}</dt>
                <dd>{v.toLocaleString()}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm">
            Row numbers include the header. Blank results are not zero. Review flagged rows before
            using any amounts.
          </p>
        </section>
      )}
      <details className="my-6 border-y py-4 text-sm">
        <summary className="cursor-pointer font-medium">Column guide and sample rows</summary>
        <div className="mt-3 space-y-2">
          <p>
            Result row N matches input row N, including the header. Keep student IDs in your own
            copy. Replace the synthetic examples with your rows. Quote amounts containing commas in
            CSV. Blank means unknown for paid amounts and actual credits; enter 0 for a known zero.
            Set viewMode to disbursement for paid history.
          </p>
          <p>
            Repeat the term1 columns with term3, term4, summer1, summer2, winter1 or winter2
            prefixes as needed. Each active term needs full-time credits, enrolled credits and a
            disbursement flag. Separate module credits with semicolons; their sum must equal
            enrolled credits.
          </p>
          <p>
            Use requestedSub, requestedUnsub or requestedGradPlus for loan requests. For a single
            request, loanType accepts Sub, Unsub or GradPlus with requestedAmount. Recalculate and
            save Excel files first. Only saved formula results are read.
          </p>
          <p>For term fields replace the prefix before the dot with one of: {termPrefixes}.</p>
          <dl className="divide-y">
            {Object.entries(columnGuide).map(([key, [meaning, values]]) => (
              <div key={key} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,2fr)_3fr]">
                <dt className="font-mono text-xs font-semibold [overflow-wrap:anywhere]">
                  {/^(ftCredits|enrolledCredits|actualCredits|disbursed|moduleCredits|paid|refund|coaCap)/.test(
                    key,
                  )
                    ? "term1."
                    : ""}
                  {key}
                </dt>
                <dd className="min-w-0 [overflow-wrap:anywhere]">
                  {meaning}
                  <span className="block text-muted-foreground">{values}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </details>
      <p className="text-sm text-muted-foreground">
        Estimate for decision support only. Not an official U.S. Department of Education calculator
        and not legal or compliance advice. Confirm institutional policies, calendar classification,
        aggregate limits, and COD rules before disbursing Title IV funds.
      </p>
    </main>
  );
}
