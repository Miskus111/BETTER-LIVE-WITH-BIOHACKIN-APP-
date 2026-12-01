import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import { Providers } from '@/components/providers/Providers'
import { Analytics } from '@vercel/analytics/next'
import { SITE } from '@/lib/site'
import './globals.css'

const geist = Geist({ subsets: ['latin', 'latin-ext'], variable: '--font-geist' })
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  applicationName: SITE.name,
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s · ${SITE.short}` },
  description: SITE.description,
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    locale: 'cs_CZ',
  },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = { themeColor: '#07090c', colorScheme: 'dark' }

// static: no cookies or headers here, so public pages are prerendered and served from the CDN
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="cs" className={geist.variable}>
      <body>
        <Providers>{children}</Providers>
        {/* cookieless page-view counts (no personal data, no consent banner needed) */}
        <Analytics />
      </body>
    </html>
  )
}
