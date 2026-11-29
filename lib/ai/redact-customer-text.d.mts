export type RedactedCustomerText = {
  text: string
  redactedCategories: string[]
}

export function redactCustomerText(input: string): RedactedCustomerText
