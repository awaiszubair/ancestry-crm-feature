import { useState } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

interface UsePropertiesUploadParams {
  onSuccess?: () => void
  errorDialog: {
    openDialog: (config: {
      title: string
      description: string
      confirmText: string
      onConfirm: () => void
      variant: string
    }) => void
  }
}

export function usePropertiesUpload(params: UsePropertiesUploadParams) {
  const { onSuccess, errorDialog } = params

  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [uploadType, setUploadType] = useState<'deceased' | 'preforeclosure'>('deceased')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState<any>(null)
  const [recentlyUploadedIds, setRecentlyUploadedIds] = useState<Set<number>>(new Set())
  const [attomResponseModalOpen, setAttomResponseModalOpen] = useState(false)
  const [attomResponse, setAttomResponse] = useState<any>(null)
  const [attomParams, setAttomParams] = useState({
    state: '',
    county: '',
    city: '',
    zip_code: '',
    limit: 100
  })

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadFile(file)
      setUploadResult(null)
    }
  }

  const handleFileDrop = (file: File) => {
    setUploadFile(file)
    setUploadResult(null)
  }

  const handleDownloadSample = async () => {
    try {
      const response = await axios.get(`${API_URL}/download-sample-csv/`, {
        withCredentials: true,
        responseType: 'blob',
      })
      
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'sample_owners.csv')
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error downloading sample:', error)
      errorDialog.openDialog({
        title: 'Error',
        description: 'Error downloading sample CSV. Please try again.',
        confirmText: 'OK',
        onConfirm: () => {},
        variant: 'default'
      })
    }
  }

  const handleFetchAttom = async () => {
    try {
      setUploading(true)
      setUploadResult(null)

      const response = await axios.post(`${API_URL}/fetch-attom-preforeclosure/`, attomParams, {
        withCredentials: true,
      })

      setAttomResponse(response.data)
      setAttomResponseModalOpen(true)
      setUploadResult(response.data)
      
      // Don't auto-close, let user view the modal
    } catch (error: any) {
      console.error('Fetch error:', error)
      const errorResponse = {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to fetch from ATTOM API',
        raw_response: error.response?.data?.raw_response || null
      }
      setAttomResponse(errorResponse)
      setAttomResponseModalOpen(true)
      setUploadResult(errorResponse)
    } finally {
      setUploading(false)
    }
  }

  const handleUpload = async () => {
    if (!uploadFile) {
      setUploadResult({
        success: false,
        error: 'Please select a file to upload'
      })
      return
    }

    try {
      setUploading(true)
      setUploadResult(null)

      const formDataObj = new FormData()
      formDataObj.append('file', uploadFile)

      const response = await axios.post(`${API_URL}/upload-csv/`, formDataObj, {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      setUploadResult(response.data)
      setUploadFile(null)

      // Track recently uploaded/updated property IDs for highlighting
      if (response.data.affected_ids?.length) {
        setRecentlyUploadedIds(new Set(response.data.affected_ids))
      }

      const fileInput = document.getElementById('csv-file-input')
      if (fileInput) {
        (fileInput as HTMLInputElement).value = ''
      }

      onSuccess?.()

      // Only auto-close if fully successful (no skipped rows)
      const hasSuccess = (response.data.imported || 0) > 0 || (response.data.updated || 0) > 0
      const hasErrors = (response.data.skipped || 0) > 0
      if (hasSuccess && !hasErrors) {
        setTimeout(() => {
          setUploadDialogOpen(false)
          setUploadResult(null)
        }, 3000)
      }
    } catch (error: any) {
      console.error('Upload error:', error)
      setUploadResult({
        success: false,
        error: error.response?.data?.error || error.message || 'Upload failed'
      })
    } finally {
      setUploading(false)
    }
  }

  return {
    uploadDialogOpen,
    setUploadDialogOpen,
    uploadType,
    setUploadType,
    uploadFile,
    uploadResult,
    attomParams,
    setAttomParams,
    uploading,
    attomResponseModalOpen,
    setAttomResponseModalOpen,
    attomResponse,
    handleFileSelect,
    handleFileDrop,
    handleDownloadSample,
    handleFetchAttom,
    handleUpload,
    recentlyUploadedIds,
    clearRecentlyUploaded: () => setRecentlyUploadedIds(new Set()),
  }
}

