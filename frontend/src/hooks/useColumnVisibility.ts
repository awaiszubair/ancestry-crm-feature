import { useState, useEffect, useCallback } from 'react'
import { APP_VERSION } from '@/config'

const STORAGE_KEY = 'propertiesColumnVisibility'
const VERSION_KEY = 'appVersion'

interface ColumnVisibility {
  [key: string]: boolean
}

interface ColumnDef {
  key: string
  label: string
  defaultVisible?: boolean
}

/**
 * Hook to manage column visibility with localStorage persistence.
 * Columns with defaultVisible === false are hidden by default; user can show them via column config.
 */
export function useColumnVisibility(allColumns: Array<ColumnDef | { key: string; label: string }>): {
  visibleColumns: Set<string>
  toggleColumn: (columnKey: string) => void
  setColumnVisibility: (columnKey: string, visible: boolean) => void
  resetToDefault: () => void
} {
  const getDefaultVisibility = useCallback((): ColumnVisibility => {
    const defaultVis: ColumnVisibility = {}
    allColumns.forEach(col => {
      defaultVis[col.key] = (col as ColumnDef).defaultVisible !== false
    })
    return defaultVis
  }, [allColumns])

  const getDefaultVisibilitySync = (): ColumnVisibility => {
    const defaultVis: ColumnVisibility = {}
    allColumns.forEach(col => {
      defaultVis[col.key] = (col as ColumnDef).defaultVisible !== false
    })
    return defaultVis
  }

  // Load visibility from localStorage or use defaults
  const [columnVisibility, setColumnVisibilityState] = useState<ColumnVisibility>(() => {
    // Check version first
    const storedVersion = localStorage.getItem(VERSION_KEY)
    if (storedVersion !== APP_VERSION) {
      // Version changed - clear and set new version
      localStorage.removeItem(STORAGE_KEY)
      localStorage.setItem(VERSION_KEY, APP_VERSION)
      return getDefaultVisibilitySync()
    } else if (!storedVersion) {
      // First time - set version
      localStorage.setItem(VERSION_KEY, APP_VERSION)
    }
    
    // Load from localStorage if version matches
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored) as ColumnVisibility
        // Merge with defaults to handle new columns
        const defaults = getDefaultVisibilitySync()
        return { ...defaults, ...parsed }
      }
    } catch (error) {
      console.error('Error loading column visibility:', error)
    }
    return getDefaultVisibilitySync()
  })

  // Save to localStorage whenever visibility changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(columnVisibility))
    } catch (error) {
      console.error('Error saving column visibility:', error)
    }
  }, [columnVisibility])

  // Sync with new columns (in case columns are added/removed)
  useEffect(() => {
    const defaults = getDefaultVisibility()
    const hasNewColumns = allColumns.some(col => !(col.key in columnVisibility))
    if (hasNewColumns) {
      setColumnVisibilityState(prev => {
        const updated = { ...defaults, ...prev }
        allColumns.forEach(col => {
          if (!(col.key in updated)) {
            updated[col.key] = (col as ColumnDef).defaultVisible !== false
          }
        })
        return updated
      })
    }
  }, [allColumns, columnVisibility, getDefaultVisibility])

  const toggleColumn = useCallback((columnKey: string) => {
    setColumnVisibilityState(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey]
    }))
  }, [])

  const setColumnVisibility = useCallback((columnKey: string, visible: boolean) => {
    setColumnVisibilityState(prev => ({
      ...prev,
      [columnKey]: visible
    }))
  }, [])

  const resetToDefault = useCallback(() => {
    setColumnVisibilityState(getDefaultVisibility())
  }, [getDefaultVisibility])

  // Create set of visible column keys
  const visibleColumns = new Set(
    Object.entries(columnVisibility)
      .filter(([_, visible]) => visible)
      .map(([key]) => key)
  )

  return {
    visibleColumns,
    toggleColumn,
    setColumnVisibility,
    resetToDefault
  }
}
