const ERROR_CODES = {
  configuration: 'AI_CONFIGURATION_ERROR',
  malformed: 'AI_MALFORMED_RESPONSE',
  rateLimit: 'AI_PROVIDER_RATE_LIMIT',
  unavailable: 'AI_PROVIDER_UNAVAILABLE',
}

const MAX_RETRIES = 2

export class TextProviderError extends Error {
  constructor(code) {
    super(code)
    this.name = 'TextProviderError'
    this.code = code
  }
}

function isTransientStatus(status) {
  return status === 408 || status === 429 || status >= 500
}

function mapStatus(status) {
  if (status === 401 || status === 403) return ERROR_CODES.configuration
  if (status === 429) return ERROR_CODES.rateLimit
  if (status === 400) return ERROR_CODES.malformed
  if (status === 404) return ERROR_CODES.configuration
  return ERROR_CODES.unavailable
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function sendRequest(config, input, fetcher, timeoutMs) {
  const signal = AbortSignal.timeout(timeoutMs)
  if (config.provider === 'ollama') {
    return fetcher(config.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model: config.model,
        stream: false,
        system: input.messages.filter((message) => message.role === 'system').map((message) => message.content).join('\n'),
        prompt: input.messages.filter((message) => message.role !== 'system').map((message) => `${message.role}: ${message.content}`).join('\n'),
        options: { temperature: input.temperature, num_predict: input.maxOutputTokens },
        ...(input.outputSchema ? { format: input.outputSchema.schema } : {}),
      }),
    })
  }

  if (!config.apiKey) throw new TextProviderError(ERROR_CODES.configuration)
  if (config.provider === 'gemini') {
    return fetcher(`${config.endpoint}/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        contents: input.messages
          .filter((message) => message.role !== 'system')
          .map((message) => ({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.content }] })),
        systemInstruction: { parts: [{ text: input.messages.filter((message) => message.role === 'system').map((message) => message.content).join('\n') }] },
        generationConfig: {
          temperature: input.temperature,
          maxOutputTokens: input.maxOutputTokens,
          ...(input.outputSchema ? { responseMimeType: 'application/json', responseSchema: input.outputSchema.schema } : {}),
        },
      }),
    })
  }

  const headers = { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' }
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = input.siteUrl || 'http://localhost:3000'
    headers['X-Title'] = 'MENA AI'
  }
  return fetcher(config.endpoint, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model: config.model,
      temperature: input.temperature,
      max_tokens: input.maxOutputTokens,
      messages: input.messages,
      ...(input.outputSchema ? {
        response_format: {
          type: 'json_schema',
          json_schema: { name: input.outputSchema.name, strict: input.outputSchema.strict ?? true, schema: input.outputSchema.schema },
        },
      } : {}),
    }),
  })
}

function extractText(provider, data) {
  if (!data || typeof data !== 'object') return ''
  if (provider === 'gemini') {
    return data.candidates?.[0]?.content?.parts?.map((part) => typeof part.text === 'string' ? part.text : '').join('').trim() ?? ''
  }
  if (provider === 'ollama') return typeof data.response === 'string' ? data.response.trim() : ''
  const content = data.choices?.[0]?.message?.content
  return typeof content === 'string' ? content.trim() : ''
}

/** @returns {Promise<{provider: string, model: string, text: string}>} */
export async function generateTextWithProvider({
  config,
  input,
  fetcher = fetch,
  timeoutMs = 30_000,
  maxRetries = MAX_RETRIES,
}) {
  if (!config?.provider || !config?.model || !config?.endpoint) {
    throw new TextProviderError(ERROR_CODES.configuration)
  }
  const deadline = Date.now() + timeoutMs

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const remainingMs = deadline - Date.now()
    if (remainingMs <= 0) throw new TextProviderError(ERROR_CODES.unavailable)
    try {
      const response = await sendRequest(config, input, fetcher, remainingMs)
      if (!response.ok) {
        if (isTransientStatus(response.status) && attempt < maxRetries) {
          await wait(250 * 2 ** attempt)
          continue
        }
        console.error('[Text provider] upstream request rejected', {
          provider: config.provider,
          model: config.model,
          status: response.status,
        })
        throw new TextProviderError(mapStatus(response.status))
      }
      let data
      try {
        data = await response.json()
      } catch {
        throw new TextProviderError(ERROR_CODES.malformed)
      }
      const text = extractText(config.provider, data)
      if (!text) throw new TextProviderError(ERROR_CODES.malformed)
      return { provider: config.provider, model: config.model, text }
    } catch (error) {
      if (error instanceof TextProviderError) throw error
      if (attempt < maxRetries && Date.now() < deadline) {
        await wait(250 * 2 ** attempt)
        continue
      }
      console.error('[Text provider] request failed before a usable response', {
        provider: config.provider,
        model: config.model,
        kind: error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'timeout' : 'network_error',
      })
      throw new TextProviderError(ERROR_CODES.unavailable)
    }
  }
  throw new TextProviderError(ERROR_CODES.unavailable)
}
