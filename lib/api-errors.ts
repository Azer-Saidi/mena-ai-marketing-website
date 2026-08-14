import { NextResponse } from 'next/server'

/** Stable codes returned by API routes; translated on the client via i18n. */
export const ApiErrorCode = {
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  TOPIC_REQUIRED: 'TOPIC_REQUIRED',
  CUSTOMER_MESSAGE_REQUIRED: 'CUSTOMER_MESSAGE_REQUIRED',
  PROMPT_REQUIRED: 'PROMPT_REQUIRED',
  POST_ID_SCHEDULE_REQUIRED: 'POST_ID_SCHEDULE_REQUIRED',
  SYNC_TOKEN_REQUIRED: 'SYNC_TOKEN_REQUIRED',
  INVALID_JSON: 'INVALID_JSON',
  INVALID_SYNC_TOKEN: 'INVALID_SYNC_TOKEN',
  SUPABASE_NOT_CONFIGURED: 'SUPABASE_NOT_CONFIGURED',
  RATE_LIMIT: 'RATE_LIMIT',
  FREE_PLAN_POST_LIMIT: 'FREE_PLAN_POST_LIMIT',
  FREE_PLAN_REPLY_LIMIT: 'FREE_PLAN_REPLY_LIMIT',
  AI_MALFORMED_RESPONSE: 'AI_MALFORMED_RESPONSE',
  AI_PROVIDER_UNAVAILABLE: 'AI_PROVIDER_UNAVAILABLE',
  AI_CONFIGURATION_ERROR: 'AI_CONFIGURATION_ERROR',
  GENERATE_IMAGE_FAILED: 'GENERATE_IMAGE_FAILED',
  FETCH_CONVERSATIONS_FAILED: 'FETCH_CONVERSATIONS_FAILED',
  SAVE_CONVERSATION_FAILED: 'SAVE_CONVERSATION_FAILED',
  DELETE_CONVERSATION_FAILED: 'DELETE_CONVERSATION_FAILED',
  UPDATE_CONVERSATION_FAILED: 'UPDATE_CONVERSATION_FAILED',
  FETCH_CALENDAR_FAILED: 'FETCH_CALENDAR_FAILED',
  SAVE_CALENDAR_FAILED: 'SAVE_CALENDAR_FAILED',
  UPDATE_CALENDAR_FAILED: 'UPDATE_CALENDAR_FAILED',
  DELETE_CALENDAR_FAILED: 'DELETE_CALENDAR_FAILED',
  PRODUCT_SYNC_FAILED: 'PRODUCT_SYNC_FAILED',
  AUTH_SYNC_TOKEN_FAILED: 'AUTH_SYNC_TOKEN_FAILED',
  GENERATE_POST_FAILED: 'GENERATE_POST_FAILED',
  GENERATE_REPLY_FAILED: 'GENERATE_REPLY_FAILED',
  UPDATE_POST_FAILED: 'UPDATE_POST_FAILED',
  GENERIC: 'GENERIC',
} as const

export type ApiErrorCode = (typeof ApiErrorCode)[keyof typeof ApiErrorCode]

export const ApiWarningCode = {
  DEMO_SUPABASE_POST: 'DEMO_SUPABASE_POST',
  DEMO_SUPABASE_REPLY: 'DEMO_SUPABASE_REPLY',
  DEMO_CONVERSATIONS: 'DEMO_CONVERSATIONS',
  DEMO_CALENDAR: 'DEMO_CALENDAR',
  DEMO_CONVERSATION_SAVE: 'DEMO_CONVERSATION_SAVE',
  DEMO_CALENDAR_SAVE: 'DEMO_CALENDAR_SAVE',
  DEMO_CALENDAR_UPDATE: 'DEMO_CALENDAR_UPDATE',
  DEMO_EXTENSION_CONNECT: 'DEMO_EXTENSION_CONNECT',
  POST_SAVE_FAILED: 'POST_SAVE_FAILED',
  DB_TABLES_MISSING_CONVERSATIONS: 'DB_TABLES_MISSING_CONVERSATIONS',
  DB_TABLES_MISSING_CALENDAR: 'DB_TABLES_MISSING_CALENDAR',
  DEMO_IMAGE: 'DEMO_IMAGE',
  SILICONFLOW_NOT_CONFIGURED: 'SILICONFLOW_NOT_CONFIGURED',
} as const

export type ApiWarningCode = (typeof ApiWarningCode)[keyof typeof ApiWarningCode]

type ApiErrorBody = {
  error: string
  errorCode: ApiErrorCode
  errorParams?: Record<string, string | number>
}

type ApiWarningBody = {
  warning: string
  warningCode: ApiWarningCode
  warningParams?: Record<string, string | number>
}

