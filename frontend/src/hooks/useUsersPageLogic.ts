import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'
import { useConfirmDialog } from './useConfirmDialog'

interface User {
  id: number
  email: string
  role: string
  name?: string
}

export function useUsersPageLogic(user: any) {
  const errorDialog = useConfirmDialog()
  const deleteConfirmDialog = useConfirmDialog()

  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [addUserDialogOpen, setAddUserDialogOpen] = useState(false)
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserRole, setNewUserRole] = useState('member')
  const [addingUser, setAddingUser] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [roleChangeError, setRoleChangeError] = useState<Record<number, string>>({})
  const [editUserDialogOpen, setEditUserDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [editUserName, setEditUserName] = useState('')
  const [editUserEmail, setEditUserEmail] = useState('')
  const [editUserRole, setEditUserRole] = useState('member')
  const [updatingUser, setUpdatingUser] = useState(false)
  const [editError, setEditError] = useState('')

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchUsers()
    }
  }, [user])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/users/`, {
        withCredentials: true,
      })
      setUsers(response.data.users || [])
    } catch (error: any) {
      console.error('Error fetching users:', error)
      if (error.response?.status === 403) {
        errorDialog.openDialog({
          title: 'Access Denied',
          description: 'You do not have permission to view users.',
          confirmText: 'OK',
          onConfirm: () => {},
          variant: 'default'
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleRoleChange = async (userId: number, newRole: string) => {
    try {
      setRoleChangeError({})
      await axios.put(`${API_URL}/users/${userId}/role/`, { role: newRole }, {
        withCredentials: true,
      })
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u))
    } catch (error: any) {
      console.error('Error updating user role:', error)
      setRoleChangeError({
        [userId]: error.response?.data?.error || 'Error updating user role. Please try again.'
      })
    }
  }

  const handleAddUser = async () => {
    setEmailError('')
    
    if (!newUserEmail.trim()) {
      setEmailError('Email address is required')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(newUserEmail.trim())) {
      setEmailError('Please enter a valid email address')
      return
    }

    try {
      setAddingUser(true)
      setEmailError('')
      const response = await axios.post(`${API_URL}/users/create/`, {
        email: newUserEmail.trim(),
        role: newUserRole,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setAddUserDialogOpen(false)
        setNewUserEmail('')
        setNewUserRole('member')
        fetchUsers()
      }
    } catch (error: any) {
      console.error('Error adding user:', error)
      if (error.response?.data?.email) {
        setEmailError(error.response.data.email[0] || 'This email is already registered')
      } else {
        setEmailError(error.response?.data?.error || 'Error creating user. Please try again.')
      }
    } finally {
      setAddingUser(false)
    }
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setEditUserName(user.name || user.email)
    setEditUserEmail(user.email)
    setEditUserRole(user.role)
    setEditError('')
    setEditUserDialogOpen(true)
  }

  const handleUpdateUser = async () => {
    if (!editingUser) return
    
    setEditError('')
    
    if (!editUserEmail.trim()) {
      setEditError('Email address is required')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(editUserEmail.trim())) {
      setEditError('Please enter a valid email address')
      return
    }

    try {
      setUpdatingUser(true)
      setEditError('')
      const response = await axios.put(`${API_URL}/users/${editingUser.id}/update/`, {
        email: editUserEmail.trim(),
        name: editUserName.trim(),
        role: editUserRole,
      }, {
        withCredentials: true,
      })
      
      if (response.data.success) {
        setEditUserDialogOpen(false)
        setEditingUser(null)
        setEditUserName('')
        setEditUserEmail('')
        setEditUserRole('member')
        fetchUsers()
      }
    } catch (error: any) {
      console.error('Error updating user:', error)
      if (error.response?.data?.email) {
        setEditError(error.response.data.email[0] || 'This email is already registered')
      } else {
        setEditError(error.response?.data?.error || 'Error updating user. Please try again.')
      }
    } finally {
      setUpdatingUser(false)
    }
  }

  const handleDeleteUser = (userId: number, userEmail: string) => {
    deleteConfirmDialog.openDialog({
      title: 'Delete User',
      description: `Are you sure you want to delete ${userEmail}? This action cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await axios.delete(`${API_URL}/users/${userId}/`, {
            withCredentials: true,
          })
          fetchUsers()
        } catch (error: any) {
          console.error('Error deleting user:', error)
          errorDialog.openDialog({
            title: 'Error',
            description: error.response?.data?.error || 'Error deleting user. Please try again.',
            confirmText: 'OK',
            onConfirm: () => {},
            variant: 'default'
          })
        }
      }
    })
  }

  return {
    users,
    loading,
    addUserDialogOpen,
    setAddUserDialogOpen,
    newUserEmail,
    setNewUserEmail,
    newUserRole,
    setNewUserRole,
    addingUser,
    emailError,
    roleChangeError,
    editUserDialogOpen,
    setEditUserDialogOpen,
    editingUser,
    editUserName,
    setEditUserName,
    editUserEmail,
    setEditUserEmail,
    editUserRole,
    setEditUserRole,
    updatingUser,
    editError,
    handleRoleChange,
    handleAddUser,
    handleEditUser,
    handleUpdateUser,
    handleDeleteUser,
    errorDialog,
    deleteConfirmDialog
  }
}


