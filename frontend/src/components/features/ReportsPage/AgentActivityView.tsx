import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Trophy, Medal, FileText, MessageSquare, Phone, Loader2, CalendarX, LogIn, LogOut, ChevronDown, ChevronUp } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, Label,
} from 'recharts'
import type {
  AgentActivityData, ActivityItem, AgentSummary, DailyBreakdown, LoginActivity,
} from '@/hooks/useReportsPageLogic'

const COLORS = {
  notes: 'hsl(45, 93%, 47%)',
  outbound_sms: 'hsl(142, 71%, 45%)',
  inbound_sms: 'hsl(142, 50%, 65%)',
  outbound_calls: 'hsl(217, 91%, 60%)',
  inbound_calls: 'hsl(217, 70%, 75%)',
  sms: 'hsl(142, 71%, 45%)',
  calls: 'hsl(217, 91%, 60%)',
}

interface AgentActivityViewProps {
  data: AgentActivityData
  activityFeed: ActivityItem[]
  activityTypeFilter: 'all' | 'note' | 'sms' | 'call' | 'login'
  onActivityTypeFilterChange: (filter: 'all' | 'note' | 'sms' | 'call' | 'login') => void
  activityPage: number
  activityTotalPages: number
  activityFeedLoading: boolean
  onLoadMore: () => void
  selectedUserId: string
}

