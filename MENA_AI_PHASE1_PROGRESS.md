# MENA AI Phase 1 Implementation Progress

References: `MENA_AI_LLM_RAG_AGENT_SYSTEM_DESIGN_v4.md`, `MENA_AI_BUILD_PLAN.md`, and [current-state register](docs/status/current-state.md)

This tracker records repository findings and implementation progress. The design document is a proposal; its statements are not treated as implementation instructions unless selected here.

## Repository review

The v4 document says the repository was not inspected. This review checked the current API routes, Inbox and Reply Bot approval paths, SQL schema, and rate-limit implementation.

Already present in code:

- Reply Bot records catalog, approved-offer, profile, and owner-context source details with each saved reply.
- Reply Bot checks common unsupported price, stock, delivery, discount, and guarantee claims.
- Inbox supports server-side claim review, approval, manual sent status, and audit events.
- Test conversations carry a source value, and the Inbox can filter them.
- Campaign-linked generated posts and campaign context are present.

These features are present, but their coverage and quality still need evaluation. The current claim checker is heuristic, not a complete claim-to-source proof system.

## Work started

- [x] Build Plan Step 1 static repository audit recorded in `docs/status/current-state.md`. Production migration state and live behavior remain unverified.
- [x] Fail closed when Reply Bot cannot load the user's products or approved offers. It now returns 503 before calling the model, rather than treating a database query error as an empty catalog or offer list.
- [x] Extract a shared, allowlisted business-context formatter used by Reply Bot and Post Generator. It labels profile, catalog, and approved-offer sources and includes unknown stock and offer active dates explicitly.
- [x] Fail closed when Post Generator cannot load the user's business profile.
- [x] Save source table/record IDs, source revision or recorded timestamps, and capture time with Post drafts and Reply Bot records.
- [x] Add owner-scoped source snapshots to saved Post drafts through `posts.source_snapshot`.
- [x] Compare source revisions at Inbox approval and Calendar approval/handoff. Changed, deleted, unapproved, or expired sources stop approval. CSV/XLSX product imports now update both `updated_at` and `last_synced_at`, so imported price and stock edits invalidate older source snapshots.
- [x] Add `ai_runs` records for Post, Reply, and Image generation, linked to saved drafts and usage logs. Records contain model/prompt versions, latency, outcome, validation codes, and safe error codes; they do not store prompts or customer text.
- [x] Start Build Plan Step 4: route Post and Reply through a shared server-only text-provider interface with a bounded timeout, transient retries, and internal error mapping. Provider selection and model defaults are unchanged.
- [x] Add a server-only Cloudflare image-provider interface with a 90-second batch timeout, transient retries, partial-variation handling, and injected mock-fetch tests. The current FLUX.1 schnell model only supports automatic sizing, so ratio-specific dimensions are not claimed.
- [x] Add mock-provider tests for the shared text/image adapters. The provider register, terms, field allowlist, and production model pin still need approval before a real-data pilot.
- [x] Start Build Plan Step 5 for Reply Bot: add `reply-v1` JSON Schema, strict shape/source-ID parsing, duplicate detection, one repair attempt, and mock tests. The route still returns legacy `replies` strings for existing clients and adds structured `replyDrafts`; claim details are not persisted yet.
- [x] Add 15 synthetic duplicate-detection pairs (English, Tunisian Arabic, and French) and a repeatable calibration test. The provisional threshold is now 0.7; a negation guard catches simple opposite-polarity availability statements. This small lexical fixture is not a factual-quality benchmark or a live-model evaluation.
- [x] Expand the synthetic multilingual deterministic claim-value evaluation from 18 to 28 cases across English, French, Arabic, Tunisian Arabic, and Arabizi. It now covers Tunisian stock polarity, Arabic-Indic stock counts and dates, French stock quantities, Arabic `د.ت.` currency formatting, and Arabic stock wording with a quantity. Latest run: 21 verified, 5 mismatches, and 2 manual-review cases; all matched expected outcomes. Run with `npm.cmd run test:claim-checks`. This checks the deterministic verifier, not model claim extraction or native-speaker reply quality.
- [x] Add and expand a ten-case synthetic Groq claim-extraction evaluation. It covers English/French/Arabic prices and stock, multi-fact questions, Tunisian Arabizi, active and expired offers, and unsupported facts. It reads `.env.local`, sends no data to Supabase, and reports per-case claim precision/recall and provider/schema failures.
- [x] Run the live synthetic evaluation. In the latest run, the first seven cases passed (8/8 expected facts); Groq returned one HTTP 400 and two HTTP 429 errors on the remaining three cases, so the full benchmark is still incomplete. The successful Arabizi response was correctly grounded after adding Arabic stock-verb coverage.
- [x] Add `--case <case-id>` selection to rerun only failed cases without spending quota on the cases that already passed.
- [x] Complete all ten synthetic Groq cases across the baseline and targeted reruns. Each case reached a successful run with 100% precision/recall and no unsupported claims; targeted reruns were used after Groq 400/429 failures. This is a small synthetic baseline, not a production release gate or native Darija review.
- [x] Extend the live Groq claim-extraction set to 14 synthetic cases, adding Arabizi out-of-stock, Arabic stock quantity, French quantity, and unknown-stock scenarios. The unknown-stock case initially produced an incorrectly sourced `other` claim; the strict parser now rejects sourced or valued `other` claims, and its targeted rerun passed cleanly. A full 14-case run initially evaluated 6 cases before 8 Groq 429 failures. Across targeted reruns, all 14 cases now have at least one successful model response; after the two deterministic Arabic checker fixes, the checked cases have no factual false positives or false negatives. The Arabic active-offer case needed the JSON-object and final unformatted low-reasoning fallbacks; the latest run returned the sourced 20% discount and exact expiry date. This is a small synthetic baseline, not a production release gate or native-speaker quality review.
- [x] Add Groq format fallbacks after otherwise-unclassified structured-output HTTP 400 responses: retry in JSON-object mode, then once without provider format at low reasoning effort. Local reply schema/source validation remains strict; a targeted Arabic active-offer run now succeeds through this fallback with valid sourced discount and date claims.
- [x] Start Step 9 prompt minimization across Reply Bot, Post Generator, and Visual Studio: redact common emails, phone numbers, addresses, and order references from the final provider-bound prompt; record only redaction categories in `ai_runs.validation_codes`. Business Context Builder tests confirm extra profile/catalog fields and unapproved offers are omitted. Post generation now omits internal source labels/record IDs from model context while Reply Bot retains record IDs needed for sourced claims; update timestamps are excluded from model context. Free-text profile fields and optional Reply Bot owner context have explicit length limits and provider-use disclosures. Expanded the synthetic labeled examples to cover French accents, Arabic labels/digits, Tunisian Arabizi address/phone/order-reference labels, and date/price preservation. Provider adapters also redact text messages and image prompts as a defense-in-depth boundary. This is a small regression set, not a measured real-world recall rate.
- [x] Build and run the 14-case synthetic labeled evaluation for model claim extraction and reply factuality. All cases have successful evaluations across the baseline and targeted reruns; the set is too small to serve as a production release gate.
- [ ] Verify the configured provider/model in the target deployment and obtain native-speaker review before pilot use.
- [ ] Define freshness windows and claim-level source references. Current snapshots explicitly say `not_evaluated`; no cutoff is invented because v4 does not specify product, offer, or profile freshness windows.
- [x] Add a `draft_claims` persistence migration with owner RLS, a composite owner-to-conversation foreign key, source references, checker version, and confirmation fields. Reply generation writes validated structured claims and fails closed if claim persistence fails. The founder confirmed the migration is applied.
- [x] Recheck claim source revisions at approval, mark changed/deleted claims stale and ended approved-offer claims expired, block approval for either status, and require owner confirmation for unsourced structured claims. No arbitrary age-based freshness window is invented.
- [x] Load stored claims and source evidence into the Inbox; show each claim's text, type, status, and matching product/offer snapshot. Editing a generated reply removes old claim rows and requires fresh owner review; apply `supabase/migrations/20261129_allow_owner_delete_draft_claims.sql` for the scoped delete policy.
- [x] Upgrade to `reply-v2` with explicit asserted values. Deterministically verify price/currency, stock state and stated English item counts, offer discount, and ISO dates against the referenced owner data and the final reply text. Mismatches block approval; delivery, guarantee, ambiguous dates, and other unsupported checks require manual review. Apply `supabase/migrations/20261129_add_claim_value_checks.sql`.
- [ ] Expand localized number/stock/date parsing beyond the tested forms and evaluate model claim extraction against a labeled factual set. Current regression coverage includes Tunisian dinar abbreviation and Arabic stock wording with quantities. `draft_claims` follow conversation deletion through `ON DELETE CASCADE`. A daily Supabase Cron migration now uses each account's configured retention (30 days by default) and preserves audit-event metadata; the hosted migration/job still needs application and verification. Current checks send unsupported or ambiguous claims to manual review.
- [x] Add an explicit, manual-only `ai_runs` cleanup migration and operator runbook. It accepts a chosen retention period from 30 to 3650 days, deletes only completed/failed runs in batches, and is not scheduled. The user reports the migration runs successfully; no retention duration has been selected and no cleanup execution is confirmed.
- [x] Add measurable deterministic multilingual factual-check coverage (28 synthetic cases with expected verified/mismatch/manual-review outcomes). The separate live-model claim-extraction benchmark and production release gate remain open under the item above.
- [x] Review test-record visibility in production views: Inbox excludes test rows unless explicitly shown; Reply Bot always excludes them; Overview counts, onboarding, recent conversations, and unanswered counts exclude them. This was a static code review; no runtime test was run.

