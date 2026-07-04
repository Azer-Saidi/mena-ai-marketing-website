# MENA AI Website Feature Notes

Source direction: build this as a web-first Next.js + Supabase SaaS for MENA SMEs. Ignore native mobile app work. The website should include both the public marketing site and the logged-in product dashboard.

## Product Vision

MENA AI is an AI-powered smart assistant for small and medium businesses in the Middle East and North Africa. It helps owners manage online marketing without hiring a full marketing team.

Core promise:

- Generate social media content in Arabic and English first.
- Support culturally natural MENA language, including Arabic dialect awareness.
- Help answer customer messages quickly.
- Keep customer conversations and generated content organized.
- Provide a simple dashboard for non-technical business owners.

## Website Structure

### Public Marketing Website

The public website should explain the product and convert visitors into signups.

Required sections:

- Hero with clear value proposition.
- Problem section for MENA SME pain points.
- Feature section for AI post generation, reply assistant, inbox, analytics, automations, and localization.
- How it works section.
- Pricing section with Free and Pro plans.
- Testimonials/social proof.
- Call-to-action section.
- Footer with product, company, resources, and social links.
- Email signup or waitlist capture.
- SEO-friendly landing pages and future blog/resources.

### Auth Pages

Required pages:

- Register page.
- Login page.
- Logout action.
- Password reset flow.
- Optional Google OAuth later.

### Logged-In Dashboard

The dashboard is the main product surface.

Required dashboard areas:

- Home overview.
- AI Post Generator.
- AI Reply Bot.
- Client Inbox.
- Saved Posts / Content Library.
- Usage and plan limits.
- Account and business profile settings.
- Subscription page.
- Later: analytics and automations.

## MVP Features

### 1. AI Post Generator

Users generate social posts from structured inputs.

Inputs:

- Platform: Instagram, Facebook, WhatsApp status.
- Topic or offer.
- Tone: professional, casual, friendly, humorous, persuasive, promotional.
- Target audience.
- Preferred length: short, medium, long.
- Language: Arabic and English for MVP.
- Later: French.
- Optional dialect: Egyptian, Khaleeji, Maghrebi, Levantine.

Output actions:

- Display generated post.
- Edit generated text.
- Copy to clipboard.
- Generate again.
- Save to content library.
- Later: add to content calendar.

Backend requirements:

- `/api/generate-post`
- Authenticated users only.
- Prompt formatting on server.
- OpenRouter call from the server only.
- Save generated post to Supabase.
- Track usage in `usage_logs`.
- Enforce free plan quota.

### 2. AI Reply Bot

Users paste customer messages and get suggested replies.

Inputs:

- Customer message.
- Tone/formality.
- Language.
- Optional business context.

Output:

- 3-4 suggested replies.
- Copy reply.
- Regenerate with different tone.
- Save reply into a conversation.

Backend requirements:

- `/api/generate-reply`
- Auth required.
- Usage logging.
- Save optional conversation entry.

### 3. Simple Client Inbox

Manual inbox for MVP. No WhatsApp/Instagram direct integration yet.

Features:

- Add customer name.
- Add customer message.
- Save AI-generated reply.
- Search conversations by name, keyword, or date.
- Filter by channel or tag.
- Open conversation detail view.
- Edit/delete conversation logs.

Later integrations:

- WhatsApp Business API.
- Instagram Direct.
- Facebook Messenger.

### 4. Weekly AI Digest Automation

Weekly email with content ideas.

MVP implementation:

- n8n workflow runs weekly.
- Fetch users/business profiles from Supabase.
- Generate weekly post ideas.
- Send email through Resend.

Website requirements:

- User setting to enable/disable digest.
- Store user email and business profile.
- Later: digest preferences.

### 5. Business Profile Setup

The AI should know the user's business.

Fields:

- Business name.
- Industry/category.
- Country/city.
- Target customers.
- Brand tone.
- Primary language.
- Arabic dialect preference.
- Social handles.
- WhatsApp number.
- Business description.

This profile should influence AI prompts.

## Localization Features

Required:

- English UI.
- Arabic UI with RTL layout.
- French UI later for Maghreb markets.
- Language switcher.
- RTL-safe layouts.
- Arabic font support.
- AI outputs that respect language and local culture.

AI content languages:

- MVP: Arabic and English.
- Post-MVP: French.
- Dialects: Egyptian, Khaleeji, Maghrebi, Levantine.

## Monetization Features

### Free Plan

Suggested limits:

