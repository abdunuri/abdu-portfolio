import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/anybody/standard.css'
import '@fontsource-variable/hanken-grotesk/index.css'
import './globals.css'
import { site } from '@/data'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  authors: [{ name: site.name }],
  alternates: { canonical: '/' },
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/icon.png', sizes: '512x512', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: site.title,
    description: site.description,
    type: 'website',
    url: '/',
    siteName: site.name,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'The name Abdulaziz Nuri as standing 3D letters, with a small sun as the dot of the last i' }],
  },
  twitter: { card: 'summary_large_image', title: site.title, description: site.description, images: ['/og-image.png'] },
}

export const viewport: Viewport = { themeColor: '#ffb09f' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  )
}
