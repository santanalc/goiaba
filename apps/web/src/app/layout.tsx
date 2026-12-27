import type { Metadata, Viewport } from 'next'
import { Nunito_Sans } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'

const nunito = Nunito_Sans({ subsets: ['latin'], variable: '--font-nunito', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Goiaba', template: '%s · Goiaba' },
  description: 'Diário',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: 'Goiaba', statusBarStyle: 'default' },
  formatDetection: { telephone: false, date: false },
}
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbf7fa' },
    { media: '(prefers-color-scheme: dark)', color: '#17111b' },
  ],
}

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={nunito.variable} suppressHydrationWarning>
      <body>
        {/* Aplica o tema escolhido antes da primeira pintura. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.tema;if(t)document.documentElement.dataset.tema=t}catch(e){}` }} />
        {children}
      </body>
    </html>
  )
}
