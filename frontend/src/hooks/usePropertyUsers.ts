import { useState, useEffect } from 'react'
import axios from 'axios'
import { API_URL } from '../config'

interface User {
  id: number
  name?: string
  email: string
}

export function usePropertyUsers() {
  const [usersList, setUsersList] = useState<User[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true)
      const response = await axios.get(`${API_URL}/users/for-assignment/`, {
        withCredentials: true,
      })
      setUsersList(response.data.users || [])
    } catch (error) {
      console.error('Error fetching users:', error)
    } finally {
      setLoadingUsers(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  return {
    usersList,
    loadingUsers,
    refetchUsers: fetchUsers,
  }
}

