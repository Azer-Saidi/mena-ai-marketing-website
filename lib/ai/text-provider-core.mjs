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

async function classifyProviderRejection(response) {
  const body = await response.clone().json().catch(() => null)
  const message = String(body?.error?.message || '').toLowerCase()
  if (/schema|response_format|json schema/.test(message)) return 'schema_rejected'
  if (/model|deployment|not found|access/.test(message)) return 'model_or_access_rejected'
  if (/parameter|temperature|max_tokens|token limit/.test(message)) return 'parameter_rejected'
  if (/api key|credential|unauthorized|forbidden|authentication/.test(message)) return 'credentials_rejected'
  return 'request_rejected'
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
        ...(input.outputSchema ? { format: input.outputSchema.jsonObjectFallback ? 'json' : input.outputSchema.schema } : {}),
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
          ...(input.outputSchema ? {
            responseMimeType: 'application/json',
            ...(!input.outputSchema.jsonObjectFallback ? { responseSchema: input.outputSchema.schema } : {}),
          } : {}),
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
      ...(config.provider === 'groq' && input.reasoningEffort ? { reasoning_effort: input.reasoningEffort } : {}),
      ...(input.outputSchema ? {
        response_format: input.outputSchema.jsonObjectFallback
          ? { type: 'json_object' }
          : {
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

function countTokens(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null
}

function extractUsage(provider, data) {
  let inputTokens
  let outputTokens
  if (provider === 'gemini') {
    inputTokens = countTokens(data?.usageMetadata?.promptTokenCount)
    const candidateTokens = countTokens(data?.usageMetadata?.candidatesTokenCount)
    const thinkingTokens = countTokens(data?.usageMetadata?.thoughtsTokenCount ?? 0)
    const totalTokens = countTokens(data?.usageMetadata?.totalTokenCount)
    outputTokens = candidateTokens != null
      ? candidateTokens + thinkingTokens
      : inputTokens != null && totalTokens != null
        ? totalTokens - inputTokens
        : null
  } else if (provider === 'ollama') {
    inputTokens = countTokens(data?.prompt_eval_count)
    outputTokens = countTokens(data?.eval_count)
  } else {
    inputTokens = countTokens(data?.usage?.prompt_tokens ?? data?.usage?.input_tokens)
    outputTokens = countTokens(data?.usage?.completion_tokens ?? data?.usage?.output_tokens)
  }
  return inputTokens == null || outputTokens == null ? null : { inputTokens, outputTokens }
}

/** @returns {Promise<{provider: string, model: string, text: string, usage: {inputTokens: number, outputTokens: number} | null}>} */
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
  let schemaFallbackAttempted = false
  let plainJsonFallbackAttempted = false
  let requestInput = input

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const remainingMs = deadline - Date.now()
    if (remainingMs <= 0) throw new TextProviderError(ERROR_CODES.unavailable)
    try {
      const response = await sendRequest(config, requestInput, fetcher, remainingMs)
      if (!response.ok) {
        const rejectionReason = response.status === 400 ? await classifyProviderRejection(response) : null
        const canRetryAsJsonObject = rejectionReason === 'schema_rejected' ||
          (config.provider === 'groq' && rejectionReason === 'request_rejected')
        if (canRetryAsJsonObject && input.outputSchema && !schemaFallbackAttempted && attempt < maxRetries) {
          schemaFallbackAttempted = true
          requestInput = { ...input, outputSchema: { ...input.outputSchema, jsonObjectFallback: true } }
          console.warn('[Text provider] retrying with JSON object mode after structured request rejection', {
            provider: config.provider,
            model: config.model,
          })
          continue
        }
        if (
          config.provider === 'groq' &&
          rejectionReason === 'request_rejected' &&
          requestInput.outputSchema?.jsonObjectFallback &&
          !plainJsonFallbackAttempted &&
          attempt < maxRetries
        ) {
          plainJsonFallbackAttempted = true
          requestInput = { ...input, outputSchema: undefined, reasoningEffort: 'low' }
          console.warn('[Text provider] retrying without provider format after JSON mode rejection', {
            provider: config.provider,
            model: config.model,
          })
          continue
        }
        if (isTransientStatus(response.status) && attempt < maxRetries) {
          await wait(250 * 2 ** attempt)
          continue
        }
        console.error('[Text provider] upstream request rejected', {
          provider: config.provider,
          model: config.model,
          status: response.status,
          reason: rejectionReason || await classifyProviderRejection(response),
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
      if (!text) {
        console.error('[Text provider] response contained no usable text', {
          provider: config.provider,
          model: config.model,
          finishReason: data?.choices?.[0]?.finish_reason || data?.candidates?.[0]?.finishReason || 'unknown',
        })
        throw new TextProviderError(ERROR_CODES.malformed)
      }
      return { provider: config.provider, model: config.model, text, usage: extractUsage(config.provider, data) }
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
