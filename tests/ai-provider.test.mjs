import assert from 'node:assert/strict'
import test from 'node:test'
import { generateCloudflareImages } from '../lib/ai/cloudflare-image-core.mjs'

const config = { apiToken: 'test-token', accountId: 'test-account', model: '@cf/black-forest-labs/flux-1-schnell' }
const imageResponse = (image) => new Response(JSON.stringify({ result: { image } }), { status: 200 })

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
