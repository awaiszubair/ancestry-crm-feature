import { useSearchParams } from 'react-router-dom'
import { useMemo } from 'react'
import CommunicationPanel from '@/components/CommunicationPanel'

interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

interface Heir {
  id: number
  name: string
  phone?: string
  phone_numbers?: HeirPhoneNumber[]
  relationship?: string
  relationship_label?: string
  contact_status?: string
  last_contacted_at?: string
  latest_communication_date?: string
  [key: string]: any
}

interface CommunicationTabProps {
  propertyId: string | undefined
  heirs: Heir[]
  onHeirUpdate: () => void
}

export function CommunicationTab({ propertyId, heirs, onHeirUpdate }: CommunicationTabProps) {
  const [searchParams] = useSearchParams()
  const heirIdParam = searchParams.get('heirId')
  const initialHeirId = heirIdParam ? parseInt(heirIdParam, 10) : undefined
  
  // Sort heirs by latest communication date (most recent first)
  const sortedHeirs = useMemo(() => {
    return [...heirs].sort((a, b) => {
      const dateA = a.latest_communication_date ? new Date(a.latest_communication_date).getTime() : 0
      const dateB = b.latest_communication_date ? new Date(b.latest_communication_date).getTime() : 0
      // Most recent first (descending order)
      return dateB - dateA
    })
  }, [heirs])
  
  if (!propertyId) {
    return <div>Property ID is required</div>
  }
  
  return (
    <CommunicationPanel 
      propertyId={parseInt(propertyId, 10)} 
      heirs={sortedHeirs} 
      onHeirUpdate={onHeirUpdate}
      initialHeirId={initialHeirId}
    />
  )
}
