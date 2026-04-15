import React from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Home, Plus, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import { PropertyRow } from './PropertyRow'

interface Property {
  id: number
  [key: string]: any
}

interface Column {
  key: string
  label: string
  format?: (value: any, property?: Property) => React.ReactNode
  needsProperty?: boolean
}

interface PropertiesTableProps {
  properties: Property[]
  columns: Column[]
  loading: boolean
  selectedRows: Set<number>
  isAllSelected: boolean
  isSomeSelected: boolean
  sortBy: string | null
  sortOrder: 'asc' | 'desc'
  currentPage: number
  totalPages: number
  totalCount: number
  pageSize: number
  highlightedIds?: Set<number>
  formatCurrency: (value: number | null | undefined) => string
  formatDate: (dateString: string | null | undefined) => string
  formatText: (value: any) => string
  formatOwnerName: (value: string | null | undefined) => string
  getStatusColor: (status: string | null | undefined) => string
  getStatusLabel: (status: string | null | undefined) => string
  getSortIcon: (columnKey: string) => string
  onSelectAll: (checked: boolean) => void
  onSelectRow: (id: number, checked: boolean) => void
  onSort: (columnKey: string) => void
  onRowClick: (property: Property) => void
  onEdit: (property: Property) => void
  onArchive: (id: number, archived: boolean) => void
  onDelete: (id: number, event?: React.MouseEvent) => void
  onPreview?: (property: Property) => void
  onPageSizeChange: (size: number) => void
  onPageChange: (page: number) => void
  onAddNew: () => void
}

export function PropertiesTable({
  properties,
  columns,
  loading,
  selectedRows,
  isAllSelected,
  isSomeSelected,
  sortBy,
  sortOrder,
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  highlightedIds,
  formatCurrency,
  formatDate,
  formatText,
  formatOwnerName,
  getStatusColor,
  getStatusLabel,
  getSortIcon,
  onSelectAll,
  onSelectRow,
  onSort,
  onRowClick,
  onEdit,
  onArchive,
  onDelete,
  onPreview,
  onPageSizeChange,
  onPageChange,
  onAddNew
}: PropertiesTableProps) {
  const renderSortIcon = (columnKey: string) => {
    const iconType = getSortIcon(columnKey)
    if (iconType === 'ArrowUpDown') {
      return <ArrowUpDown className="h-4 w-4 ml-1 opacity-50" />
    } else if (iconType === 'ArrowUp') {
      return <ArrowUp className="h-4 w-4 ml-1" />
    } else {
      return <ArrowDown className="h-4 w-4 ml-1" />
    }
  }

  return (
    <div className="h-full flex flex-col">
      <Card className="flex-1 min-h-0">
        <CardContent className="p-0 h-full flex flex-col">
          {loading ? (
            <div className="overflow-auto flex-1">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">
                      <Skeleton className="h-4 w-4 animate-pulse" />
                    </TableHead>
                    {columns.map((col, i) => (
                      <TableHead key={`skeleton-header-${col.key}-${i}`}>
                        <Skeleton className="h-4 w-24 animate-pulse" />
                      </TableHead>
                    ))}
                    <TableHead className="w-[100px]">
                      <Skeleton className="h-4 w-16 animate-pulse" />
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...Array(8)].map((_, i) => (
                    <TableRow key={`skeleton-row-${i}`}>
                      <TableCell>
                        <Skeleton className="h-4 w-4 animate-pulse" />
                      </TableCell>
                      {columns.map((col, j) => (
                        <TableCell key={`skeleton-cell-${i}-${col.key}-${j}`}>
                          <Skeleton className="h-4 w-full animate-pulse" />
                        </TableCell>
                      ))}
                      <TableCell>
                        <Skeleton className="h-8 w-8 rounded animate-pulse" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : properties.length === 0 ? (
            <div className="p-12 text-center flex-1 flex flex-col items-center justify-center">
              <Home className="h-12 w-12 mx-auto text-slate-400 mb-4" />
              <p className="text-lg font-medium text-slate-900 dark:text-slate-50 mb-2">
                No properties found
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                Get started by importing your first lead
              </p>
              <Button onClick={onAddNew}>
                <Plus className="mr-2 h-4 w-4" />
                Import New Lead
              </Button>
            </div>
          ) : (
            <div className="overflow-auto -mx-4 md:mx-0 border-t flex-1">
              <div className="inline-block min-w-full align-middle px-4 md:px-0">
                <div className="h-full">
                  <div className="relative w-full">
                    <table className="w-full caption-bottom text-sm">
                      <TableHeader className="sticky top-0 z-30 bg-slate-100 dark:bg-slate-900 border-b shadow-sm">
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="w-[50px] bg-slate-100 dark:bg-slate-900 sticky left-0 z-30 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                            <Checkbox
                              checked={isAllSelected}
                              indeterminate={isSomeSelected ? true : undefined}
                              onCheckedChange={onSelectAll}
                              aria-label="Select all"
                              className="cursor-pointer"
                            />
                          </TableHead>
                          {columns.map(col => (
                            <TableHead 
                              key={col.key} 
                              className={cn(
                                'font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-800 select-none bg-slate-100 dark:bg-slate-900',
                                col.key === 'status' && 'min-w-[7.5rem]'
                              )}
                              onClick={() => onSort(col.key)}
                            >
                              <div className="flex items-center">
                                {col.label}
                                {renderSortIcon(col.key)}
                              </div>
                            </TableHead>
                          ))}
                          <TableHead className="w-[100px] font-semibold bg-slate-100 dark:bg-slate-900">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {properties.map((property) => (
                          <PropertyRow
                            key={property.id}
                            property={property}
                            columns={columns}
                            isSelected={selectedRows.has(property.id)}
                            isHighlighted={highlightedIds?.has(property.id) ?? false}
                            formatCurrency={formatCurrency}
                            formatDate={formatDate}
                            formatText={formatText}
                            formatOwnerName={formatOwnerName}
                            getStatusColor={getStatusColor}
                            getStatusLabel={getStatusLabel}
                            onSelect={onSelectRow}
                            onRowClick={onRowClick}
                            onEdit={onEdit}
                            onArchive={onArchive}
                            onDelete={onDelete}
                            onPreview={onPreview}
                          />
                        ))}
                      </TableBody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {(totalPages > 1 || totalCount > 0) && (
        <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 sm:mt-6 pt-4 border-t">
          <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto justify-between sm:justify-start">
            <Select
              value={
                totalCount > 1000 
                  ? (pageSize >= 1000 ? '1000' : pageSize.toString())
                  : (pageSize >= 999999 || (totalCount > 0 && pageSize >= totalCount) ? 'all' : pageSize.toString())
              }
              onValueChange={(value) => {
                if (value === 'all') {
                  onPageSizeChange(totalCount > 0 ? totalCount : 999999)
                } else if (value === '1000') {
                  onPageSizeChange(1000)
                } else {
                  onPageSizeChange(parseInt(value))
                }
              }}
            >
              <SelectTrigger id="page-size" className="w-20 min-h-[44px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
                {totalCount > 1000 ? (
                  <SelectItem value="1000">1000</SelectItem>
                ) : (
                  <SelectItem value="all">All</SelectItem>
                )}
              </SelectContent>
            </Select>
            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              <span className="hidden sm:inline">Showing page {currentPage} of {totalPages} ({totalCount.toLocaleString()} total properties)</span>
              <span className="sm:hidden">Page {currentPage} of {totalPages}</span>
            </div>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="flex-1 sm:flex-none min-h-[44px]"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="flex-1 sm:flex-none min-h-[44px]"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

