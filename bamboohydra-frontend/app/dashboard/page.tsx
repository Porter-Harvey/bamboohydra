'use client';

import { useState, useMemo } from 'react';
import Navigation from '@/components/Navigation';
import { useWallet } from '@/hooks/useWallet';
import { useFhevm } from '@/fhevm/useFhevm';
import { useTracker } from '@/hooks/useTracker';
import { useGoals } from '@/hooks/useGoals';
import { useInMemoryStorage } from '@/hooks/useInMemoryStorage';

// Main dashboard page for hydration tracking
export default function DashboardPage() {
  const { isConnected, provider, chainId, signer, account } = useWallet();
  const [amount, setAmount] = useState('');
  const [beverageType, setBeverageType] = useState(0);

  const { storage: decryptionSignatureStorage } = useInMemoryStorage();

  const initialMockChains = useMemo(() => ({ 31337: 'http://localhost:8545' }), []);

  const { instance: fhevmInstance, status: fhevmStatus } = useFhevm({
    provider: provider as any,
    chainId: chainId ?? undefined,
    enabled: isConnected,
    initialMockChains,
  });

  const tracker = useTracker({
    instance: fhevmInstance,
    decryptionSignatureStorage,
    chainId: chainId ?? undefined,
    signer: signer ?? undefined,
    readonlyProvider: provider as any,
  });

  const goals = useGoals({
    instance: fhevmInstance,
    decryptionSignatureStorage,
    chainId: chainId ?? undefined,
    signer: signer ?? undefined,
    readonlyProvider: provider as any,
  });

  // Calculate progress percentage
  const progressPercentage = useMemo(() => {
    if (!tracker.clearTotal || !goals.decryptedGoals?.water) {
      return 0;
    }
    const total = Number(tracker.clearTotal);
    const goal = Number(goals.decryptedGoals.water);
    if (goal === 0) return 0;
    return Math.min(Math.round((total / goal) * 100), 100);
  }, [tracker.clearTotal, goals.decryptedGoals]);

  if (!isConnected) {
    return <div className="min-h-screen flex items-center justify-center">
      <p>Please connect your wallet</p>
    </div>;
  }

  const handleLogIntake = async () => {
    const amountNum = parseInt(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    await tracker.logIntake(amountNum, 0, beverageType);
    setAmount('');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8">
          Dashboard
        </h1>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Today's Summary Card */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 col-span-full lg:col-span-1">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Today's Progress
            </h2>
            <div className="flex items-center justify-center mb-4">
              <div 
                className="w-32 h-32 border-8 rounded-full flex items-center justify-center transition-all"
                style={{
                  borderColor: progressPercentage >= 100 ? '#10b981' : progressPercentage >= 50 ? '#3b82f6' : '#6b7280',
                }}
              >
                <span 
                  className="text-2xl font-bold"
                  style={{
                    color: progressPercentage >= 100 ? '#10b981' : progressPercentage >= 50 ? '#3b82f6' : '#6b7280',
                  }}
                >
                  {progressPercentage}%
                </span>
              </div>
            </div>
            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
              <p>
                <span className="font-medium">Total Today:</span>{' '}
                {tracker.isDecrypted ? `${tracker.clearTotal} ml` : '[Encrypted]'}
              </p>
              <p>
                <span className="font-medium">Daily Goal:</span>{' '}
                {goals.decryptedGoals ? `${goals.decryptedGoals.water} ml` : goals.hasGoals ? '[Encrypted]' : 'Not set'}
              </p>
              {progressPercentage > 0 && (
                <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs">
                    {progressPercentage >= 100 ? (
                      <span className="text-green-600 dark:text-green-400 font-semibold">🎉 Goal achieved!</span>
                    ) : progressPercentage >= 75 ? (
                      <span className="text-blue-600 dark:text-blue-400">Almost there! Keep going!</span>
                    ) : progressPercentage >= 50 ? (
                      <span className="text-blue-600 dark:text-blue-400">Halfway there!</span>
                    ) : (
                      <span className="text-gray-500 dark:text-gray-400">Keep drinking!</span>
                    )}
                  </p>
                </div>
              )}
              <div className="pt-2 space-y-1">
                {tracker.canDecrypt && !tracker.isDecrypted && (
                  <button 
                    onClick={tracker.decryptTodayTotal}
                    disabled={tracker.isDecrypting}
                    className="block text-blue-600 dark:text-blue-400 hover:underline text-xs disabled:opacity-50"
                  >
                    {tracker.isDecrypting ? 'Decrypting total...' : '🔒 Decrypt Today\'s Total'}
                  </button>
                )}
                {goals.hasGoals && !goals.decryptedGoals && (
                  <button 
                    onClick={goals.decryptGoals}
                    disabled={goals.isDecrypting}
                    className="block text-blue-600 dark:text-blue-400 hover:underline text-xs disabled:opacity-50"
                  >
                    {goals.isDecrypting ? 'Decrypting goal...' : '🔒 Decrypt Goal'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quick Log Entry Form */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 col-span-full lg:col-span-2">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Log Intake
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Amount (ml)
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Enter amount in ml"
                  min="1"
                  max="5000"
                />
                <div className="flex gap-2 mt-2">
                  {[250, 500, 750, 1000].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setAmount(preset.toString())}
                      className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-sm rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white"
                    >
                      +{preset}ml
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Beverage Type
                </label>
                <select 
                  value={beverageType} 
                  onChange={(e) => setBeverageType(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value={0}>Water</option>
                  <option value={1}>Sports Drink</option>
                  <option value={2}>Juice</option>
                  <option value={3}>Tea</option>
                  <option value={4}>Coffee</option>
                  <option value={5}>Other</option>
                </select>
              </div>

              <button
                onClick={handleLogIntake}
                disabled={!tracker.canLogIntake || !amount}
                className="w-full bg-primary text-white font-semibold py-3 rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {tracker.isEncrypting ? 'Encrypting & Submitting...' : 'Log Intake'}
              </button>

              {tracker.message && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  {tracker.message}
                </p>
              )}
            </div>
          </div>

          {/* Recent Entries */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 col-span-full">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
              Recent Entries
            </h2>
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">
              No entries yet. Start tracking your hydration!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

