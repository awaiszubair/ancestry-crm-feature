import React, { useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Activity, MessageSquare, CheckCircle2, FileText, User } from 'lucide-react'
import {
  PieChart, Pie, Cell, Label, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'

const COLORS = {
  notes: 'hsl(45, 93%, 47%)',
  outbound_sms: 'hsl(142, 71%, 45%)',
  inbound_sms: 'hsl(142, 50%, 65%)',
  outbound_calls: 'hsl(217, 91%, 60%)',
  inbound_calls: 'hsl(217, 70%, 75%)',
  sms: 'hsl(142, 71%, 45%)',
  calls: 'hsl(217, 91%, 60%)',
}

const TOOLTIP_STYLE = {
  backgroundColor: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '6px',
  fontSize: '12px',
  padding: '8px 12px',
}

interface UserKPI {
  user_id: number
  user_name: string
  user_email: string
  user_role?: string
  properties_assigned?: {
    total: number
  }
  communications?: {
    total: number
    recent_7_days?: number
    by_type?: Array<{ communication_type: string; count: number }>
    by_outcome?: Array<{ outcome: string; count: number }>
    outbound_sms?: number
    inbound_sms?: number
    outbound_calls?: number
    inbound_calls?: number
  }
  outcomes?: {
    total: number
    by_outcome?: Array<{ outcome: string; count: number }>
  }
  notes_created?: number | {
    total: number
  }
  [key: string]: any
}

interface UserKPIsViewProps {
  data: UserKPI[]
  formatDate: (dateString: string | null | undefined) => string
  onKpiClick: (kpiType: string, userKPI: UserKPI) => void
}

function UserCard({ userKPI, onKpiClick }: { userKPI: UserKPI; onKpiClick: (kpiType: string, userKPI: UserKPI) => void }) {
  const notesCount = typeof userKPI.notes_created === 'object'
    ? (userKPI.notes_created?.total ?? 0)
    : (userKPI.notes_created ?? 0)

  const outSms = userKPI.communications?.outbound_sms ?? 0
  const inSms = userKPI.communications?.inbound_sms ?? 0
  const outCalls = userKPI.communications?.outbound_calls ?? 0
  const inCalls = userKPI.communications?.inbound_calls ?? 0

  const commBarData = useMemo(() => [
    { name: 'SMS Out', value: outSms, color: COLORS.outbound_sms },
    { name: 'SMS In', value: inSms, color: COLORS.inbound_sms },
    { name: 'Calls Out', value: outCalls, color: COLORS.outbound_calls },
    { name: 'Calls In', value: inCalls, color: COLORS.inbound_calls },
  ], [outSms, inSms, outCalls, inCalls])

  const totalSms = outSms + inSms
  const totalCalls = outCalls + inCalls
  const totalActivity = totalSms + totalCalls + notesCount

  const donutData = useMemo(() => [
    { name: 'SMS', value: totalSms, color: COLORS.sms },
    { name: 'Calls', value: totalCalls, color: COLORS.calls },
    { name: 'Notes', value: notesCount, color: COLORS.notes },
  ], [totalSms, totalCalls, notesCount])

  const maxBarValue = Math.max(...commBarData.map(d => d.value), 1)

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              {userKPI.user_name}
            </CardTitle>
            <CardDescription className="mt-1">
              {userKPI.user_email} {userKPI.user_role ? `\u2022 ${userKPI.user_role}` : ''}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Top row — 4 KPI metric cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <div
            className="p-3 bg-purple-50 rounded-lg border border-purple-200 cursor-pointer hover:bg-purple-100 transition-colors"
            onClick={() => onKpiClick('properties_assigned', userKPI)}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-purple-700">Properties Assigned</span>
              <Activity className="h-3.5 w-3.5 text-purple-600" />
            </div>
            <p className="text-2xl font-bold text-purple-900">{userKPI.properties_assigned?.total || 0}</p>
          </div>

          <div
            className="p-3 bg-green-50 rounded-lg border border-green-200 cursor-pointer hover:bg-green-100 transition-colors"
            onClick={() => onKpiClick('communications', userKPI)}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-green-700">Communications</span>
              <MessageSquare className="h-3.5 w-3.5 text-green-600" />
            </div>
            <p className="text-2xl font-bold text-green-900">{userKPI.communications?.total || 0}</p>
            {userKPI.communications?.recent_7_days != null && userKPI.communications.recent_7_days > 0 && (
              <p className="text-[10px] text-green-600 mt-0.5">
                Last 7 days: {userKPI.communications.recent_7_days}
              </p>
            )}
          </div>

          <div
            className="p-3 bg-indigo-50 rounded-lg border border-indigo-200 cursor-pointer hover:bg-indigo-100 transition-colors"
            onClick={() => onKpiClick('outcomes', userKPI)}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-indigo-700">Outcomes</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />
            </div>
            <p className="text-2xl font-bold text-indigo-900">{userKPI.outcomes?.total || 0}</p>
          </div>

          <div
            className="p-3 bg-amber-50 rounded-lg border border-amber-200 cursor-pointer hover:bg-amber-100 transition-colors"
            onClick={() => onKpiClick('notes_created', userKPI)}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-amber-700">Notes Created</span>
              <FileText className="h-3.5 w-3.5 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-amber-900">{notesCount}</p>
          </div>
        </div>

        {/* Middle row — Communication bar + Activity mix donut */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
          {/* Left: horizontal bar chart for direction split */}
          <div className="lg:col-span-2">
            <Card className="border-dashed">
              <CardHeader className="pb-1 pt-3 px-4">
                <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Communication Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3">
                {commBarData.some(d => d.value > 0) ? (
                  <div className="space-y-2.5">
                    {commBarData.map((item) => {
                      const pct = (item.value / maxBarValue) * 100
                      return (
                        <div key={item.name}>
                          <div className="flex items-center justify-between mb-0.5">
                            <span className="text-xs font-medium">{item.name}</span>
                            <span className="text-xs font-bold tabular-nums">{item.value}</span>
                          </div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${pct}%`, backgroundColor: item.color }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-[100px] text-xs text-muted-foreground">
                    No communication data.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: donut chart for activity mix */}
          <Card className="border-dashed">
            <CardHeader className="pb-1 pt-3 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Activity Mix</CardTitle>
            </CardHeader>
            <CardContent className="px-2 pb-2">
              {totalActivity > 0 ? (
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie
                      data={donutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={52}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {donutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                      <Label
                        value={totalActivity.toString()}
                        position="center"
                        className="fill-foreground text-base font-bold"
                      />
                    </Pie>
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        `${value} (${Math.round((value / totalActivity) * 100)}%)`,
                        name,
                      ]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[140px] text-xs text-muted-foreground">
                  No activity data.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom row — Communications by type list */}
        {userKPI.communications?.by_type && userKPI.communications.by_type.length > 0 && (
          <div>
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Communications by Type</h3>
            <div className="flex gap-3">
              {userKPI.communications.by_type.map((type) => (
                <div key={type.communication_type} className="p-2.5 bg-slate-50 rounded-lg border">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
                    {type.communication_type}
                  </p>
                  <p className="text-lg font-bold">{type.count}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function UserKPIsView({ data, formatDate, onKpiClick }: UserKPIsViewProps) {
  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No KPI data found for the selected filters.</p>
          <p className="text-xs text-muted-foreground/70 mt-1">Try selecting a different user or widening the date range.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {data.map((userKPI) => (
        <UserCard key={userKPI.user_id} userKPI={userKPI} onKpiClick={onKpiClick} />
      ))}
    </div>
  )
}
