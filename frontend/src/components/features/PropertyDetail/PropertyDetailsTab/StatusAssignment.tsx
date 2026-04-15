import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface StatusAssignmentProps {
  property: any
  formData: any
  editing: boolean
  loadingUsers: boolean
  usersList: Array<{ id: number; name?: string; email: string }>
  onStatusChange: (value: string) => void
  onAssignedToChange: (value: string) => void
  getStatusColor: (status: string | null | undefined) => string
  getStatusLabel: (status: string | null | undefined) => string
}

export function StatusAssignment({
  property,
  formData,
  editing,
  loadingUsers,
  usersList,
  onStatusChange,
  onAssignedToChange,
  getStatusColor,
  getStatusLabel
}: StatusAssignmentProps) {
  return (
    <div className="border rounded-lg p-4 sm:p-6">
      <h2 className="text-lg sm:text-xl font-semibold mb-4">Status & Assignment</h2>
      <div className="space-y-4">
        <div className="pb-4 border-b">
          <Label>Status</Label>
          {editing ? (
            <Select
              value={formData.status || 'new'}
              onValueChange={onStatusChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="hot_lead">Hot Lead</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="attempted">Attempted</SelectItem>
                <SelectItem value="contact_made">Contact Made</SelectItem>
                <SelectItem value="under_contract">Under Contract</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <div className="mt-1">
              <Badge className={getStatusColor(property.status || 'new')}>
                {getStatusLabel(property.status || 'new')}
              </Badge>
            </div>
          )}
        </div>
        <div>
          <Label>Assigned To</Label>
          {editing ? (
            <Select
              value={formData.assigned_to ? formData.assigned_to.toString() : '__unassigned__'}
              onValueChange={onAssignedToChange}
              disabled={loadingUsers}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select user" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__unassigned__">Unassigned</SelectItem>
                {usersList.map((user) => (
                  <SelectItem key={user.id} value={user.id.toString()}>
                    {user.name || user.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="mt-1 text-sm">
              {property.assigned_to_name || property.assigned_to_email || 'Unassigned'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

