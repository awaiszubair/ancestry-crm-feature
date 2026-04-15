import { useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Phone, MessageSquare, Building2, Clock, User, MoreHorizontal, CheckCircle, PhoneCall, ExternalLink, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useNavigate } from 'react-router-dom'

interface Communication {
  id: number
  communication_type: string
  direction?: string
  status: string
  property?: number
  property_address?: string
  heir?: number
  heir_name?: string
  to_number?: string
  message?: string
  outcome?: string
  outcome_notes?: string
  initiated_by?: number
  initiated_by_name?: string
  created_at: string
  call_duration?: number
  status_display?: string
  [key: string]: any
}

interface Group {
  property_id?: number
  property_address?: string
  communications: Communication[]
}

interface CommunicationsListProps {
  groups: Group[]
  formatTimeAgo: (dateString: string) => string
  getInitials: (name?: string) => string
  truncateMessage: (message?: string, maxLength?: number) => string | null
  onUpdateOutcome: (comm: Communication) => void
  onCallFromRow: (comm: Communication) => void
  hasMore?: boolean
  loadingMore?: boolean
  onLoadMore?: () => void
}

export function CommunicationsList({
  groups,
  formatTimeAgo,
  getInitials,
  truncateMessage,
  onUpdateOutcome,
  onCallFromRow,
  hasMore,
  loadingMore,
  onLoadMore
}: CommunicationsListProps) {
  const navigate = useNavigate()
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!hasMore || !onLoadMore) return
    const sentinel = sentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingMore) {
          onLoadMore()
        }
      },
      { rootMargin: '200px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, loadingMore, onLoadMore])

  return (
    <Card className="border-slate-200 shadow-sm">
      <div className="divide-y divide-slate-100">
        {groups.map((group) => (
          <div key={group.property_id || 'no_property'}>
            <div className="px-5 py-3 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center">
                  <Building2 className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-medium text-sm text-slate-900">
                    {group.property_address}
                  </h3>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs font-normal">
                  {group.communications.length} comm{group.communications.length !== 1 ? 's' : ''}
                </Badge>
                {group.property_id && group.communications.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      // Navigate to property with communications tab open
                      // If there's a specific heir in the first communication, we'll auto-select it
                      const firstComm = group.communications[0]
                      const heirId = firstComm.heir
                      let url = `/properties/${group.property_id}?tab=communication`
                      if (heirId) {
                        url += `&heirId=${heirId}`
                      }
                      navigate(url)
                    }}
                    className="h-7 px-2 text-xs cursor-pointer"
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    View
                  </Button>
                )}
              </div>
            </div>

            <div>
              <AnimatePresence>
                {group.communications.map((comm, index) => {
                  return (
                    <motion.div
                      key={comm.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.03, duration: 0.2 }}
                      className="group px-5 py-4 flex items-start gap-4 hover:bg-slate-50/60 transition-colors cursor-default border-b border-slate-50 last:border-b-0"
                    >
                      <div className="relative flex-shrink-0">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-slate-100 text-slate-600 text-sm font-medium">
                            {getInitials(comm.heir_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className={cn(
                          "absolute -bottom-1 -right-1 h-5 w-5 rounded-full flex items-center justify-center border-2 border-white",
                          comm.communication_type === 'sms' ? 'bg-blue-500' : 'bg-emerald-500'
                        )}>
                          {comm.communication_type === 'sms' ? (
                            <MessageSquare className="h-2.5 w-2.5 text-white" />
                          ) : (
                            <Phone className="h-2.5 w-2.5 text-white" />
                          )}
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-semibold text-sm text-slate-900">
                            {comm.heir_name || 'Unknown'}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-xs text-slate-500 font-mono">
                            {comm.to_number}
                          </span>
                        </div>
                        
                        <p className="text-sm text-slate-500 truncate">
                          {comm.communication_type === 'sms' ? (
                            comm.message ? (
                              <span className="italic">"{truncateMessage(comm.message)}"</span>
                            ) : (
                              <span className="text-slate-400">SMS sent</span>
                            )
                          ) : (
                            <span className="text-slate-400">
                              {comm.call_duration 
                                ? `Call • ${comm.call_duration}s duration`
                                : `Call • ${comm.status_display || comm.status}`
                              }
                            </span>
                          )}
                        </p>

                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatTimeAgo(comm.created_at)}
                          </span>
                          {comm.initiated_by_name && (
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {comm.initiated_by_name}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0">
                        <Badge 
                          variant="outline" 
                          className={cn(
                            "text-xs font-medium border",
                            comm.direction === 'inbound' 
                              ? 'bg-blue-50 text-blue-700 border-blue-200' 
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          )}
                        >
                          {comm.direction === 'inbound' ? 'Received' : 'Sent'}
                        </Badge>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              onClick={() => onUpdateOutcome(comm)}
                              className="cursor-pointer"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Update Outcome
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => onCallFromRow(comm)}
                              className="cursor-pointer"
                            >
                              <PhoneCall className="h-4 w-4 mr-2" />
                              Call Now
                            </DropdownMenuItem>
                            {group.property_id && (
                              <DropdownMenuItem 
                                onClick={() => navigate(`/properties/${group.property_id}`)}
                                className="cursor-pointer"
                              >
                                <ExternalLink className="h-4 w-4 mr-2" />
                                Go to Property
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          </div>
        ))}
      </div>
      {(hasMore || loadingMore) && (
        <div ref={sentinelRef} className="flex items-center justify-center py-4 border-t border-slate-100">
          {loadingMore ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading more...
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={onLoadMore} className="text-xs text-muted-foreground">
              Load more
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}


