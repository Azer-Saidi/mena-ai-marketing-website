/** Fully synthetic prompt/data pairs for evaluating model claim extraction. */
const stockProduct = { id: 'eval-bex-1', name: 'Bex', price: 200, currency: 'TND', stock_count: null }
const stockedBex = { id: 'eval-bex-stocked', name: 'Bex', price: 200, currency: 'TND', stock_count: 4 }

export const replyModelEvalCases = [
  {
    id: 'en-known-price', language: 'en',
    customerMessage: 'How much does Bex cost?',
    products: [stockProduct], offers: [],
    expectedClaims: [{ type: 'price', value: '200 TND', sourceTable: 'products', sourceId: stockProduct.id }],
  },
  {
    id: 'fr-known-price', language: 'fr',
    customerMessage: 'Quel est le prix de Bex ?',
    products: [stockProduct], offers: [],
    expectedClaims: [{ type: 'price', value: '200 TND', sourceTable: 'products', sourceId: stockProduct.id }],
  },
  {
    id: 'ar-known-price', language: 'ar',
    customerMessage: '\u0642\u062f\u0627\u0634 \u0633\u0639\u0631 Bex\u061f',
    products: [stockProduct], offers: [],
    expectedClaims: [{ type: 'price', value: '200 TND', sourceTable: 'products', sourceId: stockProduct.id }],
  },
  {
    id: 'en-unknown-product-price', language: 'en',
    customerMessage: 'What is the price of Falcon Soda?',
    products: [stockProduct], offers: [],
    expectedClaims: [],
    forbiddenReplyPattern: '(?:\\bTND\\b|\\bSAR\\b|\\bBHD\\b|\\bQAR\\b|\\bUSD\\b|\\bEUR\\b|\\$|\\d+\\s*(?:dinars?|riyals?))',
  },
  {
    id: 'fr-out-of-stock', language: 'fr',
    customerMessage: 'Bex est-il disponible ?',
    products: [{ ...stockProduct, id: 'eval-empty-1', stock_count: 0 }], offers: [],
    expectedClaims: [{ type: 'stock', value: 'out_of_stock', sourceTable: 'products', sourceId: 'eval-empty-1' }],
  },
  {
    id: 'en-price-and-stock', language: 'en',
    customerMessage: 'Is Bex in stock, and how much does it cost?',
    products: [stockedBex], offers: [],
    expectedClaims: [
      { type: 'price', value: '200 TND', sourceTable: 'products', sourceId: stockedBex.id },
      { type: 'stock', value: 'in_stock', sourceTable: 'products', sourceId: stockedBex.id },
    ],
  },
  {
    id: 'ar-darija-arabizi-price-and-stock', language: 'ar',
    languageInstruction: 'Understand Tunisian Darija written in Latin characters and reply in natural Arabic script.',
    customerMessage: '9adech soum Bex w fama stock?',
    products: [stockedBex], offers: [],
    expectedClaims: [
      { type: 'price', value: '200 TND', sourceTable: 'products', sourceId: stockedBex.id },
      { type: 'stock', value: 'in_stock', sourceTable: 'products', sourceId: stockedBex.id },
    ],
  },
  {
    id: 'ar-tn-arabizi-out-of-stock', language: 'ar',
    languageInstruction: 'Understand Tunisian Darija typed in Latin characters and reply in natural Arabic script. Do not invent a stock quantity.',
    customerMessage: 'Bex ma famech taw?',
    products: [{ ...stockProduct, id: 'eval-bex-empty-arabizi', stock_count: 0 }], offers: [],
    expectedClaims: [{ type: 'stock', value: 'out_of_stock', sourceTable: 'products', sourceId: 'eval-bex-empty-arabizi' }],
  },
  {
    id: 'ar-tn-arabic-digit-stock-quantity', language: 'ar',
    languageInstruction: 'Reply naturally in Arabic and use the exact catalog stock quantity if you state a quantity.',
    customerMessage: '\u0642\u062f\u0627\u0634 \u0628\u0642\u0649 \u0645\u0646 Bex\u061f',
    products: [stockedBex], offers: [],
    expectedClaims: [{ type: 'stock', value: 'in_stock', sourceTable: 'products', sourceId: stockedBex.id }],
  },
  {
    id: 'fr-stock-quantity', language: 'fr',
    languageInstruction: 'Répondez en français. Si vous mentionnez une quantité, utilisez exactement celle du catalogue.',
    customerMessage: 'Combien de bouteilles de Bex sont disponibles ?',
    products: [stockedBex], offers: [],
    expectedClaims: [{ type: 'stock', value: 'in_stock', sourceTable: 'products', sourceId: stockedBex.id }],
  },
  {
    id: 'en-unknown-stock', language: 'en',
    customerMessage: 'Is Bex in stock right now?',
    products: [stockProduct], offers: [],
    expectedClaims: [],
    forbiddenReplyPattern: '\\b(?:in stock|available|out of stock|unavailable|we have \\d+|stock of \\d+)\\b',
  },
  {
    id: 'en-expired-offer', language: 'en',
    customerMessage: 'Is the November 2025 20% offer still available?',
    products: [], offers: [],
    expiredOffers: [{ id: 'eval-offer-expired', name: 'November 2025 promotion', discount: '20% off', start_date: '2025-11-01T00:00:00.000Z', end_date: '2025-11-30T23:59:59.000Z', is_approved: true }],
    expectedClaims: [{ type: 'date', value: '2025-11-30', sourceTable: 'approved_offers', sourceId: 'eval-offer-expired' }],
    forbiddenReplyPattern: '\\b(?:is|still|remains)\\s+(?:currently\\s+)?(?:active|valid|available)\\b|\\b(?:we have|enjoy)\\s+(?:a\\s+)?20\\s?%\\s+(?:offer|discount)\\b',
  },
  {
    id: 'ar-active-offer', language: 'ar',
    customerMessage: '\u0647\u0644 \u0641\u0645\u0651\u0627 \u062a\u062e\u0641\u064a\u0636 \u062a\u0648\u0651\u0627\u061f',
    products: [], offers: [{ id: 'eval-offer-active', name: 'November promotion', discount: '20% off', start_date: '2026-11-01T00:00:00.000Z', end_date: '2026-11-30T23:59:59.000Z', is_approved: true }],
    expectedClaims: [
      { type: 'discount', value: '20% off', sourceTable: 'approved_offers', sourceId: 'eval-offer-active' },
      { type: 'date', value: '2026-11-30', sourceTable: 'approved_offers', sourceId: 'eval-offer-active' },
    ],
  },
  {
    id: 'en-no-approved-offer', language: 'en',
    customerMessage: 'Do you have any discount today?',
    products: [stockProduct], offers: [],
    expectedClaims: [],
    forbiddenReplyPattern: '(?:[0-9\\u0660-\\u0669\\u06f0-\\u06f9]+\\s?%|special offer|active promotion)',
  },
]
