export interface ChangeLog {
  id: number
  field_name: string
  field_display_name?: string
  old_value?: string
  new_value?: string
  changed_by_name?: string
  change_source: string
  notes?: string
  created_at: string
}

export interface NoteAttachment {
  id: number
  file_url: string
  file_name: string
  file_size: number
  file_type: string
}

export interface Note {
  id: number
  content: string
  image_url?: string
  attachments: NoteAttachment[]
  created_by_name?: string
  created_by_email?: string
  created_at: string
  updated_at: string
  can_edit: boolean
  can_delete: boolean
}

export interface HeirPhoneNumber {
  id?: number
  phone: string
  is_bad: boolean
  notes?: string
  created_at?: string
  updated_at?: string
}

export interface HeirEmail {
  id?: number
  email: string
  is_bad: boolean
  notes?: string
  created_at?: string
  updated_at?: string
}

export interface Heir {
  id: number
  name: string
  relationship?: string
  relationship_label?: string
  age?: number
  states?: string
  address?: string
  phone?: string
  phone_numbers?: HeirPhoneNumber[]
  emails?: HeirEmail[]
  notes?: string
  percentage?: number
  is_deceased: boolean
  contact_status?: string
  contact_status_display?: string
  next_responsible_person_name?: string
}

export interface ApiResult {
  success: boolean
  message?: string
  error?: string
  fields_updated?: string[]
  note?: string
}

