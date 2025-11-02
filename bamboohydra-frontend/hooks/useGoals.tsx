'use client';

import { useCallback, useEffect, useState, useRef } from 'react';
import { ethers } from 'ethers';
import type { FhevmInstance } from '@/fhevm/fhevmTypes';
import { FhevmDecryptionSignature } from '@/fhevm/FhevmDecryptionSignature';

export function useGoals(parameters: {
  instance: FhevmInstance | undefined;
  decryptionSignatureStorage: { get: (key: string) => string | null; set: (key: string, value: string) => void };
  chainId: number | undefined;
  signer: ethers.Signer | undefined;
  readonlyProvider: ethers.BrowserProvider | undefined;
}) {
  const { instance, decryptionSignatureStorage, chainId, signer, readonlyProvider } = parameters;

  const [goalHandles, setGoalHandles] = useState<{ water: string; electrolytes: string } | null>(null);
  const [decryptedGoals, setDecryptedGoals] = useState<{ water: bigint; electrolytes: bigint } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSettingGoal, setIsSettingGoal] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [message, setMessage] = useState('');
  const [contractAddress, setContractAddress] = useState<string | undefined>(undefined);
  const [contractABI, setContractABI] = useState<any[]>([]);

  const isLoadingRef = useRef(false);
  const isSettingGoalRef = useRef(false);
  const isDecryptingRef = useRef(false);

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
        console.error('[useGoals] Failed to load contract info:', error);
      }
    }

    loadContractInfo();
  }, []);

  const loadGoals = useCallback(async () => {
    if (isLoadingRef.current || !contractAddress || !readonlyProvider || !signer) {
      return;
    }

    isLoadingRef.current = true;
    setIsLoading(true);

    try {
      const contract = new ethers.Contract(contractAddress, contractABI, readonlyProvider);
      const [waterGoal, electrolytesGoal] = await contract.getGoal();

      if (waterGoal === ethers.ZeroHash || !waterGoal) {
        setGoalHandles(null);
        setMessage('No goals set yet');
      } else {
        setGoalHandles({ water: waterGoal, electrolytes: electrolytesGoal });
        setMessage('Goals loaded');
      }
    } catch (error: any) {
      console.error('[useGoals] Failed to load goals:', error);
      setMessage(`Failed to load goals: ${error.message}`);
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
    }
  }, [contractAddress, contractABI, readonlyProvider, signer]);

  const setGoal = useCallback(
    async (waterGoal: number, electrolytesGoal: number) => {
      if (isSettingGoalRef.current || !contractAddress || !instance || !signer) {
        return;
      }

      isSettingGoalRef.current = true;
      setIsSettingGoal(true);
      setMessage(`Setting goals...`);

      try {
        const input = instance.createEncryptedInput(contractAddress, await signer.getAddress());
        input.add32(waterGoal);
        input.add32(electrolytesGoal);

        setMessage('Encrypting goals...');
        const enc = await input.encrypt();

        setMessage('Submitting transaction...');
        const contract = new ethers.Contract(contractAddress, contractABI, signer);

        const tx = await contract.setGoal(enc.handles[0], enc.handles[1], enc.inputProof);

        setMessage(`Waiting for tx: ${tx.hash}...`);
        await tx.wait();

        setMessage('Goals set successfully!');
        setTimeout(() => loadGoals(), 1000);
      } catch (error: any) {
        setMessage(`Failed to set goals: ${error.message}`);
      } finally {
        isSettingGoalRef.current = false;
        setIsSettingGoal(false);
      }
    },
    [contractAddress, contractABI, instance, signer, loadGoals]
  );

  const decryptGoals = useCallback(async () => {
    if (isDecryptingRef.current || !contractAddress || !instance || !signer || !goalHandles) {
      return;
    }

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage('Decrypting goals...');

    try {
      const sig = await FhevmDecryptionSignature.loadOrSign(
        instance,
        [contractAddress as `0x${string}`],
        signer,
        decryptionSignatureStorage
      );

      if (!sig) {
        setMessage('Unable to build FHEVM decryption signature');
        return;
      }

      const res = await instance.userDecrypt(
        [
          { handle: goalHandles.water, contractAddress },
          { handle: goalHandles.electrolytes, contractAddress },
        ],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );

      setDecryptedGoals({
        water: res[goalHandles.water],
        electrolytes: res[goalHandles.electrolytes],
      });
      setMessage('Goals decrypted successfully');
    } catch (error: any) {
      console.error('[useGoals] Decryption failed:', error);
      setMessage(`Decryption failed: ${error.message}`);
    } finally {
      isDecryptingRef.current = false;
      setIsDecrypting(false);
    }
  }, [contractAddress, instance, signer, goalHandles, decryptionSignatureStorage]);

  useEffect(() => {
    if (contractAddress && readonlyProvider && signer) {
      loadGoals();
    }
  }, [contractAddress, readonlyProvider, signer, loadGoals]);

  return {
    goalHandles,
    decryptedGoals,
    isLoading,
    isSettingGoal,
    isDecrypting,
    message,
    setGoal,
    loadGoals,
    decryptGoals,
    hasGoals: !!goalHandles,
    isDeployed: !!contractAddress,
  };
}



