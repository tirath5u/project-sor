# Public Source Register

Every fixture in `src/lib/sor.fixtures.ts` carries a `sourceRefs: string[]`
pointing to entries in this register. **Fixtures may only cite IDs listed
here** - no internal documents, spreadsheet paths, or private URLs.

| ID        | Citation                                                                  | Status                   |
| --------- | ------------------------------------------------------------------------- | ------------------------ |
| `psr-001` | **34 CFR 685.203** - Annual loan-limit schedule (Direct Loan).            | stable                   |
| `psr-002` | **34 CFR 685.203(a)(2)** - Dependent undergraduate base limits.           | stable                   |
| `psr-003` | **34 CFR 685.203(c)** - Independent undergraduate / additional unsub.     | stable                   |
| `psr-004` | **2025-26 COD Technical Reference** - disbursement & proration framework. | stable                   |
| `psr-005` | **2026-27 COD Technical Reference** - preliminary OBBBA guidance.         | pending-federal-guidance |
| `psr-006` | **34 CFR 685.203(d)** - Graduate / professional limits.                   | stable                   |
| `psr-007` | **OBBBA** - One Big Beautiful Bill Act, loan-limit provisions.            | pending-federal-guidance |
| `psr-008` | **ED Proportional Distribution Workbook** - Department rounding examples for enrolled-credit-weighted term shares (25/36, 14/14/6, 3/15, prior-term drop). Labels and formulas conflict; evidence is caveated. | pending-federal-guidance |
| `psr-009` | **FSA OBBBA SOR and Loan Limits webinar, June 10, 2026** - Modules inside standard terms remain under the parent term or academic-year framework; child/module distribution remains institution-policy dependent when it does not create a second SOR calculation. | operational-clarification |
| `psr-010` | **FSA FY27 sequester-required changes, GENERAL-26-28** - Direct Subsidized/Unsubsidized fee 1.057% and Direct PLUS fee 4.228%, with fee calculations truncated to cents. | stable |
| `psr-011` | **FSA Frequently Asked Questions, Reducing Annual Loan Limits for Less-than-Full-Time Enrollment, as of July 2026** - Questions 6, 9, 17, and 19 cover calendar applicability, pre-SOR limits, subsequent disbursements, and one-term loans. [Official PDF](https://fsapartners.ed.gov/sites/default/files/2026-08/FAQReducingAnnualLoanLimitsLessthanFullTimeEnrollment.pdf). | operational-clarification |
| `psr-012` | [2026-27 FSA Handbook, Vol. 8 Ch. 4](https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol8/ch4-annual-aggregate-and-lifetime-loan-limits), Dec. 10, 2026. Calendar applicability and proportional distribution. Grad PLUS examples differ from FAQ 19-20. | published, Grad PLUS basis under review |

## How to add a new entry

1. Add a new row above with a stable `psr-NNN` ID.
2. Cite the **public, durable** source - federal regulation, FSA technical
   reference, or published bill text. No SharePoint links, no client docs,
   no internal wikis.
3. Mark `status` as one of:
   - `stable` - final regulation or finalized guidance.
   - `pending-federal-guidance` - preliminary; subject to ED rulemaking.
   - `superseded` - replaced by a newer entry; keep for historical fixtures.
4. Reference the new ID from any fixture's `sourceRefs` array.

## Status semantics on the API

The `/api/public/v1/calculate` endpoint surfaces the resolved policy status
via `meta.policyStatus`:

- `confirmed` - all relevant register entries are `stable`.
- `supported-preliminary` - at least one entry is
  `pending-federal-guidance`. The result is the engine's best current
  interpretation, not authoritative.

This lets API consumers gate UI ("Preliminary - pending federal guidance")
without having to track regulatory status themselves.
