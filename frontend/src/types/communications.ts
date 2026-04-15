export interface Communication {
  id: number
  communication_type: string
  status: string
  property?: number
  property_address?: string
  heir?: number
  heir_name?: string
  to_number?: string
  message?: string
  outcome?: string
  outcome_notes?: string
  initiated_by?: number
  created_at: string
  [key: string]: any
}

export interface CommunicationProperty {
  id: number
  property_address?: string
  property_owner_name_attom?: string
  property_owner_name_re_api?: string
  property_address_city?: string
  property_address_state?: string
  [key: string]: any
}

export interface CommunicationHeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

export interface CommunicationHeir {
  id: number
  name?: string
  phone?: string
  phone_numbers?: CommunicationHeirPhoneNumber[]
  [key: string]: any
}

export interface CommunicationUser {
  id: number
  name?: string
  email: string
}

