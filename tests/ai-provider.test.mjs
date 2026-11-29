import assert from 'node:assert/strict'
import test from 'node:test'
import { generateCloudflareImages } from '../lib/ai/cloudflare-image-core.mjs'
import { generateTextWithProvider } from '../lib/ai/text-provider-core.mjs'

const config = { apiToken: 'test-token', accountId: 'test-account', model: '@cf/black-forest-labs/flux-1-schnell' }
const imageResponse = (image) => new Response(JSON.stringify({ result: { image } }), { status: 200 })
const textConfig = (provider = 'openrouter') => ({
  provider,
  model: 'test-model',
  apiKey: 'test-key',
  endpoint: provider === 'gemini'
    ? 'https://generativelanguage.googleapis.com/v1beta/models'
    : provider === 'ollama'
      ? 'http://127.0.0.1:11434/api/generate'
      : 'https://provider.example/v1/chat/completions',
})

test('Cloudflare image adapter returns a generated image without contacting the provider', async () => {
  let requestBody
  const result = await generateCloudflareImages({
    prompt: 'A test product photo',
    count: 1,
    config,
    fetcher: async (_url, init) => {
      requestBody = JSON.parse(init.body)
      return imageResponse('dGVzdA==')
    },
  })

  assert.deepEqual(result.images, ['data:image/jpeg;base64,dGVzdA=='])
  assert.equal(result.model, `cloudflare:${config.model}`)
  assert.equal(result.warning, null)
  assert.equal(requestBody.prompt, 'A test product photo')
})

test('Cloudflare image adapter retries a transient rate limit then succeeds', async () => {
  let calls = 0
  const result = await generateCloudflareImages({
    prompt: 'test',
    config,
    fetcher: async () => ++calls === 1
      ? new Response('{}', { status: 429 })
      : imageResponse('dGVzdA=='),
  })

  assert.equal(calls, 2)
  assert.equal(result.images.length, 1)
})

test('Cloudflare image adapter preserves completed variations when a later one fails', async () => {
  let calls = 0
  const result = await generateCloudflareImages({
    prompt: 'test',
    count: 2,
    config,
    fetcher: async () => ++calls === 1
      ? imageResponse('dGVzdA==')
      : new Response('{}', { status: 403 }),
  })

  assert.equal(result.images.length, 1)
  assert.match(result.warning, /Generated 1 of 2/)
  assert.equal(calls, 2)
})

test('Cloudflare image adapter maps provider configuration errors without retrying', async () => {
  let calls = 0
  await assert.rejects(
    generateCloudflareImages({
      prompt: 'test',
      config,
      fetcher: async () => { calls += 1; return new Response('{}', { status: 403 }) },
    }),
    (error) => error.code === 'AI_CONFIGURATION_ERROR',
  )
  assert.equal(calls, 1)
})

test('Cloudflare image adapter retries transient server errors at most twice', async () => {
  let calls = 0
  await assert.rejects(
    generateCloudflareImages({
      prompt: 'test',
      config,
      fetcher: async () => { calls += 1; return new Response('{}', { status: 503 }) },
    }),
    (error) => error.code === 'GENERATE_IMAGE_FAILED',
  )
  assert.equal(calls, 3)
})

test('Cloudflare image adapter maps a malformed provider payload', async () => {
  await assert.rejects(
    generateCloudflareImages({ prompt: 'test', config, fetcher: async () => new Response('{}') }),
    (error) => error.code === 'AI_MALFORMED_RESPONSE',
  )
})

test('Cloudflare image adapter enforces the total timeout', async () => {
  let calls = 0
  await assert.rejects(
    generateCloudflareImages({
      prompt: 'test',
      config,
      timeoutMs: 10,
      fetcher: async () => {
        calls += 1
        throw new DOMException('timeout', 'TimeoutError')
      },
    }),
    (error) => error.code === 'GENERATE_IMAGE_FAILED',
  )
  assert.equal(calls, 1)
})

