import React, { useEffect, useRef } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useActivityLog } from '@/hooks/useActivityLog'
import { ClipboardList } from 'lucide-react'

const ACTION_LABELS: Record<string, string> = {
  login: 'Login',
  logout: 'Logout',
  idle_logout: 'Idle logout',
  action: 'Action',
}

function ActivityLogPage({ user }: { user: { role?: string } | null }) {
  useEffect(() => {
    document.title = 'Activity Log | Ancestry Bureau'
  }, [])

  const {
    entries,
    loading,
    loadingMore,
    count,
    totalPages,
    hasMore,
    filters,
    updateFilter,
    users,
    refetch,
    loadMore,
  } = useActivityLog()

  const sentinelRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!hasMore || loading || loadingMore) return
    const sentinel = sentinelRef.current
    const root = scrollContainerRef.current
    if (!sentinel || !root) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore()
      },
      { root, rootMargin: '200px', threshold: 0 }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, loading, loadingMore, loadMore])

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground">You need admin privileges to view the activity log.</p>
        </div>
      </div>
    )
  }

  const formatDetails = (details: Record<string, unknown>) => {
    if (!details || Object.keys(details).length === 0) return '-'
    if (details.method && details.path) return `${details.method} ${details.path}`
    return JSON.stringify(details)
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background">
        <div className="mx-auto max-w-full px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <ClipboardList className="h-7 w-7" />
                Activity Log
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Monitor member logins, logouts, and actions
              </p>
            </div>
            <Button variant="outline" onClick={refetch} disabled={loading}>
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-full px-6 py-6">
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="space-y-2">
            <Label>User</Label>
            <Select value={filters.user_id || 'all'} onValueChange={(v) => updateFilter('user_id', v === 'all' ? '' : v)}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="All users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All users</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={String(u.id)}>
                    {u.name || u.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Action type</Label>
            <Select value={filters.action_type || 'all'} onValueChange={(v) => updateFilter('action_type', v === 'all' ? '' : v)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {Object.entries(ACTION_LABELS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>From date</Label>
            <Input
              type="date"
              className="w-[160px]"
              value={filters.date_from}
              onChange={(e) => updateFilter('date_from', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>To date</Label>
            <Input
              type="date"
              className="w-[160px]"
              value={filters.date_to}
              onChange={(e) => updateFilter('date_to', e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : (
          <>
            <div
              ref={scrollContainerRef}
              className="rounded-md border overflow-x-auto max-h-[calc(100vh-280px)] overflow-y-auto"
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>IP</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        No activity found
                      </TableCell>
                    </TableRow>
                  ) : (
                    entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>
                          {entry.user_email ?? entry.user_name ?? '-'}
                        </TableCell>
                        <TableCell>{ACTION_LABELS[entry.action_type] ?? entry.action_type}</TableCell>
                        <TableCell>
                          {entry.timestamp
                            ? new Date(entry.timestamp).toLocaleString()
                            : '-'}
                        </TableCell>
                        <TableCell className="max-w-[300px] truncate" title={formatDetails(entry.details)}>
                          {formatDetails(entry.details)}
                        </TableCell>
                        <TableCell>{entry.ip_address ?? '-'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              {entries.length > 0 && hasMore && (
                <div ref={sentinelRef} className="h-8 flex-shrink-0" aria-hidden />
              )}
            </div>

            {entries.length > 0 && (
              <>
                {loadingMore && (
                  <div className="flex justify-center py-4">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                )}
                {!loadingMore && hasMore && (
                  <p className="text-center text-sm text-muted-foreground py-2">
                    Scroll for more · {entries.length} of {count} shown
                  </p>
                )}
                {!hasMore && count > 0 && (
                  <p className="text-center text-sm text-muted-foreground py-2">
                    {count} total entries
                  </p>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default ActivityLogPage
