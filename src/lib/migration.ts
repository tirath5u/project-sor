import { migrationSnapshots } from "./migration.fixtures";
import type { runCanonicalV2 } from "./phase-b";

export const APPROVED_MIGRATION_FIXTURE_IDS = ["fixture-v19-007"] as const;
export type ApprovedMigrationFixtureId = (typeof APPROVED_MIGRATION_FIXTURE_IDS)[number];

type MigrationMetric =
  | "sorPctRounded"
  | "reducedSub"
  | "reducedUnsub"
  | "reducedGradPlus"
  | "totalFinalSub"
  | "totalFinalUnsub"
  | "totalFinalGradPlus";

const MIGRATION_METRICS: MigrationMetric[] = [
  "sorPctRounded",
  "reducedSub",
  "reducedUnsub",
  "reducedGradPlus",
  "totalFinalSub",
  "totalFinalUnsub",
  "totalFinalGradPlus",
];

export interface MigrationComparison {
  fixture: {
    id: ApprovedMigrationFixtureId;
    description: string;
    sourceRefs: string[];
    baselineSource: "approved-v55-fixture";
  };
  v55: {
    engineVersion: "1.1.0";
    metrics: Record<MigrationMetric, number>;
  };
  v56: {
    engineVersion: "1.3.1";
    status: string;
    authoritative: boolean;
    metrics: Record<MigrationMetric, number | null>;
    warnings: ReturnType<typeof runCanonicalV2>["warnings"];
    externalChecks: string[];
  };
  changes: Record<MigrationMetric, { v55: number; v56: number | null; delta: number | null }>;
  changedMetrics: MigrationMetric[];
  stateless: true;
}

function isApprovedFixtureId(value: string): value is ApprovedMigrationFixtureId {
  return (APPROVED_MIGRATION_FIXTURE_IDS as readonly string[]).includes(value);
}

export function getApprovedMigrationFixtures() {
  return APPROVED_MIGRATION_FIXTURE_IDS.map((id) => {
    const { description, sourceRefs } = migrationSnapshots[id].fixture;
    return { id, description, sourceRefs: [...sourceRefs] };
  });
}

export function compareApprovedMigrationFixture(fixtureId: string): MigrationComparison | null {
  if (!isApprovedFixtureId(fixtureId)) return null;
  const snapshot = structuredClone(migrationSnapshots[fixtureId]);
  const { v55, v56 } = snapshot;
  const changes = Object.fromEntries(
    MIGRATION_METRICS.map((metric) => {
      const current = v56.metrics[metric];
      return [
        metric,
        {
          v55: v55.metrics[metric],
          v56: current,
          delta: current === null ? null : current - v55.metrics[metric],
        },
      ];
    }),
  ) as MigrationComparison["changes"];

  return {
    ...snapshot,
    changes,
    changedMetrics: MIGRATION_METRICS.filter((metric) => changes[metric].delta !== 0),
    stateless: true,
  };
}
