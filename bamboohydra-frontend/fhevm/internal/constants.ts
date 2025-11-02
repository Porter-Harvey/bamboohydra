// Network configurations
export const SEPOLIA_CHAIN_ID = 11155111;
export const LOCAL_CHAIN_ID = 31337;

// Relayer SDK URL (for production) - v0.3.0-5 UMD format
export const RELAYER_SDK_CDN_URL = 'https://cdn.zama.org/relayer-sdk-js/0.3.0-5/relayer-sdk-js.umd.cjs';
export const RELAYER_SDK_LOCAL_URL = '/relayer-sdk-js.umd.cjs';

// Storage keys
export const STORAGE_KEYS = {
  WALLET_CONNECTED: 'wallet.connected',
  WALLET_LAST_CONNECTOR_ID: 'wallet.lastConnectorId',
  WALLET_LAST_ACCOUNTS: 'wallet.lastAccounts',
  WALLET_LAST_CHAIN_ID: 'wallet.lastChainId',
  FHEVM_DECRYPTION_SIGNATURE_PREFIX: 'fhevm.decryptionSignature.',
} as const;

// Network names
export const NETWORK_NAMES: Record<number, string> = {
  [SEPOLIA_CHAIN_ID]: 'Sepolia',
  [LOCAL_CHAIN_ID]: 'Local',
};

