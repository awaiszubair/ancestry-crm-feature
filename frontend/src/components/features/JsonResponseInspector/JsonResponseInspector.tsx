import React, { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Search, Copy, Check } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'

interface JsonResponseInspectorProps {
  data: any
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
}

interface FieldItem {
  key: string
  value: any
  path: string
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'null' | 'undefined'
}

// Helper function to flatten nested JSON structure
// Only includes primitive values, not objects/arrays themselves
function flattenObject(obj: any, prefix: string = '', result: FieldItem[] = []): FieldItem[] {
  if (obj === null) {
    result.push({
      key: prefix || 'root',
      value: null,
      path: prefix || 'root',
      type: 'null'
    })
    return result
  }

  if (obj === undefined) {
    result.push({
      key: prefix || 'root',
      value: undefined,
      path: prefix || 'root',
      type: 'undefined'
    })
    return result
  }

  const objType = typeof obj

  // Handle primitive types (non-objects)
  if (objType !== 'object') {
    result.push({
      key: prefix || 'root',
      value: obj,
      path: prefix || 'root',
      type: objType as 'string' | 'number' | 'boolean'
    })
    return result
  }

  // Handle arrays
  if (Array.isArray(obj)) {
    // Flatten each array item
    obj.forEach((item, index) => {
      const newPrefix = prefix ? `${prefix}[${index}]` : `[${index}]`
      if (item === null || item === undefined) {
        result.push({
          key: newPrefix,
          value: item,
          path: newPrefix,
          type: item === null ? 'null' : 'undefined'
        })
      } else if (typeof item === 'object' && !Array.isArray(item)) {
        // Nested object in array - recursively flatten it
        flattenObject(item, newPrefix, result)
      } else if (Array.isArray(item)) {
        // Nested array - recursively flatten it
        flattenObject(item, newPrefix, result)
      } else {
        // Primitive value in array
        result.push({
          key: newPrefix,
          value: item,
          path: newPrefix,
          type: typeof item as 'string' | 'number' | 'boolean'
        })
      }
    })
    return result
  }

  // Handle objects - recursively flatten all properties
  Object.keys(obj).forEach(key => {
    const value = obj[key]
    const newKey = prefix ? `${prefix}.${key}` : key
    const newPath = prefix ? `${prefix}.${key}` : key

    if (value === null || value === undefined) {
      result.push({
        key: newKey,
        value: value,
        path: newPath,
        type: value === null ? 'null' : 'undefined'
      })
    } else if (typeof value === 'object' && !Array.isArray(value)) {
      // Nested object - recursively flatten it (don't add the object itself)
      flattenObject(value, newKey, result)
    } else if (Array.isArray(value)) {
      // Array - flatten each item
      value.forEach((item, index) => {
        const arrayItemKey = `${newKey}[${index}]`
        if (item === null || item === undefined) {
          result.push({
            key: arrayItemKey,
            value: item,
            path: arrayItemKey,
            type: item === null ? 'null' : 'undefined'
          })
        } else if (typeof item === 'object' && !Array.isArray(item)) {
          // Object in array - recursively flatten it
          flattenObject(item, arrayItemKey, result)
        } else if (Array.isArray(item)) {
          // Nested array - recursively flatten it
          flattenObject(item, arrayItemKey, result)
        } else {
          // Primitive value in array
          result.push({
            key: arrayItemKey,
            value: item,
            path: arrayItemKey,
            type: typeof item as 'string' | 'number' | 'boolean'
          })
        }
      })
    } else {
      // Primitive value
      result.push({
        key: newKey,
        value: value,
        path: newPath,
        type: typeof value as 'string' | 'number' | 'boolean'
      })
    }
  })

  return result
}

function formatValue(value: any, type: string): string {
  if (value === null) return 'null'
  if (value === undefined) return 'undefined'
  // Since we're flattening everything, we should only have primitives here
  return String(value)
}

