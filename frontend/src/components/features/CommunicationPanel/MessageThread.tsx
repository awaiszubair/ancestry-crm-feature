import React from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { MessageSquare, Phone, Mic } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatPhoneNumber } from '@/utils/phoneFormatter'

interface Communication {
  id: number
  communication_type: string
  direction: string
  message?: string
  status_display?: string
  call_duration?: number
  created_at: string
  initiated_by_name?: string
  outcome_display?: string
  from_number?: string
  to_number?: string
  [key: string]: any
}

interface MessageThreadProps {
  loading: boolean
  loadingMore: boolean
  hasMore: boolean
  groupedMessages: Record<string, Communication[]>
  formatTime: (dateString: string) => string
  formatDate: (dateString: string) => string
  onUpdateOutcome: (comm: Communication) => void
  onLoadMore: () => void
  messagesEndRef: React.RefObject<HTMLDivElement>
  messagesTopRef?: React.RefObject<HTMLDivElement>
}

export function MessageThread({
  loading,
  loadingMore,
  hasMore,
  groupedMessages,
  formatTime,
  formatDate,
  onUpdateOutcome,
  onLoadMore,
  messagesEndRef,
  messagesTopRef
}: MessageThreadProps) {
  const scrollAreaRef = React.useRef<HTMLDivElement>(null)

  // Find the viewport element inside ScrollArea
  const findViewport = React.useCallback(() => {
    if (!scrollAreaRef.current) return null
    return scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement
  }, [])

  // Scroll to bottom function (instant, no animation)
  const scrollToBottom = React.useCallback(() => {
    const viewport = findViewport()
    if (!viewport) return

    // Set scroll position instantly without any transition
    viewport.scrollTop = viewport.scrollHeight
  }, [findViewport])

  // Track whether initial scroll has happened for this set of messages
  const hasScrolledRef = React.useRef(false)
  const prevGroupedKeysRef = React.useRef<string>('')

  // Scroll to bottom only on initial load (not when loading more or user is browsing)
  React.useEffect(() => {
    const currentKeys = Object.keys(groupedMessages).join(',')
    // Reset when messages are cleared (new conversation)
    if (currentKeys === '') {
      hasScrolledRef.current = false
      prevGroupedKeysRef.current = ''
      return
    }

    if (!loading && !loadingMore && !hasScrolledRef.current) {
      const timeoutId = setTimeout(() => {
        scrollToBottom()
        hasScrolledRef.current = true
      }, 50)
      return () => clearTimeout(timeoutId)
    }
    prevGroupedKeysRef.current = currentKeys
  }, [loading, loadingMore, groupedMessages, scrollToBottom])

  // Handle scroll to top for loading more messages
  React.useEffect(() => {
    const viewport = findViewport()
    if (!viewport) return

    const handleScroll = () => {
      // If scrolled to top (within 100px) and has more messages, load more
      if (viewport.scrollTop < 100 && hasMore && !loadingMore) {
        const previousScrollHeight = viewport.scrollHeight
        onLoadMore()
        // After loading, maintain scroll position
        setTimeout(() => {
          const updatedViewport = findViewport()
          if (updatedViewport) {
            updatedViewport.scrollTop = updatedViewport.scrollHeight - previousScrollHeight
          }
        }, 100)
      }
    }

    viewport.addEventListener('scroll', handleScroll)
    return () => viewport.removeEventListener('scroll', handleScroll)
  }, [hasMore, loadingMore, onLoadMore, findViewport])
  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  if (Object.keys(groupedMessages).length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-12 text-center">
        <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
          <MessageSquare className="h-6 w-6 text-slate-400" />
        </div>
        <p className="text-sm font-medium text-slate-600">No messages yet</p>
        <p className="text-xs text-muted-foreground mt-1">
          Start the conversation by sending an SMS
        </p>
      </div>
    )
  }

  return (
    <ScrollArea ref={scrollAreaRef} className="flex-1 bg-slate-50 min-h-0">
      <div className="p-4 space-y-4">
        {loadingMore && (
          <div className="flex items-center justify-center py-2">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <span className="ml-2 text-xs text-muted-foreground">Loading older messages...</span>
          </div>
        )}
        <div ref={messagesTopRef} />
        {Object.entries(groupedMessages).map(([date, messages]) => (
          <div key={date}>
            <div className="flex items-center justify-center my-4">
              <span className="px-3 py-1 bg-white rounded-full text-xs text-muted-foreground shadow-sm border">
                {date}
              </span>
            </div>

            <div className="space-y-3">
              {messages.map((comm) => {
                const isSent = comm.direction === 'outbound'
                // For inbound messages, default to "Delivered" if outcome is pending or not set
                const displayOutcome = isSent
                  ? (comm.outcome_display || 'Set Outcome')
                  : (comm.outcome_display === 'Pending' || !comm.outcome_display ? 'Delivered' : comm.outcome_display)
                const isCall = comm.communication_type === 'call'
                const isAiVoice = comm.communication_type === 'ai_voice'

                return (
                  <div
                    key={comm.id}
                    className={cn(
                      "flex",
                      isSent ? "justify-end" : "justify-start"
                    )}
                  >
                    <div className={cn(
                      "max-w-[75%] rounded-2xl px-4 py-2.5 shadow-sm",
                      isSent
                        ? "bg-[#1B4332] text-white rounded-br-md"
                        : "bg-white border rounded-bl-md"
                    )}>
                      <div className={cn(
                        "flex items-center gap-1.5 mb-1",
                        isSent ? "text-white/70" : "text-muted-foreground"
                      )}>
                        {isCall ? (
                          <Phone className="h-3 w-3" />
                        ) : isAiVoice ? (
                          <Mic className="h-3 w-3" />
                        ) : (
                          <MessageSquare className="h-3 w-3" />
                        )}
                        <span className="text-[10px] font-medium uppercase">
                          {isCall ? 'Call' : isAiVoice ? 'AI Voicemail' : 'SMS'}
                        </span>
                        <span className="text-[10px]">• {comm.status_display}</span>
                      </div>

                      {comm.message && (
                        <p className={cn(
                          "text-sm",
                          isSent ? "text-white" : "text-foreground"
                        )}>
                          {comm.message}
                        </p>
                      )}

                      {isCall && comm.call_duration && (
                        <p className={cn(
                          "text-sm",
                          isSent ? "text-white" : "text-foreground"
                        )}>
                          Call duration: {comm.call_duration}s
                        </p>
                      )}

                      <div className={cn(
                        "flex items-center justify-between gap-3 mt-2 pt-2 border-t",
                        isSent ? "border-white/20" : "border-slate-100"
                      )}>
                        <span className={cn(
                          "text-[10px]",
                          isSent ? "text-white/60" : "text-muted-foreground"
                        )}>
                          {formatTime(comm.created_at)}
                          {isSent && comm.initiated_by_name && ` • ${comm.initiated_by_name}`}
                          {!isSent && comm.from_number && ` • ${formatPhoneNumber(comm.from_number)}`}
                        </span>
                        <button
                          onClick={() => onUpdateOutcome(comm)}
                          className={cn(
                            "text-[10px] font-medium hover:underline cursor-pointer",
                            isSent ? "text-white/80" : "text-primary"
                          )}
                        >
                          {displayOutcome}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
    </ScrollArea>
  )
}


