import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Home, DollarSign, TrendingUp, Calendar } from 'lucide-react'

interface KPIs {
  totalProperties: number
  totalEquity: number
  activeJudgments: number
  upcomingAuctions: number
}

interface PropertiesKPICardsProps {
  kpis: KPIs
  loading: boolean
  formatCurrency: (value: number | null | undefined) => string
}

export function PropertiesKPICards({ kpis, loading, formatCurrency }: PropertiesKPICardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
      <div>
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Total Properties
              </CardTitle>
              <Home className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-50">
              {loading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                kpis.totalProperties.toLocaleString()
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              All properties in portfolio
            </p>
          </CardContent>
        </Card>
      </div>

      <div>
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Total Est. Equity
              </CardTitle>
              <DollarSign className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-50">
              {loading ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                formatCurrency(kpis.totalEquity)
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Combined estimated equity
            </p>
          </CardContent>
        </Card>
      </div>

      <div>
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Active Judgments
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-50">
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                kpis.activeJudgments
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Properties with judgments
            </p>
          </CardContent>
        </Card>
      </div>

      <div>
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Upcoming Auctions
              </CardTitle>
              <Calendar className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-50">
              {loading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                kpis.upcomingAuctions
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Scheduled auction dates
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

