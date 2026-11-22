# MENA AI feature completion tracker

### 22 November 2026 — Campaign scheduling in Calendar

- Campaign-linked posts can now be scheduled from their campaign card using the existing Calendar update API. The suggested date uses the campaign start date at 9:00 AM when it is still upcoming; otherwise, it suggests one hour from the current time.
- Scheduled date/time and status are returned by the campaigns API and shown on the campaign card, with a link to Calendar. All labels are available in English, Arabic, and French.
- No migration is required because `posts.scheduled_for` and the Calendar scheduling endpoint already exist.
- TypeScript, targeted ESLint, localization, and diff checks: **PASS**. Signed-in schedule/reload/Calendar visibility still needs manual verification.
- Next: schedule a linked post from a campaign, refresh the page, and confirm the scheduled time appears both in the campaign and Calendar.

### 22 November 2026 — Campaign to Visual AI Studio handoff

- Campaign cards now offer “Create campaign visual.” Visual AI Studio loads the selected brief and pre-fills a scene prompt with campaign goal, audience, market, tone, and available product/approved-offer facts.
- The studio clearly explains that its browser-only library is not account-synced. Sending a finished visual to the Post Generator preserves the campaign ID; saving that post stores the visual with the campaign-linked post. Campaign cards show a visual-attached indicator.
- No additional schema change was required; this uses the campaign-linked posts and image fields already in the migrations.
- TypeScript, targeted ESLint, localization, and diff checks: **PASS**. Signed-in image generation, post save, and campaign reload still need manual verification.
- Next: from a campaign choose Create campaign visual, generate an image, send it to the Post Generator, save the post, then return to Campaigns and confirm it shows a visual-attached marker.

### 22 November 2026 — Campaign brief to Post Generator handoff

- Campaign cards now link to the Post Generator with the brief's goal, audience, channel, tone, and language prefilled. Owners can adjust fields before generating.
- Post generation verifies campaign ownership, adds the campaign brief plus selected product/approved-offer facts to the generation context, and writes `campaign_id` on the saved post. The campaign page lists its linked posts and their statuses.
- Added `supabase/migrations/20261122_campaign_post_link.sql` and included the posts foreign key/index in `supabase/schema.sql`. Apply this migration after `20261122_campaign_briefs.sql` before using the handoff.
- TypeScript, targeted ESLint, localization, and diff checks remain to be run; signed-in generation/save/reload still needs manual verification.
- Next: apply both campaign migrations in order, create a brief, generate and save a post from it, refresh Campaigns, and verify the post appears under the right brief.

### 22 November 2026 — Campaign brief, first campaign workspace step

- Added `/dashboard/campaigns` with editable campaign briefs: goal, audience, market, product, owner-approved offer, planned channels, language, tone, optional schedule/budget, and a success measure.
- Briefs are saved in an account-scoped `campaigns` table protected by RLS. The API validates field values and verifies selected products/offers belong to the signed-in owner.
- Added `supabase/migrations/20261122_campaign_briefs.sql` and included the table/policies in `supabase/schema.sql`. Apply the migration in Supabase before using the page; the page reports this requirement if the table is missing.
- TypeScript, targeted ESLint, i18n validation, and `git diff --check` are the local verification gates. Signed-in create/edit/refresh persistence remains to verify.
- Next: apply the migration, save a brief for one test business, refresh and edit it, then confirm a second account cannot see it.

### 22 November 2026 — Reply Bot channel status correction

- Owner reported that marking a WhatsApp reply as sent still returned “Choose a supported channel” even with WhatsApp selected.
- Reply cards now normalize stored channel values before displaying and submitting; the API trims and normalizes channel values and accepts the WhatsApp Web label as WhatsApp. Changing the channel clears any stale action warning.
- Verify by approving a reply, selecting WhatsApp, and clicking the send icon. This records the manual handoff only; it does not send a WhatsApp message.

### 22 November 2026 — Product catalog spreadsheet import/export

- Added CSV and XLSX import/export to the Product Catalog. Files carry name, price, currency, stock, category, SKU, and active status.
- Imports use an authenticated, user-scoped endpoint. Matching products are updated, new products are added, missing columns preserve existing values, and products absent from a file are never deactivated. Files are limited to 5 MB and 500 rows.
- Import reports created/updated counts and row-level validation failures. Manual verification with the owner's Supabase account remains outstanding.
- Next: import a small CSV and XLSX with new and matching products; confirm persistence after refresh, export both formats, and confirm unrelated products remain active.

