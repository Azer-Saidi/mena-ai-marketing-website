import test from 'node:test'
import assert from 'node:assert/strict'
import {
  detectCustomerLanguage,
  enforceReplySafety,
  filterActiveOffers,
  findUncitedClaims,
  formatWorkspaceCurrency,
  hasUnresolvedClaims,
  isPersuasiveClaimAllowed,
  isReplyApprovedForCopy,
  nextReplyStateAfterEdit,
} from '../lib/reply-bot/rules.mjs'

test('copy stays gated until the owner approves', () => {
  assert.equal(isReplyApprovedForCopy('generated'), false)
  assert.equal(isReplyApprovedForCopy('needs_review'), false)
  assert.equal(isReplyApprovedForCopy('approved'), true)
  assert.equal(isReplyApprovedForCopy('sent'), true)
})

test('editing always clears approval and requires claim review when needed', () => {
  assert.equal(nextReplyStateAfterEdit(), 'generated')
  assert.equal(hasUnresolvedClaims({ uncitedPrice: true }, false), true)
  assert.equal(hasUnresolvedClaims({ uncitedPrice: true }, true), false)
})

test('unsupported prices are flagged while catalog prices are recognized', () => {
  const products = [{ name: 'Tea', price: 12.5, currency: 'TND' }]
  assert.equal(findUncitedClaims('Tea costs 99 TND.', products).uncitedPrice, true)
  assert.equal(findUncitedClaims('Tea costs 12.5 TND.', products).uncitedPrice, false)
  assert.equal(findUncitedClaims('Tea costs 12.5 SAR.', products).uncitedPrice, true)
})

test('expired offers are excluded and never echoed into a reply', () => {
  const now = new Date('2026-11-22T12:00:00Z')
  const offers = [
    { name: 'Weekend deal', discount: '20%', is_approved: true, start_date: '2026-11-01T00:00:00Z', end_date: '2026-11-21T23:59:00Z' },
    { name: 'Current deal', discount: '10%', is_approved: true, start_date: '2026-11-21T00:00:00Z', end_date: '2026-11-25T23:59:00Z' },
  ]
  assert.deepEqual(filterActiveOffers(offers, now).map((offer) => offer.name), ['Current deal'])
  const safe = enforceReplySafety('Weekend deal gives 20% off.', { language: 'en', allOffers: offers, activeOffers: filterActiveOffers(offers, now), now })
  assert.equal(safe.includes('Weekend deal'), false)
  const echoedDiscount = enforceReplySafety('Get 20% off with us.', { language: 'en', allOffers: offers, activeOffers: filterActiveOffers(offers, now), now })
  assert.equal(echoedDiscount.includes('20%'), false)
})

test('Persuasive tone rejects unapproved discount or guarantee language', () => {
  assert.equal(isPersuasiveClaimAllowed('Try our tea today. No pressure.', []), true)
  assert.equal(isPersuasiveClaimAllowed('Get 20% off today.', []), false)
  assert.equal(isPersuasiveClaimAllowed('Results guaranteed!', []), false)
})

test('detects Arabic, Tunisian Darija scripts, French, and English', () => {
  assert.equal(detectCustomerLanguage('السلام عليكم'), 'ar')
  assert.equal(detectCustomerLanguage('شنوة السعر؟'), 'darija-ar')
  assert.equal(detectCustomerLanguage('b9adech w wa9tech livraison'), 'darija-latn')
  assert.equal(detectCustomerLanguage('Bonjour, quel est le prix ?'), 'fr')
  assert.equal(detectCustomerLanguage('How much is this?'), 'en')
})

test('currency formatting uses the workspace currency and locale', () => {
  assert.match(formatWorkspaceCurrency(25, 'TND', 'fr-TN'), /TND|DT|د\.ت/)
  assert.match(formatWorkspaceCurrency(25, 'SAR', 'ar-SA'), /SAR|ر\.س/)
})
