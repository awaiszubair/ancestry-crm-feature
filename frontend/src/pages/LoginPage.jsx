import { useState, useEffect } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { API_URL } from '../config'

// Configure axios to send credentials
axios.defaults.withCredentials = true

// Load Google Sign-In script
const loadGoogleScript = () => {
  return new Promise((resolve, reject) => {
    if (window.google) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google Sign-In'))
    document.head.appendChild(script)
  })
}

// Premium Light Background with subtle topographic pattern
const PremiumLightBackground = () => {
  return (
    <div className="fixed inset-0 overflow-hidden bg-gradient-to-br from-white via-slate-50 to-white">
      {/* Subtle mesh gradient with faint forest green and pale blue pulses */}
      <div 
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse at 0% 0%, rgba(34, 87, 62, 0.03) 0%, transparent 50%),
            radial-gradient(ellipse at 100% 100%, rgba(147, 197, 253, 0.04) 0%, transparent 50%),
            radial-gradient(ellipse at 100% 0%, rgba(34, 87, 62, 0.02) 0%, transparent 40%),
            radial-gradient(ellipse at 0% 100%, rgba(147, 197, 253, 0.03) 0%, transparent 40%)
          `
        }}
      />

      {/* Refined topographic pattern overlay */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M50 10 C30 10, 10 30, 10 50 C10 70, 30 90, 50 90 C70 90, 90 70, 90 50 C90 30, 70 10, 50 10' fill='none' stroke='%23334155' stroke-width='0.3'/%3E%3Cpath d='M50 20 C35 20, 20 35, 20 50 C20 65, 35 80, 50 80 C65 80, 80 65, 80 50 C80 35, 65 20, 50 20' fill='none' stroke='%23334155' stroke-width='0.3'/%3E%3Cpath d='M50 30 C40 30, 30 40, 30 50 C30 60, 40 70, 50 70 C60 70, 70 60, 70 50 C70 40, 60 30, 50 30' fill='none' stroke='%23334155' stroke-width='0.3'/%3E%3Cpath d='M50 40 C45 40, 40 45, 40 50 C40 55, 45 60, 50 60 C55 60, 60 55, 60 50 C60 45, 55 40, 50 40' fill='none' stroke='%23334155' stroke-width='0.3'/%3E%3C/svg%3E")`,
          backgroundSize: '180px 180px',
        }}
      />

      {/* Additional geometric accent lines */}
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 30 L60 30 M30 0 L30 60' fill='none' stroke='%2322573e' stroke-width='0.5'/%3E%3C/svg%3E")`,
          backgroundSize: '60px 60px',
        }}
      />

      {/* Subtle radial highlight in center */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at 50% 40%, rgba(255, 255, 255, 0.8) 0%, transparent 60%)',
        }}
      />
    </div>
  )
}

// Google Icon SVG Component with brand colors
const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 mr-3">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
)

// Shield Icon for trust indicator
const ShieldIcon = () => (
  <svg className="w-3.5 h-3.5 mr-1.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
)