**Goal:** Finish and verify the features already presented on the site before beginning the LLM/RAG/agentic AI expansion.
**Working rule:** A route existing in code does not count as a working feature. Each workflow must be exercised with real persistence and clear success/error states.
**Status:** Step 1 complete. Step 2 — end-to-end workflow verification in progress.

## Definition of done for an existing feature

- A user can reach and complete the feature's primary workflow.
- Data saves to and reloads from the correct account/workspace.
- Loading, empty, validation, provider, and network failures are understandable and recoverable.
- No fake/demo output is presented as real production data or AI output.
- Account and workspace boundaries are enforced on server-side reads and writes.
- The feature works at desktop and phone widths and in supported languages/RTL layouts.
- Any third-party integration is either verified end-to-end or clearly identified as a manual handoff.

## Step 1 — Inventory the website's current features

**Goal:** Map each advertised/dashboard feature to its UI, API/data source, external dependency, and end-to-end check.

### Current dashboard feature map

| Feature area | Current route/component/API found | What needs verification |
|---|---|---|
| Authentication | `/login`, `/register`, auth actions/callback | Register, sign in/out, session persistence, redirects, invalid credentials, recovery if implemented |
| Dashboard/home | `/dashboard`, dashboard components | Real metrics, empty states, onboarding completion, links to correct next actions |
| Business profile/onboarding | `/dashboard/profile`, profile actions/wizard | Save/reload all fields, validation, inline/select behavior, completion gate and localization |
| Post generator | `/dashboard/post-generator`, `POST /api/generate-post` | Real provider output, profile context, error/usage handling, save/edit/calendar flow |
| Visual generation | `/dashboard/visuals`, `POST /api/generate-image` | Real image provider, download/save behavior, provider errors and usage accounting |
| Reply generator | `/dashboard/reply-bot`, `POST /api/generate-reply` | Exactly three distinct suggestions, profile/product grounding claims, errors, save-to-inbox behavior |
| Inbox | `/dashboard/inbox`, `/api/conversations` | Create/list/update/delete if supported, filters, reply persistence, empty/loading/error states, account isolation |
| Content calendar | `/dashboard/calendar`, `/api/calendar` | Create/edit/delete/schedule persistence, local timezone behavior, and honest manual-vs-automatic publishing status |
| Products/catalog | `/dashboard/products`, `/api/products`, `/api/products/sync` | CRUD, imports/sync, duplicate/invalid rows, stale-data state, and use of catalog facts in AI |
| Browser extension | `extension/`, `/api/extension/connect` | Installation, authentication/connection, actual supported browser workflow, reconnect and disconnect behavior |
| Public marketing site | `/`, marketing components | Navigation/CTAs, demo, forms, mobile layout, translated copy, claim-to-feature accuracy |

This inventory is based on repository routes/components, not a claim that the workflows have passed. The separate production-readiness document records older known gaps; those findings must be rechecked against the current code before being treated as current.

### Dependencies to account for

- Supabase provides authentication and persistent application data.
- Text generation depends on the selected provider/model and its server-side API key.
- Image generation depends on its configured provider/key.
- Product sync depends on configured credentials and the supported source format.
- Direct publishing, social inbox ingestion, billing, and other third-party behavior must not be assumed from a UI label; verify the implementation and provider authorization.
- The repository has lint, build, and i18n validation scripts, but no general test script in `package.json`.

### Step 1 exit checklist

- [x] Map the main routes, components, and API endpoints.
- [x] Identify required service families without exposing secret values.
- [x] Record known product claims that need end-to-end proof.
- [x] Run baseline lint, build, and localization validation; record exact results below.
- [x] Confirm local service environment variable names without printing credential values; validity still needs live checks.
- [x] Prioritize a full end-to-end check sequence for each workflow.

### Baseline check results

