# MENA AI: Product Direction and Feature Gap Plan

**Status:** Reworked against the clarified product objective and current public research
**Product ambition:** Serve small businesses across MENA
**Priority markets for validation:** Saudi Arabia, Bahrain, Qatar
**Last reviewed:** 21 November 2026

## 1. Product objective

> **Help small businesses plan, run, and improve their marketing from one practical platform they return to regularly.**

MENA AI should bring together the marketing services and work a business needs: strategy, campaigns, content, channel activity, customer follow-up, and performance learning. AI posts, visuals, replies, and an inbox can support that system; none of them alone is the whole product.

The customer outcome is better, more consistent marketing that helps the business reach its goals. Sales growth, time saved, and campaign improvement are outcomes to measure in pilots—not promises to make before evidence exists.

### Product hypothesis

Small businesses may be coordinating separate tools, freelancers, agencies, and manual processes to decide what marketing to do, create campaigns, reach customers, and judge results. MENA AI could connect the parts that owners repeatedly need and guide them through a useful cycle:

```text
Set a business goal
  → choose an audience, offer, and plan
  → create campaign assets
  → publish, advertise, or hand off the work
  → capture leads and results
  → learn and choose the next action
```

This hypothesis needs validation. Research shows marketing support is important in Saudi Arabia and digital marketing tools matter in Bahrain and Qatar. It does not yet prove that tool fragmentation is a common pain, which parts owners want in one platform, or what will make them pay and return.

## AI direction: LLM → RAG → agentic marketing assistant

The long-term direction is an LLM-powered marketing platform that understands each business, can find the right approved context, and eventually helps complete marketing work through controlled tools. RAG and agentic capabilities should grow out of the marketing workflow; they are not separate features to add for trend value.

### Stage 1 — Reliable LLM workflows

Use LLMs for bounded tasks already aligned with the product: campaign planning, localized content drafts, visual briefs, and customer-engagement drafts. Ground outputs in the selected goal, market, audience, offer, brand voice, and verified business facts. Keep drafts editable and show missing or uncertain facts instead of inventing them.

### Stage 2 — RAG over business-approved knowledge

Add retrieval when the assistant needs to find relevant context across a growing body of business information. Candidate sources include:

- Approved brand voice, positioning, customer segments, and marketing goals.
- Current products/services, offers, prices, and policies.
- Past campaigns, content, owner feedback, and recorded outcomes.
- Market-specific campaign guidance or reference materials the business has selected or MENA AI has vetted.

Return the source or record used for important recommendations and factual claims. Respect workspace access, source freshness, deletion, and country/language metadata. Separate a business's private information from public market knowledge. Structured values such as current price, budget, and campaign status should be read from their source of truth rather than guessed from semantic search.

Before expanding RAG, measure retrieval relevance, factual support, stale-data handling, and output quality across Arabic, English, French, and validated market dialects. RAG does not guarantee correct answers; it needs good source data, retrieval evaluation, and a clear fallback when support is missing.

### Stage 3 — Workflow-based marketing copilot

Connect bounded AI steps through predictable product workflows: clarify the campaign goal, gather relevant business context, draft a plan, check it against constraints, generate assets, and prepare the calendar/tasks. Show the owner what the system used and what needs review. Prefer a simple fixed workflow when the steps are known.

### Stage 4 — Agentic AI with scoped actions

After the workflows are reliable, let an agent use a small, explicit set of marketing tools to move work forward—for example, inspect campaign results, identify a gap, draft the next campaign, and prepare content/calendar tasks. Start with read-only analysis and draft creation. Expand autonomy only when customer value and reliability are measured.

Require owner approval before external or consequential actions, including publishing, sending customer messages, changing live offers, committing ad spend, or modifying connected accounts. Keep permission checks in the application, show a preview, record the action and source data, use clear stop limits, handle retries safely, and allow the owner to cancel or correct work.

