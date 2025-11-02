'use client';

import { useWallet } from '@/hooks/useWallet';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function HomePage() {
  const { isConnected, connect, isConnecting } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (isConnected) {
      router.push('/dashboard');
    }
  }, [isConnected, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-teal-50 dark:from-gray-900 dark:to-gray-800">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Track Your Hydration Privately
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
            Monitor daily water and electrolyte intake with full on-chain privacy powered by FHEVM
          </p>
          
          <button
            onClick={connect}
            disabled={isConnecting}
            className="bg-primary hover:bg-primary-dark text-white font-semibold py-4 px-8 rounded-lg text-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isConnecting ? 'Connecting...' : 'Connect Wallet & Start Tracking'}
          </button>
        </div>

        {/* Feature Highlights */}
        <div className="grid md:grid-cols-3 gap-8 mt-16 max-w-5xl mx-auto">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
            <div className="text-4xl mb-4">🔒💧</div>
            <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
              Encrypted Intake Records
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              Your daily water and electrolyte intake is encrypted end-to-end. Only you can decrypt and view exact amounts.
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
            <div className="text-4xl mb-4">🎯📊</div>
            <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
              On-Chain Goal Tracking
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              Set personalized hydration goals. Smart contracts compute completion rates without exposing your data.
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md">
            <div className="text-4xl mb-4">🛡️👥</div>
            <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">
              Controlled Authorization
            </h3>
            <p className="text-gray-600 dark:text-gray-300">
              Grant family members or health coaches time-limited access to aggregated stats only.
            </p>
          </div>
        </div>

        {/* How It Works */}
        <div className="mt-16 max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-8">
            How It Works
          </h2>
          <div className="space-y-4">
            {[
              { step: 1, title: 'Connect your wallet (MetaMask, etc.)' },
              { step: 2, title: 'Set your daily hydration goal (encrypted)' },
              { step: 3, title: 'Log water and electrolyte intake throughout the day' },
              { step: 4, title: 'View your progress, earn badges, and manage authorizations' },
            ].map(({ step, title }) => (
              <div key={step} className="flex items-center space-x-4 bg-white dark:bg-gray-800 p-4 rounded-lg">
                <div className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center font-bold">
                  {step}
                </div>
                <p className="text-gray-900 dark:text-white font-medium">{title}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Technology Callout */}
        <div className="mt-16 text-center">
          <div className="inline-flex items-center space-x-2 bg-white dark:bg-gray-800 px-6 py-3 rounded-full shadow-md">
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Powered by</span>
            <span className="text-sm font-bold text-primary">FHEVM</span>
          </div>
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
            Fully Homomorphic Encryption enables computation on encrypted data without ever decrypting it.
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-700 py-8 mt-16">
        <div className="container mx-auto px-4 text-center text-sm text-gray-600 dark:text-gray-400">
          <p>&copy; 2025 BambooHydra. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

