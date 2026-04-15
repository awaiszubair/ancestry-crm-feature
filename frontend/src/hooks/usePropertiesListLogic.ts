import { useNavigate } from 'react-router-dom'
import { useRef, useEffect } from 'react'
import axios from 'axios'
import { useConfirmDialog } from './useConfirmDialog'
import { usePropertiesData } from './usePropertiesData'
import { usePropertiesFilters } from './usePropertiesFilters'
import { usePropertiesPagination } from './usePropertiesPagination'
import { usePropertiesForm } from './usePropertiesForm'
import { usePropertiesUpload } from './usePropertiesUpload'
import { usePropertiesSelection } from './usePropertiesSelection'
import { usePropertiesAutocomplete } from './usePropertiesAutocomplete'
import { usePropertiesBulkActions } from './usePropertiesBulkActions'
import { usePropertiesActions } from './usePropertiesActions'
import { API_URL } from '../config'
import {
  formatCurrency,
  formatDate,
  formatText,
  formatOwnerName,
  getStatusColor,
  getStatusLabel,
  toTitleCase,
} from '../utils/propertyUtils'

export function usePropertiesListLogic(user: any) {
  const navigate = useNavigate()
  const deleteConfirmDialog = useConfirmDialog()
  const errorDialog = useConfirmDialog()
  const isInitialMountRef = useRef(true)

  // Pagination
  const pagination = usePropertiesPagination()

  // Filters
  const filters = usePropertiesFilters({
    onFilterChange: () => {
      // Only reset page if not initial mount
      if (!isInitialMountRef.current) {
        pagination.setCurrentPage(1)
      }
    },
    usersList: [],
    getStatusLabel,
    persistKey: 'propertiesListFilters',
  })
  
  // Mark initial mount as complete after a delay to ensure all initial filter effects have run
  // This prevents the page from being reset when filters are restored from localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      isInitialMountRef.current = false
    }, 2000) // Wait 2 seconds to ensure all initial effects complete
    
    return () => clearTimeout(timer)
  }, [])

  // Upload (defined before data so prioritizeIds can be passed to the data hook)
  const upload = usePropertiesUpload({
    errorDialog,
  })

  // Data fetching
  const data = usePropertiesData({
    archivedFilter: filters.archivedFilter,
    filters: filters.filters,
    globalSearch: filters.globalSearch,
    currentPage: pagination.currentPage,
    pageSize: pagination.pageSize,
    sortBy: pagination.sortBy,
    sortOrder: pagination.sortOrder,
    prioritizeIds: upload.recentlyUploadedIds,
  })

  // Reset to page 1 and refetch statistics when upload completes
  useEffect(() => {
    if (upload.recentlyUploadedIds.size > 0) {
      pagination.setCurrentPage(1)
      data.refetchStatistics()
    }
  }, [upload.recentlyUploadedIds])

  // Update filters with users list
  const filtersWithUsers = usePropertiesFilters({
    onFilterChange: () => {
      pagination.setCurrentPage(1)
    },
    usersList: data.usersList,
    getStatusLabel,
  })
  
  // Use filters with users for getActiveFilters, but keep the original filters state
  const activeFilters = filtersWithUsers.getActiveFilters()

  // Function to fetch all property IDs matching current filters
  const fetchAllPropertyIds = async (filterParams: any, searchQuery: string, archivedFilter: 'exclude' | 'all' | 'only'): Promise<number[]> => {
    try {
      // Use totalCount if available, otherwise use a large number
      const pageSize = data.totalCount > 0 ? data.totalCount : 10000
      const archivedParam = archivedFilter === 'exclude' ? { archived: 'false' } : archivedFilter === 'only' ? { archived: 'true' } : {}
      const params: any = {
        ...archivedParam,
        page_size: pageSize,
        page: 1,
      }
      
      Object.keys(filterParams).forEach(key => {
        if (filterParams[key] !== '' && filterParams[key] !== null && filterParams[key] !== undefined) {
          if (key === 'assigned_to' && filterParams[key] === '__unassigned__') {
            params[key] = '__unassigned__'
          } else {
            params[key] = filterParams[key]
          }
        }
      })

      if (searchQuery) {
        params.search = searchQuery
      }
      
      const response = await axios.get(`${API_URL}/properties/`, {
        params,
        withCredentials: true,
      })
      
      if (response.data.results) {
        return response.data.results.map((p: any) => p.id)
      }
      return []
    } catch (error) {
      console.error('Error fetching all property IDs:', error)
      throw error
    }
  }

  // Selection
  const selection = usePropertiesSelection({
    properties: data.properties,
    fetchAllIds: fetchAllPropertyIds,
    filters: filters.filters,
    globalSearch: filters.globalSearch,
    archivedFilter: filters.archivedFilter,
  })

  // Form
  const form = usePropertiesForm({
    onSuccess: (newProperty?: any) => {
      if (newProperty) {
        // Prepend newly created property to the top of the list temporarily
        data.setProperties(prev => {
          const filtered = prev.filter(p => p.id !== newProperty.id)
          return [newProperty, ...filtered]
        })
        data.refetchStatistics()
      } else {
        data.refetchProperties()
        data.refetchStatistics()
      }
    },
    errorDialog,
  })

  // Autocomplete
  const autocomplete = usePropertiesAutocomplete()

  // Actions
  const actions = usePropertiesActions({
    properties: data.properties,
    onSuccess: () => {
      data.refetchProperties()
      data.refetchStatistics()
    },
    deleteConfirmDialog,
    errorDialog,
  })

  // Bulk actions
  const bulkActions = usePropertiesBulkActions({
    selectedRows: selection.selectedRows,
    properties: data.properties,
    onSuccess: () => {
      data.refetchProperties()
      data.refetchStatistics()
    },
    clearSelection: selection.clearSelection,
    setBulkActionLoading: selection.setBulkActionLoading,
    deleteConfirmDialog,
    errorDialog,
  })

  // Update selection when properties change
  if (data.properties.length > 0 && selection.selectedRows.size > 0) {
    const validIds = new Set(data.properties.map(p => p.id))
    const filtered = Array.from(selection.selectedRows).filter(id => validIds.has(id))
    if (filtered.length !== selection.selectedRows.size) {
      selection.setSelectedRows(new Set(filtered))
    }
  }
  
  // Create getActiveFilters function that uses users list
  const getActiveFilters = () => filters.getActiveFilters(data.usersList)

  return {
    // Data
    properties: data.properties,
    kpis: data.kpis,
    usersList: data.usersList,
    states: data.states,
    refetchProperties: data.refetchProperties,
    refetchStatistics: data.refetchStatistics,
    
    // Loading states
    loading: data.loading,
    uploading: upload.uploading,
    bulkActionLoading: selection.bulkActionLoading,
    
    // Dialog states
    open: form.open,
    setOpen: form.setOpen,
    editingProperty: form.editingProperty,
    setEditingProperty: form.setEditingProperty,
    formData: form.formData,
    setFormData: form.setFormData,
    formErrors: form.formErrors,
    
    // Filter states
    archivedFilter: filters.archivedFilter,
    setArchivedFilter: filters.setArchivedFilter,
    globalSearch: filters.globalSearch,
    setGlobalSearch: filters.setGlobalSearch,
    filters: filters.filters,
    setFilters: filters.setFilters,
    filterDrawerOpen: filters.filterDrawerOpen,
    setFilterDrawerOpen: filters.setFilterDrawerOpen,
    
    // Pagination
    currentPage: pagination.currentPage,
    setCurrentPage: pagination.setCurrentPage,
    totalPages: data.totalPages,
    totalCount: data.totalCount,
    pageSize: pagination.pageSize,
    setPageSize: pagination.setPageSize,
    
    // Sorting
    sortBy: pagination.sortBy,
    sortOrder: pagination.sortOrder,
    
    // Upload states
    uploadDialogOpen: upload.uploadDialogOpen,
    setUploadDialogOpen: upload.setUploadDialogOpen,
    uploadType: upload.uploadType,
    setUploadType: upload.setUploadType,
    uploadFile: upload.uploadFile,
    uploadResult: upload.uploadResult,
    attomParams: upload.attomParams,
    setAttomParams: upload.setAttomParams,
    attomResponseModalOpen: upload.attomResponseModalOpen,
    setAttomResponseModalOpen: upload.setAttomResponseModalOpen,
    attomResponse: upload.attomResponse,
    
    // Selection
    selectedRows: selection.selectedRows,
    setSelectedRows: selection.setSelectedRows,
    isAllSelected: selection.isAllSelected,
    isSomeSelected: selection.isSomeSelected,
    
    // Autocomplete
    autocompleteData: autocomplete.autocompleteData,
    autocompleteLoading: autocomplete.autocompleteLoading,
    showAutocomplete: autocomplete.showAutocomplete,
    setShowAutocomplete: autocomplete.setShowAutocomplete,
    
    // Actions
    handleSort: pagination.handleSort,
    handleFilterChange: filters.handleFilterChange,
    clearFilters: filters.clearFilters,
    removeFilter: filters.removeFilter,
    getActiveFilters,
    handleInputChange: form.handleInputChange,
    handleSubmit: form.handleSubmit,
    handleEdit: form.handleEdit,
    handleDelete: actions.handleDelete,
    handleBulkDelete: bulkActions.handleBulkDelete,
    handleBulkStatusChange: bulkActions.handleBulkStatusChange,
    handleBulkAssignedToChange: bulkActions.handleBulkAssignedToChange,
    handleBulkEnrichment: bulkActions.handleBulkEnrichment,
    handleBulkArchive: bulkActions.handleBulkArchive,
    handleSelectAll: selection.handleSelectAll,
    handleSelectRow: selection.handleSelectRow,
    handleFileSelect: upload.handleFileSelect,
    handleFileDrop: upload.handleFileDrop,
    handleDownloadSample: upload.handleDownloadSample,
    handleFetchAttom: upload.handleFetchAttom,
    handleUpload: upload.handleUpload,
    recentlyUploadedIds: upload.recentlyUploadedIds,
    clearRecentlyUploaded: upload.clearRecentlyUploaded,
    handleRowClick: actions.handleRowClick,
    fetchAutocomplete: autocomplete.fetchAutocomplete,
    
    // Utilities
    formatCurrency,
    formatDate,
    formatText,
    formatOwnerName,
    getStatusColor,
    getStatusLabel,
    getSortIcon: pagination.getSortIcon,
    toTitleCase,
    
    // Actions
    handleArchive: actions.handleArchive,
    
    // Dialogs
    deleteConfirmDialog,
    errorDialog,
    
    // Navigation
    navigate
  }
}
