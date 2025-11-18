'use client';

import Link from 'next/link';
import { useWallet } from '@/hooks/useWallet';
import { NETWORK_NAMES } from '@/fhevm/internal/constants';

// Navigation component with wallet connection status
export default function Navigation() {
  const { account, chainId, isConnected, disconnect } = useWallet();

  if (!isConnected) return null;

  const shortAddress = account ? `${account.slice(0, 6)}...${account.slice(-4)}` : '';
  const networkName = chainId ? NETWORK_NAMES[chainId] || `Chain ${chainId}` : 'Unknown';

  return (
    <nav className="bg-white dark:bg-gray-800 shadow-md">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/dashboard" className="text-xl font-bold text-primary">
            BambooHydra
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex space-x-6">
            <Link href="/dashboard" className="text-gray-700 dark:text-gray-300 hover:text-primary transition">
              Dashboard
            </Link>
            <Link href="/history" className="text-gray-700 dark:text-gray-300 hover:text-primary transition">
              History
            </Link>
            <Link href="/goals" className="text-gray-700 dark:text-gray-300 hover:text-primary transition">
              Goals
            </Link>
            <Link href="/badges" className="text-gray-700 dark:text-gray-300 hover:text-primary transition">
              Badges
            </Link>
            <Link href="/authorizations" className="text-gray-700 dark:text-gray-300 hover:text-primary transition">
              Authorizations
            </Link>
          </div>

          {/* Wallet Info */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm">
              <div className={`w-2 h-2 rounded-full ${chainId === 31337 || chainId === 11155111 ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-gray-600 dark:text-gray-400">{networkName}</span>
            </div>
            
            <div className="relative group">
              <button className="bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-lg text-sm font-medium text-gray-900 dark:text-white">
                {shortAddress}
              </button>
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg py-2 hidden group-hover:block z-50">
                <button
                  onClick={disconnect}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Disconnect
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

