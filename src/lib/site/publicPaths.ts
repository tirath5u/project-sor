/**
 * Paths that skip the SOR access gate. Pure so it can be unit tested.
 * Accepts a pathname or a full path with query string or hash; only the
 * pathname is compared.
 */
export function isPublicPath(input: string): boolean {
  const pathname = input.split(/[?#]/, 1)[0] ?? "";
  const path = pathname.replace(/\/+$/, "") || "/";
  return (
    path === "/" ||
    path === "/bulk" ||
    path === "/student" ||
    path === "/student/advanced" ||
    path === "/about" ||
    path === "/methodology" ||
    path === "/support" ||
    path === "/privacy" ||
    path === "/terms" ||
    path === "/changes" ||
    path === "/updates" ||
    path === "/updates.xml" ||
    path.startsWith("/guides/") ||
    // The synthetic reconciliation lab is public on its own. It shares no
    // engine, data or unlock state with the gated calculator routes.
    path === "/reconciliation" ||
    path === "/work" ||
    path.startsWith("/work/")
  );
}
