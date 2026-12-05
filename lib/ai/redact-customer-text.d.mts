export type RedactedCustomerText = {
  text: string
  redactedCategories: string[]
}

export function redactSensitiveText(input: string): RedactedCustomerText
export function redactCustomerText(input: string): RedactedCustomerText
