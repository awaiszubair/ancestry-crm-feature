export interface Property {
  id: number
  property_address?: string
  property_address_city?: string
  property_address_state?: string
  property_owner_name_attom?: string
  case_cause_number?: string
  status?: string
  assigned_to?: number | number[] // For backward compatibility, can be single ID or array
  assigned_to_name?: string
  assigned_to_email?: string
  assigned_to_users?: Array<{ id: number; name: string; email: string }>
  value_attom?: number
  judgment_attom?: number
  estimated_equity_attom?: number
  auction_date_attom?: string
  obituary_link?: string
  archived?: boolean
  occupancy_status?: string | null
  lender?: string | null
  active_or_recent_mls_listing?: string | null
  lead_type?: string | null
  [key: string]: any
}

export interface KPIs {
  totalProperties: number
  totalEquity: number
  activeJudgments: number
  upcomingAuctions: number
}

export interface User {
  id: number
  name?: string
  email: string
}

export interface State {
  code: string
  name: string
}

