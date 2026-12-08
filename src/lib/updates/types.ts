export type UpdateSourceType =
  | "Electronic Announcement"
  | "Dear Colleague Letter"
  | "COD technical update"
  | "Federal Register / eCFR"
  | "IRS 1098-T / IRIS";

export const UPDATE_SOURCE_TYPES: readonly UpdateSourceType[] = [
  "Electronic Announcement",
  "Dear Colleague Letter",
  "COD technical update",
  "Federal Register / eCFR",
  "IRS 1098-T / IRIS",
];

/** Display order for tag filters. */
export const UPDATE_TAGS = ["COD", "FAFSA/ISIR", "Loans", "Pell", "1098-T", "Eligibility"] as const;
export type UpdateTag = (typeof UPDATE_TAGS)[number];

export const UPDATE_AUDIENCES = ["Aid office", "Bursar", "COD processors"] as const;
export type UpdateAudience = (typeof UPDATE_AUDIENCES)[number];

export type AffectsCalculator = "yes" | "no" | "under review";

export interface UpdateLink {
  label: string;
  url: string;
}

export interface UpdateEntry {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  dateNote?: string;
  sourceType: UpdateSourceType;
  title: string;
  /** Official document, https only. */
  url: string;
  sourceLabel: string;
  whatChanged: string;
  whatItMeans: string;
  whoItAffects: UpdateAudience[];
  affectsCalculator: AffectsCalculator;
  calculatorNote?: string;
  tags: UpdateTag[];
  unclear: string[];
  relatedLinks: UpdateLink[];
}

export interface UpdatesFile {
  lastChecked: string;
  entries: UpdateEntry[];
}
