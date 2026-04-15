import React, { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Home, MessageSquare, Users, Trophy, Medal } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, Label,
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

const STATUS_COLORS = [
  'hsl(217, 91%, 60%)',
  'hsl(142, 71%, 45%)',
  'hsl(45, 93%, 47%)',
  'hsl(0, 72%, 51%)',
  'hsl(280, 67%, 55%)',
  'hsl(190, 90%, 50%)',
  'hsl(30, 90%, 55%)',
  'hsl(330, 70%, 50%)',
]

interface TeamOverviewData {
  total_properties?: number
  total_communications?: number
  active_users?: number
  total_notes?: number
  properties_by_status?: Array<{ status: string; count: number }>
  properties_by_user?: Array<{
    assigned_to__first_name?: string
    assigned_to__last_name?: string
    assigned_to__email?: string
    created_by__first_name?: string
    created_by__last_name?: string
    created_by__email?: string
    count: number
  }>
  properties_over_time?: Array<{ date: string; count: number }>
  communications_by_type?: Array<{ communication_type: string; count: number }>
  communications_by_direction?: Array<{ direction: string; type: string; count: number }>
  [key: string]: any
}

interface TeamOverviewViewProps {
  data: TeamOverviewData | null
  formatDate: (dateString: string | null | undefined) => string
}

const TOOLTIP_STYLE = {
  backgroundColor: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '6px',
  fontSize: '12px',
  padding: '8px 12px',
}

export function TeamOverviewView({ data, formatDate }: TeamOverviewViewProps) {
  if (!data) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No data available for the selected filters.</p>
        </CardContent>
      </Card>
    )
  }

  const barData = useMemo(() =>
    (data.properties_over_time || []).map(d => ({
      ...d,
      dateLabel: new Date(d.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    })),
    [data.properties_over_time]
  )

  const statusPieData = useMemo(() =>
    (data.properties_by_status || []).map((s, i) => ({
      name: (s.status || 'Unknown').replace(/_/g, ' '),
      value: s.count,
      color: STATUS_COLORS[i % STATUS_COLORS.length],
    })),
    [data.properties_by_status]
  )

  const totalStatusCount = statusPieData.reduce((sum, s) => sum + s.value, 0)

  // Build communication direction breakdown data for horizontal bar
  const commDirectionData = useMemo(() => {
    const dirData = data.communications_by_direction || []
    const result = [
      { name: 'SMS Out', value: 0, color: COLORS.outbound_sms },
      { name: 'SMS In', value: 0, color: COLORS.inbound_sms },
      { name: 'Calls Out', value: 0, color: COLORS.outbound_calls },
      { name: 'Calls In', value: 0, color: COLORS.inbound_calls },
    ]
    for (const item of dirData) {
      if (item.type === 'sms' && item.direction === 'outbound') result[0].value = item.count
      else if (item.type === 'sms' && item.direction === 'inbound') result[1].value = item.count
      else if (item.type === 'call' && item.direction === 'outbound') result[2].value = item.count
      else if (item.type === 'call' && item.direction === 'inbound') result[3].value = item.count
    }
    return result
  }, [data.communications_by_direction])

  const totalCommsForDonut = commDirectionData.reduce((s, d) => s + d.value, 0) + (data.total_notes || 0)

  const commDonutData = useMemo(() => {
    const smsTotal = commDirectionData[0].value + commDirectionData[1].value
    const callsTotal = commDirectionData[2].value + commDirectionData[3].value
    return [
      { name: 'SMS', value: smsTotal, color: COLORS.sms },
      { name: 'Calls', value: callsTotal, color: COLORS.calls },
      { name: 'Notes', value: data.total_notes || 0, color: COLORS.notes },
    ]
  }, [commDirectionData, data.total_notes])

  const propertiesByUser = data.properties_by_user || []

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

  const getUserName = (user: TeamOverviewData['properties_by_user'] extends Array<infer U> ? U : never) => {
    const first = user.assigned_to__first_name || user.created_by__first_name || ''
    const last = user.assigned_to__last_name || user.created_by__last_name || ''
    const email = user.assigned_to__email || user.created_by__email || ''
    if (first && last) return `${first} ${last}`
    return email
  }

  return (
    <div className="space-y-4">
      {/* Top row — 3 metric cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 mb-1">
              <Home className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Total Properties</span>
            </div>
            <p className="text-3xl font-bold">{data.total_properties || 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 mb-1">
              <MessageSquare className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Total Communications</span>
            </div>
            <p className="text-3xl font-bold">{data.total_communications || 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 mb-1">
              <Users className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Active Users</span>
            </div>
            <p className="text-3xl font-bold">{data.active_users || 0}</p>
          </CardContent>
        </Card>
      </div>

      {/* Middle row — Bar chart + Donut chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Properties Over Time</CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={barData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={30} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" fill="hsl(217, 91%, 60%)" name="Properties" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[220px] text-sm text-muted-foreground">
                No timeline data available.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Properties by Status</CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            {statusPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statusPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                    <Label
                      value={totalStatusCount.toString()}
                      position="center"
                      className="fill-foreground text-xl font-bold"
                    />
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      `${value} (${totalStatusCount > 0 ? Math.round((value / totalStatusCount) * 100) : 0}%)`,
                      name,
                    ]}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[220px] text-sm text-muted-foreground">
                No status data available.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom row — Leaderboard + Communications Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Properties by User leaderboard */}
        <Card>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Properties by User</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3">
            {propertiesByUser.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-12 h-8 text-xs">#</TableHead>
                    <TableHead className="h-8 text-xs">User</TableHead>
                    <TableHead className="text-right h-8 text-xs">Properties</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {propertiesByUser.map((user, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="py-2">{getRankDisplay(idx + 1)}</TableCell>
                      <TableCell className="py-2 text-sm">{getUserName(user)}</TableCell>
                      <TableCell className="text-right py-2 font-bold text-sm tabular-nums">{user.count}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">No user data available.</div>
            )}
          </CardContent>
        </Card>

        {/* Communications Breakdown */}
        <Card>
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Communications Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="px-2 pb-3">
            {totalCommsForDonut > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* Horizontal bars for direction split */}
                <div className="space-y-3 px-2 pt-2">
                  {commDirectionData.map((item) => {
                    const maxVal = Math.max(...commDirectionData.map(d => d.value), 1)
                    const pct = (item.value / maxVal) * 100
                    return (
                      <div key={item.name}>
                        <div className="flex items-center justify-between mb-1">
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

                {/* Donut for SMS vs Calls vs Notes */}
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={commDonutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={60}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {commDonutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                      <Label
                        value={totalCommsForDonut.toString()}
                        position="center"
                        className="fill-foreground text-lg font-bold"
                      />
                    </Pie>
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        `${value} (${Math.round((value / totalCommsForDonut) * 100)}%)`,
                        name,
                      ]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-center h-[180px] text-sm text-muted-foreground">
                No communication data available.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
