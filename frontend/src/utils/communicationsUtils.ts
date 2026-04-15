import type { CommunicationProperty } from '../types/communications'

export const getPropertyOwnerName = (prop: CommunicationProperty): string => {
  return prop.property_owner_name_attom || prop.property_owner_name_re_api || 'Unknown Owner'
}

export const getPropertyFullAddress = (prop: CommunicationProperty): string => {
  const parts: string[] = []
  if (prop.property_address) parts.push(prop.property_address)
  if (prop.property_address_city) parts.push(prop.property_address_city)
  if (prop.property_address_state) parts.push(prop.property_address_state)
  return parts.join(', ') || 'No address'
}

export const getPropertyDisplayText = (prop: CommunicationProperty): string => {
  const owner = getPropertyOwnerName(prop)
  const address = getPropertyFullAddress(prop)
  return `${owner} - ${address}`
}

export const formatTimeAgo = (dateString: string): string => {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export const getInitials = (name?: string): string => {
  if (!name) return '?'
  const parts = name.split(' ')
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return name.substring(0, 2).toUpperCase()
}

export const truncateMessage = (message?: string, maxLength: number = 60): string | null => {
  if (!message) return null
  if (message.length <= maxLength) return message
  return message.substring(0, maxLength) + '...'
}

export const getOutcomeConfig = (outcome?: string): { value: string; label: string; color: string } => {
  const outcomeOptions = [
    { value: 'pending', label: 'Pending', color: 'bg-slate-100 text-slate-600 border-slate-200' },
    { value: 'successful', label: 'Delivered', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { value: 'no_response', label: 'No Response', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    { value: 'interested', label: 'Interested', color: 'bg-green-50 text-green-700 border-green-200' },
    { value: 'not_interested', label: 'Not Interested', color: 'bg-orange-50 text-orange-700 border-orange-200' },
    { value: 'callback_requested', label: 'Callback', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { value: 'wrong_number', label: 'Wrong Number', color: 'bg-red-50 text-red-700 border-red-200' },
    { value: 'voicemail', label: 'Voicemail', color: 'bg-violet-50 text-violet-700 border-violet-200' },
    { value: 'do_not_contact', label: 'Do Not Contact', color: 'bg-red-100 text-red-800 border-red-300' },
  ]
  return outcomeOptions.find(o => o.value === outcome) || outcomeOptions[0]
}

