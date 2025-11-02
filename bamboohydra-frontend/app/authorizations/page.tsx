'use client';

import { useState, useCallback, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import { useWallet } from '@/hooks/useWallet';
import { ethers } from 'ethers';
import { designTokens } from '@/lib/design-tokens';

export default function AuthorizationsPage() {
  const { isConnected, signer } = useWallet();
  const [authorizedAddress, setAuthorizedAddress] = useState('');
  const [days, setDays] = useState('7');
  const [canViewRecords, setCanViewRecords] = useState(false);
  const [isGranting, setIsGranting] = useState(false);
  const [message, setMessage] = useState('');
  const [contractAddress, setContractAddress] = useState<string | undefined>(undefined);
  const [contractABI, setContractABI] = useState<any[]>([]);

  // Load contract info
  useEffect(() => {
    async function loadContractInfo() {
      try {
        const [abiModule, addressModule] = await Promise.all([
          import('@/abi/BambooHydraTrackerABI').catch(() => null),
          import('@/abi/addresses').catch(() => null),
        ]);

        const abi = (abiModule as any)?.BambooHydraTrackerABI || [];
        const address = (addressModule as any)?.BambooHydraTrackerAddress;

        setContractABI(abi);
        setContractAddress(address);
      } catch (error) {
        console.error('[Authorizations] Failed to load contract info:', error);
      }
    }

    loadContractInfo();
  }, []);

  const handleGrant = useCallback(async () => {
    if (!ethers.isAddress(authorizedAddress)) {
      setMessage('Invalid address');
      return;
    }

    const daysNum = parseInt(days);
    if (isNaN(daysNum) || daysNum <= 0) {
      setMessage('Invalid number of days');
      return;
    }

    if (!contractAddress || !signer) {
      setMessage('Contract or signer not available');
      return;
    }

    setIsGranting(true);
    setMessage('Granting access...');

    try {
      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      const expiresAt = Math.floor(Date.now() / 1000) + daysNum * 24 * 60 * 60;

      const tx = await contract.grantAccess(authorizedAddress, expiresAt, canViewRecords);
      setMessage('Waiting for confirmation...');
      await tx.wait();

      setMessage(`Access granted successfully for ${daysNum} days!`);
      setAuthorizedAddress('');
      setDays('7');
      setCanViewRecords(false);
    } catch (error: any) {
      setMessage(`Failed: ${error.message}`);
    } finally {
      setIsGranting(false);
    }
  }, [authorizedAddress, days, canViewRecords, contractAddress, contractABI, signer]);

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <p className="text-gray-600 dark:text-gray-400">Please connect your wallet to manage authorizations</p>
      </div>
    );
  }

  if (!contractAddress) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <p className="text-yellow-800 dark:text-yellow-200">
              Contract not deployed. Please deploy the contract first.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Access Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Grant others permission to view your encrypted data
          </p>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
              Grant Access
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Authorized Address
                </label>
                <input
                  type="text"
                  value={authorizedAddress}
                  onChange={(e) => setAuthorizedAddress(e.target.value)}
                  placeholder="0x..."
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-2 outline-none"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Enter the Ethereum address you want to authorize
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Duration (days)
                </label>
                <input
                  type="number"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  placeholder="7"
                  min="1"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-2 outline-none"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Access will expire after this many days
                </p>
              </div>

              <div className="flex items-start">
                <input
                  type="checkbox"
                  id="canViewRecords"
                  checked={canViewRecords}
                  onChange={(e) => setCanViewRecords(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300"
                  style={{ accentColor: designTokens.colors.primary.light }}
                />
                <label htmlFor="canViewRecords" className="ml-3">
                  <span className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Can view individual records
                  </span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">
                    If unchecked, they can only view aggregated data
                  </span>
                </label>
              </div>

              <button
                onClick={handleGrant}
                disabled={isGranting || !authorizedAddress || !days}
                className="w-full py-3 px-4 rounded-lg font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: designTokens.colors.primary.light }}
              >
                {isGranting ? 'Granting Access...' : 'Grant Access'}
              </button>

              {message && (
                <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-300">{message}</p>
                </div>
              )}
            </div>

            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                What does this mean?
              </h3>
              <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                <li>• The authorized address can decrypt your aggregated hydration data</li>
                <li>• If "Can view individual records" is checked, they can see detailed entries</li>
                <li>• Access expires automatically after the specified duration</li>
                <li>• You can revoke access at any time</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Use Cases
            </h2>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="text-2xl">👨‍⚕️</div>
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">Healthcare Provider</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Share your hydration data with your doctor or nutritionist
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-2xl">👨‍👩‍👧‍👦</div>
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">Family Member</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Let family members monitor your hydration progress
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="text-2xl">🏃</div>
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">Fitness Coach</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Grant your coach access to track your hydration habits
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
