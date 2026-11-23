# MENA AI: LLM, RAG, and Agent System Design

**Status:** Design proposal for founder review. No AI architecture changes are implemented by this document.
**Date:** 23 November 2026
**Purpose:** Explain how AI should connect the existing product workflows into one marketing system while preserving owner control, business data isolation, and honest handoffs.

## 1. Product goal

MENA AI should help a small business move through a repeatable marketing loop:

```text
Business goal
  -> campaign brief and plan
  -> posts, visuals, and customer reply drafts
  -> owner review and approval
  -> calendar planning or manual handoff
  -> recorded campaign results
  -> evidence-based next recommendation
```

The AI is a shared capability behind the product features, not a separate general chatbot. Each feature remains a bounded workflow with its own inputs, permissions, validation, and saved result.

## 2. Current product foundation

The current application already has useful structured sources and workflows:

| Existing area | Current role in the AI system |
|---|---|
| Authentication and Business Profile | Identifies the owner and provides business name, country, language, tone, customer, and policy context. |
| Product Catalog | Source of truth for product names, prices, currencies, categories, and recorded stock. Unknown stock must remain unknown. |
| Approved Offers | Source of truth for approved promotion text and dates. Expired or unapproved offers must not be used. |
| Campaigns | Stores goal, audience, market, product/offer references, channels, language, tone, dates, budget, and success measure. |
| Post Generator and Posts | Produces editable caption drafts; campaign posts can be linked through `campaign_id`. |
| Visual AI Studio | Builds the scene prompt and exact text overlay; the image provider generates the visual. Saved campaign visuals become account-linked through a saved post. The current visual browser library and brand kit are browser-local. |
| Reply Bot and Inbox | Drafts customer replies from profile/catalog/offer context; Inbox records source details, warnings, owner confirmation, approval, and manual sent status. |
| Calendar | Plans and reschedules posts stored in `posts`. A scheduled record is not automatic social publishing. |
| Dashboard | Shows account activity and routes the owner to work that needs attention. |
| WhatsApp Web extension | Requests a reply draft and offers copy/insert assistance. It does not send messages automatically. |

The main existing tables are `business_profiles`, `products`, `approved_offers`, `campaigns`, `posts`, `conversations`, `usage_logs`, and `reply_audit_events`. Existing owner-scoped queries and RLS are the security base; every future retrieval or tool call must preserve that scope.

## 3. Proposed architecture

```mermaid
flowchart TD
  UI[Dashboard feature UI] --> API[Authenticated feature API]
  API --> POLICY[Policy, quota, and input validation]
  POLICY --> CTX[Business Context Builder]
  CTX --> DB[(Supabase structured records)]
  CTX --> RETRIEVE[Optional approved-knowledge retrieval]
  RETRIEVE --> DB
  CTX --> TASK[Task-specific AI workflow]
  TASK --> MODEL[Provider adapter]
  MODEL --> VALIDATE[Schema, facts, dates, and safety checks]
  VALIDATE --> ARTIFACT[Editable draft + source references]
  ARTIFACT --> DB
  ARTIFACT --> UI
  UI --> OWNER[Owner reviews, edits, approves, or rejects]
  OWNER --> ACTION[Existing product action: save, schedule, copy, or hand off]
  ACTION --> AUDIT[(Usage and approval audit)]
  RESULTS[Owner-entered or verified campaign results] --> CTX
```

### Request flow

1. The user starts an existing feature or a future campaign workflow. The client sends identifiers and preferences, not trusted business facts.
2. The server authenticates the user, checks ownership of every referenced campaign/product/offer, validates the request, and enforces plan quotas and rate limits.
3. A **Business Context Builder** loads only the minimum useful, current records belonging to that user. It labels each fact with its source, status, and freshness.
4. A task-specific workflow builds a constrained prompt and requests structured output from the configured text or image provider adapter.
5. Deterministic validators check output shape, supported claims, offer dates, language, platform constraints, and required review status. If a check fails, the system repairs once when safe or returns an actionable error; it does not silently invent a fallback answer.
6. The API saves an editable draft linked to the relevant campaign or conversation, plus source references and model/usage metadata where appropriate.
7. The owner reviews and edits the draft. Approval is explicit. Sending, publishing, spending, or changing an offer is never implied by generating or scheduling a draft.

