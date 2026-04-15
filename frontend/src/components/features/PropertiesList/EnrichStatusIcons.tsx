import React from 'react'
import { Database, Home, Scale, UserSearch } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface EnrichStatus {
  success: boolean
  error_message?: string | null
  last_run_at?: string
}

interface EnrichStatusIconsProps {
  enrichStatus: {
    attom?: EnrichStatus | null
    reapi?: EnrichStatus | null
    doxpop?: EnrichStatus | null
    enformion?: EnrichStatus | null
  } | null | undefined
}

const API_CONFIG = [
  {
    key: 'attom',
    name: 'Pre-Data API',
    icon: Database,
  },
  {
    key: 'reapi',
    name: 'RE API',
    icon: Home,
  },
  {
    key: 'doxpop',
    name: 'Court Records API',
    icon: Scale,
  },
  {
    key: 'enformion',
    name: 'Skip Trace API',
    icon: UserSearch,
  },
]

export function EnrichStatusIcons({ enrichStatus }: EnrichStatusIconsProps) {
  return (
    <TooltipProvider>
      <div className="flex items-center gap-1">
        {API_CONFIG.map((api) => {
          const Icon = api.icon
          const status = enrichStatus?.[api.key as keyof typeof enrichStatus]
          
          // Determine color based on status
          let iconColor = 'text-gray-400 dark:text-gray-600' // Gray: not called
          let tooltipText = `${api.name}: Not called`
          
          if (status) {
            if (status.success) {
              iconColor = 'text-green-600 dark:text-green-400' // Green: successful
              tooltipText = `${api.name}: Success`
              if (status.last_run_at) {
                const date = new Date(status.last_run_at)
                tooltipText += ` (${date.toLocaleDateString()})`
              }
            } else {
              iconColor = 'text-red-600 dark:text-red-400' // Red: failed
              tooltipText = `${api.name}: Failed`
              if (status.error_message) {
                tooltipText += ` - ${status.error_message}`
              }
              if (status.last_run_at) {
                const date = new Date(status.last_run_at)
                tooltipText += ` (${date.toLocaleDateString()})`
              }
            }
          }
          
          return (
            <Tooltip key={api.key}>
              <TooltipTrigger asChild>
                <div className="flex items-center justify-center cursor-help">
                  <Icon className={`h-4 w-4 ${iconColor}`} />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>{tooltipText}</p>
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>
    </TooltipProvider>
  )
}
