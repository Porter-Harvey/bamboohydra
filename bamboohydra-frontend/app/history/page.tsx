'use client';

import { useMemo } from 'react';
import Navigation from '@/components/Navigation';
import { useWallet } from '@/hooks/useWallet';
import { useFhevm } from '@/fhevm/useFhevm';
import { useHistory } from '@/hooks/useHistory';
import { useInMemoryStorage } from '@/hooks/useInMemoryStorage';
import { designTokens } from '@/lib/design-tokens';

const BEVERAGE_TYPES = ['Water', 'Sports Drink', 'Juice', 'Tea', 'Coffee', 'Other'];
const BEVERAGE_ICONS = ['💧', '🥤', '🧃', '🍵', '☕', '🥛'];

export default function HistoryPage() {
  const { isConnected, provider, chainId, signer } = useWallet();
  const { storage: decryptionSignatureStorage } = useInMemoryStorage();

  const initialMockChains = useMemo(() => ({ 31337: 'http://localhost:8545' }), []);

  const { instance: fhevmInstance } = useFhevm({
    provider: provider as any,
    chainId: chainId ?? undefined,
    enabled: isConnected,
    initialMockChains,
  });

  const history = useHistory({
    instance: fhevmInstance,
    decryptionSignatureStorage,
    chainId: chainId ?? undefined,
    signer: signer ?? undefined,
    readonlyProvider: provider as any,
  });

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400 mb-4">Please connect your wallet to view history</p>
        </div>
      </div>
    );
  }

  if (!history.isDeployed) {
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
            Intake History
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            View your past hydration records
          </p>
        </div>

        {history.isLoading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">{history.message}</p>
          </div>
        )}

        {!history.isLoading && history.records.length === 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-8 text-center">
            <div className="text-6xl mb-4">📝</div>
            <p className="text-gray-500 dark:text-gray-400 text-lg">
              No records yet. Start logging your intake!
            </p>
          </div>
        )}

        {!history.isLoading && history.records.length > 0 && (
          <div className="space-y-4">
            {history.records.map((record) => {
              const isDecrypted = record.decryptedAmount !== undefined;
              const isDecrypting = history.decryptingIndex === record.index;

              return (
                <div
                  key={record.index}
                  className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow"
                  style={{ borderLeft: `4px solid ${designTokens.colors.primary.light}` }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      <div className="text-4xl">{BEVERAGE_ICONS[record.beverageType] || '🥛'}</div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {BEVERAGE_TYPES[record.beverageType] || 'Unknown'}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {new Date(record.timestamp * 1000).toLocaleString()}
                        </p>
                        <div className="mt-3 space-y-1">
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            <span className="font-medium">Water:</span>{' '}
                            {isDecrypted ? (
                              <span className="text-blue-600 dark:text-blue-400 font-semibold">
                                {record.decryptedAmount?.toString()} ml
                              </span>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500">[Encrypted]</span>
                            )}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            <span className="font-medium">Electrolytes:</span>{' '}
                            {isDecrypted ? (
                              <span className="text-green-600 dark:text-green-400 font-semibold">
                                {record.decryptedElectrolytes?.toString()} mg
                              </span>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500">[Encrypted]</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                        Logged
                      </span>
                      {!isDecrypted && (
                        <button
                          onClick={() => history.decryptRecord(record.index)}
                          disabled={isDecrypting}
                          className="px-3 py-1 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{ backgroundColor: designTokens.colors.primary.light }}
                        >
                          {isDecrypting ? '🔓 Decrypting...' : '🔒 Decrypt'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {history.message && !history.isLoading && history.records.length > 0 && (
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">{history.message}</p>
          </div>
        )}
      </div>
    </div>
  );
}
