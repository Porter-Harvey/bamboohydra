import { ethers } from 'ethers';
import type { FhevmInstance } from './fhevmTypes';

export interface FhevmDecryptionSignature {
  privateKey: string;
  publicKey: string;
  signature: string;
  contractAddresses: `0x${string}`[];
  userAddress: string;
  startTimestamp: number;
  durationDays: number;
}

export class FhevmDecryptionSignature {
  static async loadOrSign(
    instance: FhevmInstance,
    contractAddresses: `0x${string}`[],
    signer: ethers.Signer,
    storage: { get: (key: string) => string | null; set: (key: string, value: string) => void }
  ): Promise<FhevmDecryptionSignature | null> {
    const userAddress = await signer.getAddress();
    const storageKey = `fhevm.decryptionSignature.${userAddress.toLowerCase()}`;

    // Try to load from storage
    const stored = storage.get(storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as FhevmDecryptionSignature;
        // Check if still valid (within duration)
        const now = Math.floor(Date.now() / 1000);
        const expiryTime = parsed.startTimestamp + parsed.durationDays * 24 * 60 * 60;
        if (now < expiryTime) {
          console.log('[FhevmDecryptionSignature] Using cached signature');
          return parsed;
        } else {
          console.log('[FhevmDecryptionSignature] Cached signature expired');
        }
      } catch (error) {
        console.warn('[FhevmDecryptionSignature] Failed to parse stored signature:', error);
      }
    }

    // Generate new signature
    try {
      console.log('[FhevmDecryptionSignature] Generating new keypair and signature');
      
      const { publicKey, privateKey } = instance.generateKeypair();
      const startTimestamp = Math.floor(Date.now() / 1000);
      const durationDays = 7;

      // Use instance.createEIP712 to generate correct EIP-712 structure
      const eip712 = instance.createEIP712(
        publicKey,
        contractAddresses,
        startTimestamp,
        durationDays
      );

      console.log('[FhevmDecryptionSignature] EIP-712 created, requesting signature from user...');

      // Sign using the generated EIP-712 structure
      const signature = await signer.signTypedData(
        eip712.domain,
        { [eip712.primaryType]: eip712.types[eip712.primaryType] },
        eip712.message
      );

      console.log('[FhevmDecryptionSignature] Signature obtained');

      const sig: FhevmDecryptionSignature = {
        privateKey,
        publicKey,
        signature,
        contractAddresses,
        userAddress,
        startTimestamp,
        durationDays,
      };

      // Store for future use
      storage.set(storageKey, JSON.stringify(sig));
      console.log('[FhevmDecryptionSignature] Signature cached');

      return sig;
    } catch (error) {
      console.error('[FhevmDecryptionSignature] Failed to generate decryption signature:', error);
      return null;
    }
  }
}