- `pnpm` is declared by the project but is not available on this terminal's PATH. Node, npm, and the repository's local binaries are available; checks were run with those local binaries.
- `node scripts/validate-i18n.mjs`: **PASS** — English, Arabic, and French each contain 714 translation keys.
- Local ESLint binary: **PASS with 24 warnings, 0 errors.** Warnings include unused variables, React effect/state patterns, and render purity in API/dashboard/components. Track and fix the ones affecting real workflows; avoid broad unrelated cleanup.
- Local Next.js production build: **PASS** after allowing the build to fetch the Google Fonts used by `app/layout.tsx`. The restricted first attempt failed only because the sandbox could not reach Google Fonts; compilation, TypeScript, static generation, and route collection passed with network access.
- `.env.local` includes variable names for Supabase, text-AI providers, image generation, and optional rate limiting. Values were not displayed; presence does not confirm the credentials are valid or the remote services are reachable.
- Current route inventory was confirmed in the production build: public site, auth, dashboard, profile, post generator, visuals, reply bot, inbox, calendar, products, and their API route families compile.

### Step 1 exit decision

Inventory, dependencies, baseline checks, and workflow sequence are recorded. Proceeding to Step 2, beginning with local HTTP smoke checks and then real authenticated workflows where service credentials and an owner test account permit.

## Step 2 — Verify all current workflows end-to-end

Do not start RAG/agentic implementation until the existing product's core paths are either verified or documented as blocked by a real external dependency.

Recommended order:

1. Register/sign in, sign out, refresh the session, and verify protected-route behavior.
2. Complete and edit the business profile; confirm fields persist after navigation/reload.
3. Add/edit/remove a product and import/sync a supported catalog.
4. Generate a post with a real provider; save it and confirm it appears in the calendar.
5. Generate a real visual; download or save it and confirm errors are truthful when provider setup is missing.
6. Generate three reply options, select/save one to the inbox, reopen it, and verify facts are grounded in supported data.
7. Create, update, schedule, and remove a calendar entry; verify timezone and manual publishing language.
8. Add and manage an inbox conversation; verify its reply and status persist.
9. Connect the browser extension and complete only the workflow the extension actually supports.
10. Walk the public site on desktop/mobile, every CTA, language switch, registration, and demo.
11. Repeat critical data workflows with a second user to check tenant separation.

For each check, record: device/browser, account/configuration assumptions, steps, expected result, actual result, evidence, defect severity, owner, and fix/verification status. Never store API keys, passwords, private customer messages, or personally identifying data in this document.

## Step 3 — Fix verified defects and close feature gaps

Prioritize in this order:

1. Data loss, cross-account exposure, authentication/session failures, or misleading outputs.
2. Core workflows that cannot complete or persist.
3. Broken actions, forms, buttons, loading states, validation, and error recovery.
4. Inaccurate feature claims, incomplete localization, and mobile usability.
5. Lower-priority polish that does not block the user outcome.

For each defect, add the reproduction and expected behavior here, make the smallest focused change, verify the full affected workflow, and push the completed change as requested.

## Step 4 — Confirm product readiness

- All core workflows pass on a real configured local environment.
- Known external dependencies and manual steps are clearly described.
- No unresolved critical/high-severity defects remain in core paths.
- Recheck auth/tenant boundaries, persistence, localization, responsive layouts, and truthful feature claims.
- Update the product plan and this tracker with what passed, what is blocked, and what remains.

## Step 5 — Start the LLM, RAG, and agentic AI expansion

Start only after Step 4. Follow the staged direction in [FEATURE_GAP_AND_CONVERSION_PLAN.md](FEATURE_GAP_AND_CONVERSION_PLAN.md): reliable LLM workflows → business-grounded RAG → workflow copilot → controlled agent actions with owner approvals.

## Progress log

### 21 November 2026 - Latest posts dashboard

- Added `/dashboard/posts` so signed-in users can find their newest drafts, scheduled posts, and published posts in one place. The user-scoped library API returns up to 50 posts ordered by creation time; calendar scheduling remains a planning reminder and does not publish automatically.
- Added a per-post delete button with confirmation, loading feedback, and localized success/error messages. The existing delete endpoint scopes deletion to the authenticated user's post.
- Added an inline edit form for title, caption, platform, and optional schedule time. Saving uses the existing authenticated, user-scoped PATCH endpoint; removing a schedule from a scheduled post returns it to draft.
- Added English, Arabic, and French labels plus explicit demo-mode messaging. When Supabase is not configured, the page does not pretend generated posts were saved.
- Targeted ESLint, TypeScript, i18n validation, and `git diff --check` pass. End-to-end saved-post, edit, and deletion verification still needs an authenticated account with reachable Supabase.

