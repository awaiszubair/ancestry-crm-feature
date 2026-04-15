import React from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Property {
  id: number
  property_address?: string
  property_owner_name_attom?: string
  city?: string
  state?: string
  zip_code?: string
  status?: string
  assigned_to_name?: string
  created_at?: string
  [key: string]: any
}

interface KpiDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  kpiTitle: string
  properties: Property[]
  loading: boolean
  formatDate: (dateString: string | null | undefined) => string
  onPropertyClick: (propertyId: number) => void
}

export function KpiDetailDialog({
  open,
  onOpenChange,
  kpiTitle,
  properties,
  loading,
  formatDate,
  onPropertyClick
}: KpiDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{kpiTitle}</DialogTitle>
          <DialogDescription>
            Properties associated with this KPI
          </DialogDescription>
        </DialogHeader>
        
        {loading ? (
          <div className="py-8 text-center text-muted-foreground">Loading properties...</div>
        ) : properties.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">No properties found</div>
        ) : (
          <div className="space-y-2 max-h-[calc(90vh-120px)] overflow-y-auto">
            {properties.map((property) => (
              <div
                key={property.id}
                className="p-4 border rounded-lg hover:bg-accent cursor-pointer transition-colors"
                onClick={() => onPropertyClick(property.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold text-sm mb-1">{property.property_address || 'No Address'}</h4>
                    <div className="text-xs text-muted-foreground space-y-1">
                      {property.property_owner_name_attom && (
                        <p>Owner: {property.property_owner_name_attom}</p>
                      )}
                      {property.city && property.state && (
                        <p>{property.city}, {property.state} {property.zip_code || ''}</p>
                      )}
                      {property.status && (
                        <p className="capitalize">Status: {property.status.replace('_', ' ')}</p>
                      )}
                      {property.assigned_to_name && (
                        <p>Assigned to: {property.assigned_to_name}</p>
                      )}
                      {property.created_at && (
                        <p>Created: {formatDate(property.created_at)}</p>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="ml-4">
                    View →
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}


