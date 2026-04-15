import { useEffect } from 'react'
import { useReportsPageLogic } from '@/hooks/useReportsPageLogic'
import { ReportsHeader } from '@/components/features/ReportsPage/ReportsHeader'
import { ReportsFilters } from '@/components/features/ReportsPage/ReportsFilters'
import { UserKPIsView } from '@/components/features/ReportsPage/UserKPIsView'
import { TeamOverviewView } from '@/components/features/ReportsPage/TeamOverviewView'
import { AgentActivityView } from '@/components/features/ReportsPage/AgentActivityView'
import { KpiDetailDialog } from '@/components/features/ReportsPage/KpiDetailDialog'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function LoadingSkeleton({ reportType }: { reportType: string }) {
  if (reportType === 'agent_activity') {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader><Skeleton className="h-5 w-32" /></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardContent className="pt-6"><Skeleton className="h-[250px] w-full" /></CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6"><Skeleton className="h-[250px] w-full" /></CardContent>
          </Card>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (reportType === 'user_kpis') {
    return (
      <div className="space-y-6">
        {[1, 2].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((j) => (
                  <Skeleton key={j} className="h-24 w-full rounded-lg" />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  // team_overview
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function ReportsPage({ user }: { user: any }) {
  useEffect(() => {
    document.title = 'Reports | Ancestry Bureau'
  }, [])

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground">You need admin privileges to access this page.</p>
        </div>
      </div>
    )
  }

  const logic = useReportsPageLogic()

  return (
    <div className="min-h-screen bg-background">
      <ReportsHeader
        refreshing={logic.refreshing}
        onRefresh={logic.handleRefresh}
        lastUpdated={logic.lastUpdated}
      />

      <main className="mx-auto max-w-full px-4 py-6">
        <ReportsFilters
          reportType={logic.reportType}
          onReportTypeChange={logic.setReportType}
          selectedUserId={logic.selectedUserId}
          onSelectedUserIdChange={logic.setSelectedUserId}
          dateRange={logic.dateRange}
          onDateRangeChange={logic.setDateRange}
          users={logic.users}
          disabled={logic.loading}
        />

        {logic.loading ? (
          <LoadingSkeleton reportType={logic.reportType} />
        ) : logic.reportType === 'agent_activity' && logic.activityData ? (
          <AgentActivityView
            data={logic.activityData}
            activityFeed={logic.activityFeed}
            activityTypeFilter={logic.activityTypeFilter}
            onActivityTypeFilterChange={logic.setActivityTypeFilter}
            activityPage={logic.activityPage}
            activityTotalPages={logic.activityTotalPages}
            activityFeedLoading={logic.activityFeedLoading}
            onLoadMore={logic.loadMoreActivity}
            selectedUserId={logic.selectedUserId}
          />
        ) : logic.reportType === 'user_kpis' ? (
          <UserKPIsView
            data={logic.reportData || []}
            formatDate={logic.formatDate}
            onKpiClick={logic.handleKpiClick}
          />
        ) : (
          <TeamOverviewView
            data={logic.reportData as any}
            formatDate={logic.formatDate}
          />
        )}
      </main>

      <KpiDetailDialog
        open={logic.kpiDetailOpen}
        onOpenChange={logic.setKpiDetailOpen}
        kpiTitle={logic.selectedKpiType ? logic.getKpiTitle(logic.selectedKpiType) : 'KPI Details'}
        properties={logic.kpiProperties}
        loading={logic.kpiPropertiesLoading}
        formatDate={logic.formatDate}
        onPropertyClick={logic.handlePropertyClick}
      />
    </div>
  )
}

export default ReportsPage
