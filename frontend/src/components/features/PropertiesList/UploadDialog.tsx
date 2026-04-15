import React, { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Upload, Download, FileSpreadsheet, Loader2 } from 'lucide-react'
import { AttomResponseModal } from './AttomResponseModal'

interface UploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  uploadType: 'deceased' | 'preforeclosure'
  onUploadTypeChange: (type: 'deceased' | 'preforeclosure') => void
  uploadFile: File | null
  uploading: boolean
  uploadResult: { success: boolean; imported?: number; updated?: number; skipped?: number; total_rows?: number; total_fetched?: number; error?: string; error_message?: string; errors?: string[] } | null
  attomParams: {
    state: string
    county: string
    city: string
    zip_code: string
    limit: number
  }
  onAttomParamsChange: (params: Partial<UploadDialogProps['attomParams']>) => void
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  onFileDrop: (file: File) => void
  onDownloadSample: () => void
  onFetchAttom: () => void
  onUpload: () => void
  onClose: () => void
  attomResponseModalOpen: boolean
  setAttomResponseModalOpen: (open: boolean) => void
  attomResponse: any
}

export function UploadDialog({
  open,
  onOpenChange,
  uploadType,
  onUploadTypeChange,
  uploadFile,
  uploading,
  uploadResult,
  attomParams,
  onAttomParamsChange,
  onFileSelect,
  onFileDrop,
  onDownloadSample,
  onFetchAttom,
  onUpload,
  onClose,
  attomResponseModalOpen,
  setAttomResponseModalOpen,
  attomResponse
}: UploadDialogProps) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file && (file.name.endsWith('.csv') || file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      onFileDrop(file)
    }
  }, [onFileDrop])

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Properties</DialogTitle>
          <DialogDescription>
            Upload deceased owners via CSV. Properties will be merged with existing records by matching cause number (or address if no cause number).
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Upload Deceased Owners CSV</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Upload a CSV file with deceased owners. Properties will be merged with existing records by matching cause number (or address if no cause number). New properties will be created if no match is found.
                </p>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onDownloadSample}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download Sample CSV
                </Button>
                <span className="text-xs text-muted-foreground">
                  Download a template to see the required format
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="csv-file-input" className="cursor-pointer">Select CSV or Excel File</Label>
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById('csv-file-input')?.click()}
                  className={`relative flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed p-6 cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-primary bg-primary/5'
                      : uploadFile
                        ? 'border-green-400 bg-green-50 dark:bg-green-950/30'
                        : 'border-muted-foreground/25 hover:border-muted-foreground/50'
                  }`}
                >
                  <input
                    id="csv-file-input"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={onFileSelect}
                    className="sr-only"
                  />
                  {uploadFile ? (
                    <div className="flex items-center gap-2 text-sm">
                      <FileSpreadsheet className="h-5 w-5 text-green-600" />
                      <span className="font-medium">{uploadFile.name}</span>
                    </div>
                  ) : (
                    <>
                      <Upload className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-sm text-muted-foreground">
                        Drag & drop a file here, or click to browse
                      </p>
                    </>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Supported formats: CSV, Excel (.xlsx, .xls). Required: Owner Name, Address, City, State. Optional: Lead Type, Status, Assigned To, Zip, County, Est. Value, Judgment, Est. Equity, Auction Date, Obituary Link, Cause Number, Notes.
                </p>
              </div>
            </div>

          {uploadResult && (() => {
            const hasSuccess = (uploadResult.imported || 0) > 0 || (uploadResult.updated || 0) > 0
            const hasErrors = (uploadResult.skipped || 0) > 0 || uploadResult.error
            const isPartial = hasSuccess && hasErrors
            const isTotalFailure = !hasSuccess && hasErrors

            const bgClass = isTotalFailure
              ? 'bg-destructive/10 border-destructive/20'
              : isPartial
                ? 'bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800'
                : 'bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800'

            return (
              <div className={`p-4 rounded-md border ${bgClass}`}>
                {isTotalFailure ? (
                  <div className="space-y-2">
                    <div className="font-semibold text-destructive">
                      Upload Failed — {uploadResult.skipped || 0} of {uploadResult.total_rows || 0} rows had errors
                    </div>
                    {uploadResult.error && (
                      <div className="text-sm text-destructive">{uploadResult.error}</div>
                    )}
                    {uploadResult.errors && uploadResult.errors.length > 0 && (
                      <div className="text-sm text-destructive/80 space-y-0.5 mt-2 max-h-32 overflow-y-auto">
                        {uploadResult.errors.map((err, i) => (
                          <div key={i}>{err}</div>
                        ))}
                        {uploadResult.error_message && (
                          <div className="italic mt-1">{uploadResult.error_message}</div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className={`font-semibold ${isPartial ? 'text-amber-700 dark:text-amber-300' : 'text-green-700 dark:text-green-300'}`}>
                      {isPartial ? 'Upload Partially Successful' : 'Upload Successful!'}
                    </div>
                    <div className={`text-sm space-y-1 ${isPartial ? 'text-amber-600 dark:text-amber-400' : 'text-green-600 dark:text-green-400'}`}>
                      <div>Imported: {uploadResult.imported || 0} new properties</div>
                      <div>Updated: {uploadResult.updated || 0} existing properties</div>
                      {uploadResult.skipped && uploadResult.skipped > 0 && (
                        <div className="text-destructive">Skipped: {uploadResult.skipped} {uploadResult.total_fetched ? 'properties' : 'rows'} with errors</div>
                      )}
                    </div>
                    {isPartial && uploadResult.errors && uploadResult.errors.length > 0 && (
                      <div className="text-sm text-destructive/80 space-y-0.5 mt-2 max-h-32 overflow-y-auto">
                        {uploadResult.errors.map((err, i) => (
                          <div key={i}>{err}</div>
                        ))}
                        {uploadResult.error_message && (
                          <div className="italic mt-1">{uploadResult.error_message}</div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })()}
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button 
            onClick={onUpload} 
            disabled={!uploadFile || uploading}
          >
            {uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Upload
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <AttomResponseModal
      open={attomResponseModalOpen}
      onOpenChange={setAttomResponseModalOpen}
      response={attomResponse}
    />
    </>
  )
}


