/**
 * Generate a consistent color for a user based on their identifier
 * @param identifier - User email or ID
 * @returns Object with background and text color classes
 */
export function getUserColor(identifier: string | undefined | null): {
  bg: string
  text: string
} {
  if (!identifier) {
    return {
      bg: 'bg-muted',
      text: 'text-muted-foreground'
    }
  }

  // Predefined color palette - nice, distinct colors
  const colors = [
    { bg: 'bg-blue-500', text: 'text-white' },
    { bg: 'bg-purple-500', text: 'text-white' },
    { bg: 'bg-pink-500', text: 'text-white' },
    { bg: 'bg-red-500', text: 'text-white' },
    { bg: 'bg-orange-500', text: 'text-white' },
    { bg: 'bg-amber-500', text: 'text-white' },
    { bg: 'bg-lime-500', text: 'text-gray-900' },
    { bg: 'bg-green-500', text: 'text-white' },
    { bg: 'bg-emerald-500', text: 'text-white' },
    { bg: 'bg-teal-500', text: 'text-white' },
    { bg: 'bg-cyan-500', text: 'text-white' },
    { bg: 'bg-sky-500', text: 'text-white' },
    { bg: 'bg-yellow-500', text: 'text-gray-900' },
    { bg: 'bg-indigo-500', text: 'text-white' },
    { bg: 'bg-violet-500', text: 'text-white' },
    { bg: 'bg-fuchsia-500', text: 'text-white' },
    { bg: 'bg-rose-500', text: 'text-white' },
    { bg: 'bg-stone-500', text: 'text-white' },
  ]

  // Simple hash function to convert string to number
  let hash = 0
  for (let i = 0; i < identifier.length; i++) {
    const char = identifier.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32-bit integer
  }

  // Use absolute value and modulo to get index
  const index = Math.abs(hash) % colors.length
  return colors[index]
}
