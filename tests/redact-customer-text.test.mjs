import assert from 'node:assert/strict'
import test from 'node:test'
import { redactCustomerText, redactProviderImagePrompt, redactProviderMessages } from '../lib/ai/redact-customer-text.mjs'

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
  const french = redactCustomerText('Mon adresse est 15 rue de Paris, Sfax. Téléphone: 22 123 456. Email: client@example.tn. Réf: CMD-2048.')
  assert.equal(french.text.includes('15 rue de Paris'), false)
  assert.equal(french.text.includes('22 123 456'), false)
  assert.equal(french.text.includes('client@example.tn'), false)
  assert.equal(french.text.includes('CMD-2048'), false)

  const arabic = redactCustomerText('عنوان التوصيل: نهج الحبيب بورقيبة 12. رقم الهاتف: ٢٢ ١٢٣ ٤٥٦.')
  assert.equal(arabic.text.includes('نهج الحبيب بورقيبة'), false)
  assert.equal(arabic.text.includes('٢٢ ١٢٣ ٤٥٦'), false)
  assert.match(arabic.text, /\[ADDRESS_REDACTED\]/)
  assert.match(arabic.text, /\[PHONE_REDACTED\]/)
})

test('redacts Tunisian Arabizi address, phone, and order reference labels', () => {
  const result = redactCustomerText('3onweni: 8 rue de Marseille, Sousse. num tel: 98 765 432. r9m commande: TN-2026-51.')
  assert.equal(result.text.includes('8 rue de Marseille'), false)
  assert.equal(result.text.includes('98 765 432'), false)
  assert.equal(result.text.includes('TN-2026-51'), false)
  assert.deepEqual(new Set(result.redactedCategories), new Set(['address_redacted', 'phone_redacted', 'order_reference_redacted']))
})

test('does not redact dates, prices, or unrelated questions as phone numbers', () => {
  const result = redactCustomerText('The promotion ends 2026-11-30. Bex costs 200 TND. Is it in stock?')
  assert.equal(result.text, 'The promotion ends 2026-11-30. Bex costs 200 TND. Is it in stock?')
  assert.deepEqual(result.redactedCategories, [])
})

test('provider boundary redacts every text message while preserving message metadata', () => {
  const result = redactProviderMessages([
    { role: 'user', content: 'Call me at +216 22 123 456 or owner@example.com', name: 'customer' },
    { role: 'assistant', content: 'Order #ORD-2048 is ready.' },
  ])
  assert.equal(result.messages[0].name, 'customer')
  assert.equal(result.messages[0].content.includes('+216 22 123 456'), false)
  assert.equal(result.messages[0].content.includes('owner@example.com'), false)
  assert.equal(result.messages[1].content.includes('ORD-2048'), false)
  assert.deepEqual(new Set(result.redactedCategories), new Set(['phone_redacted', 'email_redacted', 'order_reference_redacted']))
})

test('image provider boundary removes private values and redaction markers', () => {
  const result = redactProviderImagePrompt('Create a delivery scene for address: 12 Main Street. Customer phone: +216 22 123 456.')
  assert.equal(result.prompt.includes('12 Main Street'), false)
  assert.equal(result.prompt.includes('+216 22 123 456'), false)
  assert.equal(result.prompt.includes('_REDACTED'), false)
  assert.deepEqual(new Set(result.redactedCategories), new Set(['address_redacted', 'phone_redacted']))
})