### 21 November 2026 - Image generation request validation

- Static audit found `POST /api/generate-image` parsed request JSON without handling malformed JSON or non-object payloads; non-string prompt/style/size values could also throw before normal validation.
- The route now returns HTTP 400 `INVALID_JSON` for malformed/non-object bodies and treats a non-string prompt as missing input. Style and size safely use their documented defaults when their values are not strings.
- Targeted ESLint and TypeScript pass. Provider generation, download/CORS behavior, and saved-session usage still require an authenticated account and reachable image-generation service.

### 21 November 2026 - Gemini image provider migration

- Replaced the Visual Studio image backend with Google's Gemini image generation API and removed SiliconFlow-specific code, demo-image fallbacks, and warning strings. The generated image is returned as a data URI for the existing preview, overlay, and download flow.
- Added IP and per-user burst limits (15/minute per IP, 3/minute per user) before paid image generation. API key comes from `GEMINI_API_KEY`; the default model is `gemini-3.1-flash-lite-image`.
- The API key pasted in chat is not stored. Rotate it, then enter the new key in the ignored local `.env.local`. Google's current pricing lists no free tier for Gemini image generation; the default model is about $0.0336 per 1K image, so do not generate unless billing and usage are understood.

### 21 November 2026 - Cloudflare Workers AI image provider

- Switched `POST /api/generate-image` to Cloudflare Workers AI's FLUX.1 [schnell] model through the account REST API. Credentials are server-only (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`); no image-generation demo fallback is used.
- FLUX.1 [schnell] does not expose width/height parameters, so the visuals form now states that dimensions are selected automatically.
- User confirmed real image generation works with Cloudflare Workers AI.
- Gemini image generation was not verified before the image provider changed.
- Improved Visual Studio: expanded scene prompt, added prompt starters, exact promo copy before generation, draggable/wrapped headline overlay, a live preview header, clearer empty/loading states, and translated EN/AR/FR guidance. The image prompt explicitly avoids invented package text and logos. TypeScript and i18n checks pass; targeted ESLint reports no errors.

### 21 November 2026 — Step 1 completed; Step 2 started

