import React from 'react'
import { ChangeLogItem } from './ChangeLogItem'

interface ChangeLog {
  id: number
  field_name: string
  field_display_name?: string
  old_value?: string
  new_value?: string
  changed_by_name?: string
  change_source: string
  notes?: string
  created_at: string
}

interface ChangeLogTabProps {
  changeLogs: ChangeLog[]
  loadingLogs: boolean
}

export function ChangeLogTab({ changeLogs, loadingLogs }: ChangeLogTabProps) {
  return (
    <div className="border rounded-lg p-6">
      {loadingLogs ? (
        <div className="text-sm text-muted-foreground">Loading change log...</div>
      ) : changeLogs.length === 0 ? (
        <div className="text-sm text-muted-foreground">No changes recorded yet.</div>
      ) : (
        <div className="space-y-4">
          {changeLogs.map((log) => (
            <ChangeLogItem key={log.id} log={log} />
          ))}
        </div>
      )}
    </div>
  )
}

