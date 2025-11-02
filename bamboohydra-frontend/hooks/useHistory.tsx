'use client';

import { useCallback, useEffect, useState, useRef } from 'react';
import { ethers } from 'ethers';
import type { FhevmInstance } from '@/fhevm/fhevmTypes';
import { FhevmDecryptionSignature } from '@/fhevm/FhevmDecryptionSignature';

interface HistoryRecord {
  index: number;
  amount: string; // encrypted handle
  electrolytes: string; // encrypted handle
  beverageType: number;
  timestamp: number;
  decryptedAmount?: bigint;
  decryptedElectrolytes?: bigint;
}

export function useHistory(parameters: {
  instance: FhevmInstance | undefined;
  decryptionSignatureStorage: { get: (key: string) => string | null; set: (key: string, value: string) => void };
  chainId: number | undefined;
  signer: ethers.Signer | undefined;
  readonlyProvider: ethers.BrowserProvider | undefined;
}) {
  const { instance, decryptionSignatureStorage, chainId, signer, readonlyProvider } = parameters;

  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [decryptingIndex, setDecryptingIndex] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [contractAddress, setContractAddress] = useState<string | undefined>(undefined);
  const [contractABI, setContractABI] = useState<any[]>([]);

  const isLoadingRef = useRef(false);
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
        console.error('[useHistory] Failed to load contract info:', error);
      }
    }

    loadContractInfo();
  }, []);

  const loadRecords = useCallback(async () => {
    if (isLoadingRef.current || !contractAddress || !readonlyProvider || !signer) {
      return;
    }

    isLoadingRef.current = true;
    setIsLoading(true);
    setMessage('Loading records...');

    try {
      const contract = new ethers.Contract(contractAddress, contractABI, readonlyProvider);
      const userAddress = await signer.getAddress();
      
      const recordCount = await contract.getRecordCount(userAddress);
      const count = Number(recordCount);

      if (count === 0) {
        setRecords([]);
        setMessage('No records found');
        return;
      }

      const recordPromises: Promise<HistoryRecord>[] = [];
      for (let i = 0; i < count; i++) {
        recordPromises.push(
          contract.getRecord(userAddress, i).then(([amount, electrolytes, beverageType, timestamp]: any) => ({
            index: i,
            amount,
            electrolytes,
            beverageType: Number(beverageType),
            timestamp: Number(timestamp),
          }))
        );
      }

      const loadedRecords = await Promise.all(recordPromises);
      setRecords(loadedRecords.reverse()); // Most recent first
      setMessage(`Loaded ${count} records`);
    } catch (error: any) {
      console.error('[useHistory] Failed to load records:', error);
      setMessage(`Failed to load records: ${error.message}`);
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
    }
  }, [contractAddress, contractABI, readonlyProvider, signer]);

  useEffect(() => {
    if (contractAddress && readonlyProvider && signer) {
      loadRecords();
    }
  }, [contractAddress, readonlyProvider, signer, loadRecords]);

  const decryptRecord = useCallback(
    async (index: number) => {
      if (isDecryptingRef.current || !contractAddress || !instance || !signer) {
        return;
      }

      const record = records.find((r) => r.index === index);
      if (!record) {
        setMessage('Record not found');
        return;
      }

      if (record.decryptedAmount !== undefined) {
        setMessage('Record already decrypted');
        return;
      }

      isDecryptingRef.current = true;
      setDecryptingIndex(index);
      setMessage('Decrypting record...');

      try {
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

        setMessage('Decrypting data...');
        console.log('[useHistory] Decrypting handles:', record.amount, record.electrolytes);

        const res = await instance.userDecrypt(
          [
            { handle: record.amount, contractAddress },
            { handle: record.electrolytes, contractAddress },
          ],
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );

        const decryptedAmount = res[record.amount];
        const decryptedElectrolytes = res[record.electrolytes];

        setRecords((prev) =>
          prev.map((r) =>
            r.index === index
              ? { ...r, decryptedAmount, decryptedElectrolytes }
              : r
          )
        );

        setMessage(`Record decrypted: ${decryptedAmount} ml water, ${decryptedElectrolytes} mg electrolytes`);
      } catch (error: any) {
        console.error('[useHistory] Decryption failed:', error);
        setMessage(`Decryption failed: ${error.message}`);
      } finally {
        isDecryptingRef.current = false;
        setDecryptingIndex(null);
      }
    },
    [contractAddress, instance, signer, records, decryptionSignatureStorage]
  );

  return {
    records,
    isLoading,
    decryptingIndex,
    message,
    loadRecords,
    decryptRecord,
    isDeployed: !!contractAddress,
  };
}

