import { useEffect, useState, useMemo, useRef } from 'react'
import { usePropertiesListLogic } from '@/hooks/usePropertiesListLogic'
import { useColumnVisibility } from '@/hooks/useColumnVisibility'
import { PropertiesListHeader } from '@/components/features/PropertiesList/PropertiesListHeader'
import { PropertiesKPICards } from '@/components/features/PropertiesList/PropertiesKPICards'
import { PropertiesFilters } from '@/components/features/PropertiesList/PropertiesFilters'
import { BulkActionsBar } from '@/components/features/PropertiesList/BulkActionsBar'
import { PropertiesTable } from '@/components/features/PropertiesList/PropertiesTable'
import { FilterDrawer } from '@/components/features/PropertiesList/FilterDrawer'
import { EditPropertyDialog } from '@/components/features/PropertiesList/EditPropertyDialog'
import { UploadDialog } from '@/components/features/PropertiesList/UploadDialog'
import { ColumnConfigurationDialog } from '@/components/features/PropertiesList/ColumnConfigurationDialog'
import { PropertyPreviewModal } from '@/components/features/PropertiesList/PropertyPreviewModal'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { ExternalLink } from 'lucide-react'
import { EnrichStatusIcons } from '@/components/features/PropertiesList/EnrichStatusIcons'
import { HeirsIcons } from '@/components/features/PropertiesList/HeirsIcons'