- Mapped dashboard routes, UI components, and API endpoint families from the current repository.
- Confirmed the project has lint/build/i18n validation scripts and no general automated test script.
- Identified Supabase, text-generation, image-generation, and catalog-sync dependencies.
- Baseline i18n passed; lint passed with 24 warnings and no errors; production build passed with network access to Google Fonts.
- `pnpm` is missing from PATH; repository-local Node binaries were used for validation.
- Started the local app and smoke-checked the landing page, login, and register: **200**.
- Checked all dashboard routes without a session: protected routes redirected to login (**307**).
- Checked products/calendar/conversations GET and valid post/reply/image POST requests without a session: **401** as expected. This confirms unauthenticated access is rejected; it does not verify saved data or successful AI generation.
- The local server could not reach Supabase from the restricted sandbox (`EACCES`); the development rate limiter logged a remote RPC failure and failed open as coded for development. Do not treat this as production verification.
- Playwright/Puppeteer are not installed in the repo, so visual/browser interaction testing has not yet been run.
- Audited the extension response path and found it returned hard-coded demo replies when the API responded 401. Removed that fallback; unauthenticated extension requests now show a sign-in error and never present canned text as AI output.
- Chrome production extension build: **PASS**. Checked the generated background bundle: the old demo-reply function is absent and the sign-in error is present.
- API audit found `POST /api/calendar` returned a demo “saved” item whenever Supabase was unconfigured, without checking production mode. Added the same development-only mock guard used by calendar reads; production now returns the Supabase configuration error instead of pretending to save.
- Calendar API targeted ESLint: **0 errors** (2 existing unused-catch-variable warnings). Next.js production build and TypeScript: **PASS** after enabling Google Fonts network access.
- Calendar date audit found UTC/local-time inconsistencies: scheduled posts could display on the prior/next local day, the “today” marker used UTC, and rescheduling inputs could shift the chosen time. Calendar date grouping and input values now use local time; month requests send the browser timezone offset, which the API uses to query the correct UTC interval.
- Calendar timezone initialization waits until the browser timezone is known, avoiding an incorrect server-rendered month/day around timezone boundaries.
- Calendar/API targeted ESLint: **0 errors** (7 warnings, mostly pre-existing unused variables and React effect/purity notices). Standalone TypeScript check: **PASS**. A production build attempt was blocked before type checking because Google Fonts could not be reached (`fonts.googleapis.com`); the prior production build had passed before this calendar-only change.
- Dashboard onboarding now removes completed setup steps from the checklist and hides the hero “Setup profile” CTA after required profile fields are saved. The general Business Profile quick action remains available for edits. Targeted ESLint and TypeScript checks: **PASS**.
- Dashboard hero actions now use the shared Button component with proper links; a persistent Business Profile button is available for edits. Added a pre-hydration theme bootstrap so refreshes apply the saved dark/light theme before paint; provider state no longer overwrites that class with a temporary light theme. `app/layout.tsx` loads `app/globals.css`; the duplicate `components/globals.css` is not imported. Targeted ESLint: **0 errors** (1 React effect warning); TypeScript: **PASS**.
- Removed the completed onboarding checklist immediately instead of showing an “All done / 4 of 4” card and collapsing it after a delay. Corrected its localized description to match the four actual steps. Targeted ESLint and TypeScript: **PASS**.
- **Step 2 remains in progress:** persistent CRUD, authenticated dashboard flows, provider generation, profile/catalog/calendar/inbox saves, and extension behavior need a real test session and reachable external services. No credentials were printed or used for a live paid generation.
- Inbox action audit found failed conversation deletions were silent in the UI. The delete handler now surfaces API failures and only removes the row after a successful response; English, Arabic, and French messages were added. Targeted ESLint and TypeScript: **PASS**.
- Product catalog static audit found user-scoped reads and edits, input validation for price/currency/stock, honest demo-mode disabling, and visible save errors; no confirmed catalog defect. Live CRUD remains unverified without an authenticated Supabase session.
- AI workflow audit found malformed/non-object JSON could throw before route error handling in both post and reply generation. Both endpoints now return HTTP 400 `INVALID_JSON` for malformed or invalid JSON shapes. Targeted ESLint: **0 errors** (1 pre-existing unused parameter warning); TypeScript: **PASS**.
- Reply assistant audit found products with unknown stock were described to the model as “Available,” contrary to the grounding rules. Unknown inventory is now explicitly marked unverified and the model is instructed to ask the team rather than claim availability; the API no longer marks unknown stock as in stock. Targeted ESLint: **0 errors** (1 pre-existing warning); TypeScript: **PASS**.
- Reply assistant retest showed a draft could promise that it had contacted the team and would follow up, even though the app only drafts replies. Updated grounding instructions to avoid claiming actions or follow-ups and to say missing facts need confirmation. Targeted ESLint: **0 errors** (1 pre-existing warning); TypeScript: **PASS**.
- The user's next reply-generation sample still contained follow-up promises. Added deterministic cleanup for replies about products with unknown stock, replacing those action promises with a neutral unconfirmed-stock statement. Also removed development-only demo reply padding when the AI returns fewer than the requested suggestions; malformed/incomplete model output now returns an error rather than mixing in canned replies. Targeted ESLint: **0 errors** (1 pre-existing warning); TypeScript: **PASS**.
- User retest exposed duplicated text from the first cleanup implementation. Corrected sentence replacement to preserve prior price text without reinserting it and collapse multiple follow-up promises into one stock clarification. Verified with four representative English reply variants. Targeted ESLint: **0 errors** (1 pre-existing warning); TypeScript: **PASS**.
- Post-generator audit found edited caption text was not included in the Save draft/schedule PATCH request, despite the UI reporting success. The request now sends the current topic and edited caption so the calendar API persists both with status/time updates. Targeted ESLint and TypeScript: **PASS**. Live persistence still requires Supabase and a signed-in session.
- Consolidated the founder's build specification with the existing feature-gap plan and GCC market research in [MENA_AI_FINAL_PRODUCT_DIRECTION_AND_ROADMAP.md](MENA_AI_FINAL_PRODUCT_DIRECTION_AND_ROADMAP.md). It distinguishes implemented-but-unverified areas from proposed work, prioritizes a campaign workflow, and records scope, validation, AI sequencing, and candid recommendations.
- Local workflow smoke check against the running development app: `/` and `/login` returned **200**; protected post/reply pages redirected without a session (**307**); malformed JSON to both generation APIs returned **400 INVALID_JSON**; valid generation requests without a session returned **401 AUTH_REQUIRED**. This confirms request parsing and access control only. Real AI generation and profile/post/reply persistence still require a signed-in test session and reachable Supabase/provider services. Service-key values were not displayed.
- Next: enable a safe authenticated test setup and continue the route-by-route workflow sequence; record and fix defects before the LLM/RAG phase.

