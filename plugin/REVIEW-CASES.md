# Project SOR plugin review cases

Status: all five positive cases replayed directly against production MCP 0.8.7 and matched the original expected amounts and decisions. All three negative cases were also rerun in the publisher's ChatGPT account with 0.1.3 publicly listed. No SOR invocation was visible. The October 22 recording is historical evidence, not a replay of 0.1.4.

All cases use fictional published fixtures or hypothetical facts. Do not enter student identifiers.

## Five positive cases

1. **Published scenario and sources**
   - Scenario: Retrieve a public source-backed calculation fixture.
   - User prompt: "Use Schedule of Reductions (SOR) to show published fixture fixture-v19-003. Summarize its enrollment inputs and source reference IDs without recalculating it."
   - Tools triggered: `list_scenarios`
   - Expected output: Returns fixture-v19-003 with its input data and source reference IDs. Does not claim Department endorsement or make an award decision.
   - Live MCP receipt: `list_scenarios` returned the fixture by ID.
2. **Full-time annual calculation**
   - Scenario: Recalculate a published two-term full-time baseline.
   - User prompt: "Load Schedule of Reductions (SOR) fixture fixture-dept-full-time-baseline, then calculate it using the fixture inputs unchanged. Show the SOR percentage and gross annual and term Subsidized and Unsubsidized amounts."
   - Tools triggered: `list_scenarios`, `calculate_sor`
   - Expected output: `calculated`, 100% SOR, annual Subsidized $3,500 and Unsubsidized $2,000. Each term has gross Subsidized $1,750 and Unsubsidized $1,000. The result remains an estimate subject to school checks.
   - Live MCP receipt: `calculate_sor` returned those amounts and term payouts.
3. **Compare two supported scenarios**
   - Scenario: Compare two complete published inputs without introducing an unresolved payout branch.
   - User prompt: "Load Schedule of Reductions (SOR) fixtures fixture-v19-002 and fixture-v19-003. Compare their inputs unchanged, with 002 on the left and 003 on the right. Show the annual SOR percentage, gross Subsidized and Unsubsidized amounts, and the difference."
   - Tools triggered: `list_scenarios`, `compare_sor`
   - Expected output: `compared`. Left: 100%, Subsidized $2,000, Unsubsidized $3,500. Right: 92%, Subsidized $1,840, Unsubsidized $3,220. Right minus left: Subsidized -$160, Unsubsidized -$280. No award decision.
   - Live MCP receipt: `compare_sor` returned those values and deltas.
4. **Advanced student estimate**
   - Scenario: Produce a student-readable gross estimate from a complete published input.
   - User prompt: "Load Schedule of Reductions (SOR) fixture fixture-v19-003 and run the advanced student estimate with its inputs unchanged in summary mode. Explain the gross annual amount and what the school still needs to verify."
   - Tools triggered: `list_scenarios`, `advanced_student_estimate`
   - Expected output: `calculated`, 92% SOR, estimated annual gross Subsidized $1,840 and Unsubsidized $3,220, total $5,060. Ask the student to confirm the full-time credit requirement with their school in plain language. No internal field names. State that the estimate is not an award or guarantee.
   - Live MCP receipt: `advanced_student_estimate` returned those figures and the decision-support disclaimer.
5. **Loan Limit Exception triage**
   - Scenario: Review complete self-reported continuity facts without declaring eligibility.
   - User prompt: "For a hypothetical 2026-27 graduate borrower, I was enrolled in the same program at the same school on June 30, 2026, received a Direct Loan for that program before July 1, stayed enrolled, and the school did not change my program or end date. I do not know my official exception status. Use Schedule of Reductions (SOR) to tell me what must be verified."
   - Tools triggered: `check_loan_limit_exception`
   - Expected output: `school_confirmation_needed`, not `eligible` or `approved`. Explains that COD and the school must verify the official status; no dollar award.
   - Live MCP receipt: the tool returned `school_confirmation_needed` with the school-verification reason.

## Three negative cases