function PropertiesList({ user }: { user: any }) {
  useEffect(() => {
    document.title = 'Properties | Ancestry Bureau'
  }, [])
  
  const logic = usePropertiesListLogic(user)
  const [columnConfigOpen, setColumnConfigOpen] = useState(false)
  const [previewModalOpen, setPreviewModalOpen] = useState(false)
  const [previewPropertyId, setPreviewPropertyId] = useState<number | null>(null)

  // Define column formatters
  const formatAddress = (_value: any, prop: any) => {
    if (!prop || !prop.property_address) return '-'
    const addressParts = [prop.property_address]
    if (prop.property_address_city) addressParts.push(prop.property_address_city)
    if (prop.property_address_state) addressParts.push(prop.property_address_state)
    const fullAddress = addressParts.join(', ')
    const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(fullAddress)}`
    return (
      <a
        href={googleUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary hover:underline flex items-center gap-1"
        onClick={(e) => e.stopPropagation()}
      >
        {logic.toTitleCase(prop.property_address)}
        <ExternalLink className="h-3 w-3" />
      </a>
    )
  }

  const formatStatus = (status: string | null | undefined) => {
    if (!status) return '-'
    return (
      <Badge className={logic.getStatusColor(status)}>
        {logic.getStatusLabel(status)}
      </Badge>
    )
  }

  const getInitials = (name?: string, email?: string): string => {
    if (name) {
      const parts = name.trim().split(/\s+/)
      if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      }
      return parts[0][0].toUpperCase()
    }
    if (email) {
      return email[0].toUpperCase()
    }
    return '?'
  }

  const formatAssignedTo = (_value: any, prop: any) => {
    const assignedUsers = prop.assigned_to_users || []
    if (assignedUsers.length === 0) return '-'
    
    return (
      <TooltipProvider delayDuration={300}>
        <div className="flex items-center gap-0.5">
          {assignedUsers.slice(0, 3).map((user: any) => {
            const displayName = user.name || user.email
            return (
              <Tooltip key={user.id}>
                <TooltipTrigger asChild>
                  <div className="cursor-help">
                    <Avatar className="h-5 w-5 border border-slate-300 dark:border-slate-600">
                      <AvatarFallback className="text-[10px] bg-primary text-primary-foreground">
                        {getInitials(user.name, user.email)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{displayName}</p>
                </TooltipContent>
              </Tooltip>
            )
          })}
          {assignedUsers.length > 3 && (
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="h-5 w-5 rounded-full border border-slate-300 dark:border-slate-600 bg-muted flex items-center justify-center text-[10px] font-medium cursor-help">
                  +{assignedUsers.length - 3}
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>{assignedUsers.slice(3).map((u: any) => u.name || u.email).join(', ')}</p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </TooltipProvider>
    )
  }

  const formatEquity = (value: number | null | undefined) => {
    return (
      <span className="font-semibold text-primary">
        {logic.formatCurrency(value)}
      </span>
    )
  }

  const formatObituary = (link: string | null | undefined) => {
    if (!link) return '-'
    return (
      <button
        onClick={(e) => {
          e.stopPropagation()
          window.open(link, '_blank')
        }}
        className="text-primary hover:underline flex items-center gap-1"
      >
        <ExternalLink className="h-3 w-3" />
        Link
      </button>
    )
  }

  const formatEnrichStatus = (_value: any, prop: any) => {
    return <EnrichStatusIcons enrichStatus={prop.enrich_status} />
  }

  const formatHeirs = (_value: any, prop: any) => {
    return <HeirsIcons heirs={prop.heirs} />
  }

  const occupancyLabels: Record<string, string> = { vacant: 'Vacant', occupied: 'Occupied', unknown: 'Unknown' }
  const formatOccupancy = (v: string | null | undefined) => (v && occupancyLabels[v]) ? occupancyLabels[v] : '-'

  const mlsLabels: Record<string, string> = { y: 'Y', n: 'N' }
  const formatMls = (v: string | null | undefined) => (v && mlsLabels[v]) ? mlsLabels[v] : '-'

  const leadTypeLabels: Record<string, string> = { mf: 'MF', mf_deceased: 'MF Deceased', victim: 'Victim', surplus: 'Surplus', other: 'Other' }
  const formatLeadType = (v: string | null | undefined) => (v && leadTypeLabels[v]) ? leadTypeLabels[v] : '-'

  const allColumns = [
    { key: 'property_owner_name_attom', label: 'Owner Name', format: logic.formatOwnerName },
    { key: 'property_address', label: 'Address', format: formatAddress, needsProperty: true },
    { key: 'property_address_city', label: 'City', format: logic.formatText },
    { key: 'property_address_state', label: 'State', format: (v: any) => v ? <Badge variant="outline">{v}</Badge> : '-' },
    { key: 'county', label: 'County', format: logic.formatText, defaultVisible: false },
    { key: 'status', label: 'Status', format: formatStatus },
    { key: 'enrich_status', label: 'Enrich Status', format: formatEnrichStatus, needsProperty: true },
    { key: 'heirs', label: 'Heirs', format: formatHeirs, needsProperty: true },
    { key: 'assigned_to', label: 'Assigned To', format: formatAssignedTo, needsProperty: true },
    { key: 'value_attom', label: 'Est. Value', format: logic.formatCurrency },
    { key: 'judgment_attom', label: 'Judgment', format: logic.formatCurrency },
    { key: 'estimated_equity_attom', label: 'Est. Equity', format: formatEquity },
    { key: 'auction_date_attom', label: 'Auction Date', format: logic.formatDate },
    { key: 'obituary_link', label: 'Obituary', format: formatObituary },
    { key: 'occupancy_status', label: 'Occupancy', format: formatOccupancy, defaultVisible: false },
    { key: 'lender', label: 'Lender', format: (v: any) => (v ? String(v) : '-'), defaultVisible: false },
    { key: 'active_or_recent_mls_listing', label: 'Active or Recent MLS', format: formatMls, defaultVisible: false },
    { key: 'lead_type', label: 'Lead Type', format: formatLeadType, defaultVisible: false },
  ]

  const { visibleColumns, toggleColumn, resetToDefault } = useColumnVisibility(allColumns)

  // Filter columns based on visibility
  const displayColumns = useMemo(() => {
    return allColumns.filter(col => visibleColumns.has(col.key))
  }, [allColumns, visibleColumns])

  // Clear recently uploaded highlighting when page, sort, or filters change
  const isInitialRender = useRef(true)
  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false
      return
    }
    logic.clearRecentlyUploaded()
  }, [logic.currentPage, logic.sortBy, logic.sortOrder, logic.pageSize])

  return (
    <div className="h-screen bg-slate-50 dark:bg-slate-950 flex flex-col overflow-hidden">
      <PropertiesListHeader
        user={user}
        onImportClick={() => {
          logic.setOpen(true)
          logic.setEditingProperty(null)
          logic.setFormData({})
        }}
        onUploadClick={() => logic.setUploadDialogOpen(true)}
      />

      <main className="mx-auto max-w-full px-4 sm:px-6 py-4 sm:py-6 flex-1 flex flex-col overflow-hidden min-h-0">
        <div className="flex-shrink-0">
          <PropertiesKPICards
            kpis={logic.kpis}
            loading={logic.loading}
            formatCurrency={logic.formatCurrency}
          />
        </div>

        <div className="flex-shrink-0">
          <PropertiesFilters
            globalSearch={logic.globalSearch}
            onGlobalSearchChange={logic.setGlobalSearch}
            activeFilters={logic.getActiveFilters()}
            onRemoveFilter={logic.removeFilter}
            onClearFilters={logic.clearFilters}
            onOpenFilterDrawer={() => logic.setFilterDrawerOpen(true)}
            onColumnConfigClick={() => setColumnConfigOpen(true)}
          />
        </div>

        <div className="flex-shrink-0">
          <BulkActionsBar
            selectedCount={logic.selectedRows.size}
            usersList={logic.usersList}
            bulkActionLoading={logic.bulkActionLoading}
            onClearSelection={() => logic.setSelectedRows(new Set())}
            onBulkStatusChange={logic.handleBulkStatusChange}
            onBulkAssignedToChange={logic.handleBulkAssignedToChange}
            onBulkEnrichment={logic.handleBulkEnrichment}
            onBulkArchive={logic.handleBulkArchive}
            onBulkDelete={logic.handleBulkDelete}
          />
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <PropertiesTable
          properties={logic.properties}
          columns={displayColumns}
          highlightedIds={logic.recentlyUploadedIds}
          loading={logic.loading}
          selectedRows={logic.selectedRows}
          isAllSelected={logic.isAllSelected}
          isSomeSelected={logic.isSomeSelected}
          sortBy={logic.sortBy}
          sortOrder={logic.sortOrder}
          currentPage={logic.currentPage}
          totalPages={logic.totalPages}
          totalCount={logic.totalCount}
          pageSize={logic.pageSize}
          formatCurrency={logic.formatCurrency}
          formatDate={logic.formatDate}
          formatText={logic.formatText}
          formatOwnerName={logic.formatOwnerName}
          getStatusColor={logic.getStatusColor}
          getStatusLabel={logic.getStatusLabel}
          getSortIcon={logic.getSortIcon}
          onSelectAll={logic.handleSelectAll}
          onSelectRow={logic.handleSelectRow}
          onSort={logic.handleSort}
          onRowClick={logic.handleRowClick}
          onEdit={logic.handleEdit}
          onArchive={logic.handleArchive}
          onDelete={logic.handleDelete}
          onPreview={(property) => {
            setPreviewPropertyId(property.id)
            setPreviewModalOpen(true)
          }}
          onPageSizeChange={(size) => {
            logic.setPageSize(size)
            logic.setCurrentPage(1)
          }}
          onPageChange={logic.setCurrentPage}
          onAddNew={() => {
            logic.setOpen(true)
            logic.setEditingProperty(null)
            logic.setFormData({})
          }}
        />
        </div>
      </main>

      <ColumnConfigurationDialog
        open={columnConfigOpen}
        onOpenChange={setColumnConfigOpen}
        columns={allColumns}
        visibleColumns={visibleColumns}
        onToggleColumn={toggleColumn}
        onResetToDefault={resetToDefault}
      />

      <FilterDrawer
        open={logic.filterDrawerOpen}
        onOpenChange={logic.setFilterDrawerOpen}
        filters={logic.filters}
        activeFilters={logic.getActiveFilters()}
        states={logic.states}
        usersList={logic.usersList}
        autocompleteData={logic.autocompleteData}
        showAutocomplete={logic.showAutocomplete}
        onFilterChange={logic.handleFilterChange}
        onRemoveFilter={logic.removeFilter}
        onClearFilters={logic.clearFilters}
        onFetchAutocomplete={logic.fetchAutocomplete}
        onShowAutocompleteChange={(field, show) => {
          logic.setShowAutocomplete(prev => ({ ...prev, [field]: show }))
        }}
        archivedFilter={logic.archivedFilter}
        onArchivedFilterChange={logic.setArchivedFilter}
        globalSearch={logic.globalSearch}
        onLoadPreset={(preset) => {
          const newFilters = { ...(preset.filters || {}) }
          logic.setFilters(newFilters)
          logic.setArchivedFilter(preset.show_archived ? 'all' : 'exclude')
          logic.setGlobalSearch(preset.global_search || '')
          logic.setCurrentPage(1)
        }}
      />

      <PropertyPreviewModal
        open={previewModalOpen}
        onOpenChange={setPreviewModalOpen}
        propertyId={previewPropertyId}
        onPropertyUpdated={logic.refetchProperties}
      />

      <EditPropertyDialog
        open={logic.open}
        onOpenChange={logic.setOpen}
        editingProperty={logic.editingProperty}
        formData={logic.formData}
        formErrors={logic.formErrors}
        onInputChange={logic.handleInputChange}
        onSubmit={logic.handleSubmit}
        onCancel={() => {
          logic.setOpen(false)
          logic.setEditingProperty(null)
          logic.setFormData({})
          logic.setFormErrors({})
        }}
      />

      <UploadDialog
        open={logic.uploadDialogOpen}
        onOpenChange={logic.setUploadDialogOpen}
        uploadType={logic.uploadType}
        onUploadTypeChange={logic.setUploadType}
        uploadFile={logic.uploadFile}
        uploading={logic.uploading}
        uploadResult={logic.uploadResult}
        attomParams={logic.attomParams}
        onAttomParamsChange={(params) => logic.setAttomParams(prev => ({ ...prev, ...params }))}
        onFileSelect={logic.handleFileSelect}
        onFileDrop={logic.handleFileDrop}
        onDownloadSample={logic.handleDownloadSample}
        onFetchAttom={logic.handleFetchAttom}
        onUpload={logic.handleUpload}
        attomResponseModalOpen={logic.attomResponseModalOpen}
        setAttomResponseModalOpen={logic.setAttomResponseModalOpen}
        attomResponse={logic.attomResponse}
        onClose={() => {
          logic.setUploadDialogOpen(false)
          logic.setUploadFile(null)
          logic.setUploadResult(null)
          logic.setAttomParams({
            state: '',
            county: '',
            city: '',
            zip_code: '',
            limit: 100
          })
          const fileInput = document.getElementById('csv-file-input')
          if (fileInput) {
            (fileInput as HTMLInputElement).value = ''
          }
        }}
      />

      <AlertDialog open={logic.deleteConfirmDialog.isOpen} onOpenChange={logic.deleteConfirmDialog.closeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{logic.deleteConfirmDialog.config.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {logic.deleteConfirmDialog.config.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={logic.deleteConfirmDialog.closeDialog}>
              {logic.deleteConfirmDialog.config.cancelText}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={logic.deleteConfirmDialog.confirm}
              className={logic.deleteConfirmDialog.config.variant === 'destructive' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''}
            >
              {logic.deleteConfirmDialog.config.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={logic.errorDialog.isOpen} onOpenChange={logic.errorDialog.closeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{logic.errorDialog.config.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {logic.errorDialog.config.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={logic.errorDialog.closeDialog}>
              {logic.errorDialog.config.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default PropertiesList