export function JsonResponseInspector({ 
  data, 
  open, 
  onOpenChange,
  title = 'Interactive JSON Inspector'
}: JsonResponseInspectorProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [copiedPaths, setCopiedPaths] = useState<Set<string>>(new Set())

  // Parse data if it's a string
  const parsedData = useMemo(() => {
    if (typeof data === 'string') {
      try {
        return JSON.parse(data)
      } catch {
        return data
      }
    }
    return data
  }, [data])

  // Flatten the data structure
  const flattenedFields = useMemo(() => {
    if (!parsedData) return []
    return flattenObject(parsedData)
  }, [parsedData])

  // Filter fields based on search term
  const filteredFields = useMemo(() => {
    if (!searchTerm) return flattenedFields
    
    const searchLower = searchTerm.toLowerCase()
    return flattenedFields.filter(field => {
      const keyMatch = field.key.toLowerCase().includes(searchLower)
      const valueStr = formatValue(field.value, field.type).toLowerCase()
      const valueMatch = valueStr.includes(searchLower)
      return keyMatch || valueMatch
    })
  }, [flattenedFields, searchTerm])

  const handleCopy = async (text: string, path: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedPaths(prev => new Set(prev).add(path))
      setTimeout(() => {
        setCopiedPaths(prev => {
          const newSet = new Set(prev)
          newSet.delete(path)
          return newSet
        })
      }, 2000)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  const isCopied = (path: string) => copiedPaths.has(path)

  const highlightMatch = (text: string): React.ReactNode => {
    if (!searchTerm) return text
    
    const searchLower = searchTerm.toLowerCase()
    const textLower = text.toLowerCase()
    if (!textLower.includes(searchLower)) return text
    
    const parts = text.split(new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
    return (
      <>
        {parts.map((part, i) => 
          part.toLowerCase() === searchLower ? (
            <mark key={i} className="bg-yellow-200 dark:bg-yellow-800 px-0.5 rounded">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    )
  }

  const getValueTypeColor = (type: string): string => {
    switch (type) {
      case 'string':
        return 'text-green-600 dark:text-green-400'
      case 'number':
        return 'text-orange-600 dark:text-orange-400'
      case 'boolean':
        return 'text-purple-600 dark:text-purple-400'
      case 'null':
      case 'undefined':
        return 'text-gray-500 dark:text-gray-400'
      case 'array':
      case 'object':
        return 'text-blue-600 dark:text-blue-400'
      default:
        return 'text-foreground'
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            View and copy field values from the API response
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search fields or values..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Fields List */}
          <ScrollArea className="h-[60vh] border rounded-lg">
            <div className="p-4 space-y-3">
              {filteredFields.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  {searchTerm ? 'No fields match your search' : 'No data available'}
                </div>
              ) : (
                filteredFields.map((field, index) => {
                  const valueStr = formatValue(field.value, field.type)
                  const isFieldCopied = isCopied(`field-${field.path}`)
                  const isValueCopied = isCopied(`value-${field.path}`)

                  return (
                    <motion.div
                      key={`${field.path}-${index}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.01 }}
                      className="space-y-2 p-3 border rounded-lg bg-card hover:bg-muted/50 transition-colors"
                    >
                      {/* Field Label with Copy */}
                      <div className="flex items-center gap-2">
                        <Label 
                          htmlFor={`field-${field.path}`}
                          className="flex-1 text-sm font-semibold text-foreground cursor-text select-text"
                        >
                          {highlightMatch(field.key)}
                        </Label>
                        <div className="flex items-center gap-1">
                          <span className={`text-xs px-2 py-0.5 rounded ${getValueTypeColor(field.type)} bg-opacity-10`}>
                            {field.type}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={() => handleCopy(field.key, `field-${field.path}`)}
                            title="Copy field name"
                          >
                            {isFieldCopied ? (
                              <Check className="h-3.5 w-3.5 text-green-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      </div>

                      {/* Value Input with Copy */}
                      <div className="relative">
                        <Input
                          id={`field-${field.path}`}
                          value={valueStr}
                          readOnly
                          className="pr-10 font-mono text-sm"
                          style={{
                            overflowX: 'auto'
                          }}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
                          onClick={() => handleCopy(valueStr, `value-${field.path}`)}
                          title="Copy value"
                        >
                          {isValueCopied ? (
                            <Check className="h-3.5 w-3.5 text-green-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  )
                })
              )}
            </div>
          </ScrollArea>

          {/* Summary */}
          <div className="text-xs text-muted-foreground text-center">
            Showing {filteredFields.length} of {flattenedFields.length} fields
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
