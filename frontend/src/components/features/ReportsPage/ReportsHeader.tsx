import React from 'react'
import { Button } from '@/components/ui/button'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ReportsHeaderProps {
  refreshing: boolean
  onRefresh: () => void
  lastUpdated: Date | null
}

export function ReportsHeader({ refreshing, onRefresh, lastUpdated }: ReportsHeaderProps) {
  const formatLastUpdated = (d: Date | null): string => {
    if (!d) return ''
    const now = new Date()
    const diffMs = now.getTime() - d.getTime()
    const diffSec = Math.floor(diffMs / 1000)
    if (diffSec < 10) return 'Updated just now'
    if (diffSec < 60) return `Updated ${diffSec}s ago`
    const diffMin = Math.floor(diffSec / 60)
    if (diffMin < 60) return `Updated ${diffMin}m ago`
    return `Updated at ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
  }

  return (
    <header className="border-b bg-white">
      <div className="mx-auto max-w-full px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold">Reports</h1>
            {lastUpdated && (
              <span className="text-xs text-muted-foreground">{formatLastUpdated(lastUpdated)}</span>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={refreshing}
            className="h-8 w-8 p-0"
          >
            <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
          </Button>
        </div>
      </div>
    </header>
  )
}
