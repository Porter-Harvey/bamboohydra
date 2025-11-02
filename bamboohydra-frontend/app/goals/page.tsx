'use client';

import { useState, useMemo } from 'react';
import Navigation from '@/components/Navigation';
import { useWallet } from '@/hooks/useWallet';
import { useFhevm } from '@/fhevm/useFhevm';
import { useGoals } from '@/hooks/useGoals';
import { useInMemoryStorage } from '@/hooks/useInMemoryStorage';
import { designTokens } from '@/lib/design-tokens';

export default function GoalsPage() {
  const { isConnected, provider, chainId, signer } = useWallet();
  const [waterGoal, setWaterGoal] = useState('');
  const [electrolytesGoal, setElectrolytesGoal] = useState('');

  const { storage: decryptionSignatureStorage } = useInMemoryStorage();
  const initialMockChains = useMemo(() => ({ 31337: 'http://localhost:8545' }), []);

  const { instance: fhevmInstance } = useFhevm({
    provider: provider as any,
    chainId: chainId ?? undefined,
    enabled: isConnected,
    initialMockChains,
  });

  const goals = useGoals({
    instance: fhevmInstance,
    decryptionSignatureStorage,
    chainId: chainId ?? undefined,
    signer: signer ?? undefined,
    readonlyProvider: provider as any,
  });

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <p className="text-gray-600 dark:text-gray-400">Please connect your wallet to manage goals</p>
      </div>
    );
  }

  if (!goals.isDeployed) {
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

  const handleSetGoal = async () => {
    const water = parseInt(waterGoal);
    const electrolytes = parseInt(electrolytesGoal);

    if (isNaN(water) || water <= 0) {
      alert('Please enter a valid water goal');
      return;
    }
    if (isNaN(electrolytes) || electrolytes < 0) {
      alert('Please enter a valid electrolytes goal');
      return;
    }

    await goals.setGoal(water, electrolytes);
    setWaterGoal('');
    setElectrolytesGoal('');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Hydration Goals
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Set and track your daily hydration targets
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Current Goals */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Current Goals
            </h2>

            {goals.isLoading && (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
              </div>
            )}

            {!goals.isLoading && !goals.hasGoals && (
              <div className="text-center py-8">
                <div className="text-6xl mb-4">🎯</div>
                <p className="text-gray-500 dark:text-gray-400">
                  No goals set yet. Set your first goal!
                </p>
              </div>
            )}

            {!goals.isLoading && goals.hasGoals && (
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Daily Water Goal</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {goals.decryptedGoals ? `${goals.decryptedGoals.water} ml` : '[Encrypted]'}
                      </p>
                    </div>
                    <div className="text-4xl">💧</div>
                  </div>
                </div>

                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Daily Electrolytes Goal</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {goals.decryptedGoals ? `${goals.decryptedGoals.electrolytes} mg` : '[Encrypted]'}
                      </p>
                    </div>
                    <div className="text-4xl">⚡</div>
                  </div>
                </div>

                {!goals.decryptedGoals && (
                  <button
                    onClick={goals.decryptGoals}
                    disabled={goals.isDecrypting}
                    className="w-full py-3 px-4 rounded-lg font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ backgroundColor: designTokens.colors.primary.light }}
                  >
                    {goals.isDecrypting ? 'Decrypting...' : 'Decrypt Goals'}
                  </button>
                )}
              </div>
            )}

            {goals.message && (
              <div className="mt-4 p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-300">{goals.message}</p>
              </div>
            )}
          </div>

          {/* Set New Goals */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              {goals.hasGoals ? 'Update Goals' : 'Set Goals'}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Daily Water Goal (ml)
                </label>
                <input
                  type="number"
                  value={waterGoal}
                  onChange={(e) => setWaterGoal(e.target.value)}
                  placeholder="e.g., 2000"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-2 outline-none"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Recommended: 2000-3000 ml per day
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Daily Electrolytes Goal (mg)
                </label>
                <input
                  type="number"
                  value={electrolytesGoal}
                  onChange={(e) => setElectrolytesGoal(e.target.value)}
                  placeholder="e.g., 500"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-offset-2 outline-none"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Recommended: 300-700 mg per day
                </p>
              </div>

              <button
                onClick={handleSetGoal}
                disabled={goals.isSettingGoal || !waterGoal || !electrolytesGoal}
                className="w-full py-3 px-4 rounded-lg font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: designTokens.colors.primary.light }}
              >
                {goals.isSettingGoal ? 'Setting Goals...' : (goals.hasGoals ? 'Update Goals' : 'Set Goals')}
              </button>

              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  <strong>Note:</strong> Your goals will be encrypted and stored securely on-chain.
                  Only you can decrypt and view them.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
