import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { WalletProvider } from '@/hooks/useWallet'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'BambooHydra - Privacy-Preserving Hydration Tracking',
  description: 'Track your daily water and electrolyte intake with full on-chain privacy powered by FHEVM',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <WalletProvider>
          {children}
        </WalletProvider>
      </body>
    </html>
  )
}

