import 'server-only'
import { ApiErrorCode } from '@/lib/api-errors'
import { AiProviderError } from '@/lib/ai-provider-error'

export type TextProvider = 'openrouter' | 'openai' | 'groq' | 'deepseek' | 'gemini' | 'ollama'

export type TextGenerationInput = {
  system: string
  prompt: string
  temperature: number
  maxOutputTokens: number
  timeoutMs?: number
}

export type TextGenerationResult = {
  provider: TextProvider
  model: string
  text: string
}

type ProviderConfig = {
  provider: TextProvider
  model: string
  apiKey?: string
  endpoint: string
}

const TEXT_TIMEOUT_MS = 30_000
const MAX_RETRIES = 2

function getProviderConfig(): ProviderConfig {
  const selected = (process.env.AI_PROVIDER || 'openrouter').toLowerCase()

  switch (selected) {
    case 'openrouter':
      return {
        provider: selected,
        model: process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free',
        apiKey: process.env.OPENROUTER_API_KEY,
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      }
    case 'openai':
      return {
        provider: selected,
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        apiKey: process.env.OPENAI_API_KEY,
        endpoint: 'https://api.openai.com/v1/chat/completions',
      }
    case 'groq':
      return {
        provider: selected,
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        apiKey: process.env.GROQ_API_KEY,
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      }
    case 'deepseek':
      return {
        provider: selected,
        model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
        apiKey: process.env.DEEPSEEK_API_KEY,
        endpoint: 'https://api.deepseek.com/chat/completions',
      }
    case 'gemini':
      return {
        provider: selected,
        model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
        apiKey: process.env.GEMINI_API_KEY,
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
      }
    case 'ollama':
      return {
        provider: selected,
        model: process.env.OLLAMA_MODEL || 'llama3.2',
        endpoint: `${(process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '')}/api/generate`,
      }
    default:
      throw new AiProviderError(ApiErrorCode.AI_CONFIGURATION_ERROR)
  }
}

function responseError(status: number): AiProviderError {
  if (status === 401 || status === 403) {
    return new AiProviderError(ApiErrorCode.AI_CONFIGURATION_ERROR)
  }
  if (status === 429) {
    return new AiProviderError(ApiErrorCode.AI_PROVIDER_RATE_LIMIT)
  }
  return new AiProviderError(ApiErrorCode.AI_PROVIDER_UNAVAILABLE)
}

function isTransientStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500
}

function retryDelay(attempt: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt))
}

async function sendRequest(config: ProviderConfig, input: TextGenerationInput): Promise<Response> {
  const signal = AbortSignal.timeout(input.timeoutMs ?? TEXT_TIMEOUT_MS)

  if (config.provider === 'ollama') {
    return fetch(config.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model: config.model,
        stream: false,
        system: input.system,
        prompt: input.prompt,
        options: { temperature: input.temperature, num_predict: input.maxOutputTokens },
      }),
    })
  }

  if (!config.apiKey) {
    throw new AiProviderError(ApiErrorCode.AI_CONFIGURATION_ERROR)
  }

  if (config.provider === 'gemini') {
    return fetch(`${config.endpoint}/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: input.prompt }] }],
        systemInstruction: { parts: [{ text: input.system }] },
        generationConfig: { temperature: input.temperature, maxOutputTokens: input.maxOutputTokens },
      }),
    })
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiKey}`,
    'Content-Type': 'application/json',
  }
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
    headers['X-Title'] = 'MENA AI'
  }

  return fetch(config.endpoint, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model: config.model,
      temperature: input.temperature,
      max_tokens: input.maxOutputTokens,
      messages: [
        { role: 'system', content: input.system },
        { role: 'user', content: input.prompt },
      ],
    }),
  })
}

function extractText(provider: TextProvider, data: unknown): string {
  if (!data || typeof data !== 'object') return ''
  const response = data as Record<string, unknown>

  if (provider === 'gemini') {
    const candidates = response.candidates as Array<{ content?: { parts?: Array<{ text?: unknown }> } }> | undefined
    return candidates?.[0]?.content?.parts?.map((part) => typeof part.text === 'string' ? part.text : '').join('').trim() ?? ''
  }
  if (provider === 'ollama') {
    return typeof response.response === 'string' ? response.response.trim() : ''
  }

  const choices = response.choices as Array<{ message?: { content?: unknown } }> | undefined
  const content = choices?.[0]?.message?.content
  return typeof content === 'string' ? content.trim() : ''
}

/** Server-only provider boundary shared by text generation workflows. */
export async function generateText(input: TextGenerationInput): Promise<TextGenerationResult> {
  const config = getProviderConfig()
  const deadline = Date.now() + (input.timeoutMs ?? TEXT_TIMEOUT_MS)

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const remainingMs = deadline - Date.now()
    if (remainingMs <= 0) throw new AiProviderError(ApiErrorCode.AI_PROVIDER_UNAVAILABLE)

    try {
      const response = await sendRequest(config, { ...input, timeoutMs: remainingMs })
      if (!response.ok) {
        if (isTransientStatus(response.status) && attempt < MAX_RETRIES) {
          await retryDelay(attempt)
          continue
        }
        throw responseError(response.status)
      }

      let data: unknown
      try {
        data = await response.json()
      } catch {
        throw new AiProviderError(ApiErrorCode.AI_MALFORMED_RESPONSE)
      }
      const resultText = extractText(config.provider, data)
      if (!resultText) throw new AiProviderError(ApiErrorCode.AI_MALFORMED_RESPONSE)
      return { provider: config.provider, model: config.model, text: resultText }
    } catch (error) {
      if (error instanceof AiProviderError) throw error
      if (attempt < MAX_RETRIES && Date.now() < deadline) {
        await retryDelay(attempt)
        continue
      }
      throw new AiProviderError(ApiErrorCode.AI_PROVIDER_UNAVAILABLE)
    }
  }

  throw new AiProviderError(ApiErrorCode.AI_PROVIDER_UNAVAILABLE)
}
