import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeftRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const MIGRATION_TITLE = "SOR Engine Migration Review: V55 vs. V56 Results";
const MIGRATION_DESCRIPTION =
  "Compare a stored, approved V55 result with V56 for a known test case. A migration aid for prior users of the SOR engine, not a general historical calculator.";
const MIGRATION_URL = "https://sor.myproduct.life/migration";

export const Route = createFileRoute("/migration")({
  head: () => ({
    meta: [
      { title: MIGRATION_TITLE },
      { name: "robots", content: "noindex, follow" },
      { name: "description", content: MIGRATION_DESCRIPTION },
      { property: "og:title", content: MIGRATION_TITLE },
      { property: "og:description", content: MIGRATION_DESCRIPTION },
      { property: "og:url", content: MIGRATION_URL },
      { name: "twitter:title", content: MIGRATION_TITLE },
      { name: "twitter:description", content: MIGRATION_DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: MIGRATION_URL }],
  }),
  component: MigrationPage,
});

type MigrationResponse = {
  comparison?: {
    fixture?: { id: string; description: string; sourceRefs: string[] };
    v55?: { engineVersion: string; metrics: Record<string, number> };
    v56?: { engineVersion: string; metrics: Record<string, number | null>; authoritative: boolean };
    changes?: Record<string, { v55: number; v56: number | null; delta: number | null }>;
    changedMetrics?: string[];
  };
  meta?: { releaseId?: string };
};

function money(value: number | null | undefined) {
  return value === null || value === undefined
    ? "Not available"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(value);
}

function MigrationPage() {
  const [fixtureId, setFixtureId] = React.useState("fixture-v19-007");
  const [result, setResult] = React.useState<MigrationResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function compare(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/public/v2/migration-compare", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ fixtureId }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error?.message || "The migration comparison could not be completed.");
      setResult(body);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The migration comparison could not be completed.",
      );
    } finally {
      setLoading(false);
    }
  }

  const comparison = result?.comparison;
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <section className="max-w-3xl space-y-3">
          <p className="text-sm font-medium text-primary">Migration review</p>
          <h1 className="text-3xl font-semibold tracking-normal">
            Compare approved V55 and V56 results
          </h1>
          <p className="text-base leading-7 text-muted-foreground">
            Review a stored, approved V55 baseline against V56 (version 1.3.1). The current
            engine is version 1.6.0. This is a migration aid for known fixtures, not a general
            historical calculator.
          </p>
        </section>
        <form
          onSubmit={compare}
          className="max-w-xl space-y-4 rounded-lg border border-border bg-card p-5"
        >
          <label className="block text-sm font-medium" htmlFor="fixture">
            Approved migration fixture
          </label>
          <Select value={fixtureId} onValueChange={setFixtureId}>
            <SelectTrigger id="fixture">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fixture-v19-007">
                Grad PLUS SOR reduction, Spring 5 credits
              </SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit" disabled={loading}>
            {loading ? "Comparing..." : "Compare V55 and V56"}
            <ArrowLeftRight className="h-4 w-4" />
          </Button>
        </form>
        {error ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}
        {comparison ? (
          <section className="space-y-5 rounded-lg border border-border bg-card p-5">
            <div>
              <p className="text-sm font-medium text-primary">Approved fixture comparison</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {comparison.fixture?.description}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Release {result?.meta?.releaseId || "current"} · V56 authoritative:{" "}
                {comparison.v56?.authoritative ? "Yes" : "No"}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-2 py-2">Output</th>
                    <th className="px-2 py-2 text-right">V55</th>
                    <th className="px-2 py-2 text-right">V56</th>
                    <th className="px-2 py-2 text-right">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(comparison.changes || {}).map(([key, value]) => (
                    <tr key={key} className="border-b border-border/50">
                      <td className="px-2 py-2 font-medium">{key}</td>
                      <td className="px-2 py-2 text-right">{money(value.v55)}</td>
                      <td className="px-2 py-2 text-right">{money(value.v56)}</td>
                      <td className="px-2 py-2 text-right">{money(value.delta)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted-foreground">
              Changed outputs: {comparison.changedMetrics?.join(", ") || "None"}. Source references:{" "}
              {comparison.fixture?.sourceRefs.join(", ") || "Not listed"}.
            </p>
            <a
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              href="https://github.com/tirath5u/project-sor"
              target="_blank"
              rel="noreferrer"
            >
              View public source <ExternalLink className="h-4 w-4" />
            </a>
          </section>
        ) : null}
        <section className="max-w-3xl space-y-8 text-sm leading-7">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Why a financial aid office would use this</h2>
            <p className="mt-2 text-muted-foreground">
              V55 and V56 are two releases of the calculation engine, versions 1.1.0 and 1.3.1. When a release
              changes a calculated amount, an office that saved, shared, or packaged from earlier results needs to
              know which kind of case moved and by how much. This page shows that difference for a case that was
              reviewed and approved as a migration reference.
            </p>
            <p className="mt-2 text-muted-foreground">
              Both sides are stored results. Nothing is recalculated when you run the comparison, so the figures
              stay the same as the calculator keeps changing.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">The approved case</h2>
            <p className="mt-2 text-muted-foreground">
              A graduate student with a Grad PLUS loan who takes 5 credits in spring, which gives a Schedule of
              Reductions percentage of 78%. V55 produced a reduced Grad PLUS amount of $11,310. V56 produces
              $11,700, which is $390 more. The Subsidized amount ($0) and the Unsubsidized amount ($15,990) are
              the same in both versions. In V56 the reduced Unsubsidized amount sizes the Grad PLUS gap, and the
              reduction is applied once.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Outputs compared</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
              <li>The rounded Schedule of Reductions percentage</li>
              <li>Reduced annual Subsidized, Unsubsidized, and Grad PLUS amounts</li>
              <li>Final Subsidized, Unsubsidized, and Grad PLUS totals for the loan period</li>
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Limits to keep in mind</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
              <li>Only approved cases are listed. This page cannot rerun an arbitrary student under an older version.</li>
              <li>
                The V56 Grad PLUS amount carries a review warning. It does not model aggregate or lifetime remaining
                eligibility, so apply NSLDS limits before relying on it.
              </li>
              <li>Amounts are gross Direct Loan amounts, not net of loan fees.</li>
              <li>The result is an estimate for review. It is not an award and it does not read COD or NSLDS records.</li>
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Related pages</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
              <li><Link to="/releases" className="text-primary underline-offset-2 hover:underline">Release history</Link>, with what changed in each version</li>
              <li><Link to="/compare" className="text-primary underline-offset-2 hover:underline">Compare two scenarios</Link> on the current calculator</li>
              <li><Link to="/methodology" className="text-primary underline-offset-2 hover:underline">Our method and sources</Link></li>
            </ul>
          </div>
        </section>
      </div>
    </main>
  );
}
