'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ethers } from 'ethers';
import type { FhevmInstance } from '@/fhevm/fhevmTypes';
import { FhevmDecryptionSignature } from '@/fhevm/FhevmDecryptionSignature';
import type { GenericStringStorage } from '@/fhevm/GenericStringStorage';

export type ClearValueType = {
  handle: string;
  clear: string | bigint;
};

// Dynamically load contract ABI and address (will be available after deploy + genabi)
async function loadContractInfo(): Promise<{ abi: any; address: string | undefined }> {
  try {
    const [abiModule, addressModule] = await Promise.all([
      import('@/abi/BambooHydraTrackerABI').catch(() => null),
      import('@/abi/addresses').catch(() => null),
    ]);

    return {
      abi: (abiModule as any)?.BambooHydraTrackerABI || [],
      address: (addressModule as any)?.BambooHydraTrackerAddress,
    };
  } catch {
    return { abi: [], address: undefined };
  }
}

export function useTracker(parameters: {
  instance: FhevmInstance | undefined;
  decryptionSignatureStorage: GenericStringStorage;
  chainId: number | undefined;
  signer: ethers.Signer | undefined;
  readonlyProvider: ethers.ContractRunner | undefined;
}) {
  const { instance, decryptionSignatureStorage, chainId, signer, readonlyProvider } = parameters;

  const [contractAddress, setContractAddress] = useState<string | undefined>(undefined);
  const [contractABI, setContractABI] = useState<any>([]);
  const [todayTotal, setTodayTotal] = useState<string | undefined>(undefined);
  const [clearTotal, setClearTotal] = useState<ClearValueType | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [message, setMessage] = useState('');

  const isLoadingRef = useRef(false);
  const isEncryptingRef = useRef(false);
  const isDecryptingRef = useRef(false);

  // Load contract info on mount
  useEffect(() => {
    loadContractInfo().then(({ abi, address }) => {
      setContractABI(abi);
      setContractAddress(address);
    });
  }, []);

  const isDeployed = useMemo(() => {
    return Boolean(contractAddress) && contractAddress !== ethers.ZeroAddress;
  }, [contractAddress]);

  const canGetTotal = useMemo(() => {
    return contractAddress && readonlyProvider && !isLoading;
  }, [contractAddress, readonlyProvider, isLoading]);

  const canLogIntake = useMemo(() => {
    return contractAddress && instance && signer && !isEncrypting;
  }, [contractAddress, instance, signer, isEncrypting]);

  const canDecrypt = useMemo(() => {
    return (
      contractAddress &&
      instance &&
      signer &&
      todayTotal &&
      todayTotal !== ethers.ZeroHash &&
      todayTotal !== clearTotal?.handle
    );
  }, [contractAddress, instance, signer, todayTotal, clearTotal]);

  const refreshTodayTotal = useCallback(() => {
    if (isLoadingRef.current || !contractAddress || !readonlyProvider) {
      return;
    }

    isLoadingRef.current = true;
    setIsLoading(true);

    const contract = new ethers.Contract(contractAddress, contractABI, readonlyProvider);

    contract
      .getTodayTotal()
      .then(([water, electrolytes]: [string, string]) => {
        console.log('[useTracker] getTodayTotal()=', water);
        setTodayTotal(water);
        isLoadingRef.current = false;
        setIsLoading(false);
      })
      .catch((e: any) => {
        setMessage('getTodayTotal() call failed: ' + e.message);
        isLoadingRef.current = false;
        setIsLoading(false);
      });
  }, [contractAddress, readonlyProvider]);

  const logIntake = useCallback(
    async (amount: number, electrolytes: number, beverageType: number) => {
      if (isEncryptingRef.current || !contractAddress || !instance || !signer) {
        return;
      }

      isEncryptingRef.current = true;
      setIsEncrypting(true);
      setMessage(`Encrypting ${amount}ml...`);

      try {
        await new Promise((resolve) => setTimeout(resolve, 100));

        const input = instance.createEncryptedInput(contractAddress, await signer.getAddress());
        input.add32(amount);
        input.add32(electrolytes);

        setMessage('Encrypting data...');
        const enc = await input.encrypt();

        setMessage('Submitting transaction...');
        const contract = new ethers.Contract(contractAddress, contractABI, signer);

        const tx = await contract.logIntake(
          enc.handles[0],
          enc.handles[1],
          enc.inputProof,
          beverageType
        );

        setMessage(`Waiting for tx: ${tx.hash}...`);
        const receipt = await tx.wait();

        setMessage(`Intake logged successfully! status=${receipt?.status}`);

        // Refresh total after successful log
        setTimeout(() => refreshTodayTotal(), 1000);
      } catch (error: any) {
        setMessage(`Failed to log intake: ${error.message}`);
      } finally {
        isEncryptingRef.current = false;
        setIsEncrypting(false);
      }
    },
    [contractAddress, instance, signer, refreshTodayTotal]
  );

  const decryptTodayTotal = useCallback(() => {
    if (isDecryptingRef.current || !contractAddress || !instance || !signer || !todayTotal) {
      return;
    }

    // Check if already decrypted
    if (todayTotal === clearTotal?.handle) {
      console.log('[useTracker] Already decrypted');
      return;
    }

    if (todayTotal === ethers.ZeroHash) {
      setMessage('No data to decrypt. Please log an intake first.');
      return;
    }

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage('Starting decryption...');

    const run = async () => {
      try {
        // Generate decryption signature
        setMessage('Generating decryption signature...');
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

        // Decrypt directly using the handle from getTodayTotal()
        // The handle should already be authorized from logIntake()
        setMessage('Calling userDecrypt...');
        console.log('[useTracker] Decrypting handle:', todayTotal);

        const res = await instance.userDecrypt(
          [{ handle: todayTotal, contractAddress }],
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );

        setMessage('Decryption completed!');

        setClearTotal({ handle: todayTotal, clear: res[todayTotal] });
        setMessage(`Today's total: ${res[todayTotal]} ml`);
      } catch (error: any) {
        console.error('[useTracker] Decryption failed:', error);
        
        // Check for specific error types
        if (error.message && error.message.includes('not authorized')) {
          setMessage('Not authorized to decrypt. This may happen if you haven\'t logged any intake yet, or the session expired. Try logging a new intake.');
        } else if (error.reason) {
          setMessage(`Decryption failed: ${error.reason}`);
        } else {
          setMessage(`Decryption failed: ${error.message}`);
        }
      } finally {
        isDecryptingRef.current = false;
        setIsDecrypting(false);
      }
    };

    run();
  }, [contractAddress, instance, signer, todayTotal, clearTotal, decryptionSignatureStorage]);

  useEffect(() => {
    refreshTodayTotal();
  }, [refreshTodayTotal]);

  return {
    contractAddress,
    isDeployed,
    canGetTotal,
    canLogIntake,
    canDecrypt,
    logIntake,
    decryptTodayTotal,
    refreshTodayTotal,
    todayTotal,
    clearTotal: clearTotal?.clear,
    isDecrypted: todayTotal === clearTotal?.handle,
    isLoading,
    isEncrypting,
    isDecrypting,
    message,
  };
}

