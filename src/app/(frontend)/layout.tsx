import React from 'react'
import './styles.css'
import type { Metadata, Viewport } from 'next'

import { PWARegister } from './PWARegister'
import { LanguageTranslator } from './LanguageSwitcher'

export const metadata: Metadata = {
  applicationName: 'NEEDO',
  description:
    'NEEDO is a home services platform for booking verified plumbing, electrical, AC, cleaning, painting, pest control, security, gardening, and maintenance experts.',
  icons: {
    icon: '/icon.svg',
  },
  manifest: '/manifest.webmanifest',
  title: 'NEEDO | Verified Home Services',
}

export const viewport: Viewport = {
  themeColor: '#052447',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props

  return (
    <html className="scroll-smooth bg-[#fbf7ef] text-[#17221f]" data-scroll-behavior="smooth" lang="en">
      <body className="m-0 flex min-h-screen flex-col overflow-x-hidden font-sans">
        <PWARegister />
        <LanguageTranslator />
        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      </body>
    </html>
  )
}