Do not begin with a fully autonomous “run all my marketing” agent. Agent systems can add latency, cost, and compounding errors; use them only where flexible tool use measurably improves a real customer task. [Anthropic's agent design guidance](https://www.anthropic.com/research/building-effective-agents) recommends starting with the simplest approach and adding agentic complexity when the task benefits from it.

## 2. Scope and product boundaries

### In the product's center

- Marketing strategy and practical campaign planning.
- Localized content and creative production tied to a goal, audience, offer, and channel.
- Calendar and campaign work management.
- Channel execution through verified integrations or explicit user-controlled handoffs.
- Lead and customer follow-up when it supports marketing outcomes.
- Clear performance tracking from connected or owner-entered data.
- Next-step recommendations grounded in the business's real activity.
- Country, language, currency, channel, and partner adaptations for MENA markets.

### Supporting capabilities

- Business profile and brand context.
- Product/service facts when campaigns need accurate prices, offers, or availability.
- AI-generated customer replies as one customer-engagement workflow.
- Visual generation and saved reusable content.
- Templates and guided onboarding for a small number of validated business segments.

### Out of scope until customer evidence supports it

- Building a general CRM, inventory/warehouse system, accounting package, payroll product, POS, payment processor, delivery system, or full ERP.
- A large generic automation builder or a promise to connect every service.
- Native mobile applications before the mobile web workflow is validated.
- Replacing agencies, consultants, or government support programs wholesale.
- Automatic posting or sending messages where an approved, reliable integration is not in place.

Keep adjacent systems as integrations or handoffs when users need them. Do not add a feature simply because it could fit inside an “all-in-one” suite.

## 3. Market evidence and product implications

Research details, caveats, and source links are in [MENA_AI_MARKET_RESEARCH_SAUDI_BAHRAIN_QATAR.md](MENA_AI_MARKET_RESEARCH_SAUDI_BAHRAIN_QATAR.md).

| Market | Public signal | Product implication to test |
|---|---|---|
| Saudi Arabia | Monsha'at reported advertising and marketing support as the most requested service in an SME needs survey (38%). It counted 39,366 active e-commerce registrations in Q2 2025. | Find out what “marketing support” means in practice: strategy, content, paid ads, influencers, execution, or measurement. Test one vertical and city before building a broad suite. |
| Bahrain | Tamkeen supports digital tool adoption and currently lists subsidized Zoho One (45+ business apps) and DOO (AI engagement, WhatsApp/Instagram replies, marketing, and analytics). Its 2026 program can support up to 50% of eligible software/service costs under program rules. | Generic “all-in-one tools” and AI replies already overlap with supported offerings. Differentiate on a localized marketing plan-to-performance workflow, onboarding, and partnerships; assess Tamkeen eligibility. |
| Qatar | GEM Qatar 2024/2025 reports social media as very important to daily operations for 85.3% of early-stage and 80.2% of established entrepreneurs; data analytics is very important for strategy for roughly 64% in each group. | Test a campaign workspace that connects channel activity to business goals and next actions. Confirm data access and the analytics owners actually trust. |
| Wider MENA | The three priority markets have different support systems, adoption, customer channels, and business context. | Reuse the core workflow but localize market setup, language, channels, partners, legal requirements, and integrations. Do not treat GCC findings as proof for all MENA countries. |

These are ecosystem signals and stated priorities, not proof of product-market fit or willingness to subscribe to MENA AI.

## 4. Current product baseline

The repository currently contains routes/components for:

- Business profile and onboarding.
- AI post generation and visual generation.
- AI reply generation, manual inbox, and a WhatsApp browser-extension connection direction.
- Content calendar, product catalog/sync, dashboard, authentication, and public marketing site.

This is a code-presence inventory based on the current project structure. It is **not** a claim that every workflow is production-ready, integrated with third-party channels, or validated with customers. Keep those distinctions visible in the product and on the website.

### Main strategic gap

The current feature set has several useful marketing building blocks, but the product path is still organized around separate tools (generate a post, generate a reply, manage products, view a calendar). The major gap is connecting them into a goal-based marketing workflow that:

1. Starts from the owner's goal and business context.
2. Guides a campaign from idea through execution.
3. Shows what happened using real, attributable data.
4. Helps the owner decide what to do next.

## 5. Prioritized product gaps

### P0 — Trust, positioning, and localization

Do these before promoting the broader platform promise.

- Rewrite the product story around marketing planning, execution, and improvement—not only AI replies or content generation.
- Make every website card, demo, screenshot, statistic, integration claim, testimonial, and pricing statement match what works today.
- Label sample content and demo data clearly; remove unsupported customer outcomes and mock metrics.
- Repair Arabic/French text, RTL behavior, and localized visuals. Review Saudi, Bahraini, Qatari, and other MENA language examples with fluent speakers from the intended market.
- State exactly which channels are connected, which steps are manual, and what the user must publish or approve themselves.
- Show actual plan limits, billing terms, supported markets, and a real contact/support path.
- Explain how business information is used by AI and how users control or delete it.

**Done when:** A target owner can tell what MENA AI does today, what is a sample, and how it helps their marketing without relying on roadmap claims.

### P1 — One guided marketing outcome in the first session

Add a concise onboarding path that asks for only the context required to make a useful first marketing plan:

- Country/market and business type.
- Business goal and target audience.
- Main product/service or current offer.
- Brand tone and output language(s).
- Channels the owner actually uses.
- Optional constraints such as budget, team capacity, or campaign dates.

Then guide the owner to a first campaign brief with a suggested goal, audience, offer, channels, content tasks, and simple success measure. Let them edit everything. Save the result as a campaign workspace and make the next action obvious.

Do not ask for a full business dossier before showing value. Let users skip fields that are not needed for their chosen campaign.

### P2 — Connect planning, content, and execution

Make the campaign the central work unit that connects current features:

1. **Campaign brief:** goal, audience, offer, country, dates, budget (optional), and success measure.
2. **Plan:** recommended actions, channel mix, and a realistic schedule the owner can edit.
3. **Assets:** generate and revise captions, copy, visual briefs, and customer replies from the campaign and approved business facts.
4. **Calendar/tasks:** place campaign work on the calendar with owners and due dates where needed.
5. **Execution:** publish through verified integrations, or provide a clear copy/download/checklist handoff when no integration exists.
6. **Results:** collect verified platform data where possible; otherwise allow transparent manual entry for reach, inquiries, leads, sales, and spend.
7. **Review:** summarize what was entered/connected, what cannot be concluded, and one or two useful next steps.

Do not invent reach, engagement, leads, sales, return on ad spend, or causal campaign impact. Distinguish connected metrics, owner-entered results, and AI recommendations.

### P3 — Give owners a reason to return

Retention should come from completing the marketing cycle, not a pile of notifications.

- A weekly or monthly campaign review using only recorded/connected data.
- A “next best marketing action” grounded in the owner's goals, schedule, and actual results.
- A reusable campaign library with editable templates and previous outcomes.
- A local marketing calendar for relevant market dates, with dates checked and editable by the owner.
- A practical upcoming-work view: campaign tasks, scheduled content, follow-ups, and review dates.
- Optional opt-in summaries and reminders with frequency controls, quiet hours, unsubscribe, and failure handling.

Test whether owners return because of plans, production, measurement, or expert help. Do not presume which retention loop matters.

### P4 — Measurement and integrations, after discovery

- Ask owners which channels/tools they use most and what data they can access.
- Prioritize a small number of reliable integrations requested by the first customer segment.
- Begin with exports, links, or user-confirmed handoffs when APIs are unavailable.
- Provide source, freshness, and permission indicators for imported metrics.
- Allow owner-entered results with clear labels and date ranges.
- Add attribution only when the data supports it; show unknowns instead of false precision.
- Review each platform's API, publishing, messaging, ad, and data-retention requirements before committing.

### P5 — RAG and agentic capabilities, after the core workflow is trusted

- Build RAG only around business knowledge and historical campaign context that improves a validated workflow.
- Attach source references to important generated recommendations and mark missing or outdated context.
- Evaluate accuracy, retrieval, localization, latency, cost, and failure behavior before release.
- Introduce agent tools as narrow app actions with per-workspace authorization and explicit input/output schemas.
- Start agents in read-only/recommendation mode, then draft mode; require confirmation for publishing, messaging, spend, and other external changes.
- Log agent plans, tool calls, results, approval decisions, and errors in a way owners and support can inspect.
- Set action/iteration limits and make retries idempotent; preserve drafts when a tool fails.
- Keep business-data isolation and deletion guarantees across indexes, caches, traces, and provider requests.
- Do not let the model decide permissions, access other tenants' information, or silently perform an irreversible external action.

## 6. Conversion and packaging

### Website positioning to test

Lead with the owner's marketing outcome, for example:

> **Plan and run your marketing from one workspace.** Turn your business goals into localized campaigns, ready-to-edit content, and clear next steps.

This is positioning to test, not a final claim. The page should show one honest campaign workflow from goal to next action, using clearly labeled sample data until real customer evidence is available.

### Conversion path

1. Landing page explains the target business and practical marketing outcome.
2. Interactive demo lets a visitor create or inspect one sample campaign without pretending it is connected to a real account.
3. Signup asks for minimum setup information.
4. First-use flow creates a real campaign draft tied to the owner's market and goal.
5. The workspace guides creation and execution, with clear manual steps when integrations are not available.
6. A review surface shows only measured activity and proposes a next action.
7. A clear support path helps owners finish setup and give product feedback.

### Pricing tests

- Interview owners about their current marketing spend: tools, agencies, freelancers, ads, and services.
- Learn whether they prefer self-serve software, guided setup, expert services, or a hybrid offer.
- Test a small paid pilot tied to one campaign workflow before designing a broad tier matrix.
- Show currency, billing interval, limits, trial terms, cancellation, and included channels clearly.
- In Bahrain, explore eligibility and partner routes through Tamkeen; do not assume the subsidy automatically covers MENA AI.
- Avoid “unlimited” and guaranteed growth claims until provider costs, abuse controls, and outcome evidence are known.

## 7. Customer discovery plan

### First validation round

Recruit five owners in each of Saudi Arabia, Bahrain, and Qatar. Keep the business segment comparable across markets for one set of conversations, then repeat with a different segment if the workflow differs. Use local introductions, SME networks, service providers, and in-person or voice conversations; cold email alone is not enough.

Ask about the last marketing effort before presenting MENA AI:

1. What was the goal, and how did you decide what to do?
2. Which channels, tools, services, agencies, or people were involved?
3. How did the plan become actual content, ads, or customer outreach?
4. What did the owner spend, and what results can they point to?
5. What gets repeated each week/month? What slows down or gets dropped?
6. Where is the same information copied or managed in more than one place?
7. Which work would they want in one workspace—and what would they keep elsewhere?
8. What would make the platform useful every week/month?
9. Would they try it on a real campaign? What would need to be true before paying?

Record concrete examples, frequency, current workaround, spend, outcome, language, objections, and any permission to follow up. Separate “sounds useful” from an actual commitment to use or pay.

### Evidence threshold before expanding the build

Proceed with a workflow when multiple owners in the same segment independently describe a similar recurring job, show a costly workaround, can identify a result they need, and agree to test a prototype or paid pilot. If owners prefer agency/advisor help, test a product-plus-service model before investing in a self-serve suite.

## 8. Success measures

Start with observable behavior and avoid vanity measures.

- Visitor-to-signup and signup-to-first-campaign completion.
- Time from signup to a campaign the owner accepts and can act on.
- Campaign completion rate: planned tasks completed or explicitly skipped.
- Repeat weekly/monthly active use tied to campaign planning or review.
- Percentage of campaigns with a recorded or connected outcome.
- Owner corrections to generated content and factual errors.
- Pilot conversion and renewal, by country and segment.
- Support requests, integration failures, and onboarding drop-off.
- Customer-reported time/spend saved only when captured with a defined method.

Do not use “more sales” as a product metric unless source, time period, baseline, and attribution method are clear.

## 9. Delivery sequence

### Stage A — Make the promise truthful

Audit the current app and public site; correct unsupported claims and localized errors; distinguish available features from concepts; make the demo and contact path work.

### Stage B — Validate the campaign job

Interview owners across Saudi Arabia, Bahrain, and Qatar; select one segment and one repeated job; prototype campaign planning through review; test the language, data, and integrations owners expect.

### Stage C — Build the connected workflow

Connect the business profile, post/visual tools, calendar, and only the validated adjacent capabilities through a campaign workspace. Keep unsupported channel steps explicit and user-controlled.

### Stage D — Prove repeat value and payment

Run a small market-specific pilot. Measure campaign completion, repeat use, outcomes, owner trust, support effort, and willingness to pay. Decide whether the next investment is analytics, publishing, partner services, or another workflow based on pilot evidence.

### Stage E — Add grounded AI, then controlled agent actions

Measure whether LLM workflows and RAG improve campaign quality, owner trust, and repeat use. Start with recommendations and drafts; expand to tool actions only when evaluations and pilots show reliable value and the owner remains in control.

### Stage F — Expand country by country

Localize the validated core for additional MENA markets. Before launch in each country, verify channel availability, dialect/content quality, currencies, privacy/marketing rules, support programs, and local integrations with current sources and local businesses.

## 10. Explicitly removed from the previous draft

These ideas were cut from the main roadmap because they pull the product toward general business operations rather than the stated marketing-platform goal:

- Inventory and reorder management as a standalone module.
- Orders, delivery, bookings, returns, and operations workflows.
- Accounting, expenses, margins, invoices, payroll, and payment processing.
- General team management, audit logs, business notebook, or CRM expansion beyond marketing leads/follow-ups.
- A broad “ask my business” assistant and natural-language control layer before a validated core workflow.
- n8n architecture and automation recipes as product strategy.
- A long list of speculative integrations and “often-forgotten” features.

Some can return later if research proves they are necessary to complete a marketing outcome. Prefer integrations and focused handoffs over building them as separate MENA AI products.

## 11. Research sources

- Saudi Monsha'at, SME needs survey summary, 6 July 2025: marketing/advertising support was requested by 38%. [Source](https://www.monshaat.gov.sa/en/node/331103)
- Saudi Monsha'at, SME Monitor Q2 2025: 39,366 active e-commerce registrations. [PDF](https://www.monshaat.gov.sa/sites/default/files/2025-09/V5.0%20Monsha%27at%20SMEM%20Report%20-%20Q2-25.pdf)
- Saudi Monsha'at, E-commerce Programs and Services. [Source](https://www.monshaat.gov.sa/en/ecommerce)
- Tamkeen Bahrain, Digital Tools directory (Zoho One and DOO). [Source](https://tamkeen.bh/en/digital-tools/)
- Tamkeen Bahrain, Digital Enablement and AI Program, 30 September 2026. [Source](https://tamkeen.bh/en/digital-enablement-program/)
- Tamkeen Bahrain, Isteshara Advisory Program, 19 November 2026. [Source](https://tamkeen.bh/en/isteshara-advisory-program/)
- Qatar Development Bank / GEM, GEM Qatar National Report 2024/2025. [PDF](https://www.qdb.qa/-/media/qdbapp/publications-pdf/gem-qatar-2024-2025-en.pdf)
- Qatar MCIT, Digital Leap SME report, July 2024. [PDF](https://www.mcit.gov.qa/wp-content/uploads/sites/4/2025/01/digital_leap_the_transformational_journey_for_smes_-_july_2024_0.pdf)
- Anthropic, “Building Effective AI Agents,” practical guidance on choosing simple workflows versus agents, retrieval/tool augmentation, and human checkpoints. [Article](https://www.anthropic.com/research/building-effective-agents)