const FALLBACK_MESSAGES: Record<ApiErrorCode, string> = {
  AUTH_REQUIRED: 'You must sign in first.',
  TOPIC_REQUIRED: 'Topic is required.',
  CUSTOMER_MESSAGE_REQUIRED: 'Customer message is required.',
  PROMPT_REQUIRED: 'Prompt is required.',
  POST_ID_SCHEDULE_REQUIRED: 'postId and scheduledFor are required.',
  SYNC_TOKEN_REQUIRED: 'sync_token is required.',
  INVALID_JSON: 'Invalid JSON body.',
  INVALID_SYNC_TOKEN: 'Invalid sync token.',
  SUPABASE_NOT_CONFIGURED: 'Supabase is not configured.',
  RATE_LIMIT: 'Too many requests, please wait a moment and try again.',
  FREE_PLAN_POST_LIMIT: 'Free plan limit reached.',
  FREE_PLAN_REPLY_LIMIT: 'Free plan limit reached.',
  AI_MALFORMED_RESPONSE: 'AI provider returned a malformed or invalid response. Please try again.',
  AI_PROVIDER_UNAVAILABLE: 'AI generation is temporarily unavailable. Please try again.',
  AI_CONFIGURATION_ERROR: 'AI provider is not configured. Contact support or try again later.',
  GENERATE_IMAGE_FAILED: 'Image generation failed. Please try again.',
  FETCH_CONVERSATIONS_FAILED: 'Failed to fetch conversations.',
  SAVE_CONVERSATION_FAILED: 'Failed to save conversation.',
  DELETE_CONVERSATION_FAILED: 'Failed to delete conversation.',
  UPDATE_CONVERSATION_FAILED: 'Failed to update conversation.',
  FETCH_CALENDAR_FAILED: 'Failed to fetch calendar items.',
  SAVE_CALENDAR_FAILED: 'Failed to save calendar item.',
  UPDATE_CALENDAR_FAILED: 'Failed to update calendar item.',
  DELETE_CALENDAR_FAILED: 'Failed to delete calendar item.',
  PRODUCT_SYNC_FAILED: 'Product sync failed.',
  AUTH_SYNC_TOKEN_FAILED: 'Failed to authenticate sync token.',
  GENERATE_POST_FAILED: 'Unable to generate a post.',
  GENERATE_REPLY_FAILED: 'Unable to generate replies.',
  UPDATE_POST_FAILED: 'Failed to update post.',
  GENERIC: 'Something went wrong.',
}

const FALLBACK_WARNINGS: Record<ApiWarningCode, string> = {
  DEMO_SUPABASE_POST: 'Supabase is not configured. Showing a demo draft so you can test the workflow.',
  DEMO_SUPABASE_REPLY: 'Supabase is not configured. Showing demo replies so you can test the workflow.',
  DEMO_CONVERSATIONS: 'Supabase is not configured. Displaying demo logs.',
  DEMO_CALENDAR: 'Supabase is not configured. Displaying demo calendar items.',
  DEMO_CONVERSATION_SAVE: 'Saved in demo session memory only.',
  DEMO_CALENDAR_SAVE: 'Saved in demo session only.',
  DEMO_CALENDAR_UPDATE: 'Updated in demo session only.',
  DEMO_EXTENSION_CONNECT: 'Supabase is not configured. Extension connect ping is running in demo mode.',
  POST_SAVE_FAILED: 'The draft was generated, but it could not be saved.',
  DB_TABLES_MISSING_CONVERSATIONS: 'Database tables missing. Displaying demo logs.',
  DB_TABLES_MISSING_CALENDAR: 'Database tables missing. Displaying demo items.',
  DEMO_IMAGE: 'Showing a demo image because the provider is not configured.',
  SILICONFLOW_NOT_CONFIGURED: 'SiliconFlow API key not configured. Showing a placeholder image.',
}

export function apiError(
  code: ApiErrorCode,
  status: number,
  params?: Record<string, string | number>,
  fallback?: string,
): NextResponse {
  const body: ApiErrorBody = {
    error: fallback ?? FALLBACK_MESSAGES[code],
    errorCode: code,
  }
  if (params) body.errorParams = params
  return NextResponse.json(body, { status })
}

export function apiWarningFields(
  code: ApiWarningCode,
  params?: Record<string, string | number>,
  fallback?: string,
): ApiWarningBody {
  const body: ApiWarningBody = {
    warning: fallback ?? FALLBACK_WARNINGS[code],
    warningCode: code,
  }
  if (params) body.warningParams = params
  return body
}

export function rateLimitJson(retryAfter: number): NextResponse {
  return NextResponse.json(
    {
      error: FALLBACK_MESSAGES.RATE_LIMIT,
      errorCode: ApiErrorCode.RATE_LIMIT,
    },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    },
  )
}
