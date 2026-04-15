import React from 'react'
import { Phone, MessageSquare, History } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Communication {
  id: number
  communication_type: string
  to_number?: string
  message?: string
  property_address?: string
  heir_name?: string
  created_at: string
  [key: string]: any
}

interface RecentCommunicationsProps {
  communications: Communication[]
  loading: boolean
  formatTimeAgo: (dateString: string) => string
  onQuickDial: (comm: Communication) => void
}

export function RecentCommunications({
  communications,
  loading,
  formatTimeAgo,
  onQuickDial
}: RecentCommunicationsProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  if (communications.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-muted-foreground">
        No recent communications
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {communications.map((comm) => (
        <button
          key={comm.id}
          onClick={() => onQuickDial(comm)}
          className="w-full text-left p-3 rounded-lg hover:bg-accent transition-colors border border-transparent hover:border-border"
        >
          <div className="flex items-start gap-3">
            <div className={cn(
              "h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0",
              comm.communication_type === 'sms' ? 'bg-blue-100' : 'bg-emerald-100'
            )}>
              {comm.communication_type === 'sms' ? (
                <MessageSquare className={cn("h-4 w-4", comm.communication_type === 'sms' ? 'text-blue-600' : 'text-emerald-600')} />
              ) : (
                <Phone className="h-4 w-4 text-emerald-600" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-sm truncate">
                  {comm.heir_name || comm.to_number || 'Unknown'}
                </p>
                <span className="text-xs text-muted-foreground flex-shrink-0">
                  {formatTimeAgo(comm.created_at)}
                </span>
              </div>
              {comm.property_address && (
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {comm.property_address}
                </p>
              )}
              {comm.message && (
                <p className="text-xs text-muted-foreground truncate mt-0.5 italic">
                  "{comm.message}"
                </p>
              )}
              <p className="text-xs font-mono text-muted-foreground mt-0.5">
                {comm.to_number}
              </p>
            </div>
          </div>
        </button>
      ))}
    </div>
  )
}


