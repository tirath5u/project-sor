// Submit every URL in the live sitemap to IndexNow (Bing, Yandex, Seznam, Naver and
// other participating engines share submissions). Run AFTER a Lovable publish:
//   node scripts/indexnow-submit.mjs            submit all sitemap URLs
//   node scripts/indexnow-submit.mjs /a /b      submit only these paths
//   node scripts/indexnow-submit.mjs --dry-run  list what would be sent
// The key is public by design: IndexNow verifies ownership by fetching
// https://sor.myproduct.life/<key>.txt, which lives in /public.
// Docs: https://www.indexnow.org/documentation
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HOST = "sor.myproduct.life";
const ORIGIN = `https://${HOST}`;
const here = dirname(fileURLToPath(import.meta.url));
const keyFile = readdirSync(join(here, "..", "public")).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("IndexNow key file not found in public/");
const key = keyFile.replace(/\.txt$/, "");

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const paths = args.filter((a) => a.startsWith("/"));

async function sitemapUrls() {
  const xml = await (await fetch(`${ORIGIN}/sitemap.xml`)).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

const keyCheck = await fetch(`${ORIGIN}/${key}.txt`);
const keyBody = (await keyCheck.text()).trim();
if (!keyCheck.ok || keyBody !== key) {
  console.error(
    `Key file not live yet (${keyCheck.status}). Publish in Lovable first, then rerun.`,
  );
  process.exit(1);
}

const urlList = paths.length ? paths.map((p) => ORIGIN + p) : await sitemapUrls();
console.log(`${urlList.length} URL(s)`);
if (dryRun) {
  urlList.forEach((u) => console.log(u));
  process.exit(0);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key, keyLocation: `${ORIGIN}/${key}.txt`, urlList }),
});
// 200 = received, 202 = received and key validation pending; 4xx/422 = problem.
console.log(`IndexNow responded ${res.status} ${res.statusText}`);
if (res.status >= 400) {
  console.error(await res.text());
  process.exit(1);
}
