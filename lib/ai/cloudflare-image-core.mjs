const ERROR_CODES = {
  configuration: 'AI_CONFIGURATION_ERROR',
  malformed: 'AI_MALFORMED_RESPONSE',
  rateLimit: 'AI_PROVIDER_RATE_LIMIT',
  failed: 'GENERATE_IMAGE_FAILED',
}

const TRANSIENT_STATUSES = new Set([408, 429])
const isTransientStatus = (status) => TRANSIENT_STATUSES.has(status) || status >= 500

export class CloudflareImageProviderError extends Error {
  constructor(code) {
    super(code)
    this.name = 'CloudflareImageProviderError'
    this.code = code
  }
}

function mapStatus(status) {
  if ([400, 401, 403].includes(status)) return ERROR_CODES.configuration
  if (status === 429) return ERROR_CODES.rateLimit
  return ERROR_CODES.failed
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function requestImage({ prompt, config, fetcher, deadline, maxRetries }) {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const remainingMs = deadline - Date.now()
    if (remainingMs <= 0) throw new CloudflareImageProviderError(ERROR_CODES.failed)

    try {
      const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(config.accountId)}/ai/run/${encodeURIComponent(config.model).replaceAll('%2F', '/')}`
      const response = await fetcher(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiToken}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(remainingMs),
        body: JSON.stringify({ prompt, steps: 4 }),
      })

      if (!response.ok) {
        if (isTransientStatus(response.status) && attempt < maxRetries) {
          await wait(250 * 2 ** attempt)
          continue
        }
        throw new CloudflareImageProviderError(mapStatus(response.status))
      }

      let data
      try {
        data = await response.json()
      } catch {
        throw new CloudflareImageProviderError(ERROR_CODES.malformed)
      }
      const image = typeof data?.result?.image === 'string'
        ? data.result.image
        : typeof data?.image === 'string'
          ? data.image
          : null
      if (!image) throw new CloudflareImageProviderError(ERROR_CODES.malformed)
      return `data:image/jpeg;base64,${image}`
    } catch (error) {
      if (error instanceof CloudflareImageProviderError) throw error
      if (attempt < maxRetries && Date.now() < deadline) {
        await wait(250 * 2 ** attempt)
        continue
      }
      throw new CloudflareImageProviderError(ERROR_CODES.failed)
    }
  }

  throw new CloudflareImageProviderError(ERROR_CODES.failed)
}

/** Cloudflare FLUX.1 schnell only accepts prompt and steps; size is intentionally auto. */
export async function generateCloudflareImages({
  prompt,
  size = 'auto',
  count = 1,
  config,
  fetcher = fetch,
  timeoutMs = 90_000,
  maxRetries = 2,
}) {
  if (!config?.apiToken || !config?.accountId) {
    throw new CloudflareImageProviderError(ERROR_CODES.configuration)
  }
  if (size !== 'auto' || !Number.isInteger(count) || count < 1 || count > 4 || !prompt?.trim()) {
    throw new CloudflareImageProviderError(ERROR_CODES.configuration)
  }

  const images = []
  let warning = null
  const deadline = Date.now() + timeoutMs
  for (let index = 0; index < count; index += 1) {
    const variationPrompt = count > 1
      ? `${prompt}. Variation ${index + 1}: make a distinct but on-brand composition.`
      : prompt
    try {
      images.push(await requestImage({ prompt: variationPrompt, config, fetcher, deadline, maxRetries }))
    } catch (error) {
      if (images.length === 0) throw error
      warning = `Generated ${images.length} of ${count} requested variations. You can keep using the images that completed.`
      break
    }
  }

  return { images, warning, model: `cloudflare:${config.model}` }
}
