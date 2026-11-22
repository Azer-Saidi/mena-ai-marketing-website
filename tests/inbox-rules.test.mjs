import test from 'node:test'
import assert from 'node:assert/strict'
import { canApproveInboxReply, canCopyInboxReply, expiredOfferWarning, shouldDeleteTestData, shouldShowConversation, updateInboxQuery } from '../lib/inbox/rules.mjs'

test('copy is blocked until a reply is approved', () => {
  assert.equal(canCopyInboxReply('generated'), false)
  assert.equal(canCopyInboxReply('needs_review'), false)
  assert.equal(canCopyInboxReply('approved'), true)
  assert.equal(canCopyInboxReply('sent'), true)
})

test('unsourced claims require confirmation and expired offers still block approval', () => {
  assert.equal(canApproveInboxReply({ uncitedPrice: true }, false), false)
  assert.equal(canApproveInboxReply({ uncitedPrice: true }, true), true)
  assert.equal(canApproveInboxReply({}, true, true), false)
})

test('expired offers are surfaced as warnings when message or reply mentions them', () => {
  const now = new Date('2026-11-22T12:00:00Z')
  const offers = [{ name: 'Weekend deal', discount: '20%', end_date: '2026-11-21T23:59:00Z', is_approved: true }]
  assert.deepEqual(expiredOfferWarning('Is Weekend deal still active?', '', offers, now), { name: 'Weekend deal', end_date: offers[0].end_date })
  assert.equal(expiredOfferWarning('Hi', 'Welcome!', offers, now), null)
})

test('test conversations stay hidden unless explicitly requested', () => {
  assert.equal(shouldShowConversation('test'), false)
  assert.equal(shouldShowConversation('test', true), true)
  assert.equal(shouldShowConversation('manual'), true)
})

test('bulk test deletion requires confirmation and at least one test row', () => {
  assert.equal(shouldDeleteTestData(false, 3), false)
  assert.equal(shouldDeleteTestData(true, 0), false)
  assert.equal(shouldDeleteTestData(true, 3), true)
})

test('URL filters update while preserving unrelated query state', () => {
  assert.equal(updateInboxQuery('?tab=inbox&channel=all', { channel: 'whatsapp', status: 'approved', showTest: 'true' }), 'tab=inbox&channel=whatsapp&status=approved&showTest=true')
  assert.equal(updateInboxQuery('?q=vodka&status=sent', { status: null }), 'q=vodka')
})
