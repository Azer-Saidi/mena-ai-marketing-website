import test from 'node:test'
import assert from 'node:assert/strict'
import { buildFilterUrl, formatItemCount, formatTimeInZone, getDateTimeLocalInZone, getWeekStart, isPastDate, zonedDateTimeToIso } from '../lib/calendar/rules.mjs'

test('calendar item counts use singular and plural forms', () => {
  assert.equal(formatItemCount(1, 'en'), '1 item')
  assert.equal(formatItemCount(2, 'en'), '2 items')
  assert.equal(formatItemCount(2, 'ar'), '2 عنصران')
})

test('past dates are blocked while today is still available', () => {
  assert.equal(isPastDate('2026-11-21', '2026-11-22'), true)
  assert.equal(isPastDate('2026-11-22', '2026-11-22'), false)
})

test('week start follows configured Sunday or Monday setting', () => {
  const date = new Date(2026, 10, 25)
  assert.equal(getWeekStart(date, 0).getDate(), 22)
  assert.equal(getWeekStart(date, 1).getDate(), 23)
})

test('calendar times format in the supplied business timezone', () => {
  assert.equal(formatTimeInZone('2026-11-22T17:00:00.000Z', 'en', 'Asia/Riyadh'), '8:00 PM')
  assert.equal(getDateTimeLocalInZone('2026-11-22T17:00:00.000Z', 'Asia/Riyadh'), '2026-11-22T20:00')
  assert.equal(zonedDateTimeToIso('2026-11-22T20:00', 'Asia/Riyadh'), '2026-11-22T17:00:00.000Z')
})

test('filter state is encoded into shareable URL query parameters', () => {
  assert.equal(buildFilterUrl('/dashboard/calendar?view=week&channel=instagram', { channel: 'facebook', status: 'draft' }), '/dashboard/calendar?view=week&channel=facebook&status=draft')
  assert.equal(buildFilterUrl('/dashboard/calendar?view=week&channel=instagram', { channel: '', status: null }), '/dashboard/calendar?view=week')
})
