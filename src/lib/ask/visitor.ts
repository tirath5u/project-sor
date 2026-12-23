export type Visitor = {
  device: string;
  system: string;
  browser: string;
  country: string | null;
  cameFrom: string | null;
};

const first = (list: [string, RegExp][], agent: string) =>
  list.find(([, match]) => match.test(agent))?.[0] ?? "Other";

/** General details only: kind of device, system, browser or app, country, and the site that linked here. */
export function visitorOf(request: Request, cameFrom?: string): Visitor {
  const agent = request.headers.get("user-agent") ?? "";
  const country = request.headers.get("cf-ipcountry") ?? "";
  return {
    device: /iPad|Tablet|Android(?!.*Mobile)/i.test(agent)
      ? "Tablet"
      : /Mobi|iPhone|Android/i.test(agent)
        ? "Phone"
        : "Computer",
    system: first(
      [
        ["iOS", /iPhone|iPad/],
        ["Android", /Android/],
        ["Windows", /Windows/],
        ["Mac", /Macintosh/],
        ["ChromeOS", /CrOS/],
        ["Linux", /Linux/],
      ],
      agent,
    ),
    browser: first(
      [
        ["LinkedIn app", /LinkedInApp/],
        ["Facebook app", /FBAN|FBAV/],
        ["Instagram app", /Instagram/],
        ["Teams", /Teams\//],
        ["Edge", /Edg(e|A|iOS)?\//],
        ["Firefox", /Firefox|FxiOS/],
        ["Samsung", /SamsungBrowser/],
        ["Chrome", /Chrome|CriOS/],
        ["Safari", /Safari/],
      ],
      agent,
    ),
    country: /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : null,
    cameFrom: cameFrom || null,
  };
}
