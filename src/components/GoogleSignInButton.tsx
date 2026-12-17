import { Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { type AuthUser, googleAuthStudent } from '../server/auth'

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleIdConfiguration {
  client_id: string
  callback: (response: GoogleCredentialResponse) => void
  auto_prompt?: boolean
}

interface GoogleButtonOptions {
  type?: 'standard' | 'icon'
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'
  logo_alignment?: 'left' | 'center'
  width?: number
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: GoogleIdConfiguration) => void
          renderButton: (parent: HTMLElement, options: GoogleButtonOptions) => void
        }
      }
    }
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
let gsiLoadPromise: Promise<void> | null = null

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve()
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve()
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise
  }

  gsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`,
    )
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve()
        return
      }
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => {
          gsiLoadPromise = null
          reject(new Error('Failed to load Google Identity Services'))
        },
        { once: true },
      )
      return
    }

    const script = document.createElement('script')
    script.src = GSI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      gsiLoadPromise = null
      reject(new Error('Failed to load Google Identity Services'))
    }
    document.head.appendChild(script)
  })

  return gsiLoadPromise
}

export function GoogleSignInButton({
  clientId,
  text = 'continue_with',
  onSuccess,
  onError,
}: {
  clientId: string
  text?: 'continue_with' | 'signup_with'
  onSuccess: (result: { user: AuthUser; needsCampus: boolean }) => void | Promise<void>
  onError: (message: string) => void
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const onSuccessRef = useRef(onSuccess)
  const onErrorRef = useRef(onError)
  const [isReady, setIsReady] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)

  onSuccessRef.current = onSuccess
  onErrorRef.current = onError

  useEffect(() => {
    if (!clientId) return
    let active = true

    loadGoogleIdentityScript()
      .then(() => {
        if (!active || !containerRef.current) return
        const gsiId = window.google?.accounts?.id
        if (!gsiId) {
          onErrorRef.current(
            'Could not load Google Sign-In. Use your UiTM email and password instead.',
          )
          return
        }

        gsiId.initialize({
          client_id: clientId,
          auto_prompt: false,
          callback: async (response) => {
            const idToken = response.credential?.trim()
            if (!idToken) {
              onErrorRef.current(
                'Google did not return a credential. Please try again.',
              )
              return
            }

            setIsVerifying(true)
            try {
              const res = await googleAuthStudent({ data: { idToken } })
              if (!res.ok) {
                onErrorRef.current(res.error)
                return
              }
              await onSuccessRef.current({
                user: res.user,
                needsCampus: res.needsCampus,
              })
            } catch {
              onErrorRef.current(
                'Google sign-in failed. Try again or use your UiTM email and password.',
              )
            } finally {
              if (active) {
                setIsVerifying(false)
              }
            }
          },
        })

        const container = containerRef.current
        container.innerHTML = ''
        const measuredWidth = Math.max(
          240,
          Math.min(340, container.clientWidth || 340),
        )
        gsiId.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          logo_alignment: 'left',
          width: measuredWidth,
        })
        setIsReady(true)
      })
      .catch(() => {
        if (!active) return
        onErrorRef.current(
          'Could not load Google Sign-In. Use your UiTM email and password instead.',
        )
      })

    return () => {
      active = false
    }
  }, [clientId, text])

  if (!clientId) return null

  return (
    <div className="space-y-2.5">
      <div
        className={`flex min-h-[44px] w-full items-center justify-center transition-opacity duration-150 ${
          isVerifying ? 'pointer-events-none opacity-60' : ''
        }`}
      >
        <div
          ref={containerRef}
          className="flex w-full justify-center"
          aria-busy={isVerifying || !isReady}
        />
      </div>

      {isVerifying && (
        <div
          className="flex items-center justify-center gap-2 text-xs font-medium text-[#4B3D60]"
          aria-live="polite"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#330066]" />
          <span>Verifying UiTM Google account...</span>
        </div>
      )}
    </div>
  )
}
