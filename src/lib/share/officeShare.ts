/** Builds the office share link. Only origin + pathname are kept; no other query or input values. */
export const OFFICE_SHARE_UTM = {
  utm_source: "share",
  utm_medium: "office",
  utm_campaign: "office_share",
} as const;

export const OFFICE_SHARE_SUBJECT = "Free 2026-27 Schedule of Reductions calculator";
export const OFFICE_SHARE_TEXT =
  "Free calculator for the 2026-27 Direct Loan Schedule of Reductions, with steps and sources.";

export function buildOfficeShareUrl(origin: string, pathname: string): string {
  const url = new URL(pathname, origin);
  // An older "/" share link means the staff calculator, so the welcome page needs its own name.
  url.search = new URLSearchParams({ ...OFFICE_SHARE_UTM, ...(pathname === "/" ? { utm_campaign: "office_share_home" } : {}) }).toString();
  url.hash = "";
  return url.toString();
}

export function buildOfficeMailto(link: string): string {
  const body = `I found this free calculator for the 2026-27 Direct Loan Schedule of Reductions. It shows the steps and sources: ${link}. It is an estimating tool, so check results against your school's policy.`;
  return `mailto:?subject=${encodeURIComponent(OFFICE_SHARE_SUBJECT)}&body=${encodeURIComponent(body)}`;
}

export function buildTeamsShareUrl(link: string): string {
  return `https://teams.microsoft.com/share?href=${encodeURIComponent(link)}&msgText=${encodeURIComponent(OFFICE_SHARE_TEXT)}`;
}
