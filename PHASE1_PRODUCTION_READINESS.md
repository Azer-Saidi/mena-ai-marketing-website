# Phase 1 — Production Readiness Report

**Date:** 2026-08-14  
**Scope:** Production stabilization, honest MVP, first-customer readiness (no billing, no new channel APIs)

---

## Audit Summary (P0–P3)

### P0 — Production blockers (addressed)

| Issue | Resolution |
|-------|------------|
| AI routes returned fake/demo content when providers failed | `lib/ai-config.ts`: `isDemoFallbackAllowed()` returns `false` when `NODE_ENV=production` regardless of env var |
| `generate-image` returned Unsplash placeholders and logged `generate_post` | Rewritten: auth required, `feature: generate_image`, structured errors in prod |
| `generate-reply` padded failed parses with demo replies | `parseReplies()` only pads in dev when demo allowed; `rejectDemoMode()` in prod |
| `generate-post` silent demo on missing keys | `assertAiConfigured()` + `rejectDemoMode()` |
| Inbox/calendar returned mock data without Supabase | Mock data gated by `isDevMockDataAllowed()` (dev only) |
| Dashboard showed fake upcoming posts | Removed `getDemoUpcomingScheduledPosts()` |
| Marketing: "500+ businesses", unlimited features, channel automation | Updated EN/FR/AR copy, trust bar, pricing notes, testimonials → example workflows |

### P1 — High priority (partial / documented)

| Issue | Status |
|-------|--------|
| Product-aware replies | **PARTIALLY IMPLEMENTED** — business profile in prompt; products table **not** injected into AI |
| Fictional testimonials | **FIXED** — replaced with labeled example workflows |
| Rate limiting optional without Upstash | Documented — skips limits if Redis not configured |
| Live AI provider E2E tests | **NOT VERIFIED** in this session (requires configured keys + network) |
| `profiles.locale` DB column unused | Deferred P3 — localStorage/cookie sufficient for Phase 1 |

### P2 — Medium

- No dedicated products CRUD UI (sync via Google Sheet token only)
- Calendar/inbox demo paths remain in **development** only
- Extension is copy-paste assist, not WhatsApp Business API
- Free plan limits enforced in code but billing not implemented

### P3 — Technical debt

- Lint warnings (pre-existing React effect patterns)
- No automated test suite in `package.json`
- Testimonials avatars unused after refactor

---

## AI Operations Matrix

