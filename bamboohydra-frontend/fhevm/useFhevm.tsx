'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ethers } from 'ethers';
import { createFhevmInstance } from './internal/fhevm';
import type { FhevmInstance, FhevmGoState } from './fhevmTypes';

export function useFhevm(parameters: {
  provider: ethers.Eip1193Provider | string | undefined;
  chainId: number | undefined;
  enabled?: boolean;
  initialMockChains?: Record<number, string>;
}): {
  instance: FhevmInstance | undefined;
  refresh: () => void;
  error: Error | undefined;
  status: FhevmGoState;
} {
  const { provider, chainId, initialMockChains, enabled = true } = parameters;

  const [instance, setInstance] = useState<FhevmInstance | undefined>(undefined);
  const [status, setStatus] = useState<FhevmGoState>('idle');
  const [error, setError] = useState<Error | undefined>(undefined);
  const [isRunning, setIsRunning] = useState<boolean>(enabled);
  const [providerChanged, setProviderChanged] = useState<number>(0);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const providerRef = useRef<ethers.Eip1193Provider | string | undefined>(provider);
  const chainIdRef = useRef<number | undefined>(chainId);

  const refresh = useCallback(() => {
    // Provider or chainId has changed. Abort immediately
    if (abortControllerRef.current) {
      providerRef.current = undefined;
      chainIdRef.current = undefined;

      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    providerRef.current = provider;
    chainIdRef.current = chainId;

    // Nullify instance immediately
    setInstance(undefined);
    setError(undefined);
    setStatus('idle');

    if (provider !== undefined) {
      // Force call main useEffect
      setProviderChanged((prev) => prev + 1);
    }
  }, [provider, chainId]);

  // Merge in main useEffect
  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    setIsRunning(enabled);
  }, [enabled]);

  // Main useEffect
  useEffect(() => {
    if (isRunning === false) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setInstance(undefined);
      setError(undefined);
      setStatus('idle');
      return;
    }

    if (isRunning === true) {
      if (providerRef.current === undefined) {
        setInstance(undefined);
        setError(undefined);
        setStatus('idle');
        return;
      }

      if (!abortControllerRef.current) {
        abortControllerRef.current = new AbortController();
      }

      setStatus('loading');
      setError(undefined);

      const thisSignal = abortControllerRef.current.signal;
      const thisProvider = providerRef.current;

      createFhevmInstance({
        signal: thisSignal,
        provider: thisProvider,
        mockChains: initialMockChains,
      })
        .then((i) => {
          console.log('[useFhevm] createFhevmInstance created!');
          if (thisSignal.aborted) return;

          if (thisProvider !== providerRef.current) {
            console.warn('[useFhevm] Provider changed during creation');
            return;
          }

          setInstance(i);
          setError(undefined);
          setStatus('ready');
        })
        .catch((e) => {
          // Ignore "cancelled" errors - they're expected when component unmounts
          if (thisSignal.aborted) {
            console.log('[useFhevm] Instance creation cancelled (expected on page change)');
            return;
          }

          if (thisProvider !== providerRef.current) {
            console.warn('[useFhevm] Provider changed during error');
            return;
          }

          console.error('[useFhevm] Error creating instance:', e);
          setInstance(undefined);
          setError(e);
          setStatus('error');
        });
    }
  }, [isRunning, providerChanged, initialMockChains]);

  return { instance, refresh, error, status };
}

