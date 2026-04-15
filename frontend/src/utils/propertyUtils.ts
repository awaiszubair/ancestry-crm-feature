export const formatCurrency = (value: number | null | undefined): string => {
  if (!value) return '-'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value)
}

export const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return '-'
  try {
    return new Date(dateString).toLocaleDateString()
  } catch {
    return dateString
  }
}

export const toTitleCase = (str: string | null | undefined): string => {
  if (!str || typeof str !== 'string') return str || ''
  return str.toLowerCase().split(' ').map(word => {
    return word.charAt(0).toUpperCase() + word.slice(1)
  }).join(' ')
}

export const formatText = (value: any): string => {
  if (!value) return '-'
  if (typeof value === 'string') {
    return toTitleCase(value)
  }
  return String(value)
}

export const formatOwnerName = (value: string | null | undefined): string => {
  if (!value) return '-'
  if (typeof value !== 'string') return String(value)
  
  let cleaned = value
    .replace(/\bEstate\s+Of\b/gi, '')
    .replace(/\bDeceased\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
  
  return toTitleCase(cleaned)
}

export const getStatusColor = (status: string | null | undefined): string => {
  const colors: Record<string, string> = {
    'new': 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-200',
    'hot_lead': 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-200',
    'in_progress': 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900 dark:text-purple-200',
    'attempted': 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900 dark:text-amber-200',
    'contact_made': 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-200',
    'under_contract': 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900 dark:text-emerald-200',
  }
  return colors[status || ''] || 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200'
}

export const VALID_PROPERTY_STATUSES = ['new', 'hot_lead', 'in_progress', 'attempted', 'contact_made', 'under_contract'] as const

export const getStatusLabel = (status: string | null | undefined): string => {
  const labels: Record<string, string> = {
    'new': 'New',
    'hot_lead': 'Hot Lead',
    'in_progress': 'In Progress',
    'attempted': 'Attempted',
    'contact_made': 'Contact Made',
    'under_contract': 'Under Contract',
  }
  return labels[status || ''] || status || ''
}

export const getLeadTypeColor = (leadType: string | null | undefined): string => {
  const colors: Record<string, string> = {
    'mf': 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900 dark:text-indigo-200',
    'mf_deceased': 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-900 dark:text-slate-200',
    'victim': 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900 dark:text-orange-200',
    'surplus': 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900 dark:text-teal-200',
    'other': 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200',
  }
  return colors[leadType || ''] || 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200'
}

export const getLeadTypeLabel = (leadType: string | null | undefined): string => {
  const labels: Record<string, string> = {
    'mf': 'MF',
    'mf_deceased': 'MF Deceased',
    'victim': 'Victim',
    'surplus': 'Surplus',
    'other': 'Other',
  }
  return labels[leadType || ''] || leadType || 'No Lead Type'
}

