import React from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import {
  TableCell,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Edit, Archive, ArchiveRestore, Trash2, MoreVertical, ExternalLink, Eye } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

interface Property {
  id: number
  property_address?: string
  property_address_city?: string
  property_address_state?: string
  property_owner_name_attom?: string
  case_cause_number?: string
  status?: string
  assigned_to?: number | number[]
  assigned_to_name?: string
  assigned_to_email?: string
  assigned_to_users?: Array<{ id: number; name: string; email: string }>
  value_attom?: number
  judgment_attom?: number
  estimated_equity_attom?: number
  auction_date_attom?: string
  obituary_link?: string
  archived?: boolean
  [key: string]: any
}

interface Column {
  key: string
  label: string
  format?: (value: any, property?: Property) => React.ReactNode
  needsProperty?: boolean
}

interface PropertyRowProps {
  property: Property
  columns: Column[]
  isSelected: boolean
  isHighlighted?: boolean
  formatCurrency: (value: number | null | undefined) => string
  formatDate: (dateString: string | null | undefined) => string
  formatText: (value: any) => string
  formatOwnerName: (value: string | null | undefined) => string
  getStatusColor: (status: string | null | undefined) => string
  getStatusLabel: (status: string | null | undefined) => string
  onSelect: (id: number, checked: boolean) => void
  onRowClick: (property: Property) => void
  onEdit: (property: Property) => void
  onArchive: (id: number, archived: boolean) => void
  onDelete: (id: number, event?: React.MouseEvent) => void
  onPreview?: (property: Property) => void
}

export function PropertyRow({
  property,
  columns,
  isSelected,
  isHighlighted,
  formatCurrency,
  formatDate,
  formatText,
  formatOwnerName,
  getStatusColor,
  getStatusLabel,
  onSelect,
  onRowClick,
  onEdit,
  onArchive,
  onDelete,
  onPreview
}: PropertyRowProps) {
  const formatAddress = (prop: Property) => {
    if (!prop.property_address) return '-'
    
    const addressParts = [prop.property_address]
    if (prop.property_address_city) {
      addressParts.push(prop.property_address_city)
    }
    if (prop.property_address_state) {
      addressParts.push(prop.property_address_state)
    }
    
    const fullAddress = addressParts.join(', ')
    const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`
    
    return (
      <a
        href={googleMapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary hover:underline flex items-center gap-1"
        onClick={(e) => e.stopPropagation()}
      >
        {formatText(prop.property_address)}
        <ExternalLink className="h-3 w-3" />
      </a>
    )
  }

  const formatStatus = (status: string | null | undefined) => {
    if (!status) return '-'
    return (
      <Badge className={cn(getStatusColor(status), 'whitespace-nowrap')}>
        {getStatusLabel(status)}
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

  const formatAssignedTo = (prop: Property) => {
    const assignedUsers = prop.assigned_to_users || []
    if (assignedUsers.length === 0) return '-'
    
    return (
      <div className="flex items-center gap-1 -space-x-2">
        {assignedUsers.slice(0, 3).map((user) => (
          <Avatar key={user.id} className="h-7 w-7 border-2 border-background">
            <AvatarFallback className="text-xs bg-primary text-primary-foreground">
              {getInitials(user.name, user.email)}
            </AvatarFallback>
          </Avatar>
        ))}
        {assignedUsers.length > 3 && (
          <div className="h-7 w-7 rounded-full border-2 border-background bg-muted flex items-center justify-center text-xs font-medium">
            +{assignedUsers.length - 3}
          </div>
        )}
      </div>
    )
  }

  const formatObituary = (link: string | null | undefined) => {
    if (!link) return '-'
    return (
      <Button
        variant="ghost"
        size="sm"
        className="h-8"
        onClick={(e) => {
          e.stopPropagation()
          window.open(link, '_blank')
        }}
      >
        <ExternalLink className="h-3 w-3 mr-1" />
        Link
      </Button>
    )
  }

  const formatEquity = (value: number | null | undefined) => {
    return (
      <span className="font-semibold text-primary">
        {formatCurrency(value)}
      </span>
    )
  }

  return (
    <TableRow
      className={`${property.archived ? 'bg-muted/70 opacity-75' : ''} ${isSelected ? 'bg-primary/5' : ''} ${isHighlighted ? 'bg-muted/50 opacity-60' : ''} cursor-pointer hover:bg-muted/50 transition-colors`}
      onClick={() => onRowClick(property)}
    >
      <TableCell onClick={(e) => e.stopPropagation()}>
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelect(property.id, checked as boolean)}
          aria-label={`Select ${property.property_owner_name_attom || 'property'}`}
          className="cursor-pointer"
        />
      </TableCell>
      {columns.map(col => {
        let cellContent: React.ReactNode = property[col.key] || '-'
        if (col.format) {
          if (col.needsProperty) {
            cellContent = col.format(property[col.key], property)
          } else {
            cellContent = col.format(property[col.key])
          }
        }
        const cellClassName =
          col.key === 'status'
            ? 'whitespace-nowrap min-w-[7.5rem]'
            : col.key === 'property_owner_name_attom'
              ? 'max-w-[200px] truncate'
              : undefined
        return (
          <TableCell
            key={col.key}
            className={cellClassName}
            title={col.key === 'property_owner_name_attom' ? String(cellContent) : undefined}
          >
            {cellContent}
          </TableCell>
        )
      })}
      <TableCell onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-1">
          {onPreview && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation()
                onPreview(property)
              }}
              title="Preview"
            >
              <Eye className="h-4 w-4" />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="z-50">
              <DropdownMenuLabel>Quick Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onEdit(property)} className="cursor-pointer">
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onArchive(property.id, !property.archived)} className="cursor-pointer">
                {property.archived ? (
                  <>
                    <ArchiveRestore className="mr-2 h-4 w-4" />
                    Unarchive
                  </>
                ) : (
                  <>
                    <Archive className="mr-2 h-4 w-4" />
                    Archive
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={(e) => onDelete(property.id, e)}
                className="text-destructive cursor-pointer focus:text-destructive focus:bg-destructive/10"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}