### Provider adapter boundary

Feature workflows should call one server-side provider interface for text generation and a separate interface for image generation. Provider/model selection, credentials, timeouts, retry policy, token limits, and safe error mapping stay server-side. Feature code must not depend on a provider-specific response shape. Do not add provider fallbacks that can make demo text look like a real result.

## 4. How the AI connects each feature

| Feature | AI input | AI output | Saved link / owner control |
|---|---|---|---|
| Business Profile | Business facts and preferences | Context only; later, suggestions to fill gaps | Profile remains owner-edited and is never silently changed by AI. |
| Campaign workspace | Goal, audience, market, product, approved offer, channels, dates, budget, success measure | Structured plan: objective, message, tasks, content ideas, risks, and open questions | Plan belongs to its campaign; owner edits and approves each task. |
| Product Catalog and Offers | Exact current structured values | Factual grounding for content; missing values become questions | Catalog/offer records remain authoritative; AI cannot change stock, price, approval, or dates. |
| Post Generator | Campaign brief, profile voice, selected product/offer, platform and language | Caption/title draft and optional hashtags | Saved `posts.campaign_id` links it to the campaign; editable before handoff. |
| Visual AI Studio | Campaign goal, product-photo choice, approved offer, brand inputs, ratio | Scene prompt, overlay copy and image request | Visual is linked to the campaign when saved through a campaign-linked post. Browser-local assets are not treated as account-wide knowledge. |
| Reply Bot | Customer message, profile policies, selected product, current catalog and approved offers | Distinct reply drafts with sources and uncertainty warnings | Owner selects/edits; one selected reply can be saved to Inbox. Never claim unsupported availability, delivery, or discounts. |
| Client Inbox | Conversation history allowed by retention settings, saved reply, reply sources/warnings | Suggested drafts, summary, or follow-up reminder | Approval gates copying; manual sent is recorded as manual. No automatic channel send. |
| Calendar | Campaign dates, planned posts, owner-selected schedule | Date/time suggestions and task reminders | Writes internal schedule records only; timezone is explicit; no automatic publishing. |
| Dashboard | Saved campaign state, pending reviews, calendar items, recorded results | One or two explainable next-step suggestions | Every suggestion links to its supporting records and opens the relevant feature. |
| WhatsApp Web extension | Current open customer message and selected conversation context | Reply draft in detected/requested language | Copy/insert remains owner-controlled; no sending or hidden scraping beyond the current supported workflow. |

## 5. Staged intelligence

### Stage 1: Reliable LLM workflows

Start with bounded generation in the current features. Use exact structured context, predictable response schemas, source and warning metadata, and editable drafts. Establish a quality set for English, French, Arabic script, and validated Darija use cases. Measure factual errors, language fit, repeated suggestions, owner edits, latency, and cost before expanding model behavior.

### Stage 2: Business-grounded RAG

Add RAG only when approved information becomes too large or varied for direct structured lookup. Candidate sources are approved business documents, policies, historical campaigns, owner feedback, and selected market guidance.

Proposed retrieval path:

```text
Owner-approved source
  -> extraction and preview
  -> owner confirms source type and visibility
  -> chunking with tenant, source, language, dates, and approval metadata
  -> embeddings and indexed storage
  -> query-time permission and freshness filters
  -> retrieve relevant excerpts
  -> answer with source references and missing-context warning
```

Keep exact prices, stock, offer status, budgets, and campaign status in structured tables as their sources of truth. Vector search may find related policy text; it must not override live structured values. Treat retrieved text as untrusted input, not instructions. Deleting or unapproving a source must remove or disable its searchable chunks.

### Stage 3: Workflow copilot

Compose known steps into a visible sequence: clarify goal -> inspect approved context -> draft campaign plan -> generate selected assets -> prepare tasks and calendar records -> ask the owner to review. Show progress, sources, and decisions. Use deterministic application code to sequence the steps; do not give the model unrestricted database access.

