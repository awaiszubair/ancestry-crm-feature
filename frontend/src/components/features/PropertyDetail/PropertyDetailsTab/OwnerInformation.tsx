import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface OwnerInformationProps {
  property: any
  formData: any
  editing: boolean
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void
}

export function OwnerInformation({ property, formData, editing, onInputChange }: OwnerInformationProps) {
  return (
    <div className="border rounded-lg p-4 sm:p-6">
      <h2 className="text-lg sm:text-xl font-semibold mb-4">Owner Information</h2>
      <div className="space-y-4">
        <div className="pb-4 border-b">
          <Label>Owner Name (Data)</Label>
          {editing ? (
            <Input
              name="property_owner_name_attom"
              value={formData.property_owner_name_attom || ''}
              onChange={onInputChange}
            />
          ) : (
            <div className="mt-1 text-sm">{property.property_owner_name_attom || 'N/A'}</div>
          )}
        </div>
        <div>
          <Label>Owner Name (RE API)</Label>
          {editing ? (
            <Input
              name="property_owner_name_re_api"
              value={formData.property_owner_name_re_api || ''}
              onChange={onInputChange}
            />
          ) : (
            <div className="mt-1 text-sm">{property.property_owner_name_re_api || 'N/A'}</div>
          )}
        </div>
      </div>
    </div>
  )
}