- 10 AI-generated posts per month.
- Basic AI reply suggestions.
- Manual inbox.
- Limited content templates.

### Pro Plan

Suggested price:

- $19/month.

Features:

- Higher or unlimited post generation.
- Advanced reply suggestions.
- Full template library.
- Enhanced inbox.
- Tags and search.
- Weekly digest.
- Priority support.

### Custom Setup Service

Manual service offer:

- One-time setup fee.
- Business profile setup.
- Social media profile review.
- 1-month content calendar.
- Training session.

Website needs:

- Pricing CTA.
- Contact sales/custom setup form.
- Later Stripe Checkout.

## Future Website Features

### Analytics Dashboard

Later feature after MVP.

Possible metrics:

- Generated posts count.
- Saved posts.
- Reply count.
- Inbox conversations.
- Usage by month.
- Social performance once APIs are integrated.
- Clicks on WhatsApp links.
- Inquiry conversion rate.

### Content Calendar

Later feature.

Features:

- Save post ideas to dates.
- Calendar view.
- Status: draft, scheduled, published.
- Add reminders.
- Later automated publishing.

### Template Library

Reusable prompt/content templates:

- Ramadan promotion.
- New product launch.
- Discount announcement.
- Customer review post.
- Restaurant daily special.
- Beauty salon appointment promo.
- E-commerce product caption.
- Real estate listing.
- Service provider offer.

### WhatsApp Lead Magnet Tools

Website growth tools:

- WhatsApp link generator.
- Pre-filled message builder.
- QR code generation.
- Track clicks.
- Show analytics.

### Browser Extension

Later product extension:

- Inject AI Reply button into WhatsApp Web.
- Later Instagram DMs.
- Use website account/session.
- Generate replies without leaving chat.

### Visual AI Studio

Later feature:

- Generate simple branded visuals.
- Correct Arabic typography.
- RTL text overlays.
- Brand colors.
- Export social-size images.

### Blog / SEO Engine

Public website content:

- Social media tips for MENA SMEs.
- Arabic marketing guides.
- WhatsApp business growth guides.
- AI content examples.
- Dialect-specific content guides.
- Free tools as lead magnets.

## Technical Website Stack

Current direction:

- Next.js App Router.
- TypeScript.
- Tailwind CSS.
- Supabase Auth.
- Supabase PostgreSQL.
- Supabase Row Level Security.
- Next.js API routes for AI calls.
- OpenRouter AI by default.
- Optional Ollama local provider for offline/free local development.
- Optional OpenAI provider later if needed.
- n8n self-hosted automation.
- Resend for email.
- Stripe for subscriptions later.
- Vercel hosting.
- Vercel Analytics and later Plausible.
- Sentry later for error monitoring.

## Database Tables Needed

Current core tables:

- `profiles`
- `posts`
- `conversations`
- `usage_logs`

Likely next tables:

- `business_profiles`
- `subscriptions`
- `content_templates`
- `digest_preferences`
- `content_calendar_items`
- `whatsapp_links`
- `feedback`

## Build Order

### Phase 1: Foundation

- Finish Supabase auth setup.
- Run Supabase schema.
- Protect dashboard.
- Add business profile onboarding.
- Add account settings.

### Phase 2: First Functional AI Feature

- Build `/api/generate-post`.
- Connect dashboard post generator to API.
- Save generated posts.
- Add copy/save/generate-again.
- Enforce free usage quota.

### Phase 3: Reply Bot + Inbox

- Build `/api/generate-reply`.
- Add Reply Bot page.
- Add conversation saving.
- Add inbox list/search/detail.

### Phase 4: Automation

- Add digest preferences.
- Prepare user data for n8n.
- Build weekly digest workflow.
- Send with Resend.

### Phase 5: Monetization

- Add pricing/subscription page in app.
- Add Stripe Checkout.
- Add webhook handler.
- Add plan limits.

### Phase 6: Growth Features

- Add content templates.
- Add WhatsApp link generator.
- Add SEO blog/resources.
- Add analytics dashboard.
- Add French localization.

## Current Website Status

Already started:

- Marketing landing page exists.
- Dashboard route exists.
- Auth routes exist.
- Supabase env file exists.
- Supabase schema draft exists.
- Post Generator UI scaffold exists.

Immediate next practical tasks:

1. Run `supabase/schema.sql` in Supabase SQL Editor.
2. Confirm register/login works.
3. Add business profile onboarding.
4. Build `/api/generate-post` with OpenRouter.
5. Connect the Post Generator UI to the backend.
