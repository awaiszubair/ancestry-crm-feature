import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { API_URL } from '../config'

interface User {
  id: number
  name?: string
  email: string
}

interface ReportData {
  user_id: number
  user_name: string
  user_email: string
  properties_created: number
  properties_assigned: number
  communications: number
  outcomes: number
  notes_created: number
  [key: string]: any
}

interface Property {
  id: number
  property_address?: string
  [key: string]: any
}

// Agent Activity types
export interface ActivityItemDetails {
  direction?: string
  to_number?: string
  status?: string
  outcome?: string
  message_preview?: string
  call_duration?: number | null
  content_preview?: string
  has_image?: boolean
  action_type?: string
  ip_address?: string
  user_agent?: string
}

export interface ActivityItem {
  type: 'sms' | 'call' | 'note' | 'login'
  id: number
  timestamp: string
  user_name: string
  user_id: number
  property_address: string | null
  property_id: number | null
  heir_name: string | null
  details: ActivityItemDetails
}

export interface AgentSummary {
  user_id: number
  user_name: string
  user_email: string
  summary: {
    total_notes: number
    outbound_sms: number
    inbound_sms: number
    total_sms: number
    outbound_calls: number
    inbound_calls: number
    total_calls: number
    total_actions: number
  }
}

export interface DailyBreakdown {
  date: string
  notes: number
  outbound_sms: number
  inbound_sms: number
  outbound_calls: number
  inbound_calls: number
}

export interface LoginSession {
  user_id: number
  user_name: string
  total_logins: number
  total_logouts: number
  total_idle_logouts: number
}

export interface LoginEvent {
  user_id: number
  user_name: string
  action_type: string
  timestamp: string
  ip_address: string
  user_agent: string
}

export interface LoginActivity {
  sessions: LoginSession[]
  events: LoginEvent[]
}

export interface AgentActivityData {
  summaries: AgentSummary[]
  daily_breakdown: DailyBreakdown[]
  login_activity: LoginActivity
}

export type ReportType = 'agent_activity' | 'user_kpis' | 'team_overview'

