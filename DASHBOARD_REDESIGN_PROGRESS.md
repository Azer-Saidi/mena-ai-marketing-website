# MENA AI Dashboard Redesign Progress

This tracker breaks the dashboard brief into reviewable steps. Work is limited to existing routes and real integrations; unsupported capabilities remain explicit setup or Coming soon states.

## Audit

- [x] Confirm framework, routes, UI primitives, fonts, localization, auth, and data integrations.
- [x] Record current gaps and avoid inventing product or customer data.

## Step 1 - Shared dashboard foundation

- [x] Add a skip link, consistent main landmark, and one page-level heading per route.
- [x] Improve mobile navigation and its dialog behavior while reusing the shared shell.
- [x] Keep locale, theme, and account controls available on mobile.
- [x] Verify lint, type checking, and build (lint passes with 25 project warnings; touched dashboard files have no lint warnings).

## Step 2 - Honest daily dashboard

- [x] Derive setup progress from saved profile, catalog, conversations, and posts. The checklist only dismisses once its tracked items are complete.
- [x] Hide usage cards when usage data is unavailable; preserve actual usage counts when Supabase returns them.
- [x] Add real next actions, attention items, recent conversations, and upcoming content with loading, error, and empty states.
- [x] Make the dashboard's primary action and next-step card follow the first incomplete onboarding task, including drafting a reply before creating a first post.
- [x] Count catalog review needs from saved product fields; label the review screen Coming soon because no product list screen exists yet.

## Step 3 - Connected workflow and shared form patterns (in progress)

- [x] Connect profile, catalog, reply drafting, and conversation saving across existing routes and persisted records.
- [ ] Add a follow-up step only when a follow-up persistence model exists; no such model is present yet.
- [x] Preserve generated and edited reply text when generation fails; require confirmation before replacing edited replies.
- [x] Show accurate copy/save feedback and preserve conversation text when saving fails.
- [x] Add visible input labels for reply customer name and quick-add product fields; remove assumed stock and currency values.
- [x] Add a reusable accessible form feedback primitive and use it in inbox, catalog, post, and reply workflows.
- [x] Preserve conversation editor contents on failed saves, surface failed saves and clipboard writes, and label manual scheduling as a reminder.

## Step 4 - Catalog and settings coverage

- [x] Add the catalog list, search, category/status/availability filters, review filter, and sorting.
- [x] Add create, edit, deactivate, and reactivate workflows using authenticated, user-scoped product APIs.
- [x] Connect catalog products to Reply Bot with the selected product prefilled.
- [ ] Add a settings route only after settings fields and persistence exist; unsupported capabilities remain explicit.

## Step 5 - Localization and responsive review

- [x] Confirm translation key parity across English, Arabic, and French; audit RTL logical positioning in dashboard surfaces.
- [x] Review shell and catalog responsive breakpoints in source; improve inbox dialog semantics, focus handling, and small-screen scrolling.
- [ ] Verify rendered layouts and keyboard behavior in a signed-in browser at mobile, tablet, and desktop sizes.
- [x] Run the project's lint, type check, translation validation, and production build.

## Implementation notes

- Step 1 implemented in the shared shell. The mobile drawer traps Tab, closes on Escape and route change, and restores focus. The dashboard top-bar title is no longer a second h1.
- Step 2 now derives a four-item checklist from saved profile, product, reply, and post records; loads real recent conversations, no-saved-reply count, catalog freshness and missing-fact count, and upcoming scheduled posts; and includes localized quick actions plus next-action, empty, error, and loading states.
- The dashboard's primary CTA and next-step card now use the same earliest-incomplete onboarding item, so new users are guided through profile, product, first reply, and first post in checklist order.
- Step 3 started with reply generation preservation, a replacement confirmation, copy/save error states, a customer-name field, and honest quick-add product values.
- Step 4 adds `/dashboard/products` with localized desktop and mobile layouts, honest sample-data states, validation, filtering, and product actions. The API validates catalog writes and scopes updates to the signed-in user's rows.
- Step 3 now gives inbox create/edit requests visible localized success/error feedback while preserving form content on failures. Clipboard failures are surfaced in inbox, post generation, and sheet token controls. The customer name is optional and unknown names are stored/displayed as unknown rather than a fabricated named customer.
- Source review confirms the shell uses a desktop sidebar at `lg`, bottom tabs and a focus-managed More drawer below `lg`, and catalog cards below desktop with an overflow-safe table at desktop. Inbox rows, close buttons, and the visual preview action use logical RTL positioning.
- Inbox add/edit dialogs now expose dialog labels, associate inputs and labels, trap keyboard focus, close on Escape, restore focus, and scroll within short/mobile viewports.
- The signed-in dashboard routes redirect to `/login` in the available local browser session, so rendered screenshots and hands-on screen-reader review remain pending. Translation key parity passes in all three locales.
- Full lint, TypeScript, translation validation, and production build pass. Full lint reports 24 existing warnings across the project and no errors.
- The home page's no-saved-reply count now opens a filtered inbox view, and that filter can be cleared without losing its URL state.
- No policy fields, follow-up/task persistence, or settings persistence exists. The home page does not claim policy setup or follow-up status. The existing product schema has no image, variants, or per-channel inventory, so those catalog capabilities are not offered.
- Existing stack: Next.js 16 App Router, React 19, Tailwind CSS 4, local shadcn-style primitives.
- Auth and data: Supabase SSR; row-scoped tables for profiles, business profiles, products, posts, conversations, usage logs, and calendar items.
- Localization: dictionary-based English, Arabic, and French; Providers persists language and updates root lang/dir; Cairo and Amiri Arabic fonts are present.
- Existing dashboard routes: /dashboard, /profile, /reply-bot, /inbox, /post-generator, /calendar, /visuals.
