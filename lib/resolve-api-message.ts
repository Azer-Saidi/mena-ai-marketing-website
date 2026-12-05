import type { TranslationKey } from '@/lib/i18n'
import type { ApiErrorCode, ApiWarningCode } from '@/lib/api-errors'

const ERROR_KEY_MAP: Record<ApiErrorCode, TranslationKey> = {
  AUTH_REQUIRED: 'api.error.authRequired',
  TOPIC_REQUIRED: 'api.error.topicRequired',
  CUSTOMER_MESSAGE_REQUIRED: 'api.error.customerMessageRequired',
  AI_CONTEXT_TOO_LONG: 'api.error.aiContextTooLong',
  PROMPT_REQUIRED: 'api.error.promptRequired',
  POST_ID_SCHEDULE_REQUIRED: 'api.error.postIdScheduleRequired',
  SYNC_TOKEN_REQUIRED: 'api.error.syncTokenRequired',
  INVALID_JSON: 'api.error.invalidJson',
  INVALID_SYNC_TOKEN: 'api.error.invalidSyncToken',
  SUPABASE_NOT_CONFIGURED: 'api.error.supabaseNotConfigured',
  RATE_LIMIT: 'api.error.rateLimit',
  FREE_PLAN_POST_LIMIT: 'api.error.freePlanPostLimit',
  FREE_PLAN_REPLY_LIMIT: 'api.error.freePlanReplyLimit',
  AI_MALFORMED_RESPONSE: 'api.error.aiMalformed',
  AI_PROVIDER_UNAVAILABLE: 'api.error.aiUnavailable',
  AI_PROVIDER_RATE_LIMIT: 'api.error.aiProviderRateLimit',
  AI_CONFIGURATION_ERROR: 'api.error.aiNotConfigured',
  GENERATE_IMAGE_FAILED: 'api.error.generateImageFailed',
  FETCH_CONVERSATIONS_FAILED: 'api.error.fetchConversationsFailed',
  SAVE_CONVERSATION_FAILED: 'api.error.saveConversationFailed',
  DELETE_CONVERSATION_FAILED: 'api.error.deleteConversationFailed',
  UPDATE_CONVERSATION_FAILED: 'api.error.updateConversationFailed',
  FETCH_CALENDAR_FAILED: 'api.error.fetchCalendarFailed',
  SAVE_CALENDAR_FAILED: 'api.error.saveCalendarFailed',
  UPDATE_CALENDAR_FAILED: 'api.error.updateCalendarFailed',
  DELETE_CALENDAR_FAILED: 'api.error.deleteCalendarFailed',
  PRODUCT_SYNC_FAILED: 'api.error.productSyncFailed',
  AUTH_SYNC_TOKEN_FAILED: 'api.error.authSyncTokenFailed',
  GENERATE_POST_FAILED: 'api.error.generatePostFailed',
  GENERATE_REPLY_FAILED: 'api.error.generateReplyFailed',
  UPDATE_POST_FAILED: 'api.error.updatePostFailed',
  GENERIC: 'api.error.generic',
}

const WARNING_KEY_MAP: Record<ApiWarningCode, TranslationKey> = {
  DEMO_SUPABASE_POST: 'api.warning.demoSupabasePost',
  DEMO_SUPABASE_REPLY: 'api.warning.demoSupabaseReply',
  DEMO_CONVERSATIONS: 'api.warning.demoConversations',
  DEMO_CALENDAR: 'api.warning.demoCalendar',
  DEMO_CONVERSATION_SAVE: 'api.warning.demoConversationSave',
  DEMO_CALENDAR_SAVE: 'api.warning.demoCalendarSave',
  DEMO_CALENDAR_UPDATE: 'api.warning.demoCalendarUpdate',
  DEMO_EXTENSION_CONNECT: 'api.warning.demoExtensionConnect',
  POST_SAVE_FAILED: 'api.warning.postSaveFailed',
  DB_TABLES_MISSING_CONVERSATIONS: 'api.warning.dbTablesMissingConversations',
  DB_TABLES_MISSING_CALENDAR: 'api.warning.dbTablesMissingCalendar',
}

type TranslateFn = (key: TranslationKey, params?: Record<string, string>) => string

type ApiPayload = {
  error?: string
  errorCode?: ApiErrorCode
  errorParams?: Record<string, string | number>
  warning?: string
  warningCode?: ApiWarningCode
  warningParams?: Record<string, string | number>
}

function stringifyParams(params?: Record<string, string | number>): Record<string, string> | undefined {
  if (!params) return undefined
  return Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]))
}

export function resolveApiError(payload: ApiPayload, t: TranslateFn): string {
  if (payload.errorCode && payload.errorCode in ERROR_KEY_MAP) {
    return t(ERROR_KEY_MAP[payload.errorCode], stringifyParams(payload.errorParams))
  }
  return payload.error ?? t('api.error.generic')
}

export function resolveApiWarning(payload: ApiPayload, t: TranslateFn): string | null {
  if (payload.warningCode && payload.warningCode in WARNING_KEY_MAP) {
    return t(WARNING_KEY_MAP[payload.warningCode], stringifyParams(payload.warningParams))
  }
  return payload.warning ?? null
}
