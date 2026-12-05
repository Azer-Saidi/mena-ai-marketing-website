import 'server-only'
import { ApiErrorCode } from '@/lib/api-errors'
import { AiProviderError } from '@/lib/ai-provider-error'
import { redactProviderImagePrompt } from './redact-customer-text.mjs'
import { CloudflareImageProviderError, generateCloudflareImages as generateImages } from './cloudflare-image-core.mjs'

export type ImageGenerationInput = {
  prompt: string
  size?: 'auto'
  count: number
}

export type ImageGenerationResult = {
  images: string[]
  warning: string | null
  model: string
}

export function getCloudflareImageModel(): string {
  return process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell'
}

export function isCloudflareImageConfigured(): boolean {
  return Boolean(process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID)
}

/** Server-only image provider boundary. Keep billing, quota, and persistence in the API route. */
export async function generateCloudflareImages(input: ImageGenerationInput): Promise<ImageGenerationResult> {
  try {
    return await generateImages({
      ...input,
      prompt: redactProviderImagePrompt(input.prompt).prompt,
      config: {
        apiToken: process.env.CLOUDFLARE_API_TOKEN,
        accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
        model: getCloudflareImageModel(),
      },
    })
  } catch (error) {
    if (error instanceof CloudflareImageProviderError) {
      throw new AiProviderError(error.code as (typeof ApiErrorCode)[keyof typeof ApiErrorCode])
    }
    throw new AiProviderError(ApiErrorCode.GENERATE_IMAGE_FAILED)
  }
}
