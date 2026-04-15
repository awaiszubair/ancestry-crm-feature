import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { API_URL } from '../config'
import type { Property } from '../types/properties'

interface UsePropertiesActionsParams {
  properties: Property[]
  onSuccess: () => void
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

export function usePropertiesActions(params: UsePropertiesActionsParams) {
  const navigate = useNavigate()
  const { properties, onSuccess, deleteConfirmDialog, errorDialog } = params

  const handleArchive = async (id: number, archived: boolean) => {
    try {
      await axios.put(`${API_URL}/properties/${id}/update/`, { archived }, {
        withCredentials: true,
      })
      onSuccess()
    } catch (error: any) {
      console.error(archived ? 'Error archiving property:' : 'Error unarchiving property:', error)
      const errorMessage = error.response?.data?.error || error.response?.data?.message ||
        (archived ? 'Error archiving property. Please try again.' : 'Error unarchiving property. Please try again.')
      errorDialog.openDialog({
        title: 'Error',
        description: errorMessage,
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    }
  }

  const handleDelete = (id: number, event?: React.MouseEvent) => {
    if (event) {
      event.stopPropagation()
    }
    
    const property = properties.find(p => p.id === id)
    const propertyName = property?.property_address || property?.property_owner_name_attom || 'this property'
    
    deleteConfirmDialog.openDialog({
      title: 'Delete Property',
      description: `Are you sure you want to delete ${propertyName}? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await axios.delete(`${API_URL}/properties/${id}/`, {
            withCredentials: true,
          })
          onSuccess()
        } catch (error: any) {
          console.error('Error deleting property:', error)
          const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Error deleting property. Please try again.'
          errorDialog.openDialog({
            title: 'Error',
            description: errorMessage,
            confirmText: 'OK',
            onConfirm: () => {},
            variant: 'default'
          })
        }
      }
    })
  }

  const handleRowClick = (property: Property) => {
    navigate(`/properties/${property.id}`)
  }

  return {
    handleArchive,
    handleDelete,
    handleRowClick,
  }
}

