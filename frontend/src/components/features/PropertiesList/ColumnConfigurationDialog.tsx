import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { RotateCcw } from 'lucide-react'

interface Column {
  key: string
  label: string
}

interface ColumnConfigurationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  columns: Column[]
  visibleColumns: Set<string>
  onToggleColumn: (columnKey: string) => void
  onResetToDefault: () => void
}

export function ColumnConfigurationDialog({
  open,
  onOpenChange,
  columns,
  visibleColumns,
  onToggleColumn,
  onResetToDefault
}: ColumnConfigurationDialogProps) {
  const allSelected = columns.every(col => visibleColumns.has(col.key))
  const someSelected = columns.some(col => visibleColumns.has(col.key)) && !allSelected

  const handleSelectAll = (checked: boolean) => {
    columns.forEach(col => {
      if (visibleColumns.has(col.key) !== checked) {
        onToggleColumn(col.key)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Configure Columns</DialogTitle>
          <DialogDescription>
            Select which columns to display in the properties table. Your preferences will be saved.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="flex items-center justify-between mb-4 pb-2 border-b">
            <div className="flex items-center gap-2">
              <Checkbox
                id="select-all-columns"
                checked={allSelected}
                indeterminate={someSelected}
                onCheckedChange={handleSelectAll}
                className="cursor-pointer"
              />
              <Label htmlFor="select-all-columns" className="text-sm font-medium cursor-pointer">
                Select All
              </Label>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onResetToDefault}
              className="h-8"
            >
              <RotateCcw className="h-3 w-3 mr-2" />
              Reset to Default
            </Button>
          </div>
          <ScrollArea className="h-[300px] pr-4">
            <div className="space-y-3">
              {columns.map((column) => (
                <div key={column.key} className="flex items-center gap-2">
                  <Checkbox
                    id={`column-${column.key}`}
                    checked={visibleColumns.has(column.key)}
                    onCheckedChange={() => onToggleColumn(column.key)}
                    className="cursor-pointer"
                  />
                  <Label
                    htmlFor={`column-${column.key}`}
                    className="text-sm cursor-pointer flex-1"
                  >
                    {column.label}
                  </Label>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