test('Cloudflare image adapter rejects unsupported size and invalid count', async () => {
  await assert.rejects(generateCloudflareImages({ prompt: 'test', size: 'square', config }))
  await assert.rejects(generateCloudflareImages({ prompt: 'test', count: 5, config }))
})

test('text adapter normalizes OpenAI-compatible requests and responses', async () => {
  let request
  const result = await generateTextWithProvider({
    config: textConfig(),
    input: {
      messages: [{ role: 'system', content: 'system text' }, { role: 'user', content: 'user text' }],
      temperature: 0.4,
      maxOutputTokens: 300,
      siteUrl: 'https://mena.example',
      outputSchema: { name: 'reply', schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } },
    },
    fetcher: async (url, init) => {
      request = { url, init, body: JSON.parse(init.body) }
      return new Response(JSON.stringify({ choices: [{ message: { content: ' generated text ' } }] }))
    },
  })

  assert.equal(result.text, 'generated text')
  assert.equal(result.model, 'test-model')
  assert.equal(request.body.messages[0].content, 'system text')
  assert.equal(request.body.messages[1].content, 'user text')
  assert.equal(request.body.max_tokens, 300)
  assert.equal(request.init.headers['HTTP-Referer'], 'https://mena.example')
  assert.equal(request.body.response_format.json_schema.name, 'reply')
})

test('text adapter normalizes Gemini response content', async () => {
  let requestBody
  const result = await generateTextWithProvider({
    config: textConfig('gemini'),
    input: {
      messages: [{ role: 'system', content: 'system' }, { role: 'user', content: 'prompt' }],
      temperature: 0.5,
      maxOutputTokens: 100,
      outputSchema: { name: 'reply', schema: { type: 'OBJECT', properties: { text: { type: 'STRING' } }, required: ['text'] } },
    },
    fetcher: async (_url, init) => {
      requestBody = JSON.parse(init.body)
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Gemini output' }] } }] }))
    },
  })

  assert.equal(result.text, 'Gemini output')
  assert.equal(requestBody.systemInstruction.parts[0].text, 'system')
  assert.equal(requestBody.generationConfig.responseMimeType, 'application/json')
})

test('text adapter normalizes Ollama response content', async () => {
  let requestBody
  const result = await generateTextWithProvider({
    config: textConfig('ollama'),
    input: { messages: [{ role: 'system', content: 'system' }, { role: 'user', content: 'prompt' }], temperature: 0.25, maxOutputTokens: 80 },
    fetcher: async (_url, init) => {
      requestBody = JSON.parse(init.body)
      return new Response(JSON.stringify({ response: 'Ollama output' }))
    },
  })

  assert.equal(result.text, 'Ollama output')
  assert.equal(requestBody.options.num_predict, 80)
})

test('text adapter retries 429 and maps non-transient provider errors safely', async () => {
  let calls = 0
  const retried = await generateTextWithProvider({
    config: textConfig(),
    input: { messages: [{ role: 'user', content: 'p' }], temperature: 0, maxOutputTokens: 20 },
    fetcher: async () => ++calls === 1
      ? new Response('{}', { status: 429 })
      : new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] })),
  })
  assert.equal(retried.text, 'ok')
  assert.equal(calls, 2)

  await assert.rejects(
    generateTextWithProvider({
      config: textConfig(),
      input: { messages: [{ role: 'user', content: 'p' }], temperature: 0, maxOutputTokens: 20 },
      fetcher: async () => new Response('secret provider details', { status: 403 }),
    }),
    (error) => error.code === 'AI_CONFIGURATION_ERROR' && !error.message.includes('secret provider details'),
  )
})

