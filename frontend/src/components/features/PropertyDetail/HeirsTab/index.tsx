import { HeirsSubTabs } from './HeirsSubTabs'
import { HeirsList } from './HeirsList'
import { HeirsCommunications } from './HeirsCommunications'

interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
}

interface HeirEmail {
  id?: number
  email: string
  is_bad: boolean
  notes?: string
}

interface Heir {
  id: number
  name: string
  relationship?: string
  relationship_label?: string
  age?: number
  states?: string
  address?: string
  phone?: string
  phone_numbers?: HeirPhoneNumber[]
  emails?: HeirEmail[]
  notes?: string
  percentage?: number
  is_deceased: boolean
  contact_status?: string
  contact_status_display?: string
  next_responsible_person_name?: string
}

interface HeirsTabProps {
  property: any
  heirs: Heir[]
  loadingHeirs: boolean
  heirsSubTab: 'list' | 'communications'
  setHeirsSubTab: (tab: 'list' | 'communications') => void
  apiLoading: boolean
  apiResult: { success: boolean; message?: string; error?: string; note?: string } | null
  propertyId: string | undefined
  onAddHeir: () => void
  onEditHeir: (heir: Heir) => void
  onDeleteHeir: (heir: Heir) => void
  onFetchHeirs: () => void
  onHeirUpdate: () => void
}

export function HeirsTab({
  property,
  heirs,
  loadingHeirs,
  heirsSubTab,
  setHeirsSubTab,
  apiLoading,
  apiResult,
  propertyId,
  onAddHeir,
  onEditHeir,
  onDeleteHeir,
  onFetchHeirs,
  onHeirUpdate
}: HeirsTabProps) {
  return (
    <div className="space-y-6">
      <HeirsSubTabs activeSubTab={heirsSubTab} onSubTabChange={setHeirsSubTab} />

      {heirsSubTab === 'list' && (
        <HeirsList
          property={property}
          heirs={heirs}
          loadingHeirs={loadingHeirs}
          apiLoading={apiLoading}
          apiResult={apiResult}
          onAddHeir={onAddHeir}
          onEditHeir={onEditHeir}
          onDeleteHeir={onDeleteHeir}
          onFetchHeirs={onFetchHeirs}
        />
      )}

      {heirsSubTab === 'communications' && (
        <HeirsCommunications
          propertyId={propertyId}
          heirs={heirs}
          onHeirUpdate={onHeirUpdate}
        />
      )}
    </div>
  )
}


