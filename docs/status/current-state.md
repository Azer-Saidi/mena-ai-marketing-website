# MENA AI Current-State Register

**Reviewed:** 2026-11-29
**Basis:** Static repository inspection for Build Plan Step 1. This describes code and checked-in SQL only. Production Supabase migration state, live provider terms, Vercel environment values, and real-user behavior were not queried.

## Executive status

The app already has the main owner-facing workflows: business profile, catalog and offers, campaign briefs, Post Generator, Visual AI Studio, Reply Bot, Inbox, Calendar, and a WhatsApp Web draft helper. It is a modular Next.js app backed by Supabase.

Several Phase 1 foundations are now present in code: structured business-context formatting, source snapshots, revision checks before selected approvals, reply claim warnings, and AI run metadata. Reply Bot also checks stock-source age at approval. They do not yet amount to a complete claim checker: Reply warnings are heuristic, and Post Generator has no equivalent claim-level validator.

## Capability register

| Capability | Status | Evidence and boundary |
|---|---|---|
| Authentication and business profile | Existing | Supabase auth and owner-scoped `business_profiles`; profile wizard/actions in `app/dashboard/profile/` and `lib/business-profile/`. |
| Product catalog | Existing | `products` table, owner RLS, manual CRUD, import, and sync routes under `app/api/products/`; `lib/products/`. Manual edits, sync updates, and CSV/XLSX imports update `updated_at`, which source revision checks use before approval. Manual stock edits and imports also refresh `last_synced_at`; stock claims older than 24 hours are blocked at Reply Bot approval. |
| Approved offers | Existing | `approved_offers` table and owner-scoped API. Reply generation uses approved active offers. Offer revision tracking is in `supabase/migrations/20261124_add_offer_revision_tracking.sql`; whether it has been applied remotely is unknown. |
| Campaign briefs | Existing | `campaigns` table and APIs/UI in `app/api/campaigns/` and `components/dashboard/campaign-briefs.tsx`. Campaign records do not have a test/live source flag. |
| Post Generator | Existing, improve | Provider-specific generation lives in `app/api/generate-post/route.ts`; campaign context and `posts.source_snapshot` are recorded. No claim extraction/checking or claim-level source mapping is present. |
| Visual AI Studio | Existing, improve | `app/api/generate-image/route.ts` calls Cloudflare image generation and tracks image usage/run metadata. Generated images are returned to the client; this route does not save them to the library. |
| Reply Bot | Existing, grounded claims and PII minimization in progress | `app/api/generate-reply/route.ts` loads owner-scoped catalog/offers and requests `reply-v2` JSON with explicit asserted values. Strict parsing checks shape, source IDs, distinctness, and that uncheckable `other` claims are unsourced. Claims are checked, persisted, and used to guard approval. At approval, source revisions and offer dates/status are rechecked; sourced stock claims also require product `last_synced_at` within 24 hours. Deterministic checks have a 28-case multilingual synthetic set, including TND abbreviation and Arabic stock-with-quantity regressions. All 14 synthetic Groq claim-evaluation cases now have successful results across full and targeted reruns; the cases evaluated after checker fixes show no factual false positives or false negatives. The Arabic active-offer case succeeds through the final provider-format fallback and returns sourced discount and expiry claims. This is a small synthetic baseline and does not replace native-speaker review or target-deployment verification. Reply, Post, and Visual Studio redact common identifiers in the routes and again at the shared text/image provider boundaries. |
| Client Inbox | Existing, improve | `components/dashboard/inbox-view.tsx`, `app/api/conversations/`, and `reply_audit_events`. Test conversations are hidden by default in the Inbox and always excluded from Reply Bot and Overview metrics. Generated replies require server-side approval before copy/mark-sent. |
| Content Calendar | Existing, improve | Calendar APIs operate on `posts`; past scheduling dates are rejected. The API checks source revisions for approval, handoff, and published status. State transitions are not yet a single explicit state machine, and post state changes do not have a complete audit trail. |
| WhatsApp Web extension | Existing, limited | `extension/contents/whatsapp-reply.tsx` reads the latest incoming message in the open chat. `extension/background.ts` sends that message to `/api/generate-reply` with preferences and credentials for the signed-in MENA AI site. It can insert a selected draft; it does not send messages. |
| RAG / vector search | Missing | No `pgvector`, knowledge-source/chunk tables, or retrieval code found. |
| Business Brain / `business_facts` | Missing | No confirmed/inferred/rejected business-fact store or owner management UI found. |
| `draft_claims` | Implemented in code; founder confirmed migration applied | Reply generation persists typed/value-checked claims with source references and owner-scoped RLS. Approval rechecks revisions and expiry. |
| `ai_runs` | Implemented in code; token tracking added, retention cleanup migration prepared | Post, Reply, and Image routes create/update metadata-only run records. Text-provider input/output token counts are recorded when returned; image token counts and provider cost are unavailable. Apply migrations `20261205_add_ai_run_token_usage.sql` and `20261211_add_ai_run_retention_cleanup.sql` to existing projects. Cleanup is manual, bounded, and not scheduled; the owner still needs to choose the retention period. See [AI run retention](../security/ai-run-retention.md). |
| Agents / n8n | Missing | No agent tool runner, action-proposal workflow, n8n config, or queue/scheduler integration found. |