### 22 November 2026 — Post Generator request validation

- Continued Step 2 with the Post Generator API. Static review found that optional JSON fields were trusted to be strings; malformed values could throw during `.trim()` and return a server error.
- Added runtime string checks for topic, audience, tone, dialect, platform, language, and length before normalization. Invalid optional values now use the documented defaults, and a missing/non-string topic returns the normal topic-required response.
- Targeted ESLint and TypeScript checks: **PASS**. The authenticated generation → save → calendar flow still needs a signed-in test session with reachable Supabase and an AI provider.
- Next: verify post generation, saved-draft persistence, edits, and calendar handoff with the owner's test account; continue Step 2 only after recording actual outcomes.

### 22 November 2026 — Calendar mutation validation

- Continued review of the post-to-calendar workflow. Calendar scheduling accepted malformed JSON and unchecked date values, while post updates assumed the submitted fields had valid types; these cases could surface as server errors.
- Calendar schedule requests now validate object shape, post ID, and a valid future date. Calendar edits validate object shape, text fields, platform/status values, date types, and the manual-post flag before updating.
- Targeted ESLint: **0 errors** (5 existing unused-variable warnings in the touched routes). TypeScript: **PASS**. Real save/reschedule/delete persistence and timezone behavior still require the owner's signed-in account and Supabase.
- Next: verify the full Post Generator → Latest Posts → Calendar flow with the owner's test account.

### 22 November 2026 — Post workflow owner verification and visual quota safety

- Owner confirmed the Post Generator → Latest Posts → Calendar workflow works end to end.
- Visual Studio quota audit found quota lookup errors were silently treated as zero usage. That could show an incorrect quota and still call the paid image provider when usage/profile lookup failed.
- Image generation now fails closed when quota data cannot be read. The Visual Studio shows the quota lookup error and keeps scene generation disabled until the quota is loaded; API quota responses also refresh the displayed remaining count.
- Targeted ESLint, TypeScript, and `git diff --check`: **PASS**. Image provider generation, save/download, and quota-limit behavior still need a signed-in visual test with Supabase and Cloudflare available.
- Next: verify Visual Studio generation and quota behavior using the owner's account, then continue the remaining authenticated workflows.

### 22 November 2026 — Visual Studio owner verification and Inbox safeguards

- Owner confirmed Visual Studio generation and image saving work.
- Inbox review found retention-setting lookup and expired-message deletion errors were ignored, allowing the UI to return messages without confirming that the configured retention policy had been applied. The Inbox now fails closed with a clear service error if it cannot check or enforce retention.
- Inbox create/edit API bodies now reject malformed JSON/object shapes and invalid field types with HTTP 400 instead of reaching database code and returning a generic 500.
- Targeted ESLint, TypeScript, and `git diff --check`: **PASS**. Remaining Inbox list, approval/edit/sent audit, and deletion persistence still need end-to-end owner verification.
- Next: verify Inbox conversation creation, Reply Bot handoff, approval, manual sent status, editing, and deletion with the owner's account; then proceed to Product Catalog.

### 22 November 2026 — Product catalog input validation

- Product API review found manual product creation and external catalog sync could throw on non-string values. Sync rows also accepted negative prices/stock, fractional stock, and malformed currency codes.
- Product creation and sync-token bodies now validate JSON object shape and field types. Imported rows now require valid names, non-negative numeric prices, whole-number stock quantities, text metadata, and three-letter currency codes; currency codes are normalized to uppercase.
- Targeted ESLint, TypeScript, and `git diff --check`: **PASS**. Product create/edit/deactivate and actual extension/catalog synchronization still need authenticated end-to-end verification.
- Next: verify the Inbox approval flow and Product Catalog CRUD/sync with the owner's account; then continue the remaining feature inventory.