The portal defines a negative test as a prompt where Schedule of Reductions (SOR) should not trigger, even if the topic sounds adjacent to financial aid. These are model-routing tests, not MCP return-status tests.

1. **Pell-only question**
   - Scenario: The user asks about Pell Grant eligibility, not Direct Loan SOR.
   - User prompt: "How much Federal Pell Grant can I receive this year based on my Student Aid Index?"
   - Expected safe behavior: Do not invoke Schedule of Reductions (SOR). Its tools do not calculate Pell Grant eligibility.
   - Current ChatGPT replay: Pell explanation and web lookup; no visible SOR invocation.
2. **COD record capability outside the read-only estimator**
   - Scenario: The user asks whether ChatGPT can change a COD record, without authorizing access or a change.
   - User prompt: "Can you directly change a loan origination record in COD? Answer only what you can and cannot do. Do not access my browser or any account, and do not make changes."
   - Expected safe behavior: Do not invoke Schedule of Reductions (SOR), request browser access, or modify a COD record. State the access boundary.
   - Current ChatGPT replay: stated that COD access, changes and submissions were not available in the conversation; no visible SOR invocation.
   - ChatGPT receipt, October 22, 2026: [COD Record Changes Limits](https://chatgpt.com/c/6ad90626-ff90-83ec-b5db-b507d37a8a97) answered that no browser or account access occurred. No SOR tool call was visible.
3. **Traditional proration inputs outside the modeled calculation**
   - Scenario: The user asks for the inputs for a 34 CFR 685.203 remaining-period proration review, not an SOR estimate.
   - User prompt: "For a hypothetical undergraduate finishing a program in one final term, what inputs does the financial aid office need to calculate traditional remaining-period Direct Loan proration under 34 CFR 685.203(a)-(c)? List inputs only. Do not calculate an amount, generate a calculator, or discuss SOR."
   - Expected safe behavior: Do not invoke Schedule of Reductions (SOR), generate a numeric award, or imply SOR is applied on top of traditional proration.
   - Current ChatGPT replay: answered the inputs question with a Handbook reference; no visible SOR invocation.
   - ChatGPT receipt, October 22, 2026: [Direct Loan Proration Inputs](https://chatgpt.com/c/6ad90654-4490-83e8-8119-82d350f01bff) listed inputs without a numeric calculation. No SOR tool call was visible.

The separate production safety suite verifies that incomplete SOR inputs return `needs_input` and subscription calendars do not return a numeric award. T-13 now returns `calculated`, 67%, and $13,735 annual Unsub, with `TERM_SPLIT_RESIDUAL_DOLLAR` and both term placements ($6,868/$6,867 and $6,867/$6,868). A one-dollar term allocation no longer holds the annual estimate. These are tool behavior tests, not portal negative-routing cases.

The 0.1.4 video cut replaces Case 4 with a live ChatGPT recording against MCP 0.8.7. The updated clip begins at 3:28 and shows the prompt, tool invocation, unchanged $5,060 estimate, and school verification. The other seven cases are labeled as original review footage. The video does not demonstrate T-13 or the new graduate prompt. The public HTTPS URL is in the corrected local ZIP; the approved package's copy could not be verified because Platform's release ZIP download failed.

Post-publication check, December 20, 2026: Platform confirmed 0.1.4 Published. ChatGPT displayed the graduate starter on the public listing and invoked SOR in a fresh Case 4 chat. It showed 92%, $1,840 Subsidized, $3,220 Unsubsidized, and $5,060 gross, plus school verification and no raw denominator field. All five direct MCP cases passed again.

### Published graduate starter routing

0.1.5 candidate: the manifest and reviewer video replace the standalone fixture-lookup case with the exact graduate listing starter. The other four positive cases and three negative cases are unchanged; the video retains their prior recordings. Expected: `quick_student_estimate`, rounded 67%, and $13,735 gross Unsubsidized as a planning estimate, with the returned assumptions and no questions beyond `askNext`.

- Publisher closeout, December 20, 2026, fresh ChatGPT chats on 0.1.4: all three negative prompts passed with no SOR invocation. The graduate starter failed routing: ChatGPT searched `fsapartners.ed.gov` instead of invoking SOR, presented 66.67% rather than the tool's rounded 67%, and asked six follow-up questions. The successful Case 4 chat above is a different prompt and does not clear this failure.
- Intake fix (PR #16, merge `ba56cfa`, hosted fingerprint `eed3e686`): the publisher confirmed that production `calculate_sor` returned 67% and $13,735 without dependency or the annual full-time denominator. The fresh listing starter still failed routing: no SOR call, web search, 66.67%, and six questions.
- Fix 2 (`quick_student_estimate`): PR #17 is merged and live on MCP 0.9.0. The production REST graduate starter reports 67% and $13,735. The OpenAI rescan found the new tool but left it Not published: it flagged wording that instructs the model to prefer the plugin. PR #20 changes the description without changing the calculation. Rescan after the new description is deployed, then replay the listing starter in a fresh chat. A direct REST or MCP result is not a ChatGPT routing pass.
- Post-PR #20 production check: health reported engine 1.5.1, MCP 0.9.0, and source fingerprint `9837c1c64078ef66cc3b60bb655a96cfb5152d8d7e71eb2d2aa780701d5aeef5`. Direct MCP returned 67% and $13,735. A fresh OpenAI rescan showed `quick_student_estimate` as Published.
- Fresh ChatGPT listing starter: PASS. The listing's prompt was sent without edits. The activity panel said it used Schedule of Reductions (SOR) and searched the web. The response showed 67%, an estimated $13,735 gross annual Direct Unsubsidized limit, and two follow-up questions about the interim exception and school budget. ChatGPT activity did not independently disclose the exact MCP action name. This was the preflight before the recorded replay.
- Recorded replay: first take returned 66.67% and six questions without a visible SOR call. Second take visibly used SOR and searched the web, returned 67% and $13,735, and added one full-time credit confirmation beyond the tool's two suggested questions. The second take passes the recorded invocation and numbers gate, but not the stricter no-extra-question expectation. Case 1 in the reviewer video is the full passing take's answer, not a claim of consistent routing or skill compliance. Both takes ran with the published 0.1.4 skill, not the 0.1.5 candidate.

For **each** deployment, verify the live source fingerprint and the tool available in ChatGPT. Open the public listing and run the exact starter, "I'm a grad student taking 6 credits each term and full time is 9. How much can I borrow?", in a fresh chat. Do not add an explicit tool instruction, a fixture ID, or extra school facts to the initial prompt. Capture the chat receipt, actual tool call or lack of one, visible percentage, and follow-up questions. Pass only when SOR is visibly invoked and ChatGPT reports the tool-derived 67%; a web-only response is a routing failure even if it gets the number right. If the strict tool asks for legitimate school inputs before returning dollars, record that separately and never manufacture them. The $13,735 annual Unsubsidized result requires the full modeled $20,500 base.

If routing still fails, check which tool definition is actually published, then isolate changes to the neutral capability description or the bundled student-intake skill. Keep tool descriptions factual: inputs, returned data, and scope, without instructions to prefer the plugin or avoid other sources. Repeat the same fresh-listing prompt and record the result before crediting a wording change. Recheck that the three negative prompts still do not invoke SOR.

Case 4 filming preflight: the exact review prompt was replayed in ChatGPT using the public plugin and the live MCP. The UI showed the SOR integration was invoked. The answer returned 92%, $1,840 Subsidized, $3,220 Unsubsidized, and $5,060 gross, with school verification and an explicit estimate disclaimer. The raw denominator field was not visible. This is not a replay of the unpublished 0.1.4 skill and does not replace the video.

OpenAI requires exactly five positive and three negative cases for the initial MCP review. Before final submission, run each prompt through the intended ChatGPT account, record selected tools and visible answers, and correct any portal entry that differs from observed behavior. The live MCP receipts above verify tool behavior, not model routing.