## Database and security inventory

Tables defined in `supabase/schema.sql` include `profiles`, `posts`, `conversations`, `business_profiles`, `approved_offers`, `reply_audit_events`, `usage_logs`, `ai_runs`, `products`, `campaigns`, `content_calendar_items`, and `rate_limit_counters`.

Owner RLS policies are defined for the primary business records, campaigns, posts, conversations, usage logs, audit events, and AI runs. The rate-limit counter table has RLS enabled without client policies; the `consume_rate_limit` function is restricted to `service_role`. The calendar API currently reads/writes `posts`; `content_calendar_items` remains in the schema and appears unused by the current Calendar route.

The checked-in schema has a user-creation trigger and the rate-limit RPC. Relevant recent migrations include source snapshots, offer revision timestamps, and AI run tracking. The repository cannot prove whether these migrations—or the earlier rate-limit migration—have been applied to the Supabase project used by Vercel.

## AI call paths and data handling

- Post and Reply now call a shared server-only text interface in `lib/ai/text-provider.ts`. It supports the existing OpenRouter, Groq, Gemini, OpenAI, DeepSeek, and Ollama configurations, with a 30-second total timeout, up to two retries for transient failures, and mapped internal errors. Provider choice and model defaults are unchanged; terms and model pinning still need review.
- Image generation now calls the server-only Cloudflare boundary in `lib/ai/image-provider.ts`; the route keeps quotas and usage logging. The interface supports count and `auto` size. The configured FLUX.1 schnell model does not accept dimensions, so exact aspect-ratio generation is not claimed. Mock-fetch tests cover success, retries, partial variations, and safe error mapping.
- Provider credentials are read server-side from environment variables. The checked-in defaults include model aliases; pinning and provider terms have not been verified.
- The WhatsApp extension sends the current incoming message text to the selected MENA AI server. No full conversation history is sent by the extension code inspected.
- Reply Bot, Post Generator, and Visual Studio redact common identifiers in route prompts and again at the shared text/image provider adapters. The routes record detected redaction category codes only in `ai_runs.validation_codes`. The Inbox and Reply routes perform owner-scoped deletion of conversations past the configured retention age. Migration `20261212_schedule_customer_message_retention.sql` adds daily Supabase Cron cleanup using each account's configured age (30 days by default); this migration has not been confirmed on the hosted Supabase project. `draft_claims` cascade with their conversation, while audit events remain with a null conversation reference. Prompt redaction does not replace storage retention. The synthetic regression set does not prove real-world recall.
- `ai_runs` avoids storing prompt/customer text. Text providers' input/output usage is normalized into `ai_runs` when returned by the provider; multi-call Reply repairs are summed only when every call reports usage. Unknown usage remains null. Image token counts and provider cost are not tracked. `usage_logs` token columns remain unpopulated.
- The context formatter is an allowlisted serializer. Post generation omits source labels/IDs, while Reply retains IDs required for sourced claims; model context no longer includes source update timestamps. Free-text profile context is bounded by field, and optional Reply Bot owner context has a UI/API length limit and disclosure. Data loading and retention enforcement remain distributed across route handlers; this is not yet a complete shared Context Builder.

## Tests, queues, and operations

The repository contains rule tests for Visuals, Reply Bot, Inbox, and Calendar under `tests/`, plus i18n and rate-limit scripts. They were not run during this static audit. No job queue, scheduled task runner, `pg_cron`, or n8n setup was found. No evaluation dataset/CI release gate for factual accuracy, injection resistance, or language fit was found.

## Corrections to the Build Plan

1. Build Plan Step 1 is now substantially documented here, but it still needs a technical-owner review and live migration confirmation.
2. The plan’s “Step 6 is highest priority” conflicts with its own dependency that Step 6 requires Step 5. Follow the ordered dependency: structured output and validation contract first, then claim extraction/checking.
3. Some statuses in v4 are stale: source references, Inbox approval checks, test-conversation filtering, source revision checks, and AI run tracking already exist in code. Their completeness still needs verification.
4. The legal gate, provider terms, field-allowlist approval, freshness rules beyond the current 24-hour stock check, Darija reviewer, and unsupported-claim policy are not established by repository evidence. Real-data pilot readiness cannot be inferred from code.

The current provider-bound data inventory and founder/privacy decisions are listed in [AI Provider Data Allowlist Review](../security/llm-data-allowlist-review.md). It is an engineering inventory, not legal approval.

## Recommended next implementation slice

Reply Bot uses `reply-v2` claims with explicit asserted values. Its ten-case synthetic Groq benchmark has completed across runs; the successful results had full precision and recall, including multi-fact, Arabizi, and offer-expiry cases. This small set is not a production release gate. A [Tunisian Darija review pack](../evaluations/tunisian-darija-review.md) separates language quality scoring from factual claim scoring; native-speaker ratings are still needed. Step 9 redacts common customer identifiers at route and provider boundaries, with synthetic English, French, Arabic, and Arabizi regression coverage. Founder/legal approval of the per-workflow field allowlist remains open; these tests do not establish production recall. Defer RAG until a consented owner-document set demonstrates unanswered questions outside structured data. Do not expand to autonomous agents or n8n before Step 9's governance gates are complete.
