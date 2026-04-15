import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Users, PenSquare } from 'lucide-react'
import { HeirCard } from './HeirCard'
import { HeirSMSDialog } from './HeirSMSDialog'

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

interface HeirsListProps {
  property: any
  heirs: Heir[]
  loadingHeirs: boolean
  apiLoading: boolean
  apiResult: { success: boolean; message?: string; error?: string; note?: string } | null
  onAddHeir: () => void
  onEditHeir: (heir: Heir) => void
  onDeleteHeir: (heir: Heir) => void
  onFetchHeirs: () => void
  onHeirUpdate?: () => void
  readOnly?: boolean
  compact?: boolean
  dense?: boolean
}

export function HeirsList({
  property,
  heirs,
  loadingHeirs,
  apiLoading,
  apiResult,
  onAddHeir,
  onEditHeir,
  onDeleteHeir,
  onFetchHeirs,
  onHeirUpdate,
  readOnly = false,
  compact = false,
  dense = false
}: HeirsListProps) {
  const [smsDialogOpen, setSmsDialogOpen] = useState(false)
  const [smsHeir, setSmsHeir] = useState<Heir | null>(null)
  const [smsInitialPhone, setSmsInitialPhone] = useState<string | undefined>(undefined)
  const propertyId = property?.id != null ? String(property.id) : undefined

  const handleOpenSms = (heir: Heir, initialPhone?: string) => {
    setSmsHeir(heir)
    setSmsInitialPhone(initialPhone)
    setSmsDialogOpen(true)
  }

  return (
    <div className={compact ? 'border rounded-lg p-3 relative' : dense ? 'border rounded-lg p-3 relative' : 'border rounded-lg p-6 relative'}>
      <div className={compact ? 'absolute -top-3 left-3 bg-background px-2 flex items-center gap-1.5' : dense ? 'absolute -top-3 left-3 bg-background px-2 flex items-center gap-1.5' : 'absolute -top-3 left-4 bg-background px-2 flex items-center gap-2'}>
        <Users className={compact || dense ? 'h-4 w-4' : 'h-5 w-5'} />
        <h2 className={compact || dense ? 'text-sm font-semibold' : 'text-xl font-semibold'}>Heirs</h2>
        {!readOnly && (
          <Button variant="ghost" size="icon" onClick={onAddHeir} className={compact ? 'h-5 w-5' : 'h-5 w-5'} title="Add heir">
            <PenSquare className={compact ? 'h-3 w-3' : 'h-3 w-3'} />
          </Button>
        )}
      </div>

      <div className="pt-5">
        {apiResult && (
          <div className={`${compact ? 'mb-2 p-2 rounded-md text-xs' : 'mb-4 p-3 rounded-md text-sm'} ${
            apiResult.success 
              ? 'bg-green-50 text-green-800 border border-green-200' 
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {apiResult.success ? (
              <div>
                <p className="font-medium">{apiResult.message}</p>
                {apiResult.note && (
                  <p className="mt-1 text-xs">{apiResult.note}</p>
                )}
              </div>
            ) : (
              <p>{apiResult.error}</p>
            )}
          </div>
        )}

        {loadingHeirs ? (
          <div className="text-sm text-muted-foreground">Loading heirs...</div>
        ) : heirs.length === 0 ? (
          <div className="text-sm text-muted-foreground py-2">
            No heirs found. Click &quot;Fetch Heirs&quot; to retrieve heir information.
          </div>
        ) : (
          <div className={compact ? 'space-y-2' : dense ? 'space-y-3' : 'space-y-4'}>
            {heirs.map((heir, index) => (
              <HeirCard
                key={`heir-${heir.id}-${index}`}
                heir={heir}
                onEdit={onEditHeir}
                onDelete={onDeleteHeir}
                onHeirUpdate={onHeirUpdate}
                onOpenSms={handleOpenSms}
                readOnly={readOnly}
                compact={compact}
                dense={dense}
              />
            ))}
          </div>
        )}
      </div>

      <HeirSMSDialog
        open={smsDialogOpen}
        onOpenChange={(open) => {
          setSmsDialogOpen(open)
          if (!open) {
            setSmsHeir(null)
            setSmsInitialPhone(undefined)
          }
        }}
        heir={smsHeir}
        propertyId={propertyId}
        initialSelectedPhone={smsInitialPhone}
        onSuccess={() => {
          setSmsDialogOpen(false)
          setSmsHeir(null)
          setSmsInitialPhone(undefined)
          onHeirUpdate?.()
        }}
      />
    </div>
  )
}


