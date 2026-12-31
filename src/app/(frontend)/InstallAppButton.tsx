'use client'

import { useEffect, useState } from 'react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallAppButton({ className = '' }: { className?: string }) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalling, setIsInstalling] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }
    const onAppInstalled = () => setIsInstalled(true)

    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone) {
      setIsInstalled(true)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [])

  if (isInstalled) {
    return null
  }

  return (
    <button
      className={`inline-flex min-h-[38px] min-w-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-[#f2bd2b] bg-[#f2bd2b] px-1 py-1.5 text-center text-[clamp(0.64rem,2.9vw,0.76rem)] font-[850] leading-[1.05] text-[#17221f] disabled:cursor-not-allowed disabled:opacity-60 min-[1025px]:hidden ${className}`}
      disabled={isInstalling}
      onClick={async () => {
        if (!installPrompt) {
          const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)
          window.alert(isIOS
            ? 'To install NEEDO, tap Share in Safari, then choose “Add to Home Screen.”'
            : 'To install NEEDO, open your browser menu and choose “Install app” or “Add to Home screen.”')
          return
        }
        setIsInstalling(true)
        try {
          await installPrompt.prompt()
          await installPrompt.userChoice
          setInstallPrompt(null)
        } finally {
          setIsInstalling(false)
        }
      }}
      type="button"
    >
      Install
    </button>
  )
}