| Operation | Route | Provider | Fallback (dev only) | Error handling | Usage tracking |
|-----------|-------|----------|---------------------|----------------|----------------|
| Post generation | `POST /api/generate-post` | `AI_PROVIDER` (default openrouter) | Demo text if `AI_ALLOW_DEMO_FALLBACK≠false` | `AI_PROVIDER_UNAVAILABLE`, `AI_CONFIGURATION_ERROR`, `AI_MALFORMED_RESPONSE` | `generate_post` when `mode==='ai'` |
| Reply generation | `POST /api/generate-reply` | Same | Demo replies | Same + `GENERATE_REPLY_FAILED` | `generate_reply` when `mode==='ai'` |
| Image generation | `POST /api/generate-image` | Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`) | No placeholder fallback | `GENERATE_IMAGE_FAILED`, `AI_CONFIGURATION_ERROR` | `generate_image` on success |

**Production rule:** `NODE_ENV=production` → no demo/fake AI output, ever.

---

## Product-Aware Replies

**Status: PARTIALLY IMPLEMENTED**

- ✅ Business profile loaded server-side in `generate-reply`
- ✅ Manual business context field in reply form
- ❌ Products from DB/sheet not loaded into prompt
- ❌ No anti-hallucination guard for price/stock

**Do not demo as fully product-aware.** Demo business-context replies only.

---

## Authorization / Tenant Isolation

| Resource | Server enforcement |
|----------|-------------------|
| Business profile | Server actions use `getUser()` + `user_id` on insert/update |
| Posts / calendar | `.eq('user_id', user.id)` on CRUD |
| Conversations / inbox | `.eq('user_id', user.id)` |
| Products sync | Sync token → hashed lookup → `userId` (no client userId) |
| AI routes | Auth required; profile loaded by authenticated user id |
| Usage logs | Inserted with authenticated `user.id` |

---

## Environment Variables

| Variable | Required (prod) | Notes |
|----------|-----------------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Auth + data |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Client + server |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (product sync) | Server only |
| `OPENROUTER_API_KEY` (or provider key) | Yes | AI text |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Yes (if using visuals) | Server-side Cloudflare Workers AI; use a restricted Workers AI token |
| `UPSTASH_REDIS_*` | Recommended | Rate limits; skipped if missing |
| `AI_ALLOW_DEMO_FALLBACK` | Dev only | Ignored in production |
| `AI_PROVIDER`, `*_MODEL` | Optional | Defaults documented in `.env.example` |

---

## 5-Minute Demo Flow (honest)

1. **Register / login** — Supabase auth
2. **Business profile wizard** — complete EN/FR/AR; show RTL on Arabic
3. **Optional:** product sheet URL + sync token (if configured)
4. **Post generator** — real AI post using profile context (requires API key)
5. **Reply bot** — paste customer message + optional context; show localized error if provider down
6. **Visual studio** — generate image if Gemini is configured; otherwise show a clear error
7. **Value pitch:** dialect-aware content + profile context + inbox/calendar — not full automation

**Skip:** claiming automatic WhatsApp replies, product stock lookup, or analytics.

---

## Product Positioning

### One-line positioning

**MENA AI helps WhatsApp-first sellers create dialect-aware marketing content and draft customer replies using their business profile — in Arabic, French, and English.**

### 30-second pitch

Small sellers in MENA spend hours re-explaining their business to generic AI and rewriting everything into the right dialect. MENA AI stores your business profile once, generates posts and reply drafts in Egyptian, Khaleeji, or Maghrebi Arabic (plus FR/EN), and gives you a calendar and inbox to stay organized. It's not a full CRM or WhatsApp API — it's an honest AI workspace built for how MENA SMEs actually sell today.

### Primary ICP

| Field | Value |
|-------|-------|
| Industry | Home bakeries & food sellers |
| Business size | 1–3 people, &lt;50 orders/week |
| Country | Tunisia or Morocco (Maghrebi French + Arabic) |
| Sales channel | Instagram + WhatsApp |
| Primary communication | WhatsApp manual replies |
| Customer volume | 20–100 messages/week |
| Current workflow | Phone photos, manual replies, Canva/Notes for captions |
| Main pain | Repetitive customer questions + dialect-heavy writing |
| Current alternative | ChatGPT + Canva + copy-paste |
| Why they would pay | Saves time on content and reply drafting with correct dialect and business context |

---

## First-20 Prospects Framework

### Where to find

- Instagram hashtags: `#homemade #baker #tunisie #maroc #patisserie`
- Facebook groups for home businesses
- Local souk/market vendor networks
- Founder personal contacts

### Qualification

- Sells via WhatsApp/Instagram
- Has a product list (even informal)
- Answers messages manually
- Posts at least weekly
- Feels pain from repetitive questions

### Record template

| Business | Industry | Country | Instagram | WhatsApp | Contact | Observed pain | Fit | Contacted | Response | Demo | Pilot | Paid |

---

## Done-For-You Setup Service

**MENA AI Setup Service** (~2–3 hours deliverable today)

| Deliverable | Feasible |
|-------------|----------|
| Business profile configuration | ✅ |
| Google Sheet product catalog + sync token | ✅ |
| First 5 AI posts (dialect + platform) | ✅ (needs API keys) |
| Reply templates for top 5 FAQs | ✅ (manual context, not product-auto) |
| Calendar with 2 weeks of drafts | ✅ |
| Extension install walkthrough | ✅ |

**Customer must provide:** business description, product list, sample customer messages, brand tone, WhatsApp/IG handles.

**Cannot deliver today:** auto WhatsApp sending, live inventory sync, analytics dashboards, paid billing.

---

## Phase Decision

**PHASE 1 COMPLETE — READY FOR PHASE 2** *(pilot-ready with documented limits)*

Remaining P1 for Phase 2: wire products into reply prompt, configure production AI keys, optional Upstash rate limits, first pilot feedback.
