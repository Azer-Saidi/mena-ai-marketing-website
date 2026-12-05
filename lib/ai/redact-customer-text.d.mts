export type RedactedCustomerText = {
  text: string
  redactedCategories: string[]
}

export function redactSensitiveText(input: string): RedactedCustomerText
export function redactCustomerText(input: string): RedactedCustomerText
export function redactProviderMessages<T extends { content: string }>(messages: T[]): {
  messages: T[]
  redactedCategories: string[]
}
export function redactProviderImagePrompt(prompt: string): {
  prompt: string
  redactedCategories: string[]
}
