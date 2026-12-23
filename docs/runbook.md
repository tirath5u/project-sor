# Incident Runbook

_Last updated: 2026-10-03._

This runbook covers the **most likely** failure modes for `sor.myproduct.life`
and its public API. The system is intentionally simple - a stateless
TanStack Start app deployed on Cloudflare Workers, with no database, no
queue, and no third-party calls from `/calculate`. That eliminates most
normal failure modes by design. What remains is documented below.

## 1. Health check

Single source of truth for liveness:

```bash
curl -fsS https://sor.myproduct.life/api/public/v1/health
```

A healthy response returns `200` with:

```json
{
  "status": "ok",
  "engineVersion": "1.4.1",
  "policyYear": "2026-27",
  "policySnapshotDate": "...",
  "releaseId": "sor-v57-1.4.1-mcp-0.8.2-2026-10-05",
  "deploymentMarker": "sor-v57-1.4.1-mcp-0.8.2-2026-10-05",
  "sourceCommit": null,
  "sourceCommitStatus": "not_available_in_lovable_build",
  "sourceFingerprint": "<build-time SHA-256 digest>",
  "supportedAwardYears": { "2025-26": "supported", "2026-27": "supported" }
}
```

If `engineVersion`, `policyYear`, or `sourceFingerprint` is missing, or the response is not `200`,
the deployment is broken - go to **Section 2**.

Before declaring a release live, run `bun scripts/verify-v57-deployment.ts https://sor.myproduct.life`
from the exact reviewed checkout. It checks both health endpoints, critical V57 REST
calculations, and the remote MCP tool contract against that checkout's source fingerprint.

## 2. Triage matrix

| Symptom                                                   | First check                                            | Likely cause                                 | Action                                                                      |
| --------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------- | --------------------------------------------------------------------------- |
| `/health` returns 5xx or times out                        | [Cloudflare status](https://www.cloudflarestatus.com/) | Edge or Workers outage                       | Wait; nothing to fix on our side.                                           |
| `/health` 200 but `deploymentMarker` looks stale          | `RELEASE_ID` in `src/lib/sor.version.ts` vs. live value | Deploy not propagated                        | Re-publish, or re-run the latest CI workflow on `main`.                     |
| `/calculate` returns 5xx for valid fixture inputs         | Run a fixture replay (Section 3)                       | Engine regression                            | Roll back to the previous commit on `main` and open a bug.                  |
| `/calculate` returns 422 for inputs that worked yesterday | Diff `src/lib/sor.schema.ts` against last green commit | Schema tightened without a migration note    | Revert the schema change or relax the new constraint.                       |
| Many `429 rate_limited` responses from a single IP        | Expected                                               | In-process token bucket (30 req/min)         | This is by design. Tell the caller to back off or run their own copy.       |
| UI loads but shows blank results panel                    | Browser console for runtime errors                     | Front-end regression                         | Roll back the most recent UI commit.                                        |
| `/api/public/v1/scenarios` returns `count: 0`             | `src/lib/sor.fixtures.ts` exports                      | Fixture file was emptied or build skipped it | Restore from `main`; never edit fixtures in a hotfix.                       |

## 3. Fixture replay (golden-path smoke test)

If anything looks off, this is the fastest end-to-end check. It exercises the
full request path: routing → schema → engine → response envelope.

```bash
curl -fsS https://sor.myproduct.life/api/public/v1/scenarios \
  | jq '.scenarios[0].input' \
  | curl -fsS -X POST https://sor.myproduct.life/api/public/v1/calculate \
      -H 'Content-Type: application/json' --data @- \
  | jq '{engineVersion: .meta.engineVersion, totalFinalSub: .data.totalFinalSub, totalFinalUnsub: .data.totalFinalUnsub}'
```

Expected for `fixture-v19-001`:

```json
{ "engineVersion": "1.4.1", "totalFinalSub": 2205, "totalFinalUnsub": 1260 }
```

Any drift in those two dollar figures is a P0 - the engine is the product.

## 4. Rollback

There is no database to migrate, no queue to drain, and no user state to
preserve. Rollback is just **redeploy a previous commit**:

1. On GitHub, find the last commit on `main` whose CI run was green.
2. Either push an empty commit on top of it, or revert the offending commit
   with `git revert <sha>` and push.
3. Wait for CI + the Lovable deploy hook to publish.
4. Re-run **Section 3** to confirm.

Never hotfix in production by editing files in the Lovable editor without
a corresponding commit on GitHub - the next CI run will overwrite it.

## 5. Known limitations (not incidents)

These are documented gaps, not bugs. Do **not** page anyone for them.

- **Rate limiting is per-isolate.** The 30 req/min cap lives in the
  Cloudflare Worker isolate's memory. A burst hitting two isolates can pass
  briefly. Documented in the API section of `README.md` and via the
  `X-RateLimit-Policy: best-effort-per-isolate` response header.
- **No alerting.** There is no Sentry, no PagerDuty, no email-on-error. The
  earliest signal of a problem is a user message or a failing CI smoke run.
  Acceptable for a free public reference API; revisit before commercial use.
- **`sourceCommit` may be `null` in Lovable builds.** The build attempts to read
  its checkout SHA or trusted CI metadata. Use `releaseId` plus
  `sourceFingerprint` to identify the reviewed source build, even when a SHA
  is present. Bump `RELEASE_ID` with each release and compare the fingerprint
  with the reviewed checkout before claiming parity.
- **Worker log retention is not confirmed.** The log viewer's available range
  is not a deletion commitment. Capture incident reproductions promptly.

## 6. Reporting a security issue

Ask Ed is optional. With no server-side `ANTHROPIC_API_KEY`, `/ask` serves
the student-estimate and ChatGPT links without contacting Anthropic. Store the
key only in server secrets and set a provider spending limit before enabling
it. The in-memory visitor quota is scoped to a worker instance; it is not a
global billing control. To test the enabled deployment, run
`bun scripts/ask-eval.ts https://sor.myproduct.life` from this repository.
This makes paid model requests. Do not claim the AI feature is verified until
the live eval and a manual clarity review pass.

See [`SECURITY.md`](../SECURITY.md). Do not open a public GitHub issue for
suspected vulnerabilities.

## 7. Escalation contact

Maintainer: **Tirath Chhatriwala** - see the contact line in
[`README.md`](../README.md). This is a personal open-source project; there
is no on-call rotation. Best-effort response, no SLA.

### Ask Ed questions and feedback

Real questions, ratings, and comments are saved in `ask_questions` for one year.
The database update is `supabase/migrations/20261223200000_ask_feedback.sql`. Until it
runs, questions are still saved, but ratings are not. `/api/ask-export` returns the
rows only to a caller with the `ASK_EXPORT_KEY` secret (24 characters or more). With no
secret set, it answers "Not found". Requests with the `x-ask-test: 1` header are not saved.
