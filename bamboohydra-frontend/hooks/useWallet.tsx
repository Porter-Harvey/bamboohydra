'use client';

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { ethers } from 'ethers';
import { STORAGE_KEYS, LOCAL_CHAIN_ID, SEPOLIA_CHAIN_ID } from '@/fhevm/internal/constants';

// Wallet context for managing Ethereum wallet connections
interface WalletContextValue {
  account: string | null;
  chainId: number | null;
  provider: ethers.BrowserProvider | null;
  signer: ethers.Signer | null;
  isConnected: boolean;
  isConnecting: boolean;
  error: Error | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchNetwork: (targetChainId: number) => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const isConnected = account !== null;

  const updateConnectionState = useCallback(async (accounts: string[], currentChainId: number, ethProvider: ethers.BrowserProvider) => {
    if (accounts.length === 0) {
      setAccount(null);
      setSigner(null);
      return;
    }

    const newAccount = accounts[0];
    setAccount(newAccount);

    try {
      const newSigner = await ethProvider.getSigner();
      setSigner(newSigner);
    } catch (error) {
      console.error('Failed to get signer:', error);
    }

    // Persist connection state
    localStorage.setItem(STORAGE_KEYS.WALLET_CONNECTED, 'true');
    localStorage.setItem(STORAGE_KEYS.WALLET_LAST_ACCOUNTS, JSON.stringify(accounts));
    localStorage.setItem(STORAGE_KEYS.WALLET_LAST_CHAIN_ID, currentChainId.toString());
  }, []); // No dependencies - receives provider as parameter

  const silentReconnect = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) return;

    const wasConnected = localStorage.getItem(STORAGE_KEYS.WALLET_CONNECTED) === 'true';
    if (!wasConnected) return;

    try {
      const ethProvider = new ethers.BrowserProvider(window.ethereum);
      setProvider(ethProvider);

      // Use eth_accounts (silent, no popup)
      const accounts = await ethProvider.send('eth_accounts', []);
      
      if (accounts.length > 0) {
        const network = await ethProvider.getNetwork();
        const currentChainId = Number(network.chainId);
        setChainId(currentChainId);
        
        await updateConnectionState(accounts, currentChainId, ethProvider);
        console.log('✅ Wallet reconnected silently');
      } else {
        // No accounts returned, clear persistence
        localStorage.removeItem(STORAGE_KEYS.WALLET_CONNECTED);
      }
    } catch (err) {
      console.error('Silent reconnect failed:', err);
      localStorage.removeItem(STORAGE_KEYS.WALLET_CONNECTED);
    }
  }, [updateConnectionState]); // updateConnectionState is now stable

  const connect = async () => {
    if (!window.ethereum) {
      setError(new Error('Please install MetaMask'));
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      const ethProvider = new ethers.BrowserProvider(window.ethereum);
      setProvider(ethProvider);

      // Use eth_requestAccounts (shows popup)
      const accounts = await ethProvider.send('eth_requestAccounts', []);
      
      const network = await ethProvider.getNetwork();
      const currentChainId = Number(network.chainId);
      setChainId(currentChainId);

      await updateConnectionState(accounts, currentChainId, ethProvider);
    } catch (err) {
      console.error('Connection failed:', err);
      setError(err as Error);
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    setAccount(null);
    setChainId(null);
    setSigner(null);
    
    // Clear all persistence
    localStorage.removeItem(STORAGE_KEYS.WALLET_CONNECTED);
    localStorage.removeItem(STORAGE_KEYS.WALLET_LAST_ACCOUNTS);
    localStorage.removeItem(STORAGE_KEYS.WALLET_LAST_CHAIN_ID);
    localStorage.removeItem(STORAGE_KEYS.WALLET_LAST_CONNECTOR_ID);
    
    // Clear decryption signatures
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(STORAGE_KEYS.FHEVM_DECRYPTION_SIGNATURE_PREFIX)) {
        localStorage.removeItem(key);
      }
    }
  };

  const switchNetwork = async (targetChainId: number) => {
    if (!window.ethereum) return;

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }],
      });
    } catch (err: any) {
      // Handle chain not added error
      if (err.code === 4902) {
        console.error('Network not added to wallet');
      }
      throw err;
    }
  };

  // Event listeners
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts: string[]) => {
      console.log('accountsChanged event:', accounts);
      if (accounts.length === 0) {
        disconnect();
      } else if (provider) {
        await updateConnectionState(accounts, chainId || LOCAL_CHAIN_ID, provider);
      }
    };

    const handleChainChanged = (chainIdHex: string) => {
      console.log('chainChanged event:', chainIdHex);
      const newChainId = parseInt(chainIdHex, 16);
      setChainId(newChainId);
      localStorage.setItem(STORAGE_KEYS.WALLET_LAST_CHAIN_ID, newChainId.toString());
      // Reload to reinitialize FHEVM with new chain
      window.location.reload();
    };

    const handleDisconnect = () => {
      console.log('disconnect event');
      disconnect();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);
    window.ethereum.on('disconnect', handleDisconnect);

    return () => {
      window.ethereum?.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener('chainChanged', handleChainChanged);
      window.ethereum?.removeListener('disconnect', handleDisconnect);
    };
  }, [chainId, provider, updateConnectionState]);

  // Separate effect for silent reconnect (only once on mount)
  useEffect(() => {
    silentReconnect();
  }, [silentReconnect]);

  return (
    <WalletContext.Provider
      value={{
        account,
        chainId,
        provider,
        signer,
        isConnected,
        isConnecting,
        error,
        connect,
        disconnect,
        switchNetwork,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
}

// Extend Window type for ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

