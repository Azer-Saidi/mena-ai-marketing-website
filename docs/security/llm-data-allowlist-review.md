# AI Provider Data Allowlist Review

Status: engineering inventory prepared; founder/privacy review still required.

This document records what the current generation workflows send to AI providers. It separates structured business facts from free text entered by an owner or customer. The synthetic redaction tests are regression checks only; they do not prove that every personal identifier will be detected.

## Data sent by workflow

| Workflow | Provider-bound content | Purpose and current handling |
| --- | --- | --- |
| Reply Bot | Customer message; reply language/tone; optional owner-provided context; profile fields; selected active products; approved offers | The final provider adapter redacts common email, phone, address, and order-reference patterns. Product/offer/profile record IDs stay in this prompt so the model can attach source references to claims. The customer name is not sent. |
| Post Generator | Topic, audience, platform, tone, language, length; profile facts; optional campaign brief; linked product/offer facts | Prompt-bound text is redacted. Internal source labels/record IDs and update timestamps are omitted from model context. The server separately keeps source references for freshness checks. |
| Visual Studio | User image prompt and selected style | Prompt is redacted before the image provider call. Redaction placeholders are removed so they are not rendered as image text. No account logo or uploaded product image is sent by the current generation request. |

## Structured profile fields currently allowlisted

The shared serializer can include `business_name`, `industry`, `country`, `city`, `target_customers`, `brand_tone`, `primary_language`, `arabic_dialect`, `business_description`, `operating_hours`, `avoid_mentioning`, and `currency`.

For Reply Bot, the profile query also loads `customer_message_retention_days`, but the serializer does not send it to the model. Phone numbers, social handles, logo URLs, sheet URLs, and street addresses are not included by the serializer. Product context includes name, price, currency, stock count/status, and category; SKU and internal notes are excluded. Only approved offers are included, with name, discount, dates, and whether they are active at generation time.

## Free-text and persistence considerations

- `target_customers`, `business_description`, `operating_hours`, and `avoid_mentioning` are owner-entered text and currently have no explicit maximum length at the AI context serializer.
- Reply Bot's optional owner-provided context is arbitrary free text. It is marked unverified in the prompt, redacted before provider use, and currently included in `reply_sources` with the saved conversation so owners can review/edit grounding later.
- Customer messages are sent after pattern-based redaction. The original message may still be stored in the conversation according to the existing privacy mode and retention settings; prompt redaction does not change storage behavior.
- AI run records store redaction categories and operational metadata, not raw prompts.

## Recommended decisions

1. Keep the fields needed to write localized content: business name, industry, country/city, language/dialect, brand tone, product facts, and approved offers.
2. Approve or remove the four owner-entered profile text fields (`target_customers`, `business_description`, `operating_hours`, `avoid_mentioning`) for each workflow. They can contain personal details or instructions and are not bounded today.
3. Decide whether owner-provided Reply Bot context should continue to be stored with conversation source snapshots. If retained, keep the UI disclosure explicit and set a maximum length.
4. Confirm that current provider processing and retention terms are acceptable before real customer data is used. This inventory does not replace legal/privacy review.

## Review checklist

- [ ] Founder approves the fields sent per workflow.
- [ ] Founder confirms whether unverified owner context may be sent and stored.
- [ ] Privacy/legal reviewer checks provider terms and retention expectations.
- [ ] Native Tunisian Darija reviewer evaluates the test prompts/replies before Darija is claimed as production quality.
