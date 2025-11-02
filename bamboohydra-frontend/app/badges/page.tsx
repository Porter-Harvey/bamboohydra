'use client';

import { useState, useCallback, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import { useWallet } from '@/hooks/useWallet';
import { ethers } from 'ethers';
import { designTokens } from '@/lib/design-tokens';

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  claimFunction: string;
}

const BADGES: Badge[] = [
  {
    id: 'hydration-hero',
    name: 'Hydration Hero',
    description: 'Meet your daily water goal',
    icon: '💧',
    claimFunction: 'claimHydrationHeroBadge',
  },
  {
    id: 'daily-streak',
    name: 'Daily Streak',
    description: 'Log intake every day for 7 days',
    icon: '🔥',
    claimFunction: 'claimDailyStreakBadge',
  },
  {
    id: 'weekly-goal',
    name: 'Weekly Warrior',
    description: 'Meet your weekly hydration goal',
    icon: '🏆',
    claimFunction: 'claimWeeklyGoalBadge',
  },
];

export default function BadgesPage() {
  const { isConnected, signer } = useWallet();
  const [claimedBadges, setClaimedBadges] = useState<Set<string>>(new Set());
  const [claimingBadge, setClaimingBadge] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [contractAddress, setContractAddress] = useState<string | undefined>(undefined);
  const [contractABI, setContractABI] = useState<any[]>([]);

  // Load contract info
  useEffect(() => {
    async function loadContractInfo() {
      try {
        const [abiModule, addressModule] = await Promise.all([
          import('@/abi/BambooHydraBadgesABI').catch(() => null),
          import('@/abi/addresses').catch(() => null),
        ]);

        const abi = (abiModule as any)?.BambooHydraBadgesABI || [];
        const address = (addressModule as any)?.BambooHydraBadgesAddress;

        setContractABI(abi);
        setContractAddress(address);
      } catch (error) {
        console.error('[Badges] Failed to load contract info:', error);
      }
    }

    loadContractInfo();
  }, []);

  // Load claimed badges
  useEffect(() => {
    async function loadClaimedBadges() {
      if (!contractAddress || !signer) return;

      try {
        const contract = new ethers.Contract(contractAddress, contractABI, signer);
        const userAddress = await signer.getAddress();
        const claimed = new Set<string>();

        for (const badge of BADGES) {
          try {
            const hasBadge = await contract.hasBadge(userAddress, badge.id);
            if (hasBadge) {
              claimed.add(badge.id);
            }
          } catch (error) {
            // Badge check function might not exist, skip
          }
        }

        setClaimedBadges(claimed);
      } catch (error) {
        console.error('[Badges] Failed to load claimed badges:', error);
      }
    }

    if (contractAddress && signer && isConnected) {
      loadClaimedBadges();
    }
  }, [contractAddress, contractABI, signer, isConnected]);

  const handleClaim = useCallback(
    async (badge: Badge) => {
      if (!contractAddress || !signer) {
        setMessage('Contract or signer not available');
        return;
      }

      setClaimingBadge(badge.id);
      setMessage(`Claiming ${badge.name}...`);

      try {
        const contract = new ethers.Contract(contractAddress, contractABI, signer);
        const tx = await contract[badge.claimFunction]();

        setMessage('Waiting for confirmation...');
        await tx.wait();

        setMessage(`${badge.name} claimed successfully! 🎉`);
        setClaimedBadges((prev) => new Set([...prev, badge.id]));
      } catch (error: any) {
        if (error.message?.includes('Badge already claimed')) {
          setMessage('You already have this badge!');
        } else if (error.message?.includes('Requirements not met')) {
          setMessage('You haven\'t met the requirements for this badge yet.');
        } else {
          setMessage(`Failed to claim: ${error.message}`);
        }
      } finally {
        setClaimingBadge(null);
      }
    },
    [contractAddress, contractABI, signer]
  );

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <p className="text-gray-600 dark:text-gray-400">Please connect your wallet to view badges</p>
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
              Badges contract not deployed. Please deploy the contract first.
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
            Achievement Badges
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Earn badges by reaching hydration milestones
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {BADGES.map((badge) => {
            const isClaimed = claimedBadges.has(badge.id);
            const isClaiming = claimingBadge === badge.id;

            return (
              <div
                key={badge.id}
                className={`bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 text-center transition-all ${
                  isClaimed ? 'ring-2' : ''
                }`}
                style={isClaimed ? { borderColor: designTokens.colors.primary.light } : {}}
              >
                <div className="text-6xl mb-4 filter" style={!isClaimed ? { opacity: 0.3, filter: 'grayscale(100%)' } : {}}>
                  {badge.icon}
                </div>

                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  {badge.name}
                </h3>

                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  {badge.description}
                </p>

                {isClaimed ? (
                  <div className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium text-white"
                    style={{ backgroundColor: designTokens.colors.primary.light }}>
                    ✓ Unlocked
                  </div>
                ) : (
                  <button
                    onClick={() => handleClaim(badge)}
                    disabled={isClaiming}
                    className="px-4 py-2 rounded-lg font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ backgroundColor: designTokens.colors.accent.light }}
                  >
                    {isClaiming ? 'Claiming...' : 'Claim Badge'}
                  </button>
                )}

                {!isClaimed && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
                    🔒 Locked
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {message && (
          <div className="mt-6 max-w-2xl mx-auto p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
            <p className="text-center text-gray-600 dark:text-gray-300">{message}</p>
          </div>
        )}

        <div className="mt-8 max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            How to Earn Badges
          </h2>
          <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
            <p>
              • <strong>Hydration Hero:</strong> Meet your daily water goal. Set a goal in the Goals page first!
            </p>
            <p>
              • <strong>Daily Streak:</strong> Log your intake every day for 7 consecutive days.
            </p>
            <p>
              • <strong>Weekly Warrior:</strong> Reach your weekly hydration target.
            </p>
            <p className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <strong>Privacy Note:</strong> Badge eligibility is determined using encrypted data,
              preserving your privacy while still enabling achievements!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
