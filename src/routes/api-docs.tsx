import { createFileRoute, Link } from "@tanstack/react-router";
import type * as React from "react";
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Compass,
  ExternalLink,
  FileJson2,
  GitPullRequest,
  HeartHandshake,
  ShieldCheck,
} from "lucide-react";
import { GRADE_LEVEL_GUIDE } from "@/lib/grade-guide";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/api-docs")({
  head: () => ({
    meta: [
      { title: "SOR Calculator API: Schedule of Reductions Endpoints" },
      {
        name: "description",
        content:
          "REST API for the Schedule of Reductions (SOR) calculator: health, scenarios, and calculate endpoints with an OpenAPI 3.1 spec to build SOR into your systems.",
      },
      { property: "og:title", content: "SOR Public API Docs - Endpoints & OpenAPI" },
      {
        property: "og:description",
        content:
          "REST API for the Schedule of Reductions (SOR) calculator: health, scenarios, and calculate endpoints with an OpenAPI 3.1 spec to build SOR into your systems.",
      },
      { property: "og:url", content: "https://sor.myproduct.life/api-docs" },
      { name: "twitter:title", content: "SOR Public API Docs - Endpoints & OpenAPI" },
      {
        name: "twitter:description",
        content:
          "REST API for the Schedule of Reductions (SOR) calculator: health, scenarios, and calculate endpoints with an OpenAPI 3.1 spec to build SOR into your systems.",
      },
    ],
    links: [{ rel: "canonical", href: "https://sor.myproduct.life/api-docs" }],
  }),
  component: ApiDocsPage,
});

const endpoints = [
  {
    method: "GET",
    path: "/api/public/v2/health",
    purpose:
      "Check liveness, current engine and MCP versions, release, policy snapshot, and source marker.",
  },
  {
    method: "GET",
    path: "/api/public/v2/scenarios",
    purpose:
      "Fetch the public parity fixture catalog with inputs, expected outputs, and source IDs.",
  },
  {
    method: "POST",
    path: "/api/public/v2/calculate",
    purpose: "Run the current SOR engine with calculation stages, warnings, and release metadata.",
  },
  {
    method: "POST",
    path: "/api/public/v2/student-estimate",
    purpose:
      "Estimate a standard two-term student scenario with explicit school-review boundaries.",
  },
  {
    method: "POST",
    path: "/api/public/v2/compare",
    purpose:
      "Compare two complete scenarios through independent shared-engine runs.",
  },
  {
    method: "POST",
    path: "/api/public/v2/student-advanced",
    purpose:
      "Run an institution-specific advanced student projection with stages, warnings, and external checks.",
  },
  {
    method: "POST",
    path: "/api/public/v2/migration-compare",
    purpose: "Compare an approved V55 baseline fixture with the current V56 result.",
  },
  {
    method: "GET",
    path: "/api/public/v2/openapi.json",
    purpose: "Read the V2 OpenAPI 3.1 contract for tooling and integration review.",
  },
  {
    method: "POST",
    path: "/mcp",
    purpose:
      "Use the read-only remote MCP server to discover scenarios and run the current engine with follow-up questions and explanations.",
  },
];

const responseCodes = [
  ["200", "Calculation succeeded."],
  ["400", "Malformed JSON or unreadable request body."],
  ["405", "Wrong method. Calculate accepts POST and OPTIONS only."],
  ["406", "Client requested a non JSON response."],
  ["413", "Request body exceeds the documented size cap."],
  ["415", "Content-Type is not application/json."],
  ["422", "Well formed JSON failed validation or requires specific scenario facts."],
  ["429", "Best effort per isolate rate limit exceeded."],
  ["500", "Unexpected calculation engine failure."],
];

const sourceStatuses = [
  {
    label: "confirmed",
    detail: "Final regulation or stable public guidance supports the rule.",
  },
  {
    label: "preliminary",
    detail:
      "The behavior is supported by current public guidance, but may change after final federal guidance.",
  },
];

const developerTools = [
  {
    title: "OpenAPI JSON",
    href: "https://sor.myproduct.life/api/public/v1/openapi.json",
    detail: "Use this as the source contract for tooling, SDK review, and automated checks.",
  },
  {
    title: "Swagger Editor",
    href: "https://editor.swagger.io/",
    detail: "Open Swagger Editor, choose Import URL, and paste the OpenAPI JSON URL.",
  },
  {
    title: "Postman",
    href: "https://www.postman.com/",
    detail: "Import the OpenAPI URL, or run the exported collection from the repo with Newman.",
  },
  {
    title: "Scenario Challenge",
    href: "https://github.com/tirath5u/project-sor/issues/new?template=scenario-challenge.yml",
    detail: "Use this when a response appears wrong and you have a public citation.",
  },
];

const curlSample = `curl -X POST https://sor.myproduct.life/api/public/v1/calculate \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -H "X-Request-Id: demo-sor-001" \\
  -d "$(curl -s https://sor.myproduct.life/api/public/v1/scenarios | jq '.scenarios[0].input')"`;

