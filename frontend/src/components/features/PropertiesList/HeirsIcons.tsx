import React from 'react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Heart, Users, Baby, User, UserCircle, UserCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Heir {
  id: number
  name: string
  relationship?: string
  relationship_label?: string
  percentage?: number
  is_deceased: boolean
  contact_status?: string
  contact_status_display?: string
  communications?: {
    sms: number
    call: number
    email: number
  }
  latest_communication_date?: string
}

interface HeirsIconsProps {
  heirs: Heir[] | undefined
}

const getHeirIcon = (relationship: string | undefined): React.ReactNode => {
  switch (relationship) {
    case 'husband':
      return <UserCircle className="h-3 w-3" />
    case 'wife':
      return <UserCircle2 className="h-3 w-3" />
    case 'spouse':
      return <Heart className="h-3 w-3" />
    case 'child':
      return <Baby className="h-3 w-3" />
    case 'parent':
      return <UserCircle className="h-3 w-3" />
    case 'sibling':
      return <Users className="h-3 w-3" />
    default:
      return <User className="h-3 w-3" />
  }
}

const formatCommunicationStatus = (heir: Heir): string => {
  const comms = heir.communications || { sms: 0, call: 0, email: 0 }
  const parts: string[] = []
  
  if (comms.sms > 0) {
    parts.push(`SMS: ${comms.sms}`)
  }
  if (comms.call > 0) {
    parts.push(`Call: ${comms.call}`)
  }
  if (comms.email > 0) {
    parts.push(`Email: ${comms.email}`)
  }
  
  if (parts.length === 0) {
    return 'No communications'
  }
  
  return parts.join(', ')
}

const getStatusDotColor = (status: string | undefined): string => {
  switch (status) {
    case 'attempted':
      return 'bg-amber-500'
    case 'contact_made':
      return 'bg-blue-500'
    case 'do_not_call':
      return 'bg-slate-500'
    default:
      return ''
  }
}

export function HeirsIcons({ heirs }: HeirsIconsProps) {
  if (!heirs || heirs.length === 0) {
    return <span className="text-slate-400">-</span>
  }

  return (
    <div className="flex items-center gap-0.5">
      {heirs.map((heir) => {
        const percentage = heir.percentage ? Math.round(heir.percentage * 100) : 0
        const fillPercentage = Math.max(0, Math.min(100, percentage))
        const isDeceased = heir.is_deceased
        
        const icon = getHeirIcon(heir.relationship)
        const communicationStatus = formatCommunicationStatus(heir)
        const tooltipText = `${heir.name}${heir.relationship_label ? ` (${heir.relationship_label})` : ''}\n${percentage}% ownership\n${communicationStatus}${heir.contact_status_display ? `\nStatus: ${heir.contact_status_display}` : ''}${isDeceased ? '\n(Deceased)' : ''}`
        
        const showStatusDot = !!(heir.contact_status && heir.contact_status.trim() !== '')
        const statusDotColor = getStatusDotColor(heir.contact_status)
        
        return (
          <TooltipProvider key={heir.id}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="relative inline-flex items-center justify-center cursor-help">
                  <div
                    className={cn(
                      "relative w-5 h-5 rounded-full flex items-center justify-center border transition-all overflow-hidden",
                      isDeceased ? "opacity-50 grayscale border-slate-300 dark:border-slate-600" : "border-slate-300 dark:border-slate-600"
                    )}
                  >
                    {/* Background fill representing percentage - fills from bottom */}
                    {fillPercentage > 0 && (
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-primary/70 transition-all"
                        style={{
                          height: `${fillPercentage}%`,
                        }}
                      />
                    )}
                    {/* Icon */}
                    <div className={cn(
                      "relative z-10",
                      fillPercentage > 50 ? "text-primary-foreground" : "text-slate-600 dark:text-slate-300"
                    )}>
                      {icon}
                    </div>
                  </div>
                  {/* Status dot on top-left - outside overflow-hidden container */}
                  {showStatusDot && (
                    <div
                      className={cn(
                        "absolute -top-0.5 -left-0.5 w-2 h-2 rounded-full border-2 border-white dark:border-slate-900 z-30 shadow-sm",
                        statusDotColor
                      )}
                    />
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs whitespace-pre-line">
                <p>{tooltipText}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )
      })}
    </div>
  )
}
