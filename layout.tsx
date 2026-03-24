import type { Metadata } from "next"
import { Syne, DM_Sans } from "next/font/google"
import "./globals.css"
import { Providers } from "./providers"

const syne = Syne({
  subsets:  ["latin"],
  variable: "--font-display",
  weight:   ["400","500","600","700","800"],
})

const dmSans = DM_Sans({
  subsets:  ["latin"],
  variable: "--font-body",
  weight:   ["300","400","500","600"],
})

export const metadata: Metadata = {
  title:       "Lumina — Cybersecurity, refined.",
  description: "Protection IA temps réel. Scannez, détectez et neutralisez les menaces avant qu'elles touchent votre infrastructure.",
  icons: { icon: "/favicon.svg" },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${syne.variable} ${dmSans.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