const jsSample = `const scenarios = await fetch("https://sor.myproduct.life/api/public/v1/scenarios")
  .then((response) => response.json());

const calculation = await fetch("https://sor.myproduct.life/api/public/v1/calculate", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    "X-Request-Id": "demo-sor-001",
  },
  body: JSON.stringify(scenarios.scenarios[0].input),
}).then((response) => response.json());

console.log(calculation.data);`;

const pythonSample = `import requests

base = "https://sor.myproduct.life/api/public/v1"
scenarios = requests.get(f"{base}/scenarios", timeout=20).json()

response = requests.post(
    f"{base}/calculate",
    json=scenarios["scenarios"][0]["input"],
    headers={"X-Request-Id": "demo-sor-001"},
    timeout=20,
)

print(response.status_code)
print(response.json()["data"])`;

function ApiDocsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">

      <main>
        <section className="border-b border-border/70 bg-muted/30">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-14 [&>*]:min-w-0">
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">Free public API</Badge>
                <Badge variant="outline">MIT licensed</Badge>
                <Badge variant="outline">Parity tested</Badge>
              </div>
              <div className="space-y-4">
                <h1 className="max-w-3xl text-3xl font-semibold tracking-normal text-foreground sm:text-4xl">
                  Schedule of Reductions calculation API
                </h1>
                <p className="max-w-3xl text-base leading-7 text-muted-foreground">
                  A public, source labeled implementation of the federal Direct Loan Schedule of
                  Reductions calculation. Use it to inspect inputs, replay published scenarios,
                  compare your own implementation, and challenge the math with a citation.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild>
                  <a href="#quickstart">
                    Try the API
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <a
                    href="https://github.com/tirath5u/project-sor/issues/new?template=scenario-challenge.yml"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Challenge a scenario
                    <GitPullRequest className="h-4 w-4" />
                  </a>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/compare">Compare scenarios</Link>
                </Button>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-background p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Code2 className="h-4 w-4 text-primary" />
                First request
              </div>
              <pre className="overflow-x-auto rounded-md bg-foreground p-4 text-xs leading-6 text-background">
                <code>{`curl https://sor.myproduct.life/api/public/v1/health`}</code>
              </pre>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                The API is anonymous, requires no key, and returns JSON for every successful
                response and handled error.
              </p>
            </div>
          </div>
        </section>

        <section id="quickstart" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="mb-5 flex items-center gap-2">
            <FileJson2 className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold tracking-normal">Quickstart</h2>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
            <CodePanel title="cURL" code={curlSample} />
            <CodePanel title="JavaScript" code={jsSample} />
            <CodePanel title="Python" code={pythonSample} />
          </div>
        </section>

        <section className="border-y border-border/70 bg-muted/25">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <div className="mb-5 flex items-center gap-2">
              <Compass className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-semibold tracking-normal">Developer Tools</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {developerTools.map((tool) => (
                <a
                  key={tool.title}
                  href={tool.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-border bg-background p-4 shadow-sm transition hover:border-primary/40 hover:bg-primary/5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold">{tool.title}</div>
                    <ExternalLink className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{tool.detail}</p>
                </a>
              ))}
            </div>
            <div className="mt-4 rounded-lg border border-border bg-background p-4 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Import URL:</span>{" "}
              <code className="break-words rounded bg-muted px-1.5 py-1 text-xs text-foreground">
                https://sor.myproduct.life/api/public/v2/openapi.json
              </code>
            </div>
            <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Agent integration:</span> the
              read-only remote MCP server is available at{" "}
              <code className="break-words rounded bg-muted px-1.5 py-1 text-xs text-foreground">
                https://sor.myproduct.life/mcp
              </code>
              . It exposes <code>list_scenarios</code>, <code>calculate_sor</code>,{" "}
              <code>compare_sor</code>, <code>advanced_student_estimate</code>, and{" "}
              <code>check_loan_limit_exception</code>, including the optional child/module allocation
              layer in calculation requests. MCP clients must support remote MCP and may require workspace or administrator
              approval. Streamable HTTP clients should send{" "}
              <code>Accept: application/json, text/event-stream</code> and retain the MCP session
              identifier when returned during initialization. Parent PLUS aggregate usage must be
              supplied by the caller for the adverse-credit path; remaining aggregate eligibility
              still needs school verification.
            </div>
          </div>
        </section>

        <section className="border-y border-border/70 bg-muted/25">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <div className="mb-5 flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-semibold tracking-normal">Endpoint Reference</h2>
            </div>
            <div className="overflow-x-auto rounded-lg border border-border bg-background">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Method</th>
                    <th className="px-4 py-3 font-semibold">Path</th>
                    <th className="px-4 py-3 font-semibold">Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  {endpoints.map((endpoint) => (
                    <tr key={endpoint.path} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-3">
                        <span className="rounded bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                          {endpoint.method}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{endpoint.path}</td>
                      <td className="px-4 py-3 text-muted-foreground">{endpoint.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="grade-levels" className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
          <h2 className="text-xl font-semibold tracking-normal">Grade Levels And Limits</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
            <code>gradeLevel</code> sets the yearly limit. For a new professional student, send <code>g10</code>. For
            a new graduate student, send <code>g8</code>. Send <code>programLevel</code> as <code>graduate</code> with
            g6 through g13.
          </p>
          <div className="mt-5 overflow-x-auto rounded-lg border border-border bg-background">
            <table className="w-full min-w-[680px] text-left text-sm">
              <caption className="sr-only">Grade level codes and full-time yearly limits before any reduction</caption>
              <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Code</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Student</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Award year</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Full-time yearly limit</th>
                  <th scope="col" className="px-4 py-3 font-semibold">With the loan limit exception</th>
                </tr>
              </thead>
              <tbody>
                {GRADE_LEVEL_GUIDE.map((row) => (
                  <tr key={row.code} className="border-b border-border/60 last:border-0">
                    <th scope="row" className="px-4 py-3 font-mono text-xs font-semibold text-primary">{row.code}</th>
                    <td className="px-4 py-3">{row.meaning}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.years}</td>
                    <td className="px-4 py-3">{row.limit}</td>
                    <td className="px-4 py-3">{row.exceptionLimit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground">
            <code>subStatutory</code> and <code>unsubStatutory</code> are used only when <code>overrideLimits</code> is
            true. If you send a different amount without it, version 2 returns a <code>TYPED_LIMIT_NOT_USED</code> warning in{" "}
            <code>contract.warnings</code>. Version 1 doesn't warn.
          </p>
        </section>

        <section className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2">
          <InfoSection
            icon={<ShieldCheck className="h-5 w-5 text-primary" />}
            title="Response Contract"
          >
            <p>
              Successful calculations return a `data` block from the shared engine and a `meta`
              block with `engineVersion`, `policyYear`, `policySnapshotDate`, `deploymentMarker`,
              `sourceCommit` (null), `sourceCommitStatus`, `policyStatus`, `sourceSet`, `citations`,
              `computedAt`, and `requestId`.
            </p>
            <p>
              The live API sets `Cache-Control: no-store` and supports a caller supplied
              `X-Request-Id` for reproducible issue reports.
            </p>
          </InfoSection>

          <InfoSection
            icon={<HeartHandshake className="h-5 w-5 text-primary" />}
            title="Rate Limits And Safety"
          >
            <p>
              The public API is free and anonymous with a best effort limit of 30 requests per
              minute per client fingerprint. The limiter uses a daily salted hash so raw IPs are not
              stored by the application.
            </p>
            <p>
              This is an educational and validation tool, not an official ED calculator, legal
              advice, or an institutional policy substitute.
            </p>
            <p>
              The SOR API does not calculate NSLDS remaining aggregate limits, lifetime maximum
              eligibility, Parent PLUS remaining eligibility, or consolidation allocation. Apply
              those ceilings before relying on a graduate, professional, or Grad PLUS result.
            </p>
          </InfoSection>
        </section>

        <section className="border-y border-border/70 bg-muted/25">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_360px]">
            <div>
              <div className="mb-5 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-semibold tracking-normal">Validation Codes</h2>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {responseCodes.map(([code, label]) => (
                  <div key={code} className="rounded-lg border border-border bg-background p-3">
                    <div className="font-mono text-sm font-semibold text-primary">{code}</div>
                    <div className="mt-1 text-sm text-muted-foreground">{label}</div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-5 flex items-center gap-2">
                <BookOpenCheck className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-semibold tracking-normal">Source Status</h2>
              </div>
              <div className="space-y-3">
                {sourceStatuses.map((status) => (
                  <div
                    key={status.label}
                    className="rounded-lg border border-border bg-background p-4"
                  >
                    <Badge variant={status.label === "confirmed" ? "default" : "outline"}>
                      {status.label}
                    </Badge>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{status.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold tracking-normal">Challenge The Calculation</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
                  If a published scenario or API response looks wrong, open a Scenario Challenge
                  with the exact input JSON, observed output, expected output, and a public
                  regulatory citation. Accepted challenges become fixtures first, then code changes.
                </p>
              </div>
              <Button asChild>
                <a
                  href="https://github.com/tirath5u/project-sor/issues/new?template=scenario-challenge.yml"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open challenge
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function CodePanel({ title, code }: { title: string; code: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-background p-4 shadow-sm">
      <div className="mb-3 text-sm font-semibold">{title}</div>
      <pre className="max-h-[360px] overflow-auto rounded-md bg-foreground p-4 text-xs leading-6 text-background">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function InfoSection({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-border bg-background p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <h2 className="text-lg font-semibold tracking-normal">{title}</h2>
      </div>
      <div className="space-y-3 text-sm leading-6 text-muted-foreground">{children}</div>
    </section>
  );
}
