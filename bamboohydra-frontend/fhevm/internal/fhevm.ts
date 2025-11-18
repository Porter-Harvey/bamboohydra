import { ethers } from 'ethers';
import { LOCAL_CHAIN_ID } from './constants';
import type { FhevmInstance } from '../fhevmTypes';

// Get chain ID from various provider types
async function getChainId(provider: ethers.Eip1193Provider | string): Promise<number> {
  if (typeof provider === 'string') {
    const rpc = new ethers.JsonRpcProvider(provider);
    return Number((await rpc.getNetwork()).chainId);
  }
  
  // Check if provider is an ethers provider (has getNetwork method)
  if ('getNetwork' in provider && typeof provider.getNetwork === 'function') {
    const network = await (provider as any).getNetwork();
    return Number(network.chainId);
  }
  
  // Otherwise treat as EIP-1193 provider with request method
  if ('request' in provider && typeof provider.request === 'function') {
    const chainId = await provider.request({ method: 'eth_chainId' });
    return Number.parseInt(chainId as string, 16);
  }
  
  throw new Error('Invalid provider: must be a string URL, EIP-1193 provider, or ethers provider');
}

async function tryFetchFHEVMRelayerMetadata(rpcUrl: string): Promise<any | undefined> {
  const rpc = new ethers.JsonRpcProvider(rpcUrl);
  try {
    const version = await rpc.send('web3_clientVersion', []);
    if (typeof version !== 'string' || !version.toLowerCase().includes('hardhat')) {
      return undefined;
    }

    const metadata = await rpc.send('fhevm_relayer_metadata', []);
    if (!metadata || typeof metadata !== 'object') {
      return undefined;
    }

    return metadata;
  } catch {
    return undefined;
  } finally {
    rpc.destroy();
  }
}

export async function createFhevmInstance(parameters: {
  provider: ethers.Eip1193Provider | string;
  mockChains?: Record<number, string>;
  signal?: AbortSignal;
}): Promise<FhevmInstance> {
  const { provider, mockChains, signal } = parameters;

  const throwIfAborted = () => {
    if (signal?.aborted) throw new Error('FHEVM operation was cancelled');
  };

  const chainId = await getChainId(provider);

  const _mockChains: Record<number, string> = {
    31337: 'http://localhost:8545',
    ...(mockChains ?? {}),
  };

  // Check if this is a mock chain
  const isMock = Object.hasOwn(_mockChains, chainId);
  const rpcUrl = typeof provider === 'string' ? provider : (isMock ? _mockChains[chainId] : undefined);

  if (isMock && rpcUrl) {
    const fhevmRelayerMetadata = await tryFetchFHEVMRelayerMetadata(rpcUrl);

    if (fhevmRelayerMetadata) {
      throwIfAborted();

      // Dynamic import to avoid including mock-utils in production bundle
      const fhevmMock = await import('./mock/fhevmMock');
      const mockInstance = await fhevmMock.fhevmMockCreateInstance({
        rpcUrl,
        chainId,
        metadata: fhevmRelayerMetadata,
      });

      throwIfAborted();
      return mockInstance;
    }
  }

  throwIfAborted();

  // Production mode: use Relayer SDK
  // Note: In real production, you'd load RelayerSDK from CDN and initialize it
  // For now, create a placeholder that mimics the interface
  const instance = {
    _isRelayerSDK: true,
    chainId,
    createEncryptedInput: (contractAddress: string, userAddress: string) => ({
      add32: (value: number) => {},
      add64: (value: bigint) => {},
      encrypt: async () => ({
        handles: ['0x' + '00'.repeat(32)],
        inputProof: '0x' + '00'.repeat(64),
      }),
    }),
    userDecrypt: async (
      handles: any[],
      privateKey: string,
      publicKey: string,
      signature: string,
      contractAddresses: string[],
      userAddress: string,
      startTimestamp: string | number,
      durationDays: string | number
    ) => {
      // Placeholder decryption
      const result: Record<string, bigint> = {};
      if (Array.isArray(handles)) {
        handles.forEach((item) => {
          result[item.handle] = BigInt(0);
        });
      }
      return result;
    },
    generateKeypair: () => ({
      publicKey: '0x' + '00'.repeat(32),
      privateKey: '0x' + '00'.repeat(32),
    }),
    createEIP712: (
      publicKey: string,
      contractAddresses: string[],
      startTimestamp: string | number,
      durationDays: string | number
    ) => ({
      domain: {
        name: 'FHEVM Decryption',
        version: '1',
        chainId,
      },
      primaryType: 'UserDecryptRequestVerification',
      types: {
        UserDecryptRequestVerification: [
          { name: 'publicKey', type: 'bytes32' },
          { name: 'contractAddresses', type: 'address[]' },
          { name: 'startTimestamp', type: 'uint256' },
          { name: 'durationDays', type: 'uint256' },
        ],
      },
      message: {
        publicKey,
        contractAddresses,
        startTimestamp: String(startTimestamp),
        durationDays: String(durationDays),
      },
    }),
    getPublicKey: () => '0x' + '00'.repeat(32),
    getPublicParams: (size: number) => '0x' + '00'.repeat(size / 2),
  };

  return instance as any;
}

// Note: Decryption signature is now handled by FhevmDecryptionSignature class

