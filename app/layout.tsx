import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { Inter, Cairo, Amiri, Geist_Mono } from 'next/font/google'
import { Providers } from '@/components/providers'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] })
const cairo = Cairo({ variable: '--font-cairo', subsets: ['latin', 'arabic'] })
const amiri = Amiri({ variable: '--font-amiri', subsets: ['latin', 'arabic'], weight: ['400', '700'] })
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const themeBootstrap = `try {
  const savedTheme = localStorage.getItem('mena-ai-theme')
  if (savedTheme === 'dark') document.documentElement.classList.add('dark')
  else document.documentElement.classList.remove('dark')
} catch {}`

export const metadata: Metadata = {
  title: 'MENA AI — Localized content and customer replies for MENA businesses',
  description:
    'Create Arabic, French, and English marketing drafts, complete a guided business profile, and prepare customer replies using saved product details. WhatsApp Web drafting uses a manual copy-and-paste workflow.',
  generator: 'v0.app',
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0e7c86' },
    { media: '(prefers-color-scheme: dark)', color: '#0b2027' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${inter.variable} ${cairo.variable} ${amiri.variable} ${geistMono.variable} bg-background`}
      suppressHydrationWarning
    >
      <head>
        <Script id="theme-bootstrap" strategy="beforeInteractive">
          {themeBootstrap}
        </Script>
      </head>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <Providers>
          {children}
          <Toaster />
        </Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
