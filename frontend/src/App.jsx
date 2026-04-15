import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import axios from 'axios'
import LoginPage from './pages/LoginPage'
import PropertiesList from './pages/PropertiesList.tsx'
import PropertyDetail from './pages/PropertyDetail.tsx'
import SettingsPage from './pages/SettingsPage.tsx'
import UsersPage from './pages/UsersPage.tsx'
import ActivityLogPage from './pages/ActivityLogPage.tsx'
import CommunicationsPage from './pages/CommunicationsPage.tsx'
import ReportsPage from './pages/ReportsPage.tsx'
import NotificationsPage from './pages/NotificationsPage.tsx'
import NotificationSettingsPage from './pages/NotificationSettingsPage.tsx'
import Sidebar from './components/Sidebar.tsx'
import { MobileSidebar } from './components/MobileSidebar'
import { SidebarProvider, useSidebar } from './contexts/SidebarContext'
import { cn } from './lib/utils'
import { Menu } from 'lucide-react'
import { Button } from './components/ui/button'
import { API_URL } from './config'
import { initializeAudioContextOnInteraction } from './utils/soundUtils'
import { useIdleTimeout } from './hooks/useIdleTimeout'
import { useSessionHeartbeat } from './hooks/useSessionHeartbeat'

// Configure axios to send credentials
axios.defaults.withCredentials = true

// Helper function to get CSRF token from cookies
function getCookie(name) {
  let cookieValue = null
  if (document.cookie && document.cookie !== '') {
    const cookies = document.cookie.split(';')
    for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i].trim()
      if (cookie.substring(0, name.length + 1) === (name + '=')) {
        cookieValue = decodeURIComponent(cookie.substring(name.length + 1))
        break
      }
    }
  }
  return cookieValue
}

