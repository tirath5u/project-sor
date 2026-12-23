# Project SOR: Schedule of Reductions Calculator

An open-source, parity-tested implementation of the OBBBA Less-Than-Full-Time Reduction (Schedule of Reductions) for federal Direct Subsidized and Unsubsidized loans, with a free public HTTP API.

Built and maintained by **Tirath Chhatriwala**, Product Manager with over 14 years of experience in EdTech, Higher Education and FSA Regulatory Compliance.

[![CI](https://github.com/tirath5u/project-sor/actions/workflows/ci.yml/badge.svg)](https://github.com/tirath5u/project-sor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Live API](https://img.shields.io/badge/API-sor.myproduct.life-7100EB.svg)](https://sor.myproduct.life/api/public/v1/health)
[![API Docs](https://img.shields.io/badge/Docs-api--docs-4B2E83.svg)](https://sor.myproduct.life/api-docs)

> **Try it now:** [sor.myproduct.life/calculator](https://sor.myproduct.life/calculator)
>
> **API docs:** [sor.myproduct.life/api-docs](https://sor.myproduct.life/api-docs)
>
> **Source:** <https://github.com/tirath5u/project-sor>
>
> **Remote MCP:** `https://sor.myproduct.life/mcp` for MCP clients that support remote custom servers.
>
> **Student estimate:** [sor.myproduct.life/student](https://sor.myproduct.life/student) provides a narrow standard Fall and Spring estimate with clear school-review boundaries.
>
> **Additional tools:** [Compare scenarios](https://sor.myproduct.life/compare) and [Advanced student estimate](https://sor.myproduct.life/student/advanced) run independent scenarios through the same shared engine. Do not submit student identifiers.
>
> **Migration review:** [V55 versus V56](https://sor.myproduct.life/migration) is limited to approved historical fixtures and does not execute arbitrary historical inputs.

---

## The problem

The 2025 federal budget law (OBBBA) reduces Direct Loan limits for students enrolled less than full time, starting with the 2026-27 award year. Financial aid offices had to apply a new Schedule of Reductions to every part-time borrower, term by term, as the new rules took effect. Doing it by hand in spreadsheets invites errors that turn into over- or under-awarded loans, and students had no way to estimate what they would get.

## The solution

One tested calculation engine that follows the Department of Education's five-step process, exposed through a staff calculator, student estimates, a public API, and an MCP server so AI agents can query the engine instead of guessing.

## Tradeoffs and decisions

- **Deterministic engine, not AI inference.** Loan limits must be exact and auditable. AI agents get the engine as a tool through MCP; they never compute the numbers themselves.
- **One engine, many views.** Staff, student, API and agent views all call the same code, so the numbers cannot drift apart between surfaces.
- **Cite or don't claim.** Every published scenario carries its regulatory source, and unsettled guidance is labeled rather than assumed.
- **Minimal input.** Calculation requests should omit names, student IDs, and other personal identifiers. Hosting and request-log retention must be described in the published privacy policy before making broader data-retention claims.
- **Versioned, with parity checks.** Engine changes ship with release notes and a version comparison against approved fixtures, so a school can see exactly what changed.

## What I learned

- An AI assistant asked about loan proration will confidently produce a wrong number. Giving it the engine as a tool was a better fix than a better prompt.
- Schools trust a number they can check. Publishing every scenario with its source, plus a way to challenge it, mattered as much as the math.

---

## Try it in 30 seconds

```bash
# Service liveness + version metadata
curl https://sor.myproduct.life/api/public/v1/health

# Published scenario catalog with regulatory citations
curl https://sor.myproduct.life/api/public/v1/scenarios | jq '.scenarios | length'

# Run the first published scenario through the engine
curl -X POST https://sor.myproduct.life/api/public/v1/calculate \
  -H 'Content-Type: application/json' \
  -d "$(curl -s https://sor.myproduct.life/api/public/v1/scenarios | jq '.scenarios[0].input')"
```

The dollars you get from the API match the dollars you get from the web UI match the dollars in the published fixture catalog. One engine, multiple views, zero calculation drift.

---

## Screenshot

![Project SOR: Schedule of Reductions Calculator](docs/screenshot.png)

---

## What this is

A reference implementation of the Schedule of Reductions math for award years 2025-26 and 2026-27, defined by 34 CFR 685.203 and amended by the OBBBA. Project SOR is a source-backed Schedule of Reductions calculation engine available through Excel, the web, a REST API, and a remote MCP server. The same tested engine supports detailed staff workflows, student-friendly estimates, and AI-assisted scenario intake.

## What this is not

Not an official U.S. Department of Education publication. Not an Anthology or Ellucian product. Not legal or compliance advice. No real student data is or will ever be in this repo. All scenarios use synthetic personas or federally-published examples.

This calculator is an SOR engine. It does not determine NSLDS remaining aggregate eligibility, lifetime maximum eligibility, Parent PLUS remaining eligibility, consolidation allocation, or final Grad PLUS eligibility. Those ceilings must be resolved before relying on the SOR output.

Always validate against the current COD Technical Reference Volume 2 and the most recent ED Electronic Announcement before making a disbursement decision.

---

## What it does

- **Reduced annual Sub/Unsub baselines** computed from grade level, dependency status, Parent PLUS denial, and optional override caps.
- **Graduate and professional Sub/Unsub annual caps** including the 2026-27 professional annual Unsub cap for non-grandfathered borrowers.
- **Grad PLUS preview only for legacy or interim-exception scenarios.** The engine does not model NSLDS aggregate or lifetime remaining eligibility.
- **Per-term disbursement amounts** with proper rounding-to-dollar correction so the term sum equals the reduced annual amount (no orphan pennies).
- **History-anchored disbursement view:** committed Paid Sub / Paid Unsub per term anchor independently and the engine redistributes the remaining pool only across future eligible terms.
- **V56 child/module allocation:** an optional child ledger allocates each already-calculated parent-term gross payout by child credits or equally across active credited child terms. Zero-credit children receive $0, paid child gross remains locked, and child allocation never runs a second SOR calculation.
- **Gross and net display:** eligibility remains gross. Net display uses configurable FY27 Direct Loan fee percentages, defaulting to 1.057% for Subsidized/Unsubsidized and 4.228% for Grad PLUS, with fee truncation to cents.
- **Case-file PDF export** of inputs, calculated baselines, per-term disbursements, and the 6-step walkthrough.
- **14 published fixtures** with source references and a source-status label. Some are directional regression cases rather than Department-certified dollar examples.

---

## Public API

| Endpoint                      | Method | Purpose                                                            |
| ----------------------------- | ------ | ------------------------------------------------------------------ |
| `/api/public/v1/health`       | GET    | Liveness, engine version, policy year                              |
| `/api/public/v1/scenarios`    | GET    | Fixture catalog with regulatory citations and source-status labels |
| `/api/public/v1/calculate`    | POST   | Run the engine on supplied inputs                                  |
| `/api/public/v1/openapi.json` | GET    | OpenAPI 3.1 specification                                          |
| `/api/public/v2/health`       | GET    | Current health, engine, MCP, release, and source metadata          |
| `/api/public/v2/calculate`    | POST   | Current calculation contract with stages and release metadata      |
| `/api/public/v2/student-estimate` | POST | Standard Fall and Spring student estimate                     |
| `/api/public/v2/student-quick` | POST | Standard-semester student estimate with visible assumptions and follow-up questions |
| `/api/public/v2/compare` | POST | Compare two complete V2 scenarios without storing payloads |
| `/api/public/v2/student-advanced` | POST | Institution-specific advanced student projection |
| `/api/public/v2/migration-compare` | POST | Approved V55 versus V56 migration comparison |
| `/api/public/v2/openapi.json` | GET    | V2 OpenAPI 3.1 specification                                      |
| `/api-docs`                   | GET    | Human-readable API guide with examples and challenge workflow      |
| `/mcp-guide`                  | GET    | Human-readable remote MCP setup and boundaries                    |
| `/releases`                   | GET    | Version history                                                    |

### V56 child-term input

The optional `childTerms` object is an allocation layer under the parent SOR result:

```json
{
  "childTerms": {
    "count": 2,
    "allocationMethod": "equalAcrossActiveChildTerms",
    "parents": {
      "term1": [
        { "credits": 3, "paidGross": { "sub": 0 } },
        { "credits": 6 }
      ]
    }
  }
}
```

Supported methods are `byChildCredits` and `equalAcrossActiveChildTerms`. The parent term is calculated first. Child terms do not create separate SOR terms, change the academic-year SOR percentage, or level funds across different parent terms. The response includes `data.childAllocations` when `childTerms.count` is greater than zero.

The remote MCP exposes `list_scenarios`, `calculate_sor`, `compare_sor`, `advanced_student_estimate`, and `check_loan_limit_exception`. The historical V55/V56 migration comparison remains a website and REST feature, not a public MCP tool. Streamable HTTP clients should send `Accept: application/json, text/event-stream`. Consumers should check `engineVersion`, `releaseId`, and `deploymentMarker` before relying on a result. Missing payment-period, paid-credit, calendar, or Parent PLUS aggregate facts return `status: "needs_input"` with specific follow-up questions. The Parent PLUS aggregate value is supplied by the caller and is not derived from NSLDS; remaining aggregate eligibility still requires institutional verification.

V2 also accepts structured review context for Parent PLUS basis and aggregate usage, traditional proration status, AY denominator overrides, optional pre-SOR caps, borrower-requested Sub/Unsub amounts, remaining annual or aggregate limits, and COA scope. These fields preserve blank, null, zero, and positive-value meaning. The response returns a `contract` block with `calculationStatus`, `authoritative`, `policyDecision`, `eligibilityStages`, stable warning objects, modeled inputs, and explicit `externalChecks`. A field that the current shared engine cannot apply is disclosed there and is never silently treated as zero.

### Student estimate boundaries

The student route is intentionally narrower than the staff calculator. It covers a standard two-term Fall and Spring estimate using the same engine, but does not model modules, child terms, summer or winter terms, single-term scope, paid history, R2T4, COD, NSLDS, aggregate limits, or final school packaging. It is an estimate, not an award, approval, or guarantee. The school determines the applicable full-time definition and final eligibility.

The separate `student-quick` route and `quick_student_estimate` MCP tool use the same engine for 2026-27 standard-semester planning, including an optional summer and a known single-term loan. Keep the assumptions next to the estimate. The tool asks for graduate full-time credits first and provides labeled examples at 6, 9, and 12 only after the student says they do not know. Unresolved calendar, paid-history, remaining-period proration, transfer, and exception or aggregate questions need school review. For Ask SOR integrations, use this tool first for a student estimate, then use `calculate_sor` once school-specific inputs are available.

**Rate limit:** 30 requests per minute and 5,000 per day per IP, best-effort per edge isolate. No keys, no signup. Header `X-RateLimit-Policy: best-effort-per-isolate` documents the constraint honestly.

**Response envelope:** every successful response carries the metadata needed to
reproduce a calculation against a specific snapshot of the rules. Top-level
keys: `data` and `meta`. The `meta` object includes:

- `engineVersion` - semantic version of the calculation engine (e.g. `1.4.1`)
- `policyYear` - award year the engine was evaluated against (e.g. `2026-27`)
- `policySnapshotDate` - ISO date of the policy snapshot used
- `policyStatus` - `confirmed` or `supported`
- `deploymentMarker` - public deployment identifier; equals `releaseId`
- `sourceCommit` - full build-checkout Git SHA when available, otherwise `null`
- `sourceCommitStatus` - `build_git_checkout`, `build_environment`, `uncommitted_source`, or `not_available_in_lovable_build`
- `sourceFingerprint` - build-time SHA-256 digest of the normalized application source; compare it with `node scripts/source-fingerprint.mjs` on the reviewed checkout
- `sourceSet` - identifiers in the public source register (e.g. `["psr-001", "psr-009", "psr-011"]`)
- `citations` - regulatory citations applicable to the result (may be empty)
- `computedAt` - ISO timestamp the response was produced
- `requestId` - correlation ID; also returned in the `X-Request-Id` response header

> **Deployment marker note.** Cite `deploymentMarker` / `releaseId` when
> referencing a deployed build. The build reads its own Git checkout SHA, then
> trusted CI commit variables. It does not use a manually pinned secret, fetch
> GitHub per request, or trust client headers. If Lovable exposes neither a Git
> checkout nor trusted commit metadata, or the source checkout is modified,
> `sourceCommit` remains `null`. The
> `sourceFingerprint` is independently generated during the build and can be
> checked against a reviewed checkout without a build secret. A SHA alone does
> not prove deployment parity; verify the fingerprint as well.

**Error contract:** uniform `{ error: { code, message, details? } }` envelope. Status codes are RFC-correct: 400 for malformed JSON, 415 for wrong content type, 422 for valid JSON that fails schema, 429 for rate limit, 405 for wrong method, 413 for oversized body.

---

## Operations

- **[Load test report](docs/load-test.md)** - measured throughput and tail latency against the live production deployment. Headline: ~16,700 requests across the three public endpoints, zero 5xx, p99 under 175 ms.
- **[Incident runbook](docs/runbook.md)** - health check, triage matrix, fixture-replay smoke test, and rollback procedure.
- **[Contract testing](docs/contract-testing.md)** - OpenAPI example replay, exported Postman collection, Newman nightly checks, and mismatch triage rules.
- **[Security policy](SECURITY.md)** - how to report a vulnerability privately.

---

## Verify the math

```bash
git clone https://github.com/tirath5u/project-sor
cd project-sor
bun install
bun test
```

The test suite covers the shared engine, parity fixtures, schema validation, numeric coercion edges, child/module allocation, single-term Grad PLUS sizing, traditional-proration suppression, and comparison safety. CI runs it on every push and pull request.

Suite-by-suite results, including what they do and do not prove, are in [docs/evaluation-results.md](docs/evaluation-results.md).

A second verification path is executable contract testing: CI pulls the documented request example from `/api/public/v1/openapi.json`, posts it to `/api/public/v1/calculate`, and checks the documented stable fields. The exported Postman collection in `postman/` runs nightly through Newman against the live API.

---

## Who this is for

| Audience                               | What you get                                                                                                                                         |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Financial aid administrators (FAA)** | Plain-English walkthrough of how OBBBA's LT-FT reduction lands on a real student, term by term.                                                      |
| **SIS / FA developers**                | A reference engine and parity tests for the SOR formula, rounding rules, and disbursement anchoring you can compare your own implementation against. |
| **QA engineers**                       | The fixture catalog as one-click presets, plus a parity test suite covering edge cases (mid-cycle drops, partial entry, override caps).              |
| **Product managers**                   | A worked example of converting regulatory ambiguity into shippable acceptance criteria, with sources cited inline.                                   |

---

## How to use the web UI

1. Pick a scenario from the left rail or start blank. Fixtures are grouped by case type.
2. Adjust inputs: grade level, dependency, annual need, term count, full-time vs. enrolled credits per term, optional summer or winter terms.
3. Read the calculation walkthrough on the right. Check the input and source context for each result.
4. Switch to Disbursement view to enter Paid Sub / Paid Unsub per term and watch the engine re-anchor the remaining pool.
5. Export the PDF for audit, sprint review, or a vendor conversation.

---

## The 5-step SOR formula (compressed)

1. **Statutory annual limits** for Sub and Unsub from the grade-level lookup, with optional override.
2. **Annual financial need** is split into Sub-eligible and Unsub-eligible buckets.
3. **Award-year enrollment intensity** is computed from per-term enrolled vs. full-time credits, weighted by term length.
4. **Reduced annual amounts** equal the lesser of the statutory cap or the need bucket, multiplied by the enrollment-intensity percentage.
5. **Per-term disbursements** spread the reduced annual across active terms. Whole-dollar residual placement depends on the calculation path and paid history; the term sum is reconciled to the annual amount.

---

## Hard rules teams miss

- **Sub and Unsub anchor independently.** Entering `Paid Sub = 666` for a term must NOT zero out that term's `Paid Unsub`. Each loan type has its own history.
- **Blank is not zero.** A `Paid Unsub` field that has not been entered is _pending_, not _committed zero_. The engine only redistributes Unsub forward after the user explicitly enters or confirms 0.
- **Enrollment intensity is award-year-level**, not term-level. A student going 12/6/12 is not "full-time, half-time, full-time." They are at one weighted AY percentage.
- **Combined limit is the ceiling.** Unsub baseline equals `max(0, combinedLimit - subBaseline)`. Override mode does not let you exceed the lookup combined limit unless you intentionally override that cap too.
- **Round to dollar at the term level**, not the annual level. Per-term values are integer dollars. When no current SOR reduction applies, the equal model places the residual in the first eligible term; other paths may place it in the last eligible term.
- **Mid-cycle disbursement requires history.** Once any term is marked Disbursed, the engine treats that term's Paid amounts as locked and only adjusts future terms.
- **Grad/Prof has no Sub.** Sub baseline is forced to 0 for graduate and professional grade levels regardless of override.
- **Aggregate and lifetime checks come first.** For graduate, professional, Grad PLUS, Parent PLUS, or lifetime-limit-sensitive scenarios, apply NSLDS remaining limits before using this SOR engine. If Unsub plus requested Grad PLUS exceeds the lifetime ceiling, source guidance says reduce Grad PLUS first, then Unsub.

---

## Sources and confidence

Every fixture and rule traces back to a source labeled with one of five statuses:

| Label                       | Meaning                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------ |
| `confirmed`                 | Published in a Dear Colleague Letter, Electronic Announcement, the COD Tech Ref, or final ED Q&A |
| `operational-clarification` | Explained by ED in a public webinar or conference session                                         |
| `inferred`                  | Derived from regulation text or analogy to an existing rule, not yet published                   |
| `pending-federal-guidance`  | Known open question; current behavior is the safest default until ED confirms                    |
| `school-policy-dependent`   | Permitted variability where institutional policy controls the answer                             |

Full register: [`docs/public-source-register.md`](docs/public-source-register.md). Methodology: [`docs/methodology.md`](docs/methodology.md). Rounding policy: [`docs/rounding-policy.md`](docs/rounding-policy.md).

---

## How to challenge a calculation

If you find a scenario the engine handles incorrectly, open a [Scenario Challenge issue](https://github.com/tirath5u/project-sor/issues/new?template=scenario-challenge.yml) with:

- The exact input
- The expected output (with reasoning)
- The observed output
- A regulatory citation supporting the expected behavior

Accepted challenges become fixtures first, code changes second. Issues are triaged weekly.

---

## MCP and agent use

The project exposes a read-only remote MCP server at `/mcp` when the deployment has MCP routes enabled. Public tools are `list_scenarios`, `calculate_sor`, `compare_sor`, `advanced_student_estimate`, and `check_loan_limit_exception`. The public [Schedule of Reductions (SOR) ChatGPT plugin](https://chatgpt.com/plugins/plugin_asdk_app_6ac5658b32908191b846907bb1ef577d) can be installed from its listing when available to your account. Open the listing, select **Install plugin**, then ask for a supported Direct Loan SOR estimate. Claude and other MCP clients have their own connection and approval requirements.

MCP responses include engine and policy metadata so an agent can report which calculator snapshot produced the result. Agents should not present results as Department-approved and should distinguish gross eligibility from net posting amounts and from external COD, NSLDS, aggregate, lifetime, proration, and packaging checks.

## How it was built

Regulatory ingest into a domain wiki, source-item coverage inventories, LLM-assisted formula derivation into an Excel master sheet, adversarial cross-LLM review on the spec, Lovable-built calculator UI, a child/module allocation layer, and TypeScript HTTP and MCP wrappers around the same engine. The full workflow including the AI-orchestration role is documented in [`docs/process.md`](docs/process.md).

---

## Local development

Requires [Bun](https://bun.sh) (or use npm / pnpm equivalents).

```bash
bun install
bun dev          # start the dev server
bun test         # run the SOR engine and parity test suite
bun run build    # production build
```

**Tech stack:** TanStack Start v1 (React 19, file-based routing, SSR), Vite 7, Tailwind CSS v4, shadcn/ui, Zod, jsPDF for case-file export.

The calculation engine lives in `src/lib/sor.ts` with parity tests in `src/lib/sor.parity.test.ts`. Fixtures are in `src/lib/sor.fixtures.ts`. Public API routes are under `src/routes/api/public/v1/` and `src/routes/api/public/v2/`. Staff UI is in `src/routes/index.tsx`; student UI is in `src/routes/student.tsx`; MCP tools are in `src/lib/mcp/`.

---

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). Pull requests welcome for fixture additions, regulatory-citation updates, and bug fixes. Engine math changes follow the fixture-first rule: open a Scenario Challenge issue, get the new fixture accepted, then submit the code change.

---

## License

MIT. See [`LICENSE`](LICENSE).

This project is an independent, open implementation of the U.S. Department of Education Direct Loan Schedule of Reductions (SOR) calculation. It is not affiliated with, endorsed by, or approved by the U.S. Department of Education or Federal Student Aid. Regulatory citations are provided for reference only; consult 34 CFR and current Federal Student Aid guidance for authoritative rules. See [`NOTICE`](NOTICE).

---

## Author

**Tirath Chhatriwala**, Product Manager, in EdTech and Higher Education with over 14 years of experience.

- Hub: [myproduct.life](https://myproduct.life)
- This tool: [sor.myproduct.life/calculator](https://sor.myproduct.life/calculator)
- LinkedIn: [Tirath Chhatriwala](https://www.linkedin.com/in/tirath-c-7228b814/)
- More projects: <https://github.com/tirath5u>

Project SOR is the first tool in the **myproduct.life** umbrella, a small and growing collection of practitioner-built tools, strategy notes, and product-thinking writing.
