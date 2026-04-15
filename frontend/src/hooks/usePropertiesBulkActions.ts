import axios from 'axios'
import { API_URL } from '../config'
import type { Property } from '../types/properties'

export const BULK_ENRICHMENT_LIMIT = 50

const ENRICHMENT_API_NAMES = ['attom', 'reapi', 'doxpop', 'enformion'] as const

interface UsePropertiesBulkActionsParams {
  selectedRows: Set<number>
  properties: Property[]
  onSuccess: () => void
  clearSelection: () => void
  setBulkActionLoading: (loading: boolean) => void
  deleteConfirmDialog: {
    openDialog: (config: {
      title: string
      description: string
      confirmText: string
      cancelText?: string
      variant: string
      onConfirm: () => void
    }) => void
  }
  errorDialog: {
    openDialog: (config: {
      title: string
      description: string
      confirmText: string
      onConfirm: () => void
      variant: string
    }) => void
  }
}

export function usePropertiesBulkActions(params: UsePropertiesBulkActionsParams) {
  const {
    selectedRows,
    properties,
    onSuccess,
    clearSelection,
    setBulkActionLoading,
    deleteConfirmDialog,
    errorDialog,
  } = params

  const handleBulkDelete = () => {
    if (selectedRows.size === 0) return
    
    const count = selectedRows.size
    
    deleteConfirmDialog.openDialog({
      title: 'Delete Properties',
      description: `Are you sure you want to delete ${count} ${count === 1 ? 'property' : 'properties'}? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          setBulkActionLoading(true)
          await axios.post(`${API_URL}/properties/bulk-delete/`, {
            ids: Array.from(selectedRows)
          }, {
            withCredentials: true,
          })
          clearSelection()
          onSuccess()
        } catch (error: any) {
          console.error('Error deleting properties:', error)
          const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Error deleting properties. Please try again.'
          errorDialog.openDialog({
            title: 'Error',
            description: errorMessage,
            confirmText: 'OK',
            onConfirm: () => {},
            variant: 'default'
          })
        } finally {
          setBulkActionLoading(false)
        }
      }
    })
  }

  const handleBulkStatusChange = async (newStatus: string) => {
    if (selectedRows.size === 0) return
    
    setBulkActionLoading(true)
    try {
      await axios.post(`${API_URL}/properties/bulk-update/`, {
        ids: Array.from(selectedRows),
        status: newStatus
      }, {
        withCredentials: true,
      })
      clearSelection()
      onSuccess()
    } catch (error: any) {
      console.error('Error updating status:', error)
      errorDialog.openDialog({
        title: 'Error',
        description: 'Error updating properties. Please try again.',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setBulkActionLoading(false)
    }
  }

  const handleBulkAssignedToChange = async (toAdd: string[], toRemove: string[]) => {
    if (selectedRows.size === 0 || (toAdd.length === 0 && toRemove.length === 0)) return

    setBulkActionLoading(true)
    try {
      const payload: Record<string, unknown> = {
        ids: Array.from(selectedRows),
      }
      if (toAdd.length > 0) payload.add_assigned_to = toAdd
      if (toRemove.length > 0) payload.remove_assigned_to = toRemove
      // Use validateStatus to prevent the global 403 interceptor from
      // triggering a logout before we can show an error message
      const response = await axios.post(`${API_URL}/properties/bulk-update/`, payload, {
        withCredentials: true,
        validateStatus: () => true,
      })
      if (response.status >= 400) {
        const detail = response.data?.detail || response.data?.error || response.data?.message || 'Unknown error'
        console.error('Bulk assign failed:', response.status, response.data)
        errorDialog.openDialog({
          title: 'Error',
          description: `Failed to assign (HTTP ${response.status}): ${detail}`,
          confirmText: 'OK',
          onConfirm: () => {},
          variant: 'default'
        })
        return
      }
      clearSelection()
      onSuccess()
    } catch (error: any) {
      console.error('Bulk assign network error:', error.message)
      errorDialog.openDialog({
        title: 'Error',
        description: 'Network error updating properties. Please try again.',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    } finally {
      setBulkActionLoading(false)
    }
  }

  const handleBulkEnrichment = async (apiNames: string[]) => {
    if (selectedRows.size === 0) return
    if (selectedRows.size > BULK_ENRICHMENT_LIMIT) {
      errorDialog.openDialog({
        title: 'Too many properties',
        description: `Bulk enrichment is limited to ${BULK_ENRICHMENT_LIMIT} properties. You have ${selectedRows.size} selected. Please select fewer properties.`,
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
      return
    }
    const validApis = apiNames.filter((a) => ENRICHMENT_API_NAMES.includes(a as typeof ENRICHMENT_API_NAMES[number]))
    if (validApis.length === 0) {
      errorDialog.openDialog({
        title: 'No APIs selected',
        description: 'Select at least one enrichment API (Pre-Data API, RE API, Court Records API, or Skip Trace API) to run.',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
      return
    }
    setBulkActionLoading(true)
    const ids = Array.from(selectedRows)
    const failures: { propertyId: number; apiName: string; message: string }[] = []
    const apiLabels: Record<string, string> = {
      attom: 'Pre-Data API',
      reapi: 'RE API',
      doxpop: 'Court Records API',
      enformion: 'Skip Trace API',
    }
    for (const propertyId of ids) {
      for (const apiName of validApis) {
        try {
          await axios.post(
            `${API_URL}/enrichment/properties/${propertyId}/enrich/${apiName}/`,
            {},
            { withCredentials: true }
          )
        } catch (error: any) {
          const msg =
            error.response?.data?.error ??
            error.response?.data?.message ??
            error.response?.data?.detail ??
            error.message ??
            'Unknown error'
          failures.push({
            propertyId,
            apiName: apiLabels[apiName] ?? apiName,
            message: typeof msg === 'string' ? msg : 'Request failed',
          })
          console.error(`Bulk enrichment failed property ${propertyId} ${apiName}:`, error)
        }
      }
    }
    setBulkActionLoading(false)
    clearSelection()
    onSuccess()
    if (failures.length > 0) {
      const totalCalls = ids.length * validApis.length
      const failedCount = failures.length
      const summary =
        failedCount >= totalCalls
          ? `All ${totalCalls} enrichment call(s) failed.`
          : `Bulk enrichment completed. ${failedCount} of ${totalCalls} call(s) failed.`
      const details = failures
        .slice(0, 10)
        .map((f) => `Property ${f.propertyId} (${f.apiName}): ${f.message}`)
        .join('\n')
      const more = failures.length > 10 ? `\n... and ${failures.length - 10} more.` : ''
      errorDialog.openDialog({
        title: 'Bulk enrichment completed with errors',
        description: `${summary}\n\n${details}${more}`,
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default',
      })
    }
  }

  const handleBulkArchive = () => {
    if (selectedRows.size === 0) return

    const count = selectedRows.size

    deleteConfirmDialog.openDialog({
      title: 'Archive Properties',
      description: `Are you sure you want to archive ${count} ${count === 1 ? 'property' : 'properties'}?`,
      confirmText: 'Archive',
      cancelText: 'Cancel',
      variant: 'default',
      onConfirm: async () => {
        try {
          setBulkActionLoading(true)
          await axios.post(`${API_URL}/properties/bulk-update/`, {
            ids: Array.from(selectedRows),
            archived: true
          }, {
            withCredentials: true,
          })
          clearSelection()
          onSuccess()
        } catch (error: any) {
          console.error('Error archiving properties:', error)
          const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Error archiving properties. Please try again.'
          errorDialog.openDialog({
            title: 'Error',
            description: errorMessage,
            confirmText: 'OK',
            onConfirm: () => {},
            variant: 'default'
          })
        } finally {
          setBulkActionLoading(false)
        }
      }
    })
  }

  return {
    handleBulkDelete,
    handleBulkStatusChange,
    handleBulkAssignedToChange,
    handleBulkEnrichment,
    handleBulkArchive,
  }
}

