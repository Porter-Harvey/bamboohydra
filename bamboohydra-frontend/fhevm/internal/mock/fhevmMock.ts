//////////////////////////////////////////////////////////////////////////
//
// WARNING!!
// ALWAYS USE DYNAMICALLY IMPORT THIS FILE TO AVOID INCLUDING THE ENTIRE 
// FHEVM MOCK LIB IN THE FINAL PRODUCTION BUNDLE!!
//
//////////////////////////////////////////////////////////////////////////

import { JsonRpcProvider, Contract } from 'ethers';
import { MockFhevmInstance } from '@fhevm/mock-utils';
import type { FhevmInstance } from '../../fhevmTypes';

let mockInstance: FhevmInstance | null = null;

export async function fhevmMockCreateInstance(parameters: {
  rpcUrl: string;
  chainId: number;
  metadata: {
    ACLAddress: `0x${string}`;
    InputVerifierAddress: `0x${string}`;
    KMSVerifierAddress: `0x${string}`;
  };
}): Promise<FhevmInstance> {
  // Reuse existing instance if already created
  if (mockInstance) {
    console.log('[fhevmMock] Reusing existing mock instance');
    return mockInstance;
  }

  console.log('[fhevmMock] Creating new mock instance with config:', {
    chainId: parameters.chainId,
    rpcUrl: parameters.rpcUrl,
    metadata: parameters.metadata,
  });

  const provider = new JsonRpcProvider(parameters.rpcUrl);
  
  // Query InputVerifier EIP712 domain for correct verifyingContract address
  const inputVerifierContract = new Contract(
    parameters.metadata.InputVerifierAddress,
    ['function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])'],
    provider
  );
  
  const domain = await inputVerifierContract.eip712Domain();
  const verifyingContractAddressInputVerification = domain[4]; // index 4 is verifyingContract
  const eip712ChainId = Number(domain[3]); // index 3 is chainId
  
  console.log('[fhevmMock] InputVerifier EIP712 domain:', {
    verifyingContract: verifyingContractAddressInputVerification,
    chainId: eip712ChainId,
  });
  
  // v0.3.0: MockFhevmInstance.create requires 4th parameter "properties"
  mockInstance = await MockFhevmInstance.create(
    provider,
    provider,
    {
      aclContractAddress: parameters.metadata.ACLAddress,
      chainId: parameters.chainId,
      gatewayChainId: eip712ChainId, // Use EIP712 domain chainId
      inputVerifierContractAddress: parameters.metadata.InputVerifierAddress,
      kmsContractAddress: parameters.metadata.KMSVerifierAddress,
      verifyingContractAddressDecryption: '0x5ffdaAB0373E62E2ea2944776209aEf29E631A64',
      verifyingContractAddressInputVerification: verifyingContractAddressInputVerification,
    },
    {
      // Required properties parameter for v0.3.0
      inputVerifierProperties: {},
      kmsVerifierProperties: {},
    }
  ) as unknown as FhevmInstance;

  console.log('[fhevmMock] Mock instance created successfully');
  return mockInstance;
}

export function getMockInstance(): FhevmInstance | null {
  return mockInstance;
}