test('text adapter classifies bad requests and logs only safe upstream diagnostics', async () => {
  const originalConsoleError = console.error
  const logs = []
  console.error = (...args) => logs.push(args)
  try {
    await assert.rejects(
      generateTextWithProvider({
        config: textConfig('groq'),
        input: { messages: [{ role: 'user', content: 'p' }], temperature: 0, maxOutputTokens: 20 },
        fetcher: async () => new Response(JSON.stringify({ error: { message: 'Invalid JSON schema. private provider body' } }), { status: 400 }),
      }),
      (error) => error.code === 'AI_MALFORMED_RESPONSE',
    )
  } finally {
    console.error = originalConsoleError
  }

  assert.deepEqual(logs, [[
    '[Text provider] upstream request rejected',
    { provider: 'groq', model: 'test-model', status: 400, reason: 'schema_rejected' },
  ]])
  assert.equal(JSON.stringify(logs).includes('private provider body'), false)

  await assert.rejects(
    generateTextWithProvider({
      config: textConfig('groq'),
      input: { messages: [{ role: 'user', content: 'p' }], temperature: 0, maxOutputTokens: 20 },
      fetcher: async () => new Response('model not found', { status: 404 }),
    }),
    (error) => error.code === 'AI_CONFIGURATION_ERROR',
  )
})

test('text adapter falls back to JSON object mode after structured-output rejection', async () => {
  const requestFormats = []
  let calls = 0
  const result = await generateTextWithProvider({
    config: textConfig('groq'),
    input: {
      messages: [{ role: 'user', content: 'Return JSON.' }],
      temperature: 0.2,
      maxOutputTokens: 50,
      outputSchema: { name: 'test_reply', strict: true, schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } },
    },
    fetcher: async (_url, init) => {
      calls += 1
      requestFormats.push(JSON.parse(init.body).response_format)
      if (calls === 1) return new Response(JSON.stringify({ error: { message: 'Invalid JSON schema supplied.' } }), { status: 400 })
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"text":"ok"}' } }] }))
    },
  })

  assert.equal(calls, 2)
  assert.equal(requestFormats[0].type, 'json_schema')
  assert.deepEqual(requestFormats[1], { type: 'json_object' })
  assert.equal(result.text, '{"text":"ok"}')

  let genericRejectionCalls = 0
  const genericRejectionResult = await generateTextWithProvider({
    config: textConfig('groq'),
    input: {
      messages: [{ role: 'user', content: 'Return JSON.' }],
      temperature: 0.2,
      maxOutputTokens: 50,
      outputSchema: { name: 'test_reply', strict: true, schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } },
    },
    fetcher: async (_url, init) => {
      genericRejectionCalls += 1
      if (genericRejectionCalls === 1) return new Response(JSON.stringify({ error: { message: 'Request rejected.' } }), { status: 400 })
      assert.deepEqual(JSON.parse(init.body).response_format, { type: 'json_object' })
      return new Response(JSON.stringify({ choices: [{ message: { content: '{"text":"recovered"}' } }] }))
    },
  })
  assert.equal(genericRejectionCalls, 2)
  assert.equal(genericRejectionResult.text, '{"text":"recovered"}')
})

test('text adapter limits transient retries to two and maps malformed output', async () => {
  let calls = 0
  await assert.rejects(
    generateTextWithProvider({
      config: textConfig(),
      input: { messages: [{ role: 'user', content: 'p' }], temperature: 0, maxOutputTokens: 20 },
      fetcher: async () => { calls += 1; return new Response('{}', { status: 503 }) },
    }),
    (error) => error.code === 'AI_PROVIDER_UNAVAILABLE',
  )
  assert.equal(calls, 3)

  await assert.rejects(
    generateTextWithProvider({
      config: textConfig(),
      input: { messages: [{ role: 'user', content: 'p' }], temperature: 0, maxOutputTokens: 20 },
      fetcher: async () => new Response(JSON.stringify({ choices: [] })),
    }),
    (error) => error.code === 'AI_MALFORMED_RESPONSE',
  )
})

test('text adapter enforces the total timeout', async () => {
  let calls = 0
  await assert.rejects(
    generateTextWithProvider({
      config: textConfig(),
      input: { messages: [{ role: 'user', content: 'p' }], temperature: 0, maxOutputTokens: 20 },
      timeoutMs: 10,
      fetcher: async () => { calls += 1; throw new DOMException('timeout', 'TimeoutError') },
    }),
    (error) => error.code === 'AI_PROVIDER_UNAVAILABLE',
  )
  assert.equal(calls, 1)
})
