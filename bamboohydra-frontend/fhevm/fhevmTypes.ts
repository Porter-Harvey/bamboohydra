// FHEVM instance type definition
export type FhevmInstance = any; // Actual type from @zama-fhe/relayer-sdk or mock-utils

export type FhevmInstanceConfig = {
  network: any;
  publicKey: string;
  publicParams: string;
  aclContractAddress: string;
  kmsVerifierAddress: string;
  inputVerifierAddress: string;
};

export type FhevmGoState = "idle" | "loading" | "ready" | "error";

