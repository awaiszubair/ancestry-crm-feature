import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '@/config'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Loader2, Pencil } from 'lucide-react'
import { BasicInformation } from '@/components/features/PropertyDetail/PropertyDetailsTab/BasicInformation'
import { FinancialInformation } from '@/components/features/PropertyDetail/PropertyDetailsTab/FinancialInformation'
import { AdditionalInformation } from '@/components/features/PropertyDetail/PropertyDetailsTab/AdditionalInformation'
import { HeirsList } from '@/components/features/PropertyDetail/HeirsTab/HeirsList'
import { EditHeirDialog } from '@/components/features/PropertyDetail/HeirsTab/EditHeirDialog'
import { PropertyPreviewNotesColumn } from './PropertyPreviewNotesColumn'
import { usePropertyPreviewForm } from '@/hooks/usePropertyPreviewForm'
import { usePropertyHeirs } from '@/hooks/usePropertyHeirs'
import { useConfirmDialog } from '@/hooks/useConfirmDialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { formatCurrency, formatDate } from '@/utils/propertyUtils'

interface PropertyPreviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  propertyId: number | null
  onPropertyUpdated?: () => void
}

export function PropertyPreviewModal({
  open,
  onOpenChange,
  propertyId,
  onPropertyUpdated
}: PropertyPreviewModalProps) {
  const [property, setProperty] = useState<Record<string, unknown> | null>(null)
  const [notes, setNotes] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(false)
  const errorDialog = useConfirmDialog()
  const deleteConfirmDialog = useConfirmDialog()

  const fetchPropertyData = async () => {
    if (!propertyId) return
    try {
      setLoading(true)
      const [propRes, notesRes] = await Promise.all([
        axios.get(`${API_URL}/properties/${propertyId}/`, { withCredentials: true }),
        axios.get(`${API_URL}/property-details/properties/${propertyId}/notes/`, { withCredentials: true })
      ])
      setProperty(propRes.data)
      setNotes(notesRes.data.results || [])
      onPropertyUpdated?.()
    } catch (error) {
      console.error('Error fetching property preview data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open && propertyId) fetchPropertyData()
    else {
      setProperty(null)
      setNotes([])
      setEditing(false)
    }
  }, [open, propertyId])

  const handleSaved = () => {
    fetchPropertyData()
    setEditing(false)
  }

  const { formData, setFormData, handleInputChange, saveProperty, saving } = usePropertyPreviewForm({
    propertyId,
    property,
    onSaved: handleSaved
  })

  const handleFieldChange = (name: string, value: string | null) => {
    setFormData((prev: Record<string, unknown>) => ({ ...prev, [name]: value }))
  }

  const handleFieldChangeImmediate = async (name: string, value: string | null) => {
    if (!propertyId) return
    try {
      await axios.put(`${API_URL}/properties/${propertyId}/update/`, { [name]: value }, { withCredentials: true })
      setProperty((prev: Record<string, unknown> | null) => prev ? { ...prev, [name]: value } : prev)
      onPropertyUpdated?.()
    } catch (error) {
      console.error('Error saving field:', error)
    }
  }

  const heirsLogic = usePropertyHeirs({
    propertyId: propertyId ? String(propertyId) : undefined,
    onUpdate: fetchPropertyData,
    errorDialog,
    deleteConfirmDialog
  })

  if (!propertyId) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 flex flex-col">
        <DialogHeader className="px-5 pt-4 pb-3 border-b flex-shrink-0 flex flex-row items-center justify-between space-y-0">
          <DialogTitle className="text-lg">
            {property
              ? `${(property.property_owner_name_attom || property.property_owner_name_re_api || 'Property') as string} Property Detail`
              : 'Property Preview'}
          </DialogTitle>
          {property && !loading && (
            editing ? (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditing(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button size="sm" onClick={saveProperty} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save property'}
                </Button>
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4 mr-1" />
                Edit Property
              </Button>
            )
          )}
        </DialogHeader>
        <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-sm text-muted-foreground">Loading...</span>
            </div>
          ) : property ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-4">
                <BasicInformation
                  property={property}
                  formData={formData}
                  editing={editing}
                  onInputChange={handleInputChange}
                  compact
                />
                <FinancialInformation
                  property={property}
                  formData={formData}
                  editing={editing}
                  onInputChange={handleInputChange}
                  formatCurrency={formatCurrency}
                  formatDate={formatDate}
                  compact
                />
                <AdditionalInformation
                  property={property}
                  formData={formData}
                  editing={editing}
                  onInputChange={handleInputChange}
                  onFieldChange={handleFieldChange}
                  onFieldChangeImmediate={handleFieldChangeImmediate}
                  formatDate={formatDate}
                  dense
                />
                <HeirsList
                  property={property}
                  heirs={heirsLogic.heirs}
                  loadingHeirs={heirsLogic.loadingHeirs}
                  apiLoading={false}
                  apiResult={null}
                  onAddHeir={() => heirsLogic.openEditHeirDialog(null)}
                  onEditHeir={heirsLogic.openEditHeirDialog}
                  onDeleteHeir={heirsLogic.handleDeleteHeirDirect}
                  onFetchHeirs={heirsLogic.refetchHeirs}
                  onHeirUpdate={heirsLogic.refetchHeirs}
                  compact
                />
              </div>
              <div className="lg:col-span-1">
                <PropertyPreviewNotesColumn
                  propertyId={propertyId}
                  notes={notes as Array<{ id: number; content: string; image_url?: string; created_by_name?: string; created_by_email?: string; created_at: string }>}
                  onNotesUpdated={fetchPropertyData}
                  compact
                />
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-muted-foreground">Property not found</div>
          )}
        </div>
      </DialogContent>

      <EditHeirDialog
        open={heirsLogic.editHeirDialogOpen}
        onOpenChange={heirsLogic.setEditHeirDialogOpen}
        editingHeir={heirsLogic.editingHeir}
        heirFormData={heirsLogic.heirFormData}
        heirFormErrors={heirsLogic.heirFormErrors}
        savingHeir={heirsLogic.savingHeir}
        deletingHeir={heirsLogic.deletingHeir}
        onFormChange={heirsLogic.handleHeirFormChange}
        onSave={heirsLogic.handleSaveHeir}
        onDelete={heirsLogic.handleDeleteHeir}
      />

      <AlertDialog open={deleteConfirmDialog.isOpen} onOpenChange={deleteConfirmDialog.closeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{deleteConfirmDialog.config.title}</AlertDialogTitle>
            <AlertDialogDescription>{deleteConfirmDialog.config.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={deleteConfirmDialog.closeDialog}>
              {deleteConfirmDialog.config.cancelText}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteConfirmDialog.confirm}
              className={deleteConfirmDialog.config.variant === 'destructive' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}
            >
              {deleteConfirmDialog.config.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={errorDialog.isOpen} onOpenChange={errorDialog.closeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{errorDialog.config.title}</AlertDialogTitle>
            <AlertDialogDescription>{errorDialog.config.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={errorDialog.closeDialog}>
              {errorDialog.config.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  )
}
