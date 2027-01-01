import * as React from "react";
import { EstimateForm } from "./EstimateForm";
import { EstimateResult } from "./EstimateResult";
import { HowItWorks } from "./HowItWorks";
import { ShareWithOffice } from "@/components/site/ShareWithOffice";
import { num, type StudentForm, type StudentResult } from "./shared";
import { lookupLimits, type Dependency, type GradeLevel } from "@/lib/loanLimits";

const INITIAL: StudentForm = {
  awardYear: "2026-27",
  programLevel: "undergraduate",
  gradeLevel: "g1",
  dependency: "dependent",
  fallCredits: "12",
  springCredits: "9",
  fullTimeCreditsPerTerm: "12",
  summer: false,
};

/** The student calculator: form, live result, and the steps. Used on /student and in the calculator guide. */
export function StudentCalculator({ initial }: { initial?: Partial<StudentForm> }) {
  const [form, setForm] = React.useState<StudentForm>(() => ({ ...INITIAL, ...initial }));
  const [result, setResult] = React.useState<StudentResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const set = (patch: Partial<StudentForm>) => setForm((current) => ({ ...current, ...patch }));

  const normal = React.useMemo(
    () =>
      lookupLimits(
        form.gradeLevel as GradeLevel,
        form.dependency as Dependency,
        false,
        form.awardYear === "2025-26",
      ),
    [form.gradeLevel, form.dependency, form.awardYear],
  );

  const calculate = React.useCallback(async (current: StudentForm) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/public/v2/student-estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          awardYear: current.awardYear,
          programLevel: current.programLevel,
          gradeLevel: current.gradeLevel,
          dependency: current.dependency,
          fallCredits: num(current.fallCredits),
          springCredits: num(current.springCredits),
          fullTimeCreditsPerTerm: num(current.fullTimeCreditsPerTerm),
        }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error?.message || "The estimate could not be completed.");
      setResult(body);
      if (body.estimate) {
        window.__lovableEvents?.track?.("project.sor_result_calculated", { surface: "student" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "The estimate could not be completed.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Live recalculation keeps the result panel in step with the inputs, so the
  // page never shows a stale or empty estimate.
  React.useEffect(() => {
    if (num(form.fullTimeCreditsPerTerm) <= 0) return;
    const timer = setTimeout(() => void calculate(form), 350);
    return () => clearTimeout(timer);
  }, [form, calculate]);

  const estimate = result?.estimate;

  return (
    <div className="space-y-10">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
        <EstimateForm
          form={form}
          set={set}
          loading={loading}
          error={error}
          onSubmit={(event) => {
            event.preventDefault();
            void calculate(form);
          }}
        />
        <div className="lg:sticky lg:top-24">
          {estimate ? (
            <EstimateResult
              form={form}
              estimate={estimate}
              normalSub={normal.sub}
              normalUnsub={normal.unsub}
              stale={loading}
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-sm leading-6 text-muted-foreground">
              Your estimate will appear here as soon as you fill in your credits.
            </div>
          )}
          <div className="mt-3">
            <ShareWithOffice />
          </div>
        </div>
      </div>

      {estimate ? (
        <HowItWorks form={form} estimate={estimate} normalTotal={normal.sub + normal.unsub} />
      ) : null}
      <p className="border-t border-border pt-6 text-xs leading-6 text-muted-foreground">
        {result?.disclaimer ??
          "This is an estimate, not an award, approval, or guarantee. Your school must verify full-time definitions, cost of attendance, other aid, grade level, dependency, and all other Direct Loan eligibility requirements."}
      </p>
    </div>
  );
}