// --- Leaderboard ---
function Leaderboard({ summaries, selectedUserId }: { summaries: AgentSummary[]; selectedUserId: string }) {
  const getRankDisplay = (rank: number) => {
    if (rank === 1) return <Trophy className="h-4 w-4 text-yellow-500" />
    if (rank === 2) return <Medal className="h-4 w-4 text-gray-400" />
    if (rank === 3) return <Medal className="h-4 w-4 text-amber-700" />
    return (
      <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-muted text-[11px] font-medium text-muted-foreground">
        {rank}
      </span>
    )
  }

  if (summaries.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <CalendarX className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">No agent activity found. Try a wider date range.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Leaderboard</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-12 h-8 text-xs">#</TableHead>
              <TableHead className="h-8 text-xs">Agent</TableHead>
              <TableHead className="text-right h-8 text-xs">Notes</TableHead>
              <TableHead className="text-right h-8 text-xs">SMS Out</TableHead>
              <TableHead className="text-right h-8 text-xs">SMS In</TableHead>
              <TableHead className="text-right h-8 text-xs">Calls Out</TableHead>
              <TableHead className="text-right h-8 text-xs">Calls In</TableHead>
              <TableHead className="text-right h-8 text-xs">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {summaries.map((agent, idx) => {
              const isSelected = selectedUserId === agent.user_id.toString()
              return (
                <TableRow
                  key={agent.user_id}
                  className={isSelected ? 'bg-primary/5' : ''}
                >
                  <TableCell className="py-2">{getRankDisplay(idx + 1)}</TableCell>
                  <TableCell className={`py-2 text-sm ${isSelected ? 'font-semibold' : ''}`}>{agent.user_name}</TableCell>
                  <TableCell className="text-right py-2">
                    <span style={{ color: COLORS.notes }} className="text-sm font-medium tabular-nums">{agent.summary.total_notes}</span>
                  </TableCell>
                  <TableCell className="text-right py-2">
                    <span style={{ color: COLORS.outbound_sms }} className="text-sm font-medium tabular-nums">{agent.summary.outbound_sms}</span>
                  </TableCell>
                  <TableCell className="text-right py-2">
                    <span style={{ color: COLORS.inbound_sms }} className="text-sm font-medium tabular-nums">{agent.summary.inbound_sms}</span>
                  </TableCell>
                  <TableCell className="text-right py-2">
                    <span style={{ color: COLORS.outbound_calls }} className="text-sm font-medium tabular-nums">{agent.summary.outbound_calls}</span>
                  </TableCell>
                  <TableCell className="text-right py-2">
                    <span style={{ color: COLORS.inbound_calls }} className="text-sm font-medium tabular-nums">{agent.summary.inbound_calls}</span>
                  </TableCell>
                  <TableCell className="text-right py-2 font-bold text-sm tabular-nums">{agent.summary.total_actions}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// --- Charts ---
function ActivityCharts({ dailyBreakdown, summaries }: { dailyBreakdown: DailyBreakdown[]; summaries: AgentSummary[] }) {
  const totals = useMemo(() => {
    const t = { notes: 0, sms: 0, calls: 0 }
    summaries.forEach(a => {
      t.notes += a.summary.total_notes
      t.sms += a.summary.total_sms
      t.calls += a.summary.total_calls
    })
    return t
  }, [summaries])

  const totalActions = totals.notes + totals.sms + totals.calls

  const pieData = [
    { name: 'Notes', value: totals.notes, color: COLORS.notes },
    { name: 'SMS', value: totals.sms, color: COLORS.sms },
    { name: 'Calls', value: totals.calls, color: COLORS.calls },
  ]

  const barData = useMemo(() =>
    dailyBreakdown.map(d => ({
      ...d,
      dateLabel: new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    })),
    [dailyBreakdown]
  )

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-2">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Activity Over Time</CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={30} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="notes" stackId="a" fill={COLORS.notes} name="Notes" />
                <Bar dataKey="outbound_sms" stackId="a" fill={COLORS.outbound_sms} name="SMS Out" />
                <Bar dataKey="inbound_sms" stackId="a" fill={COLORS.inbound_sms} name="SMS In" />
                <Bar dataKey="outbound_calls" stackId="a" fill={COLORS.outbound_calls} name="Calls Out" />
                <Bar dataKey="inbound_calls" stackId="a" fill={COLORS.inbound_calls} name="Calls In" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-sm text-muted-foreground">
              No daily data available.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Activity Mix</CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          {totalActions > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                  <Label
                    value={totalActions.toString()}
                    position="center"
                    className="fill-foreground text-xl font-bold"
                  />
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [
                    `${value} (${Math.round((value / totalActions) * 100)}%)`,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-sm text-muted-foreground">
              No activity data.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// --- Login Activity Section ---
function LoginActivitySection({ loginActivity }: { loginActivity: LoginActivity }) {
  const [showEvents, setShowEvents] = useState(false)

  if (!loginActivity || loginActivity.sessions.length === 0) {
    return null
  }

  const formatTimestamp = (ts: string) => {
    const d = new Date(ts)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
      ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }

  const getActionBadge = (actionType: string) => {
    switch (actionType) {
      case 'login':
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[11px] px-1.5 py-0"><LogIn className="h-3 w-3 mr-0.5" />Login</Badge>
      case 'logout':
        return <Badge className="bg-slate-100 text-slate-800 border-slate-200 text-[11px] px-1.5 py-0"><LogOut className="h-3 w-3 mr-0.5" />Logout</Badge>
      case 'idle_logout':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-200 text-[11px] px-1.5 py-0"><LogOut className="h-3 w-3 mr-0.5" />Idle</Badge>
      default:
        return <Badge variant="secondary" className="text-[11px]">{actionType}</Badge>
    }
  }

  return (
    <Card>
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Login Activity</CardTitle>
          {loginActivity.events.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={() => setShowEvents(!showEvents)}
            >
              {showEvents ? <ChevronUp className="h-3 w-3 mr-1" /> : <ChevronDown className="h-3 w-3 mr-1" />}
              {showEvents ? 'Hide' : 'Show'} Events
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-8 text-xs">Agent</TableHead>
              <TableHead className="text-right h-8 text-xs">Logins</TableHead>
              <TableHead className="text-right h-8 text-xs">Logouts</TableHead>
              <TableHead className="text-right h-8 text-xs">Idle Logouts</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loginActivity.sessions.map((session) => (
              <TableRow key={session.user_id}>
                <TableCell className="py-2 text-sm">{session.user_name}</TableCell>
                <TableCell className="text-right py-2">
                  <span className="text-sm font-medium tabular-nums text-emerald-600">{session.total_logins}</span>
                </TableCell>
                <TableCell className="text-right py-2">
                  <span className="text-sm font-medium tabular-nums text-slate-600">{session.total_logouts}</span>
                </TableCell>
                <TableCell className="text-right py-2">
                  <span className="text-sm font-medium tabular-nums text-orange-600">{session.total_idle_logouts}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {showEvents && loginActivity.events.length > 0 && (
          <div className="mt-4 border-t pt-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Recent Events</p>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-8 text-xs w-[80px]">Action</TableHead>
                  <TableHead className="h-8 text-xs">Agent</TableHead>
                  <TableHead className="h-8 text-xs">Time</TableHead>
                  <TableHead className="h-8 text-xs hidden md:table-cell">IP Address</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loginActivity.events.map((event, idx) => (
                  <TableRow key={`${event.user_id}-${event.timestamp}-${idx}`}>
                    <TableCell className="py-1.5">{getActionBadge(event.action_type)}</TableCell>
                    <TableCell className="py-1.5 text-xs">{event.user_name}</TableCell>
                    <TableCell className="py-1.5 text-xs text-muted-foreground whitespace-nowrap">{formatTimestamp(event.timestamp)}</TableCell>
                    <TableCell className="py-1.5 text-xs text-muted-foreground hidden md:table-cell">{event.ip_address || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// --- Activity Feed Table ---
function ActivityFeedTable({
  feed,
  typeFilter,
  onTypeFilterChange,
  showAgentColumn,
  page,
  totalPages,
  feedLoading,
  onLoadMore,
}: {
  feed: ActivityItem[]
  typeFilter: 'all' | 'note' | 'sms' | 'call' | 'login'
  onTypeFilterChange: (f: 'all' | 'note' | 'sms' | 'call' | 'login') => void
  showAgentColumn: boolean
  page: number
  totalPages: number
  feedLoading: boolean
  onLoadMore: () => void
}) {
  const navigate = useNavigate()
  const sentinelRef = useRef<HTMLDivElement>(null)

  // Infinite scroll using page-level (window) scroll
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries
      if (entry.isIntersecting && page < totalPages && !feedLoading) {
        onLoadMore()
      }
    },
    [page, totalPages, feedLoading, onLoadMore]
  )

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(handleObserver, { threshold: 0.1 })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [handleObserver])

  const filteredFeed = useMemo(() => {
    if (typeFilter === 'all') return feed
    return feed.filter(item => item.type === typeFilter)
  }, [feed, typeFilter])

  const getTypeBadge = (type: string, actionType?: string) => {
    switch (type) {
      case 'note':
        return <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[11px] px-1.5 py-0"><FileText className="h-3 w-3 mr-0.5" />Note</Badge>
      case 'sms':
        return <Badge className="bg-green-100 text-green-800 border-green-200 text-[11px] px-1.5 py-0"><MessageSquare className="h-3 w-3 mr-0.5" />SMS</Badge>
      case 'call':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-[11px] px-1.5 py-0"><Phone className="h-3 w-3 mr-0.5" />Call</Badge>
      case 'login': {
        if (actionType === 'logout') {
          return <Badge className="bg-slate-100 text-slate-800 border-slate-200 text-[11px] px-1.5 py-0"><LogOut className="h-3 w-3 mr-0.5" />Logout</Badge>
        }
        if (actionType === 'idle_logout') {
          return <Badge className="bg-orange-100 text-orange-800 border-orange-200 text-[11px] px-1.5 py-0"><LogOut className="h-3 w-3 mr-0.5" />Idle</Badge>
        }
        return <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-[11px] px-1.5 py-0"><LogIn className="h-3 w-3 mr-0.5" />Login</Badge>
      }
      default:
        return <Badge variant="secondary" className="text-[11px]">{type}</Badge>
    }
  }

  const formatTimestamp = (ts: string) => {
    const d = new Date(ts)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
      ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }

  const getDetails = (item: ActivityItem) => {
    if (item.type === 'note') {
      return item.details.content_preview || '(no content)'
    }
    if (item.type === 'sms') {
      const parts = []
      if (item.details.direction) parts.push(item.details.direction)
      if (item.details.status) parts.push(item.details.status)
      if (item.details.message_preview) parts.push(`"${item.details.message_preview}"`)
      return parts.join(' - ') || '-'
    }
    if (item.type === 'call') {
      const parts = []
      if (item.details.direction) parts.push(item.details.direction)
      if (item.details.outcome) parts.push(item.details.outcome)
      if (item.details.call_duration != null) parts.push(`${item.details.call_duration}s`)
      return parts.join(' - ') || '-'
    }
    if (item.type === 'login') {
      const parts = []
      if (item.details.action_type) parts.push(item.details.action_type)
      if (item.details.ip_address) parts.push(`IP: ${item.details.ip_address}`)
      return parts.join(' - ') || '-'
    }
    return '-'
  }

  const filterTabs: { label: string; value: 'all' | 'note' | 'sms' | 'call' | 'login' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Notes', value: 'note' },
    { label: 'SMS', value: 'sms' },
    { label: 'Calls', value: 'call' },
    { label: 'Logins', value: 'login' },
  ]

  return (
    <Card>
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Activity Feed</CardTitle>
          <div className="flex gap-1">
            {filterTabs.map(tab => (
              <Button
                key={tab.value}
                variant={typeFilter === tab.value ? 'default' : 'ghost'}
                size="sm"
                className="h-7 px-2.5 text-xs"
                onClick={() => onTypeFilterChange(tab.value)}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[72px] h-8 text-xs pl-4">Type</TableHead>
              <TableHead className="h-8 text-xs">Date</TableHead>
              {showAgentColumn && <TableHead className="h-8 text-xs hidden md:table-cell">Agent</TableHead>}
              <TableHead className="h-8 text-xs">Property</TableHead>
              <TableHead className="h-8 text-xs hidden lg:table-cell">Heir</TableHead>
              <TableHead className="h-8 text-xs pr-4">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredFeed.map((item) => {
              const detailsText = getDetails(item)
              return (
                <TableRow key={`${item.type}-${item.id}`}>
                  <TableCell className="py-2 pl-4">{getTypeBadge(item.type, item.details.action_type)}</TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground whitespace-nowrap">{formatTimestamp(item.timestamp)}</TableCell>
                  {showAgentColumn && <TableCell className="py-2 text-xs hidden md:table-cell">{item.user_name}</TableCell>}
                  <TableCell className="py-2">
                    {item.property_id ? (
                      <button
                        onClick={() => navigate(`/properties/${item.property_id}`)}
                        className="text-xs text-primary hover:underline text-left truncate max-w-[200px] block"
                        title={item.property_address || undefined}
                      >
                        {item.property_address || `#${item.property_id}`}
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="py-2 text-xs hidden lg:table-cell">{item.heir_name || '-'}</TableCell>
                  <TableCell className="py-2 pr-4">
                    <span className="text-xs text-muted-foreground truncate block max-w-[250px]" title={detailsText}>
                      {detailsText}
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
            {filteredFeed.length === 0 && (
              <TableRow>
                <TableCell colSpan={showAgentColumn ? 6 : 5} className="text-center py-10">
                  <CalendarX className="h-6 w-6 mx-auto mb-1.5 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">No activity items found.</p>
                  <p className="text-xs text-muted-foreground/70 mt-0.5">Try adjusting the date range or filters above.</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* Sentinel for page-level infinite scroll */}
        <div ref={sentinelRef} className="h-px" />

        {feedLoading && (
          <div className="flex justify-center py-3 border-t">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// --- Main Component ---
export function AgentActivityView({
  data,
  activityFeed,
  activityTypeFilter,
  onActivityTypeFilterChange,
  activityPage,
  activityTotalPages,
  activityFeedLoading,
  onLoadMore,
  selectedUserId,
}: AgentActivityViewProps) {
  const showAgentColumn = selectedUserId === 'all'

  return (
    <div className="space-y-4">
      {/* Top row: leaderboard + charts side by side on desktop */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Leaderboard summaries={data.summaries} selectedUserId={selectedUserId} />
        <ActivityCharts dailyBreakdown={data.daily_breakdown} summaries={data.summaries} />
      </div>

      {/* Login Activity */}
      {data.login_activity && <LoginActivitySection loginActivity={data.login_activity} />}

      {/* Feed below */}
      <ActivityFeedTable
        feed={activityFeed}
        typeFilter={activityTypeFilter}
        onTypeFilterChange={onActivityTypeFilterChange}
        showAgentColumn={showAgentColumn}
        page={activityPage}
        totalPages={activityTotalPages}
        feedLoading={activityFeedLoading}
        onLoadMore={onLoadMore}
      />
    </div>
  )
}
