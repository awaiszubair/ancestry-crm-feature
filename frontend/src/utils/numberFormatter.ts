/**
 * Formats a number with thousand separators (e.g., 117000 -> "117,000")
 * Handles decimal values and preserves them
 */
export function formatNumber(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return ''
  
  // Convert to string if it's a number
  const stringValue = String(value)
  
  // Remove any existing formatting (commas, spaces)
  const cleaned = stringValue.replace(/[,\s]/g, '')
  
  // If empty after cleaning, return empty string
  if (!cleaned) return ''
  
  // Check if it has a decimal point
  const hasDecimal = cleaned.includes('.')
  const [integerPart, decimalPart] = hasDecimal ? cleaned.split('.') : [cleaned, '']
  
  // Format the integer part with thousand separators
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  
  // Combine with decimal part if it exists
  return hasDecimal ? `${formattedInteger}.${decimalPart}` : formattedInteger
}

/**
 * Unformats a number (removes thousand separators)
 * Returns the numeric value as a string without commas
 */
export function unformatNumber(value: string): string {
  if (!value) return ''
  
  // Remove all formatting characters (commas, spaces)
  return value.replace(/[,\s]/g, '')
}

/**
 * Formats a number for display in input fields
 * If the value is already a number, formats it with thousand separators
 */
export function formatNumberForInput(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return ''
  
  // Convert to string
  const stringValue = String(value)
  
  // If it's already formatted (has commas), return as-is
  if (stringValue.includes(',')) {
    return stringValue
  }
  
  // Otherwise format it
  return formatNumber(stringValue)
}

/**
 * Parses a formatted number string to a number value
 * Returns null if the value is empty or invalid
 */
export function parseFormattedNumber(value: string): number | null {
  if (!value) return null
  
  // Remove formatting and parse
  const cleaned = unformatNumber(value)
  if (!cleaned) return null
  
  const parsed = parseFloat(cleaned)
  return isNaN(parsed) ? null : parsed
}
