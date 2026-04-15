/**
 * Formats a phone number to (XXX) XXX-XXXX format or +1 (XXX) XXX-XXXX for international
 * Handles various input formats and preserves country code if present
 */
export function formatPhoneNumber(value: string): string {
  if (!value) return ''
  
  // Check if it starts with +1 or has country code
  const hasCountryCode = value.trim().startsWith('+1') || /^1\d{10}$/.test(value.replace(/\D/g, ''))
  
  // Remove all non-numeric characters
  const numbers = value.replace(/\D/g, '')
  
  // If empty, return empty string
  if (!numbers) return ''
  
  // Handle numbers with country code (+1 or leading 1)
  if (hasCountryCode && numbers.length >= 11) {
    // Remove leading 1 if present
    const withoutCountryCode = numbers.startsWith('1') ? numbers.slice(1) : numbers
    const limitedNumbers = withoutCountryCode.slice(0, 10)
    
    // Format based on length
    if (limitedNumbers.length <= 3) {
      return `+1 (${limitedNumbers}`
    } else if (limitedNumbers.length <= 6) {
      return `+1 (${limitedNumbers.slice(0, 3)}) ${limitedNumbers.slice(3)}`
    } else {
      return `+1 (${limitedNumbers.slice(0, 3)}) ${limitedNumbers.slice(3, 6)}-${limitedNumbers.slice(6)}`
    }
  }
  
  // Handle 10-digit US phone numbers (no country code)
  const limitedNumbers = numbers.slice(0, 10)
  
  // Format based on length
  if (limitedNumbers.length <= 3) {
    return `(${limitedNumbers}`
  } else if (limitedNumbers.length <= 6) {
    return `(${limitedNumbers.slice(0, 3)}) ${limitedNumbers.slice(3)}`
  } else {
    return `(${limitedNumbers.slice(0, 3)}) ${limitedNumbers.slice(3, 6)}-${limitedNumbers.slice(6)}`
  }
}

/**
 * Unformats a phone number (removes formatting characters)
 * Returns the digits with +1 prefix if it was an international number
 */
export function unformatPhoneNumber(value: string): string {
  if (!value) return ''
  
  // Check if it has +1 prefix
  const hasPlusOne = value.trim().startsWith('+1')
  
  // Remove all non-numeric characters
  const numbers = value.replace(/\D/g, '')
  
  if (!numbers) return ''
  
  // If it had +1 prefix or starts with 1 and has 11 digits, preserve +1 format
  if (hasPlusOne || (numbers.startsWith('1') && numbers.length === 11)) {
    // Remove leading 1 if present (we'll add +1)
    const withoutLeadingOne = numbers.startsWith('1') ? numbers.slice(1) : numbers
    // Return with +1 prefix if we have 10 digits
    if (withoutLeadingOne.length === 10) {
      return `+1${withoutLeadingOne}`
    }
    // If somehow we have more/less, just return +1 + digits
    return `+1${withoutLeadingOne.slice(0, 10)}`
  }
  
  // For regular 10-digit numbers, return as-is
  return numbers.slice(0, 10)
}

/**
 * Formats a phone number for display (read-only)
 * If the number is already formatted, returns as-is
 * Otherwise formats it
 */
export function formatPhoneForDisplay(value: string | null | undefined): string {
  if (!value) return ''
  
  // If already formatted (with or without country code), return as-is
  if (/^\+1 \(\d{3}\) \d{3}-\d{4}$/.test(value) || /^\(\d{3}\) \d{3}-\d{4}$/.test(value)) {
    return value
  }
  
  // Otherwise format it
  return formatPhoneNumber(value)
}


