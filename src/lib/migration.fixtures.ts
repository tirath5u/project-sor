import type { ApprovedMigrationFixtureId, MigrationComparison } from "./migration";

// Historical contract snapshots. Never rebuild from the current calculation.
export const migrationSnapshots: Record<
  ApprovedMigrationFixtureId,
  Pick<MigrationComparison, "fixture" | "v55" | "v56">
> = {
  "fixture-v19-007": {
    fixture: {
      id: "fixture-v19-007",
      description:
        "Grad PLUS with SOR reduction - same as 006 but Spring=5 credits → AY% = 78, reduced Unsub sizes the PLUS gap before one SOR pass.",
      sourceRefs: ["psr-002", "psr-004"],
      baselineSource: "approved-v55-fixture",
    },
    v55: {
      engineVersion: "1.1.0",
      metrics: {
        sorPctRounded: 0.78,
        reducedSub: 0,
        reducedUnsub: 15990,
        reducedGradPlus: 11310,
        totalFinalSub: 0,
        totalFinalUnsub: 15990,
        totalFinalGradPlus: 11310,
      },
    },
    v56: {
      engineVersion: "1.3.1",
      status: "calculated",
      authoritative: true,
      metrics: {
        sorPctRounded: 0.78,
        reducedSub: 0,
        reducedUnsub: 15990,
        reducedGradPlus: 11700,
        totalFinalSub: 0,
        totalFinalUnsub: 15990,
        totalFinalGradPlus: 11700,
      },
      warnings: [
        {
          id: "SOR_REVIEW_ac2ff3b1",
          severity: "review",
          message:
            "Grad PLUS output does not model OBBBA aggregate or lifetime remaining eligibility. Apply NSLDS limits before relying on the result.",
        },
        {
          id: "GROSS_NET_DISPLAY_INFO_b69113bd",
          severity: "info",
          message: "SOR eligibility amounts are gross Direct Loan amounts, not net of loan fees.",
        },
      ],
      externalChecks: [],
    },
  },
};
