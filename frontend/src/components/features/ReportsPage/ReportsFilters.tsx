import React from 'react'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DateRangePicker } from '@/components/ui/date-range-picker'

interface User {
  id: number
  name?: string
  email: string
}

type ReportType = 'agent_activity' | 'user_kpis' | 'team_overview'

interface ReportsFiltersProps {
  reportType: ReportType
  onReportTypeChange: (value: ReportType) => void
  selectedUserId: string
  onSelectedUserIdChange: (value: string) => void
  dateRange: { from: string | null; to: string | null }
  onDateRangeChange: (range: { from: string | null; to: string | null }) => void
  users: User[]
  disabled?: boolean
}

export function ReportsFilters({
  reportType,
  onReportTypeChange,
  selectedUserId,
  onSelectedUserIdChange,
  dateRange,
  onDateRangeChange,
  users,
  disabled = false,
}: ReportsFiltersProps) {
  return (
    <div className="flex flex-wrap items-end gap-3 mb-6">
      <div className="space-y-1 min-w-[160px]">
        <Label className="text-xs text-muted-foreground">Report</Label>
        <Select value={reportType} onValueChange={onReportTypeChange as (value: string) => void} disabled={disabled}>
          <SelectTrigger className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="agent_activity">Agent Activity</SelectItem>
            <SelectItem value="user_kpis">User KPIs</SelectItem>
            <SelectItem value="team_overview">Team Overview</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {(reportType === 'user_kpis' || reportType === 'agent_activity') && (
        <div className="space-y-1 min-w-[160px]">
          <Label className="text-xs text-muted-foreground">User</Label>
          <Select value={selectedUserId} onValueChange={onSelectedUserIdChange} disabled={disabled}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              {Array.isArray(users) && users.map((u) => (
                <SelectItem key={u.id} value={u.id.toString()}>
                  {u.name || u.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-1 min-w-[200px]">
        <Label className="text-xs text-muted-foreground">Date Range</Label>
        <DateRangePicker
          value={dateRange}
          onChange={onDateRangeChange}
          className="h-9"
        />
      </div>
    </div>
  )
}
