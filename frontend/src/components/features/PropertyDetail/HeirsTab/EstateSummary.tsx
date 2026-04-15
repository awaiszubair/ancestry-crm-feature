interface Property {
  property_address?: string
  property_owner_name_attom?: string
  property_owner_name_re_api?: string
  case_cause_number?: string
  obituary_link?: string
}

interface EstateSummaryProps {
  property: Property | null
}

export function EstateSummary({ property }: EstateSummaryProps) {
  return (
    <div className="bg-muted/50 rounded-lg p-4 mb-6">
      <h3 className="font-semibold mb-2">Estate Information</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-muted-foreground">Property Address:</span>{' '}
          <span className="font-medium">{property?.property_address || 'N/A'}</span>
        </div>
        <div>
          <span className="text-muted-foreground">Estate Of:</span>{' '}
          <span className="font-medium">
            {property?.property_owner_name_attom || property?.property_owner_name_re_api || 'N/A'}
          </span>
        </div>
        <div>
          <span className="text-muted-foreground">Case Number:</span>{' '}
          <span className="font-medium">{property?.case_cause_number || 'N/A'}</span>
        </div>
        {property?.obituary_link && (
          <div>
            <span className="text-muted-foreground">Obituary:</span>{' '}
            <a href={property.obituary_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              View Link
            </a>
          </div>
        )}
      </div>
    </div>
  )
}


