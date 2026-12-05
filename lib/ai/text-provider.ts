import 'server-only'
import { ApiErrorCode } from '@/lib/api-errors'
import { AiProviderError } from '@/lib/ai-provider-error'
import { redactProviderMessages } from './redact-customer-text.mjs'
import { TextProviderError, generateTextWithProvider } from './text-provider-core.mjs'

export type TextProvider = 'openrouter' | 'openai' | 'groq' | 'deepseek' | 'gemini' | 'ollama'

export type TextMessage = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export type TextGenerationInput = {
  messages: TextMessage[]
  temperature: number
  maxOutputTokens: number
  timeoutMs?: number
  outputSchema?: { name: string; schema: Record<string, unknown>; strict?: boolean; jsonObjectFallback?: boolean }
}

export type TextGenerationResult = {
  provider: TextProvider
  model: string
  text: string
  usage: { inputTokens: number; outputTokens: number } | null
}

type ProviderConfig = {
  provider: TextProvider
  model: string
  apiKey?: string
  endpoint: string
}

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

/** Server-only provider boundary shared by text generation workflows. */
export async function generateText(input: TextGenerationInput): Promise<TextGenerationResult> {
  try {
    const { messages } = redactProviderMessages(input.messages)
    const result = await generateTextWithProvider({
      config: getProviderConfig(),
      input: { ...input, messages, siteUrl: process.env.NEXT_PUBLIC_SITE_URL },
    })
    return { ...result, provider: result.provider as TextProvider }
  } catch (error) {
    if (error instanceof TextProviderError) {
      throw new AiProviderError(error.code as (typeof ApiErrorCode)[keyof typeof ApiErrorCode])
    }
    throw new AiProviderError(ApiErrorCode.AI_PROVIDER_UNAVAILABLE)
  }
}
