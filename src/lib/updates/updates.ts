import raw from "@/data/updates.json";
import {
  UPDATE_AUDIENCES,
  UPDATE_SOURCE_TYPES,
  UPDATE_TAGS,
  type UpdateEntry,
  type UpdatesFile,
  type UpdateTag,
} from "./types";

const DASH_RE = /[\u2013\u2014]/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isRealDate(s: unknown): boolean {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Counts sentence-ending periods followed by whitespace or end of string. */
export function countSentences(s: string): number {
  const m = s.trim().match(/[.!?](?=\s|$)/g);
  return m ? m.length : 0;
}

function collectStrings(v: unknown, out: string[]): void {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => collectStrings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => collectStrings(x, out));
}

const MAX_SENTENCES = 4;

/** Validates one entry. Returns error strings (empty when valid). */
export function validateEntry(e: unknown, index: number): string[] {
  const errs: string[] = [];
  const o = (e ?? {}) as Record<string, unknown>;
  const id = typeof o.id === "string" && o.id ? o.id : `#${index}`;
  const p = (msg: string) => errs.push(`entry ${id}: ${msg}`);
  if (typeof o.id !== "string" || !o.id) p("missing id");
  if (!isRealDate(o.date)) p(`invalid date ${String(o.date)}`);
  if (!UPDATE_SOURCE_TYPES.includes(o.sourceType as never)) p(`unknown sourceType ${String(o.sourceType)}`);
  for (const k of ["title", "sourceLabel", "whatChanged", "whatItMeans"]) {
    if (typeof o[k] !== "string" || !(o[k] as string).trim()) p(`missing ${k}`);
  }
  if (typeof o.url !== "string" || !o.url.startsWith("https://")) p("url must start with https://");
  if (typeof o.whatChanged === "string" && countSentences(o.whatChanged) > MAX_SENTENCES) {
    p("whatChanged is longer than 3 sentences");
  }
  if (!["yes", "no", "under review"].includes(o.affectsCalculator as string)) p("invalid affectsCalculator");
  const tags = Array.isArray(o.tags) ? o.tags : [];
  if (tags.length === 0) p("needs at least one tag");
  for (const t of tags) if (!UPDATE_TAGS.includes(t as UpdateTag)) p(`unknown tag ${String(t)}`);
  const aud = Array.isArray(o.whoItAffects) ? o.whoItAffects : [];
  if (aud.length === 0) p("needs at least one audience");
  for (const a of aud) if (!UPDATE_AUDIENCES.includes(a as never)) p(`unknown audience ${String(a)}`);
  if (!Array.isArray(o.unclear)) p("unclear must be an array");
  if (!Array.isArray(o.relatedLinks)) p("relatedLinks must be an array");
  else
    for (const l of o.relatedLinks as Array<Record<string, unknown>>) {
      if (typeof l?.url !== "string" || !l.url.startsWith("https://")) p("relatedLinks url must start with https://");
      if (typeof l?.label !== "string" || !l.label) p("relatedLinks label missing");
    }
  const strs: string[] = [];
  collectStrings(o, strs);
  if (strs.some((s) => DASH_RE.test(s))) p("contains an em dash or en dash");
  return errs;
}

export function validateUpdates(file: unknown): string[] {
  const f = (file ?? {}) as Record<string, unknown>;
  const errs: string[] = [];
  if (!isRealDate(f.lastChecked)) errs.push(`invalid lastChecked ${String(f.lastChecked)}`);
  if (!Array.isArray(f.entries)) return [...errs, "entries must be an array"];
  const seen = new Set<string>();
  f.entries.forEach((e, i) => {
    errs.push(...validateEntry(e, i));
    const id = (e as { id?: unknown })?.id;
    if (typeof id === "string") {
      if (seen.has(id)) errs.push(`duplicate id ${id}`);
      seen.add(id);
    }
  });
  return errs;
}

export function sortUpdates(entries: UpdateEntry[]): UpdateEntry[] {
  return entries
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (a.e.date === b.e.date ? a.i - b.i : a.e.date < b.e.date ? 1 : -1))
    .map((x) => x.e);
}

function load(): UpdatesFile {
  const file = raw as unknown as UpdatesFile;
  const errors = validateUpdates(file);
  if (errors.length === 0) return file;
  if (import.meta.env?.DEV || import.meta.env?.MODE === "test") {
    throw new Error(`src/data/updates.json is invalid:\n${errors.join("\n")}`);
  }
  console.error("updates.json validation errors; skipping invalid entries", errors);
  const seen = new Set<string>();
  const entries = (Array.isArray(file.entries) ? file.entries : []).filter((e, i) => {
    if (validateEntry(e, i).length > 0 || seen.has(e.id)) return false;
    seen.add(e.id);
    return true;
  });
  return { lastChecked: isRealDate(file.lastChecked) ? file.lastChecked : "", entries };
}

const LOADED = load();

export const UPDATES: UpdateEntry[] = sortUpdates(LOADED.entries);
export const UPDATES_LAST_CHECKED: string = LOADED.lastChecked;

export function getUpdateTags(): readonly UpdateTag[] {
  return UPDATE_TAGS;
}

export function filterUpdatesByTag(entries: UpdateEntry[], tag: UpdateTag | null): UpdateEntry[] {
  return tag ? entries.filter((e) => e.tags.includes(tag)) : entries;
}

export function parseTagParam(value: unknown): UpdateTag | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return UPDATE_TAGS.find((t) => t.toLowerCase() === v) ?? null;
}

/** How many days before `lastChecked` still count as "What's new". */
export const WHATS_NEW_DAYS = 14;
/** If fewer entries than this fall in the window, the newest ones are shown anyway. */
export const WHATS_NEW_MIN = 3;

function shiftDate(iso: string, days: number): string {
  const dt = new Date(`${iso}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/**
 * Splits newest-first entries into "What's new" and "Earlier updates".
 * The window is measured from `lastChecked` (not the clock), so server and client agree.
 * Entries dated within the last WHATS_NEW_DAYS days are new; at least WHATS_NEW_MIN are shown.
 */
export function splitWhatsNew(
  entries: UpdateEntry[],
  lastChecked: string,
): { whatsNew: UpdateEntry[]; earlier: UpdateEntry[] } {
  const cutoff = isRealDate(lastChecked) ? shiftDate(lastChecked, -WHATS_NEW_DAYS) : "";
  let n = entries.filter((e) => e.date >= cutoff).length;
  n = Math.min(entries.length, Math.max(n, WHATS_NEW_MIN));
  return { whatsNew: entries.slice(0, n), earlier: entries.slice(n) };
}
