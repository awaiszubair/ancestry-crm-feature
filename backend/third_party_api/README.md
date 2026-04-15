# Third-Party API Documentation

This API provides access to Ancestry Bureau's heir discovery and case management functionality for third-party integrations.

## Authentication

All API endpoints require authentication using an API key. Include your API key in the `Authorization` header:

```
Authorization: Bearer YOUR_API_KEY_HERE
```

Or:

```
Authorization: Token YOUR_API_KEY_HERE
```

## Getting an API Key

API keys can be generated in two ways:

### 1. Using Django Admin

1. Log in to the Django admin panel
2. Navigate to "Third Party Api" > "API Keys"
3. Click "Add API Key"
4. Fill in:
   - **Name**: A descriptive name for this key
   - **Client Name**: Name of your organization/client
   - **Is Active**: Check to activate the key
   - **Expires At**: (Optional) Set an expiration date
5. Save - the key will be auto-generated and displayed

### 2. Using Management Command

```bash
python manage.py generate_api_key \
    --name "Production Key" \
    --client "Client Company Name" \
    --user-id 1 \
    --expires-days 365
```

The command will output the generated API key. **Save it securely** - it cannot be retrieved later.

## API Endpoints

### Base URL

All endpoints are prefixed with `/api/v1/external/`

### 1. Search for Heirs

**POST** `/api/v1/external/search`

Search for discovered heir records by name and optional parent names.

**Request Body:**
```json
{
  "name": "John Doe",
  "parents": ["Jane Doe", "Bob Doe"]  // Optional
}
```

**Response:**
```json
{
  "count": 2,
  "results": [
    {
      "id": 1,
      "property_id": 123,
      "property_address": "123 Main St",
      "name": "John Doe",
      "relationship": "child",
      "relationship_label": "Child 1",
      "age": 35,
      "states": "IN, MI",
      "address": "456 Oak Ave",
      "phone": "+1234567890",
      "percentage": 0.3333,
      "is_deceased": false,
      "contact_status": "not_contacted"
    }
  ]
}
```

### 2. Get Case Records

**GET** `/api/v1/external/cases/{id}/records`

Returns CRM match records (from Enformion or obituaries) associated with a specific case/property ID.

**Response:**
```json
{
  "case_id": 123,
  "count": 2,
  "results": [
    {
      "id": 1,
      "source": "enformion",
      "record_data": {
        // Full record data from Enformion
      },
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z"
    },
    {
      "id": null,
      "source": "obituary",
      "record_data": {
        "obituary_link": "https://...",
        "obituary_summary": "...",
        "complete_obituary_1": "..."
      },
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### 3. Save Family Tree

**POST** `/api/v1/external/cases/{id}/tree`

Save the current state of the family tree, including positions, labels (sibling, child, parent, etc.), and connections.

**Request Body:**
```json
{
  "tree_data": {
    "nodes": [
      {
        "id": "node1",
        "name": "John Doe",
        "position": {"x": 100, "y": 200},
        "label": "parent"
      }
    ],
    "connections": [
      {
        "from": "node1",
        "to": "node2",
        "type": "parent-child"
      }
    ]
  }
}
```

**Response:**
```json
{
  "id": 1,
  "case_id": 123,
  "tree_data": {
    // Your tree data
  },
  "is_submitted": false,
  "submitted_at": null,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z"
}
```

### 4. Submit Family Tree

**POST** `/api/v1/external/cases/{id}/submit`

Submit the completed family tree for internal audit. This marks the tree as submitted and prevents further edits.

**Response:**
```json
{
  "message": "Family tree submitted successfully",
  "tree": {
    "id": 1,
    "case_id": 123,
    "tree_data": {
      // Your tree data
    },
    "is_submitted": true,
    "submitted_at": "2024-01-01T00:00:00Z",
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
```

## Interactive API Documentation

Swagger UI documentation is available at:

- **Swagger UI**: `/api/docs/`
- **ReDoc**: `/api/redoc/`
- **OpenAPI Schema**: `/api/schema/`

You can test the API directly from the Swagger UI interface.

## Error Responses

All endpoints may return the following error responses:

### 401 Unauthorized
```json
{
  "detail": "Invalid API key"
}
```

### 404 Not Found
```json
{
  "error": "Case not found"
}
```

### 400 Bad Request
```json
{
  "error": "tree_data is required"
}
```

## Rate Limiting

Currently, there are no rate limits enforced. However, please use the API responsibly. Rate limiting may be added in the future.

## Support

For API support or to request additional endpoints, please contact the Ancestry Bureau development team.