### 22 November 2026 — Owner verification and extension server access

- Owner confirmed Inbox and Product Catalog workflows work.
- Extension review found the popup accepted an arbitrary deployment URL, but the manifest only granted network access to localhost. A deployed MENA AI server could therefore fail even with a valid URL. The extension now requests optional access to the specific HTTPS server when the owner tests the connection, validates the URL, and checks that permission before sending reply requests.
- The connection popup now distinguishes an authenticated connection from a development demo response. Updated extension setup instructions explain local/deployed installation and permissions.
- Chrome extension production build, extension TypeScript, and `git diff --check`: **PASS**. WhatsApp Web interaction with the owner's deployed account remains to be verified in Chrome.
- Next: install/reload the extension build and test the deployed server connection plus the WhatsApp suggest/copy/insert workflow. Then complete the public site, profile/auth, and cross-account checks.

### 22 November 2026 — WhatsApp extension React entry fix

- Owner's first WhatsApp Web test exposed minified React error 130 from the extension content script. The `.tsx` entry was being treated as a Plasmo React content-script UI but did not export a default component.
- Added the required default React component and moved the WhatsApp DOM setup into its mount effect. This preserves the existing button/panel implementation while letting Plasmo mount the content entry correctly.
- Extension TypeScript and Chrome production build: **PASS**. Owner must reload the rebuilt unpacked extension and refresh WhatsApp Web to verify rendering and reply flow.
- Next: confirm the React error is gone and the extension can suggest/copy/insert a reply, then finish public site, profile/auth, and cross-account verification.

### 22 November 2026 — Extension reply language matching

- Owner asked whether extension replies follow the customer's language. Review confirmed the extension hard-coded Arabic for every message, even though the Reply Bot API supports Arabic, French, English, and Darija script preferences.
- The extension now detects Arabic script, common Tunisian Arabic/Darija markers, French words/diacritics, and defaults to English. It sends the detected reply language, customer-language label, Darija script, and WhatsApp channel to the existing API.
- Extension TypeScript and Chrome production build: **PASS**. Language detection is heuristic for short or mixed-language messages and should be owner-checked with Arabic/Darija, French, and English examples.
- Next: reload the extension and verify language matching with one customer message in each supported language/script; then finish public site, profile/auth, and tenant-isolation checks.

### 22 November 2026 — Public site claim alignment

- Public-site review found the hero headline called MENA AI a "digital workforce," which implies an autonomous marketing agent that is not part of the current product.
- Replaced the English, Arabic, and French hero/features headlines with current, supportable capabilities: localized posts and visuals, customer reply drafts, and content planning in one workspace. Existing copy already identifies the WhatsApp workflow as manual and paid plans/analytics as coming soon.
- Localization validation (**759 keys per language**), targeted ESLint, TypeScript, and `git diff --check`: **PASS**.
- Next: reload the extension and verify Arabic/Darija, French, and English reply matching; then finish public-site navigation/mobile, profile/auth, and tenant-isolation verification.
- Public navigation review also found the header's Customers anchor had no target, and footer company/resource/social links were placeholders pointing to `#`. Removed the dead header link and replaced footer placeholders with working feature, how-it-works, pricing, Visual Studio, sign-in, and registration destinations. Removed social icons with no configured account links.
- Targeted ESLint, TypeScript, and localization validation (**760 keys per language**): **PASS**.

### 22 November 2026 — Tenant-scope and AI usage audit

- Static review of authenticated dashboard/API queries found user scoping on account-owned records and owner-specific RLS policies in `supabase/schema.sql`; product sync uses the validated per-user sync token before admin writes. No unscoped tenant data query was found in the reviewed routes. A two-account live isolation test remains outstanding.
- Post and reply generation previously treated failed plan/usage lookups as zero usage, which could bypass free-plan limits during database errors. Both now stop with a clear 503 when the usage limit cannot be checked.
- Reply generation now also stops if it cannot load the profile retention setting or delete expired customer messages, matching the Inbox's fail-closed privacy behavior.
- Targeted ESLint, TypeScript, and `git diff --check`: **PASS**. Authenticated two-user isolation, auth redirects/session refresh, and profile save/reload still need owner verification.
- Next: test language matching in the extension, then verify profile/auth with two test accounts and finish public-site mobile/navigation checks.