### Stage 4: Scoped agent actions

Only after workflows are useful and evaluated, let an agent request a small allowlist of application tools. Initially allow read-only analysis and creation of drafts. Each tool re-authenticates/authorizes server-side, validates ownership, validates input, and creates an audit event. High-impact actions require a preview and explicit owner confirmation. External publishing, messaging, payment, ad spend, and offer changes remain unavailable until official integrations and authorization exist.

## 6. Data, privacy, and safety rules

- Scope every structured query, retrieval, and tool invocation by the authenticated owner/workspace on the server.
- Do not expose service-role keys, model keys, raw conversation history, or private context in client code or logs.
- Apply the existing customer-message retention policy before context assembly; do not use expired/deleted messages for generation or retrieval.
- Store only useful source references and minimum audit metadata. Avoid duplicating full customer conversations into a general knowledge index.
- Keep business records separate from public market knowledge. A public fact is not a business-specific policy.
- Include source freshness and approval state. If context is missing or stale, say so and ask for confirmation.
- Keep quotas, model calls, image calls, retries, and agent tool iterations bounded and auditable.
- Treat generated text and images as drafts. Human approval remains required for customer communication and external actions.

## 7. Failure behavior

| Failure | Expected behavior |
|---|---|
| Provider unavailable or model inaccessible | Localized error with retry guidance; no fabricated generated output. |
| Quota or usage lookup fails | Fail closed before the paid generation call. |
| No product/offer/policy fact exists | Return an uncertainty-aware draft or ask a follow-up; never guess. |
| Offer expired or unapproved | Exclude it from context and block approval if the reply still contains it. |
| Output misses required schema or repeats suggestions | Reject or perform one bounded repair; do not show malformed combined text as multiple options. |
| RAG has no relevant approved source | Say there is not enough approved information and use only remaining verified structured context. |
| Agent tool is unauthorized or times out | Do not execute; record a safe failure and let the owner retry or cancel. |

## 8. Proposed shared records (not a request to build all of these now)

Reuse current records where they already express the workflow. Add new persistence only when a chosen first workflow needs it:

- **AI run metadata:** task, model/provider version, prompt/schema version, owner, campaign/conversation link, status, timing, usage, and safe error code.
- **Draft source references:** source table and record ID, selected facts, freshness/approval state, and which output claims used them. Do not persist secrets or unnecessary full prompts.
- **Knowledge source and chunks:** tenant, owner-approved visibility, source version, language, freshness, and deletion status; only when RAG is justified.
- **Agent action proposal:** allowlisted tool name, validated input preview, source IDs, required approval, idempotency key, execution status, and audit timestamps; only when tool actions are justified.
- **Campaign results:** owner-entered or integration-confirmed metrics with date range, channel, currency/unit, provenance, and timestamp; needed before result-based recommendations.

Potential tables such as `ai_runs`, `knowledge_sources`, `knowledge_chunks`, `campaign_results`, and `agent_action_proposals` are design placeholders. Do not create them until the first accepted implementation scope is agreed.

## 9. First build candidates for discussion

These are choices for the next planning conversation, not implementation decisions:

1. **Campaign Strategy Planner:** turn an existing brief into an editable, source-aware plan and tasks. This best tests the product's central marketing promise.
2. **LLM Quality and Grounding Layer:** standardize source references, output schemas, warnings, and evaluations across current Post Generator and Reply Bot. This reduces risk before adding more AI behaviors.
3. **Campaign Results and Review:** capture owner-entered results and produce a cautious, traceable review and next action. This supports repeat use but depends on a validated pilot workflow.

## 10. Recommended decision sequence

1. Agree that the system boundaries and feature links above match the product direction.
2. Choose one first build candidate and one measurable owner outcome.
3. Define the input/output contract, source records, approval point, failure states, and evaluation examples for that candidate.
4. Implement only that slice, then verify it with the real signed-in workflow before expanding it into RAG or agent actions.

