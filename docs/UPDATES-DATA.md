# Aid Rule Watch data contract

All Aid Rule Watch content lives in one file: `src/data/updates.json`. Both the public page `/updates` and the RSS feed `/updates.xml` read from it. Types are in `src/lib/updates/types.ts`; loading, sorting and validation are in `src/lib/updates/updates.ts`.

## Top-level fields

| Field | Type | Notes |
| --- | --- | --- |
| `$schemaNote` | string | Reminder for editors. Ignored by code. |
| `lastChecked` | `YYYY-MM-DD` | Date the sources were last checked. Example: `"2026-12-09"`. |
| `entries` | array | Newest first by convention. Code also sorts by `date`, newest first, ties keep file order. |

## Entry fields

| Field | Required | Allowed values / rules | Example |
| --- | --- | --- | --- |
| `id` | yes | Unique, URL-safe slug. Used as the `/updates#<id>` anchor and RSS guid. | `"cod-schema-5-0e"` |
| `date` | yes | `YYYY-MM-DD`, a real calendar date. Date of the official document. | `"2026-12-02"` |
| `dateNote` | no | Explains an approximate or indirect date. | `"The document does not state a day..."` |
| `sourceType` | yes | `Electronic Announcement`, `Dear Colleague Letter`, `COD technical update`, `Federal Register / eCFR`, `IRS 1098-T / IRIS` | `"Dear Colleague Letter"` |
| `title` | yes | Plain title of the document. | `"GEN-26-06: ..."` |
| `url` | yes | Official document link. Must start with `https://`. | `"https://fsapartners.ed.gov/..."` |
| `sourceLabel` | yes | Human-readable citation. | `"FSA Partner Connect: GEN-26-06 (October 26, 2026)"` |
| `whatChanged` | yes | At most 3 sentences (validator allows 4 to avoid false positives). | |
| `whatItMeans` | yes | What it means for schools. | |
| `whoItAffects` | yes | One or more of `Aid office`, `Bursar`, `COD processors`. | `["Bursar"]` |
| `affectsCalculator` | yes | `yes`, `no`, `under review` | `"no"` |
| `calculatorNote` | no | One line on why the calculator is or is not affected. | |
| `tags` | yes | One or more of `COD`, `FAFSA/ISIR`, `Loans`, `Pell`, `1098-T`, `Eligibility` (this is also the filter display order). | `["COD", "Loans"]` |
| `unclear` | yes | Array, may be empty. Anything ED or the IRS has not stated. | `["Valid values ...: not yet stated by ED."]` |
| `relatedLinks` | yes | Array of `{ "label", "url" }`, may be empty. Each `url` must start with `https://`. | |

## Validation rules

- Unique ids.
- `date` and `lastChecked` match `YYYY-MM-DD` and are real calendar dates.
- `url` and every `relatedLinks[].url` start with `https://`.
- `whatChanged` is at most 3 sentences (up to 4 tolerated).
- At least one known tag and at least one known audience.
- No em dash or en dash characters in any string. Use commas, colons, or a plain hyphen in ranges such as 2027-28.

In development and tests, an invalid file throws at load so the problem is caught early. In production, invalid or duplicate entries are skipped and logged, and the page still renders.

## How to add an entry

1. Edit only `src/data/updates.json`: add a new object at the top of `entries[]` and update `lastChecked`.
2. Every fact must come from the linked official document. Put anything ED or the IRS has not stated in `unclear`.
3. Never copy NASFAA members-only content. Link to it only.
4. Run the tests (`bunx vitest run src/lib/updates`). They fail if the file breaks any rule above.