export function useReportsPageLogic() {
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [reportData, setReportData] = useState<ReportData[] | null>(null)
  const [reportType, setReportType] = useState<ReportType>('agent_activity')
  const [selectedUserId, setSelectedUserId] = useState('all')
  const [dateRange, setDateRange] = useState<{ from: string | null; to: string | null }>({ from: null, to: null })
  const [users, setUsers] = useState<User[]>([])
  const [kpiDetailOpen, setKpiDetailOpen] = useState(false)
  const [selectedKpiType, setSelectedKpiType] = useState<string | null>(null)
  const [kpiProperties, setKpiProperties] = useState<Property[]>([])
  const [kpiPropertiesLoading, setKpiPropertiesLoading] = useState(false)

  // Agent Activity state
  const [activityData, setActivityData] = useState<AgentActivityData | null>(null)
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>([])
  const [activityPage, setActivityPage] = useState(1)
  const [activityTotalPages, setActivityTotalPages] = useState(1)
  const [activityFeedLoading, setActivityFeedLoading] = useState(false)
  const [activityTypeFilter, setActivityTypeFilter] = useState<'all' | 'note' | 'sms' | 'call' | 'login'>('all')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  useEffect(() => {
    fetchUsers()
    fetchReports()
  }, [])

  useEffect(() => {
    setActivityPage(1)
    setActivityFeed([])
    setReportData(null)
    setActivityData(null)
    fetchReports()
  }, [reportType, selectedUserId, dateRange])

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/users/`, {
        withCredentials: true,
      })
      let usersList: User[] = []
      if (Array.isArray(response.data)) {
        usersList = response.data
      } else if (response.data && Array.isArray(response.data.results)) {
        usersList = response.data.results
      } else if (response.data && Array.isArray(response.data.users)) {
        usersList = response.data.users
      } else if (response.data && typeof response.data === 'object') {
        usersList = Object.values(response.data).find(val => Array.isArray(val)) as User[] || []
      }
      setUsers(usersList)
    } catch (error) {
      console.error('Error fetching users:', error)
      setUsers([])
    }
  }

  const buildParams = (extraParams?: Record<string, any>) => {
    const params: any = {
      type: reportType,
      ...extraParams,
    }
    if (selectedUserId !== 'all') {
      params.user_id = selectedUserId
    }
    if (dateRange.from) {
      params.start_date = dateRange.from
    }
    if (dateRange.to) {
      params.end_date = dateRange.to
    }
    return params
  }

  const fetchReports = async () => {
    try {
      setLoading(true)
      const params = buildParams(reportType === 'agent_activity' ? { page: 1, page_size: 25 } : {})

      const response = await axios.get(`${API_URL}/reports/`, {
        params,
        withCredentials: true,
      })

      if (response.data.success) {
        if (reportType === 'agent_activity') {
          setActivityData(response.data.data as AgentActivityData)
          setActivityFeed(response.data.activity_feed || [])
          setActivityPage(response.data.pagination?.page || 1)
          setActivityTotalPages(response.data.pagination?.total_pages || 1)
        } else {
          setReportData(response.data.data)
        }
      }
    } catch (error) {
      console.error('Error fetching reports:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
      setLastUpdated(new Date())
    }
  }

  const loadMoreActivity = useCallback(async () => {
    if (activityFeedLoading || activityPage >= activityTotalPages) return
    try {
      setActivityFeedLoading(true)
      const nextPage = activityPage + 1
      const params = buildParams({ page: nextPage, page_size: 25 })

      const response = await axios.get(`${API_URL}/reports/`, {
        params,
        withCredentials: true,
      })

      if (response.data.success) {
        setActivityFeed(prev => [...prev, ...(response.data.activity_feed || [])])
        setActivityPage(nextPage)
        setActivityTotalPages(response.data.pagination?.total_pages || 1)
      }
    } catch (error) {
      console.error('Error loading more activity:', error)
    } finally {
      setActivityFeedLoading(false)
    }
  }, [activityFeedLoading, activityPage, activityTotalPages, reportType, selectedUserId, dateRange])

  const handleRefresh = () => {
    setRefreshing(true)
    fetchReports()
  }

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  const handleKpiClick = async (kpiType: string, userKPI?: ReportData) => {
    setSelectedKpiType(kpiType)
    setKpiDetailOpen(true)
    setKpiPropertiesLoading(true)
    setKpiProperties([])

    if (!userKPI) {
      setKpiPropertiesLoading(false)
      return
    }

    if (!reportData || reportData.length === 0) {
      setKpiPropertiesLoading(false)
      return
    }

    const currentUserKPI = userKPI || reportData[0]

    try {
      const params: any = {
        user_id: currentUserKPI.user_id,
        kpi_type: kpiType,
      }

      if (dateRange.from) {
        params.start_date = dateRange.from
      }
      if (dateRange.to) {
        params.end_date = dateRange.to
      }

      const response = await axios.get(`${API_URL}/reports/kpi-properties/`, {
        params,
        withCredentials: true,
      })

      if (response.data && response.data.success) {
        setKpiProperties(response.data.properties || [])
      } else {
        setKpiProperties([])
      }
    } catch (error) {
      console.error('Error fetching KPI properties:', error)
      setKpiProperties([])
    } finally {
      setKpiPropertiesLoading(false)
    }
  }

  const handlePropertyClick = (propertyId: number) => {
    navigate(`/properties/${propertyId}`)
    setKpiDetailOpen(false)
  }

  const getKpiTitle = (kpiType: string): string => {
    const titles: Record<string, string> = {
      'properties_created': 'Properties Created',
      'properties_assigned': 'Properties Assigned',
      'communications': 'Communications',
      'outcomes': 'Outcomes',
      'notes_created': 'Notes Created',
    }
    return titles[kpiType] || kpiType
  }

  return {
    loading,
    refreshing,
    reportData,
    reportType,
    setReportType,
    selectedUserId,
    setSelectedUserId,
    dateRange,
    setDateRange,
    users,
    kpiDetailOpen,
    setKpiDetailOpen,
    selectedKpiType,
    kpiProperties,
    kpiPropertiesLoading,
    handleRefresh,
    formatDate,
    handleKpiClick,
    handlePropertyClick,
    getKpiTitle,
    navigate,
    // Agent Activity
    activityData,
    activityFeed,
    activityPage,
    activityTotalPages,
    activityFeedLoading,
    activityTypeFilter,
    setActivityTypeFilter,
    loadMoreActivity,
    lastUpdated,
  }
}
