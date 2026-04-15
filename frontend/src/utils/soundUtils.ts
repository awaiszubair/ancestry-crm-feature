/**
 * Utility functions for playing notification sounds
 */

// Singleton audio context that gets initialized on first user interaction
let audioContext: AudioContext | null = null
let audioContextInitialized = false

/**
 * Initialize audio context (must be called after user interaction)
 */
function initAudioContext(): AudioContext | null {
  if (audioContext && audioContext.state !== 'closed') {
    return audioContext
  }
  
  try {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    audioContextInitialized = true
    return audioContext
  } catch (error) {
    console.warn('Failed to create AudioContext:', error)
    return null
  }
}

/**
 * Resume audio context if suspended (required for autoplay policy)
 */
async function resumeAudioContext(ctx: AudioContext): Promise<void> {
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume()
    } catch (error) {
      console.warn('Failed to resume AudioContext:', error)
    }
  }
}

/**
 * Play a notification sound
 * Uses Web Audio API to generate a simple beep sound
 */
export async function playNotificationSound(type: 'notification' | 'communication' = 'notification'): Promise<void> {
  try {
    // Initialize audio context if needed
    let ctx = audioContext
    if (!ctx || ctx.state === 'closed') {
      ctx = initAudioContext()
      if (!ctx) {
        // Fallback to HTML5 Audio
        playNotificationSoundFallback(type)
        return
      }
    }
    
    // Resume if suspended (required for autoplay policy)
    await resumeAudioContext(ctx)
    
    // Create oscillator for the beep
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()
    
    // Connect oscillator to gain node, then to destination
    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)
    
    // Configure sound based on type
    if (type === 'notification') {
      // Higher pitch for notifications
      oscillator.frequency.value = 800
      oscillator.type = 'sine'
    } else {
      // Lower pitch for communications
      oscillator.frequency.value = 600
      oscillator.type = 'sine'
    }
    
    // Set volume (0.0 to 1.0)
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2)
    
    // Play the sound
    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.2)
  } catch (error) {
    // Fallback: try using HTML5 Audio if Web Audio API fails
    console.warn('Web Audio API not available, using fallback:', error)
    playNotificationSoundFallback(type)
  }
}

/**
 * Fallback method using HTML5 Audio (if Web Audio API is not available)
 */
function playNotificationSoundFallback(type: 'notification' | 'communication'): void {
  try {
    // Create a simple beep using data URI
    // This is a very short beep sound encoded as base64
    const audio = new Audio()
    
    // Generate a simple tone using data URI
    // For a more sophisticated sound, you could load an actual audio file
    const sampleRate = 44100
    const duration = 0.2
    const frequency = type === 'notification' ? 800 : 600
    const samples = sampleRate * duration
    const buffer = new ArrayBuffer(44 + samples * 2)
    const view = new DataView(buffer)
    
    // WAV header
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i))
      }
    }
    
    writeString(0, 'RIFF')
    view.setUint32(4, 36 + samples * 2, true)
    writeString(8, 'WAVE')
    writeString(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    writeString(36, 'data')
    view.setUint32(40, samples * 2, true)
    
    // Generate sine wave
    for (let i = 0; i < samples; i++) {
      const sample = Math.sin(2 * Math.PI * frequency * i / sampleRate)
      view.setInt16(44 + i * 2, sample * 0x7FFF, true)
    }
    
    const blob = new Blob([buffer], { type: 'audio/wav' })
    const url = URL.createObjectURL(blob)
    audio.src = url
    audio.volume = 0.3
    audio.play().catch((err) => {
      console.warn('Could not play notification sound:', err)
    })
    
    // Clean up URL after playing
    audio.onended = () => {
      URL.revokeObjectURL(url)
    }
  } catch (error) {
    console.warn('Could not play notification sound:', error)
  }
}

/**
 * Check if notification sounds are enabled (from localStorage)
 */
export function isNotificationSoundEnabled(): boolean {
  const stored = localStorage.getItem('notification_sound_enabled')
  return stored !== 'false' // Default to true if not set
}

/**
 * Enable or disable notification sounds
 */
export function setNotificationSoundEnabled(enabled: boolean): void {
  localStorage.setItem('notification_sound_enabled', enabled.toString())
}

/**
 * Initialize audio context on first user interaction
 * Call this from a user interaction handler (click, keydown, etc.)
 */
export function initializeAudioContextOnInteraction(): void {
  if (!audioContextInitialized) {
    initAudioContext()
  }
}
