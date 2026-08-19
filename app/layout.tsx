import type { Metadata, Viewport } from 'next'
import { Nunito, Vazirmatn } from 'next/font/google'
import './globals.css'

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800', '900'],
  variable: '--font-nunito',
  display: 'swap',
})

/**
 * Persian month names and تومان render in Vazirmatn. It sits after Nunito in
 * the stack rather than replacing it: browsers fall back per glyph, so Latin
 * text keeps Nunito and only Arabic-script characters pick this up — no
 * conditional class or locale check needed anywhere in the components.
 */
const vazirmatn = Vazirmatn({
  subsets: ['arabic'],
  weight: ['400', '600', '700', '800', '900'],
  variable: '--font-vazirmatn',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Class Pack Tracker',
  description: 'Track prepaid class packs — sessions left, money used, and the weeks you showed up.',
}

export const viewport: Viewport = {
  themeColor: '#fdf6ea',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${nunito.variable} ${vazirmatn.variable}`}>
      <body>{children}</body>
    </html>
  )
}
