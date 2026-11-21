import test from 'node:test'
import assert from 'node:assert/strict'
import { getExportSize, getOfferExpiryStatus } from '../lib/visuals/rules.mjs'

test('export dimensions follow the selected social aspect ratio', () => {
  assert.deepEqual(getExportSize('square'), { width: 1080, height: 1080, platform: 'Instagram / Facebook feed' })
  assert.deepEqual(getExportSize('portrait'), { width: 1080, height: 1350, platform: 'Instagram / Facebook feed' })
  assert.deepEqual(getExportSize('story'), { width: 1080, height: 1920, platform: 'Stories / WhatsApp Status' })
  assert.deepEqual(getExportSize('unknown'), getExportSize('square'))
})

test('offer expiry warns for passed and next-48-hour end dates', () => {
  const now = Date.parse('2026-01-01T00:00:00Z')
  assert.equal(getOfferExpiryStatus('2025-12-31T23:59:59Z', now), 'expired')
  assert.equal(getOfferExpiryStatus('2026-01-02T23:59:59Z', now), 'expiring')
  assert.equal(getOfferExpiryStatus('2026-01-03T00:00:01Z', now), 'active')
  assert.equal(getOfferExpiryStatus(null, now), 'none')
})
