import React from 'react'
import { Button } from '@/components/ui/button'
import { Plus, Upload } from 'lucide-react'

interface PropertiesListHeaderProps {
  user: any
  onImportClick: () => void
  onUploadClick: () => void
}

export function PropertiesListHeader({
  user,
  onImportClick,
  onUploadClick
}: PropertiesListHeaderProps) {
  return (
    <div className="border-b bg-white">
      <div className="mx-auto max-w-full px-4 sm:px-6 py-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50">Properties</h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Manage and track your property portfolio
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
            {user?.role === 'admin' && (
              <Button 
                variant="outline"
                onClick={onUploadClick}
                className="cursor-pointer min-h-[44px]"
                size="sm"
              >
                <Upload className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">Import</span>
              </Button>
            )}
            <Button onClick={onImportClick} className="cursor-pointer min-h-[44px]" size="sm">
              <Plus className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Import New Lead</span>
              <span className="sm:hidden">New Lead</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

