import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { createServer } from "node:http";
import { Readable } from "node:stream";
// Serve the compiled Nitro worker and its static assets on loopback only.
let server;
let site = process.argv[2];
if (!site) {
  const { default: app } = await import("../.output/server/index.mjs");
  server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, site);
      if (/^\/(assets|fonts)\/[\w.-]+$|^\/bulk-template[\w-]*\.(csv|xlsx)$/.test(url.pathname)) {
        res.setHeader(
          "Content-Type",
          url.pathname.endsWith(".js")
            ? "text/javascript"
            : url.pathname.endsWith(".css")
              ? "text/css"
              : "application/octet-stream",
        );
        res.end(await readFile(".output/public" + url.pathname));
        return;
      }
      if (
        !["/bulk", "/bulk-worker.js", "/guides/fsa-conference-december-2026"].includes(
          url.pathname,
        ) &&
        !url.pathname.startsWith("/_serverFn/")
      ) {
        res.writeHead(404).end();
        return;
      }
      const response = await app.fetch(
        new Request(url, { method: req.method, headers: req.headers }),
        {},
        { waitUntil() {} },
      );
      res.writeHead(response.status, Object.fromEntries(response.headers));
      if (response.body) Readable.fromWeb(response.body).pipe(res);
      else res.end();
    } catch {
      res.writeHead(500).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  server.unref();
  site = "http://127.0.0.1:" + server.address().port;
}
if (!["localhost", "127.0.0.1"].includes(new URL(site).hostname)) throw Error("Local only");
const browser = await chromium.launch({ channel: "chrome" });
try {
  console.log("Chrome", browser.version());
  const page = await browser.newPage({ acceptDownloads: true });
  page.on("pageerror", (e) => console.log(e.message.slice(0, 140)));
  const response = await page.goto(site + "/bulk", { waitUntil: "networkidle", timeout: 90000 });
  assert.equal(response.status(), 200);
  assert.match(response.headers()["content-security-policy"], /connect-src 'self'/);
  assert.match(await page.locator("main").innerText(), /Option 1: Start with our template[\s\S]*Option 2: Use your own file/);
  await page.getByText("Advanced (most offices can skip)").click();
  assert.match(await page.locator("main").innerText(), /preSorCaps\.sub/);
  const download = async (name) => {
    const [d] = await Promise.all([
      page.waitForEvent("download"),
      page.getByText(name, { exact: true }).click(),
    ]);
    return readFile(await d.path(), "utf8");
  };
  const assets = new Set([site + "/bulk-worker.js"]);
  page.on("request", (r) => assets.add(r.url()));
  const sample = await download("Download the template with every column");
  const staticAssets = new Set(assets);
  {
    const url = [...staticAssets].find((u) => u.endsWith("/bulk-worker.js"));
    assert.ok(url);
    for (const method of ["GET", "HEAD"]) {
      const res = await fetch(url, { method });
      assert.equal(res.status, 200);
      assert.match(res.headers.get("content-security-policy"), /connect-src 'none'/);
      assert.match(res.headers.get("content-type"), /^text\/javascript/);
      await res.body?.cancel();
    }
    const workerReady = page.waitForEvent("worker");
    await page.evaluate((u) => {
      window.testWorker = new Worker(u, { type: "module" });
    }, url);
    const w = await workerReady;
    const blocked = await w.evaluate(async () => {
      try {
        await fetch("/bulk");
        return false;
      } catch {
        return true;
      }
    });
    assert.equal(blocked, true, "worker must block even same-origin fetch");
    await page.evaluate(() => window.testWorker.terminate());
    console.log("Page policy present; worker fetch blocked.");
  }
  const guide = await page.request.get(site + "/guides/fsa-conference-december-2026");
  assert.ok(guide.ok());
  assert.match(
    await guide.text(),
    /What ED Clarified at the December 2026 FSA Training Conference/,
  );
  const [head, row] = Papa.parse(sample).data;
  const rows = Array.from({ length: 15000 }, (_, i) => {
    const r = [...row];
    r[head.indexOf("annualNeed")] = String(1000 + i);
    r[head.indexOf("term1.enrolledCredits")] = String(3 + (i % 10));
    return r;
  });
  const csv = Buffer.from(Papa.unparse([head, ...rows]));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([head, ...rows]));
  const xlsx = XLSX.write(book, { type: "buffer", bookType: "xlsx", compression: true });
  // The Excel template must work as downloaded, including its guide sheet.
  {
    const [d] = await Promise.all([
      page.waitForEvent("download"),
      page.getByText("Download Excel template", { exact: true }).click(),
    ]);
    await page.locator("input[type=file]").setInputFiles({ buffer: await readFile(await d.path()), name: "t.xlsx", mimeType: "application/octet-stream" });
    const out = Papa.parse(await download("Download results"), { header: true }).data;
    assert.deepEqual(out.map((r) => r.status), ["calculated", "calculated", "calculated"]);
    assert.equal(out[0].gradeLevel, "g1");
    await page.getByText("Clear", { exact: true }).click();
  }
  const requests = [];
  page.on("request", (r) => requests.push(r));
  const input = page.locator("input[type=file]");
  const choose = (buffer, ext) =>
    input.setInputFiles({ buffer, name: "synthetic." + ext, mimeType: "application/octet-stream" });
  const status = page.locator("main [role=status]");
  let previous;
  for (const [ext, buffer] of Object.entries({ csv, xlsx })) {
    const start = performance.now();
    await choose(buffer, ext);
    await page
      .getByText("Download results", { exact: true })
      .waitFor({ timeout: 45000 })
      .catch(async (e) => {
        console.error(await status.textContent());
        throw e;
      });
    const elapsed = performance.now() - start;
    const result = await download("Download results");
    console.log(
      ext,
      Math.round(elapsed),
      "ms to results",
      Math.round(performance.now() - start),
      "ms with download",
      buffer.length,
      "bytes",
      await page.locator("main section dl").first().innerText(),
    );
    const parsed = Papa.parse(result, { header: true }).data;
    assert.equal(parsed.length, 15000);
    assert.ok(parsed.every((r) => r.reducedSub !== "" && r.status.startsWith("calculated")));
    if (previous) assert.ok(previous === result);
    previous = result;
    await page.getByText("Clear", { exact: true }).click();
    if (elapsed >= 15000) process.exitCode = 1;
  }
  await choose(csv, "csv");
  await page.getByRole("button", { name: "Cancel" }).click();
  assert.equal(await status.textContent(), "Canceled.");
  await choose(Buffer.from("SSN\n123-45-6789"), "csv");
  await page.getByText(/Row 1: unknown column SSN/).waitFor();
  await choose(Buffer.from("not a workbook"), "xlsx");
  await page.getByText(/Unable to read/).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log(
    "Cancellation, malformed input, PII, mobile width passed. Requests:",
    requests.length,
  );
  const unsafe = requests.filter(
    (r) =>
      r.method() !== "GET" ||
      !staticAssets.has(r.url()) ||
      !r.url().startsWith(site + "/") ||
      r.postData() ||
      !["script", "worker", "other"].includes(r.resourceType()),
  );
  assert.equal(unsafe.length, 0);
} finally {
  await browser.close();
  server?.close();
}
