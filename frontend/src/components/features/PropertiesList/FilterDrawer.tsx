import React, { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MultiSelect } from '@/components/ui/multi-select'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { X, Save, Trash2, FolderOpen } from 'lucide-react'
import { useFilterPresets } from '@/hooks/useFilterPresets'
import { useConfirmDialog } from '@/hooks/useConfirmDialog'

interface ActiveFilter {
  key: string
  label: string
  value: any
}

interface FilterDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  filters: Record<string, any>
  activeFilters: ActiveFilter[]
  states: Array<{ code: string; name: string } | string>
  usersList: Array<{ id: number; name?: string; email: string }>
  autocompleteData: Record<string, any[]>
  showAutocomplete: Record<string, boolean>
  onFilterChange: (key: string, value: any) => void
  onRemoveFilter: (key: string) => void
  onClearFilters: () => void
  onFetchAutocomplete: (field: string, query: string) => void
  onShowAutocompleteChange: (field: string, show: boolean) => void
  archivedFilter: 'exclude' | 'all' | 'only'
  onArchivedFilterChange: (value: 'exclude' | 'all' | 'only') => void
  globalSearch: string
  onLoadPreset: (preset: { filters: Record<string, any>, show_archived: boolean, global_search: string }) => void
}

export function FilterDrawer({
  open,
  onOpenChange,
  filters,
  activeFilters,
  states,
  usersList,
  autocompleteData,
  showAutocomplete,
  onFilterChange,
  onRemoveFilter,
  onClearFilters,
  onFetchAutocomplete,
  onShowAutocompleteChange,
  archivedFilter,
  onArchivedFilterChange,
  globalSearch,
  onLoadPreset
}: FilterDrawerProps) {
  const { presets, loading: presetsLoading, savePreset, deletePreset } = useFilterPresets()
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [presetName, setPresetName] = useState('')
  const deleteConfirmDialog = useConfirmDialog()

  const handleSavePreset = async () => {
    if (!presetName.trim()) {
      return
    }
    try {
      await savePreset(presetName.trim(), filters, archivedFilter, globalSearch)
      setPresetName('')
      setSaveDialogOpen(false)
    } catch (error: any) {
      // Error is handled by the hook
      console.error('Failed to save preset:', error)
    }
  }

  const handleLoadPreset = (preset: any) => {
    onLoadPreset({
      filters: preset.filters || {},
      show_archived: preset.show_archived || false,
      global_search: preset.global_search || ''
    })
    onOpenChange(false)
  }

  const handleDeletePreset = async (presetId: number, presetName: string) => {
    deleteConfirmDialog.openDialog({
      title: 'Delete Filter Preset',
      description: `Are you sure you want to delete "${presetName}"? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await deletePreset(presetId)
        } catch (error) {
          console.error('Failed to delete preset:', error)
        }
      }
    })
  }

  return (
    <>
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerHeader>
        <DrawerTitle>Filter Properties</DrawerTitle>
        <DrawerDescription>
          Filter properties by any field. Leave empty to show all.
        </DrawerDescription>
        <DrawerClose onClose={() => onOpenChange(false)} />
      </DrawerHeader>
      <DrawerContent>
        <div className="space-y-4 p-4">
          {/* Saved Presets Section */}
          <div className="space-y-2 pb-4 border-b">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Saved Filter Presets</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSaveDialogOpen(true)}
                className="h-8"
              >
                <Save className="h-3 w-3 mr-1" />
                Save Current
              </Button>
            </div>
            {presetsLoading ? (
              <p className="text-sm text-muted-foreground">Loading presets...</p>
            ) : presets.length === 0 ? (
              <p className="text-sm text-muted-foreground">No saved presets. Save your current filters to create one.</p>
            ) : (
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {presets.map((preset) => (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between p-2 hover:bg-muted rounded-md group"
                  >
                    <button
                      onClick={() => handleLoadPreset(preset)}
                      className="flex items-center gap-2 flex-1 text-left"
                    >
                      <FolderOpen className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{preset.name}</span>
                    </button>
                    <button
                      onClick={() => handleDeletePreset(preset.id, preset.name)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded text-destructive"
                      aria-label={`Delete ${preset.name}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="filter-archived">Archived</Label>
            <Select value={archivedFilter} onValueChange={(v) => onArchivedFilterChange(v as 'exclude' | 'all' | 'only')}>
              <SelectTrigger id="filter-archived" className="w-full">
                <SelectValue placeholder="Archived" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="exclude">Exclude archived</SelectItem>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="only">Archived only</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-deceased">Deceased</Label>
            <Select
              value={filters.is_deceased ?? '__all__'}
              onValueChange={(v) => onFilterChange('is_deceased', v === '__all__' ? '' : v)}
            >
              <SelectTrigger id="filter-deceased" className="w-full">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All</SelectItem>
                <SelectItem value="true">Yes</SelectItem>
                <SelectItem value="false">No</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {activeFilters.length > 0 && (
            <div className="space-y-2 pb-4 border-b">
              <Label className="text-sm font-semibold">Active Filters</Label>
              <div className="flex flex-wrap gap-2">
                {activeFilters.map(filter => (
                  <div
                    key={filter.key}
                    className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-sm"
                  >
                    <span className="font-medium">{filter.label}:</span>
                    <span>{filter.value}</span>
                    <button
                      onClick={() => onRemoveFilter(filter.key)}
                      className="ml-1 hover:bg-primary/20 rounded p-0.5"
                      aria-label={`Remove ${filter.label} filter`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label>Auction Date Range</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="filter-auction-date-from" className="text-xs text-muted-foreground">From</Label>
                <Input
                  id="filter-auction-date-from"
                  type="date"
                  value={filters.auction_date_attom__gte || ''}
                  onChange={(e) => onFilterChange('auction_date_attom__gte', e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="filter-auction-date-to" className="text-xs text-muted-foreground">To</Label>
                <Input
                  id="filter-auction-date-to"
                  type="date"
                  value={filters.auction_date_attom__lte || ''}
                  onChange={(e) => onFilterChange('auction_date_attom__lte', e.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-owner">Owner Name</Label>
            <div className="relative">
              <Input
                id="filter-owner"
                value={filters.property_owner_name_attom || ''}
                onChange={(e) => {
                  const value = e.target.value
                  onFilterChange('property_owner_name_attom', value)
                  if (value.length > 0) {
                    onFetchAutocomplete('property_owner_name_attom', value)
                  }
                }}
                onFocus={() => {
                  if (!filters.property_owner_name_attom) {
                    onFetchAutocomplete('property_owner_name_attom', '')
                  }
                  onShowAutocompleteChange('property_owner_name_attom', true)
                }}
                onBlur={() => {
                  setTimeout(() => {
                    onShowAutocompleteChange('property_owner_name_attom', false)
                  }, 200)
                }}
                placeholder="Filter by owner name..."
              />
              {showAutocomplete.property_owner_name_attom && autocompleteData.property_owner_name_attom.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
                  {autocompleteData.property_owner_name_attom.map((item, idx) => (
                    <div
                      key={`autocomplete-${idx}-${item}`}
                      className="px-3 py-2 hover:bg-muted cursor-pointer text-sm"
                      onClick={() => {
                        onFilterChange('property_owner_name_attom', item)
                        onShowAutocompleteChange('property_owner_name_attom', false)
                      }}
                    >
                      {item}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-state">State</Label>
            <MultiSelect
              id="filter-state"
              options={states.map((state, idx) => ({
                value: typeof state === 'string' ? state : state.code,
                label: typeof state === 'string' ? state : state.name
              }))}
              selected={filters.property_address_state ? filters.property_address_state.split(',').filter(Boolean) : []}
              onSelectedChange={(selected) => {
                onFilterChange('property_address_state', selected.length > 0 ? selected.join(',') : '')
              }}
              placeholder="All States"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-county">County</Label>
            <Input
              id="filter-county"
              value={filters.county || ''}
              onChange={(e) => onFilterChange('county', e.target.value)}
              placeholder="Filter by county..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-min-equity">Min Estimated Equity</Label>
            <Input
              id="filter-min-equity"
              type="number"
              value={filters.estimated_equity_attom__gte || ''}
              onChange={(e) => onFilterChange('estimated_equity_attom__gte', e.target.value)}
              placeholder="Minimum equity..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-max-equity">Max Estimated Equity</Label>
            <Input
              id="filter-max-equity"
              type="number"
              value={filters.estimated_equity_attom__lte || ''}
              onChange={(e) => onFilterChange('estimated_equity_attom__lte', e.target.value)}
              placeholder="Maximum equity..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-status">Status</Label>
            <MultiSelect
              id="filter-status"
              options={[
                { value: 'new', label: 'New' },
                { value: 'hot_lead', label: 'Hot Lead' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'attempted', label: 'Attempted' },
                { value: 'contact_made', label: 'Contact Made' },
                { value: 'under_contract', label: 'Under Contract' },
              ]}
              selected={filters.status ? filters.status.split(',').filter(Boolean) : []}
              onSelectedChange={(selected) => {
                onFilterChange('status', selected.length > 0 ? selected.join(',') : '')
              }}
              placeholder="All Statuses"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-assigned-to">Assigned To</Label>
            <MultiSelect
              id="filter-assigned-to"
              options={[
                { value: '__unassigned__', label: 'Unassigned' },
                ...usersList.map((user) => ({
                  value: user.id.toString(),
                  label: user.name || user.email
                }))
              ]}
              selected={filters.assigned_to ? filters.assigned_to.split(',').filter(Boolean) : []}
              onSelectedChange={(selected) => {
                onFilterChange('assigned_to', selected.length > 0 ? selected.join(',') : '')
              }}
              placeholder="All Users"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-occupancy">Occupancy</Label>
            <MultiSelect
              id="filter-occupancy"
              options={[
                { value: 'vacant', label: 'Vacant' },
                { value: 'occupied', label: 'Occupied' },
                { value: 'unknown', label: 'Unknown' },
              ]}
              selected={filters.occupancy_status ? filters.occupancy_status.split(',').filter(Boolean) : []}
              onSelectedChange={(selected) => {
                onFilterChange('occupancy_status', selected.length > 0 ? selected.join(',') : '')
              }}
              placeholder="All"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-lead-type">Lead Type</Label>
            <MultiSelect
              id="filter-lead-type"
              options={[
                { value: 'mf', label: 'MF' },
                { value: 'mf_deceased', label: 'MF Deceased' },
                { value: 'victim', label: 'Victim' },
                { value: 'surplus', label: 'Surplus' },
                { value: 'other', label: 'Other' },
              ]}
              selected={filters.lead_type ? filters.lead_type.split(',').filter(Boolean) : []}
              onSelectedChange={(selected) => {
                onFilterChange('lead_type', selected.length > 0 ? selected.join(',') : '')
              }}
              placeholder="All"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-mls">Active or Recent MLS Listing</Label>
            <Select
              value={filters.active_or_recent_mls_listing ?? '__all__'}
              onValueChange={(v) => onFilterChange('active_or_recent_mls_listing', v === '__all__' ? '' : v)}
            >
              <SelectTrigger id="filter-mls">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All</SelectItem>
                <SelectItem value="y">Y</SelectItem>
                <SelectItem value="n">N</SelectItem>
                <SelectItem value="__blank__">Blank</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-4 pt-2 border-t">
            <Label className="text-base font-semibold">Enrich Status</Label>
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="filter-enrich-status-attom" className="text-sm">Pre-Data API</Label>
                <MultiSelect
                  id="filter-enrich-status-attom"
                  options={[
                    { value: 'not_called', label: 'Not Called' },
                    { value: 'success', label: 'Success' },
                    { value: 'failed', label: 'Failed' },
                  ]}
                  selected={filters.enrich_status_attom ? filters.enrich_status_attom.split(',').filter(Boolean) : []}
                  onSelectedChange={(selected) => {
                    onFilterChange('enrich_status_attom', selected.length > 0 ? selected.join(',') : '')
                  }}
                  placeholder="All Statuses"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="filter-enrich-status-reapi" className="text-sm">RE API</Label>
                <MultiSelect
                  id="filter-enrich-status-reapi"
                  options={[
                    { value: 'not_called', label: 'Not Called' },
                    { value: 'success', label: 'Success' },
                    { value: 'failed', label: 'Failed' },
                  ]}
                  selected={filters.enrich_status_reapi ? filters.enrich_status_reapi.split(',').filter(Boolean) : []}
                  onSelectedChange={(selected) => {
                    onFilterChange('enrich_status_reapi', selected.length > 0 ? selected.join(',') : '')
                  }}
                  placeholder="All Statuses"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="filter-enrich-status-doxpop" className="text-sm">Court Records API</Label>
                <MultiSelect
                  id="filter-enrich-status-doxpop"
                  options={[
                    { value: 'not_called', label: 'Not Called' },
                    { value: 'success', label: 'Success' },
                    { value: 'failed', label: 'Failed' },
                  ]}
                  selected={filters.enrich_status_doxpop ? filters.enrich_status_doxpop.split(',').filter(Boolean) : []}
                  onSelectedChange={(selected) => {
                    onFilterChange('enrich_status_doxpop', selected.length > 0 ? selected.join(',') : '')
                  }}
                  placeholder="All Statuses"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="filter-enrich-status-enformion" className="text-sm">Skip Trace API</Label>
                <MultiSelect
                  id="filter-enrich-status-enformion"
                  options={[
                    { value: 'not_called', label: 'Not Called' },
                    { value: 'success', label: 'Success' },
                    { value: 'failed', label: 'Failed' },
                  ]}
                  selected={filters.enrich_status_enformion ? filters.enrich_status_enformion.split(',').filter(Boolean) : []}
                  onSelectedChange={(selected) => {
                    onFilterChange('enrich_status_enformion', selected.length > 0 ? selected.join(',') : '')
                  }}
                  placeholder="All Statuses"
                />
              </div>
            </div>
          </div>
        </div>
        <DrawerFooter>
          <Button variant="outline" onClick={onClearFilters}>
            Clear All Filters
          </Button>
          <Button onClick={() => onOpenChange(false)}>
            Apply Filters
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>

    {/* Save Preset Dialog */}
    <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save Filter Preset</DialogTitle>
          <DialogDescription>
            Give your current filter configuration a name so you can load it later.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="preset-name">Preset Name</Label>
            <Input
              id="preset-name"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="e.g., High Value Properties in CA"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && presetName.trim()) {
                  handleSavePreset()
                }
              }}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSavePreset} disabled={!presetName.trim()}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Delete Confirmation Dialog */}
    <Dialog open={deleteConfirmDialog.isOpen} onOpenChange={deleteConfirmDialog.closeDialog}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{deleteConfirmDialog.config.title}</DialogTitle>
          <DialogDescription>{deleteConfirmDialog.config.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={deleteConfirmDialog.closeDialog}>
            {deleteConfirmDialog.config.cancelText || 'Cancel'}
          </Button>
          <Button
            variant={deleteConfirmDialog.config.variant === 'destructive' ? 'destructive' : 'default'}
            onClick={deleteConfirmDialog.confirm}
          >
            {deleteConfirmDialog.config.confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  )
}