## Guardrails retained from v4

- Structured catalog and offer records remain authoritative for price, stock, and offer status.
- Do not add vector search until approved documents exceed what structured lookup can handle.
- Do not add autonomous customer messaging, publishing, spending, or offer changes.
- Keep all business context owner-scoped and avoid recording full prompts or customer message contents in run telemetry.

## Next implementation slice

The ten-case synthetic Reply Bot benchmark has completed across individual and full runs. Step 9 redacts common identifiers at the final prompt boundary for Reply Bot, Post Generator, and Visual Studio; shared text and image provider adapters enforce the same redaction as a defense-in-depth boundary. AI-run metadata records redaction categories, and a Business Context Builder test checks the structured-field allowlist. Labeled synthetic redaction regressions cover common English, French, Arabic, and Tunisian Arabizi examples; they do not establish real-world recall. A Tunisian Darija review pack now separates language quality scoring from factual claim scoring; native-speaker ratings are still needed. Founder/legal approval of the field allowlist remains open. Text-provider token usage is normalized into `ai_runs` when returned. A manual, bounded AI-run cleanup migration and operator runbook are now available; the owner still needs to choose a duration before any rows are deleted. Image tokens and provider cost calculation remain unavailable. Keep RAG deferred until a consented owner-document set exposes questions structured sources cannot answer.
