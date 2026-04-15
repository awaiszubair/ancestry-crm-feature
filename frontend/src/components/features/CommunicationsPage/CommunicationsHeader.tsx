import React from 'react'
import { Button } from '@/components/ui/button'
import { Phone, MessageSquare, RefreshCw, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CommunicationsHeaderProps {
  totalCount: number
  refreshing: boolean
  twilioConfigured: boolean
  onRefresh: () => void
  onQuickDial: () => void
  onNewCommunication: () => void
}

export function CommunicationsHeader({
  totalCount,
  refreshing,
  twilioConfigured,
  onRefresh,
  onQuickDial,
  onNewCommunication
}: CommunicationsHeaderProps) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Phone className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Communications</h1>
              <p className="text-sm text-muted-foreground">
                {totalCount} {totalCount === 1 ? 'record' : 'records'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={refreshing}
              className="cursor-pointer text-slate-600"
            >
              <RefreshCw className={cn("h-4 w-4 mr-2", refreshing && "animate-spin")} />
              Refresh
            </Button>
            {twilioConfigured && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onQuickDial}
                  className="cursor-pointer"
                >
                  <Zap className="h-4 w-4 mr-2" />
                  Quick Dial
                </Button>
                <Button
                  size="sm"
                  onClick={onNewCommunication}
                  className="cursor-pointer bg-primary hover:bg-primary/90"
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  New Communication
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}