function LoginPage({ onLogin }) {
  useEffect(() => {
    document.title = 'Login | Ancestry Bureau'
  }, [])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [isButtonHovered, setIsButtonHovered] = useState(false)
  const [googleLoaded, setGoogleLoaded] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    loadGoogleScript().then(() => {
      if (window.google && window.google.accounts) {
        try {
          window.google.accounts.id.initialize({
            client_id: '272796689362-01cg2ek5rjpuv5hh126fr68pjcchuhch.apps.googleusercontent.com',
            callback: handleCredentialResponse,
            ux_mode: 'popup',
            auto_select: false,
            cancel_on_tap_outside: true,
          })
          
          // Render the visible Google button
          const container = document.getElementById('hidden-google-btn')
          if (container) {
            window.google.accounts.id.renderButton(container, {
              theme: 'outline',
              size: 'large',
              width: 350,
              type: 'standard',
              text: 'signin_with',
              shape: 'rectangular',
            })
          }
          
          setGoogleLoaded(true)
        } catch (err) {
          console.error('Error initializing Google Sign-In:', err)
          setError('Failed to initialize Google Sign-In. Please check your configuration.')
        }
      }
    }).catch((err) => {
      console.error('Error loading Google Sign-In script:', err)
      setError('Failed to load Google Sign-In. Please refresh the page.')
    })
  }, [])

  const handleCredentialResponse = async (response) => {
    setLoading(true)
    setError('')

    try {
      const authResponse = await axios.post(`${API_URL}/auth/google/`, {
        token: response.credential,
      }, {
        withCredentials: true
      })

      if (authResponse.data.success && authResponse.data.user) {
        onLogin(authResponse.data.user)
        setTimeout(() => {
          navigate('/properties', { replace: true })
        }, 100)
      } else {
        setError('Authentication failed: Invalid response')
        setLoading(false)
      }
    } catch (err) {
      console.error('Login error details:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
        code: err.code,
      })
      
      if (err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
        setError('Cannot connect to server. Please ensure the backend is running.')
        setLoading(false)
        return
      }
      
      if (err.response?.status === 200 || (err.response?.data && err.response.data.success)) {
        try {
          const checkResponse = await axios.get(`${API_URL}/auth/check/`, {
            withCredentials: true
          })
          if (checkResponse.data.authenticated) {
            onLogin(checkResponse.data.user)
            navigate('/properties', { replace: true })
            return
          }
        } catch (checkErr) {
          console.error('Auth check failed:', checkErr)
        }
      }
      
      const errorMessage = err.response?.data?.error || err.message || 'Authentication failed'
      setError(errorMessage)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full relative flex flex-col items-center justify-center overflow-hidden">
      {/* Premium Light Background */}
      <PremiumLightBackground />

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md px-4"
      >
        {/* Premium Card with Shadow */}
        <motion.div
          animate={{
            y: isButtonHovered ? -4 : 0,
            boxShadow: isButtonHovered
              ? '0 25px 50px -12px rgba(0, 0, 0, 0.15), 0 0 30px -10px rgba(34, 87, 62, 0.1)'
              : '0 20px 40px -12px rgba(0, 0, 0, 0.1)',
          }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <Card className="bg-white border border-slate-200 shadow-xl overflow-hidden">
            <CardContent className="relative p-10 pt-10">
              {/* Logo and Brand */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6 }}
                className="text-center mb-10"
              >
                {/* Logo with Forest Green styling */}
                <div className="flex justify-center mb-6">
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    transition={{ duration: 0.2 }}
                    className="relative"
                  >
                    <img 
                      src="/ancestry-bureau-logo.svg" 
                      alt="Ancestry Bureau" 
                      className="h-16 w-auto relative z-10"
                      style={{ filter: 'brightness(0.3) sepia(1) hue-rotate(90deg) saturate(3)' }}
                    />
                  </motion.div>
                </div>

                {/* Brand Name - Premium Serif Typography in Forest Green */}
                <h1 
                  className="text-3xl mb-3 tracking-wide"
                  style={{ 
                    fontFamily: '"Playfair Display", Georgia, "Times New Roman", serif',
                    fontWeight: 600,
                    letterSpacing: '0.02em',
                    color: '#1a3d2e' // Dark Forest Green
                  }}
                >
                  Ancestry Bureau
                </h1>

                {/* Value Proposition - Medium Gray */}
                <p className="text-slate-500 text-sm leading-relaxed max-w-xs mx-auto font-light tracking-wide">
                  The premier intelligence platform for property genealogy and judgment data.
                </p>
              </motion.div>

              {/* Decorative Divider - Forest Green */}
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.4, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-4 mb-10"
              >
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-emerald-600/30 to-transparent" />
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-600/50" />
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-emerald-600/30 to-transparent" />
              </motion.div>

              {/* Error Message */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-6"
                  >
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                      {error}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Google Sign-In Button */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.6 }}
                className="relative"
                onMouseEnter={() => setIsButtonHovered(true)}
                onMouseLeave={() => setIsButtonHovered(false)}
              >
                {/* Container for Google button - made visible */}
                <div 
                  id="hidden-google-btn"
                  className="flex justify-center"
                  style={{ 
                    minHeight: '50px',
                  }}
                />
                
                {/* Loading state overlay */}
                {loading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white rounded-lg">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="w-5 h-5 border-2 border-slate-200 border-t-emerald-600 rounded-full"
                    />
                  </div>
                )}
              </motion.div>

              {/* Trust Indicator */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.6 }}
                className="mt-8 flex items-center justify-center text-xs text-slate-500"
              >
                <ShieldIcon />
                <span className="tracking-wide">Secure, encrypted authentication via Google</span>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Legal Footer - Muted Gray */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.6 }}
        className="absolute bottom-6 left-0 right-0 z-10"
      >
        <div className="flex items-center justify-center gap-6 text-xs text-slate-400">
          <a 
            href="#" 
            className="hover:text-emerald-600 transition-colors duration-200 tracking-wide"
          >
            Privacy Policy
          </a>
          <span className="text-slate-300">•</span>
          <a 
            href="#" 
            className="hover:text-emerald-600 transition-colors duration-200 tracking-wide"
          >
            Terms of Service
          </a>
        </div>
        <div className="text-center mt-3 text-[10px] text-slate-400 tracking-widest uppercase">
          © {new Date().getFullYear()} Ancestry Bureau
        </div>
      </motion.footer>

      {/* Load Playfair Display font */}
      <link 
        href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap" 
        rel="stylesheet" 
      />
    </div>
  )
}

export default LoginPage