// Add CSRF token to all requests
axios.interceptors.request.use(
  (config) => {
    // Only add CSRF token for state-changing methods
    if (['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase())) {
      const csrftoken = getCookie('csrftoken')
      if (csrftoken) {
        config.headers['X-CSRFToken'] = csrftoken
      }
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

function App() {
  const [user, setUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)

  useEffect(() => {
    // Check authentication - CSRF token will be set automatically by Django
    checkAuthentication()

    // Redirect to login on 401/403 API responses
    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          // Only sign out on 401 (Unauthorized/session expired)
          // 403 (Forbidden) means authenticated but not permitted — don't sign out
          const url = error.config?.url || ''
          if (!url.includes('/auth/check') && !url.includes('/auth/google')) {
            setUser(null)
          }
        }
        return Promise.reject(error)
      }
    )

    // Initialize audio context on first user interaction (click or keydown)
    // This is required for browser autoplay policies
    const initAudio = () => {
      initializeAudioContextOnInteraction()
    }

    document.addEventListener('click', initAudio, { once: true })
    document.addEventListener('keydown', initAudio, { once: true })

    return () => {
      axios.interceptors.response.eject(interceptorId)
    }
  }, [])

  const checkAuthentication = async () => {
    try {
      const response = await axios.get(`${API_URL}/auth/check/`, {
        withCredentials: true
      })
      if (response.data.authenticated) {
        setUser(response.data.user)
      } else {
        setUser(null)
      }
    } catch (error) {
      console.error('Auth check error:', error)
      setUser(null)
    } finally {
      setCheckingAuth(false)
    }
  }

  const isAdmin = () => {
    return user && user.role === 'admin'
  }

  const handleLogin = (userData) => {
    setUser(userData)
  }

  const handleLogout = async (wasIdle = false) => {
    // Clear user state immediately (optimistic update)
    setUser(null)

    try {
      // Only send reason: 'idle' when explicitly true (30 min idle timeout). Manual logout must send no body.
      await axios.post(
        `${API_URL}/auth/logout/`,
        wasIdle === true ? { reason: 'idle' } : {},
        { withCredentials: true }
      )
    } catch (error) {
      console.error('Logout error:', error)
    }

    try {
      await checkAuthentication()
    } catch (err) {
      console.error('Auth check error after logout:', err)
    }
  }

  // Auto logout after 30 minutes of no activity (mouse, keyboard, touch, scroll)
  useIdleTimeout(30 * 60 * 1000, () => handleLogout(true), !!user)

  // Ping backend every 5 min while user is active to keep Django session alive
  useSessionHeartbeat(!!user)

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Loading...</div>
      </div>
    )
  }

  return (
    <SidebarProvider>
      <BrowserRouter>
        <Routes>
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/properties" replace />
            ) : (
              <LoginPage onLogin={handleLogin} />
            )
          }
        />
        <Route
          path="/properties"
          element={
            user ? (
              <>
                <Sidebar user={user} onLogout={handleLogout} />
                <MobileSidebar user={user} onLogout={handleLogout} />
                <ContentWrapper>
                  <PropertiesList user={user} />
                </ContentWrapper>
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/properties/:id"
          element={
            user ? (
              <>
                <Sidebar user={user} onLogout={handleLogout} />
                <MobileSidebar user={user} onLogout={handleLogout} />
                <ContentWrapper>
                  <PropertyDetail user={user} />
                </ContentWrapper>
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/communications"
          element={
            user ? (
              <>
                <Sidebar user={user} onLogout={handleLogout} />
                <MobileSidebar user={user} onLogout={handleLogout} />
                <ContentWrapper>
                  <CommunicationsPage user={user} />
                </ContentWrapper>
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/settings"
          element={
            user ? (
              <>
                <Sidebar user={user} onLogout={handleLogout} />
                <MobileSidebar user={user} onLogout={handleLogout} />
                <ContentWrapper>
                  <SettingsPage user={user} />
                </ContentWrapper>
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/users"
          element={
            user ? (
              <>
                <Sidebar user={user} onLogout={handleLogout} />
                <MobileSidebar user={user} onLogout={handleLogout} />
                <ContentWrapper>
                  <UsersPage user={user} />
                </ContentWrapper>
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/activity-log"
          element={
            user ? (
              isAdmin() ? (
                <>
                  <Sidebar user={user} onLogout={handleLogout} />
                  <MobileSidebar user={user} onLogout={handleLogout} />
                  <ContentWrapper>
                    <ActivityLogPage user={user} />
                  </ContentWrapper>
                </>
              ) : (
                <Navigate to="/properties" replace />
              )
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/reports"
          element={
            user ? (
              <>
                <Sidebar user={user} onLogout={handleLogout} />
                <MobileSidebar user={user} onLogout={handleLogout} />
                <ContentWrapper>
                  <ReportsPage user={user} />
                </ContentWrapper>
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/notifications"
          element={
            user ? (
              <>
                <Sidebar user={user} onLogout={handleLogout} />
                <MobileSidebar user={user} onLogout={handleLogout} />
                <ContentWrapper>
                  <NotificationsPage user={user} />
                </ContentWrapper>
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/notification-settings"
          element={
            user ? (
              <>
                <Sidebar user={user} onLogout={handleLogout} />
                <MobileSidebar user={user} onLogout={handleLogout} />
                <ContentWrapper>
                  <NotificationSettingsPage user={user} />
                </ContentWrapper>
              </>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/"
          element={
            user ? (
              <Navigate to="/properties" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        </Routes>
      </BrowserRouter>
    </SidebarProvider>
  )
}

function ContentWrapper({ children }) {
  const { collapsed, isMobile, setMobileOpen } = useSidebar()
  return (
    <>
      {isMobile && (
        <div className="fixed top-4 left-4 z-40 md:hidden">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setMobileOpen(true)}
            className="h-10 w-10"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      )}
      <div className={cn(
        "flex-1 transition-all duration-300",
        isMobile ? "ml-0" : collapsed ? "ml-20" : "ml-60",
        isMobile && "pt-16"
      )}>
        {children}
      </div>
    </>
  )
}

export default App
