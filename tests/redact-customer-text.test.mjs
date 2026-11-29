import assert from 'node:assert/strict'
import test from 'node:test'
import { redactCustomerText } from '../lib/ai/redact-customer-text.mjs'

test('redacts English customer email, address, phone, and order reference', () => {
  const input = 'Deliver to my address: 12 Avenue Habib Bourguiba, Tunis. Phone: +216 22 123 456. Email: owner@example.com. Order #ORD-202611.'
  const result = redactCustomerText(input)
  assert.match(result.text, /\[ADDRESS_REDACTED\]/)
  assert.match(result.text, /\[PHONE_REDACTED\]/)
  assert.match(result.text, /\[EMAIL_REDACTED\]/)
  assert.match(result.text, /\[ORDER_REFERENCE_REDACTED\]/)
  for (const privateValue of ['12 Avenue Habib Bourguiba', '+216 22 123 456', 'owner@example.com', 'ORD-202611']) {
    assert.equal(result.text.includes(privateValue), false)
  }
  assert.deepEqual(new Set(result.redactedCategories), new Set(['email_redacted', 'order_reference_redacted', 'address_redacted', 'phone_redacted']))
  assert.match(result.text, /Deliver to my address/)
})

test('redacts French contact details and Tunisian Arabic numerals', () => {
  const french = redactCustomerText('Mon adresse est 15 rue de Paris, Sfax. Téléphone: 22 123 456. Email: client@example.tn.')
  assert.equal(french.text.includes('15 rue de Paris'), false)
  assert.equal(french.text.includes('22 123 456'), false)
  assert.equal(french.text.includes('client@example.tn'), false)

  const arabic = redactCustomerText('عنوان التوصيل: نهج الحبيب بورقيبة 12. هاتف: ٢٢ ١٢٣ ٤٥٦.')
  assert.equal(arabic.text.includes('نهج الحبيب بورقيبة'), false)
  assert.equal(arabic.text.includes('٢٢ ١٢٣ ٤٥٦'), false)
  assert.match(arabic.text, /\[ADDRESS_REDACTED\]/)
  assert.match(arabic.text, /\[PHONE_REDACTED\]/)
})

test('does not redact dates, prices, or unrelated questions as phone numbers', () => {
  const result = redactCustomerText('The promotion ends 2026-11-30. Bex costs 200 TND. Is it in stock?')
  assert.equal(result.text, 'The promotion ends 2026-11-30. Bex costs 200 TND. Is it in stock?')
  assert.deepEqual(result.redactedCategories, [])
})
