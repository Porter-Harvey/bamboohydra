#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const CONTRACTS_DIR = join(__dirname, '../../fhevm-hardhat-template/deployments');
const OUTPUT_DIR = join(__dirname, '../abi');

// Determine which network based on environment or existence
let network = 'localhost';
if (process.env.NETWORK === 'sepolia' || !existsSync(join(CONTRACTS_DIR, 'localhost'))) {
  network = 'sepolia';
}

const deploymentsPath = join(CONTRACTS_DIR, network);

if (!existsSync(deploymentsPath)) {
  console.error(`❌ Deployments not found for network: ${network}`);
  console.error(`   Looking in: ${deploymentsPath}`);
  console.error(`   Please deploy contracts first with: cd fhevm-hardhat-template && npx hardhat deploy --network ${network}`);
  process.exit(1);
}

// Create output directory
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

console.log(`📦 Generating ABIs from ${network} network...`);

// Contract names
const contracts = ['BambooHydraTracker', 'BambooHydraBadges'];

// Generate addresses file
const addresses = {};
for (const contractName of contracts) {
  const deploymentFile = join(deploymentsPath, `${contractName}.json`);
  if (existsSync(deploymentFile)) {
    const deployment = JSON.parse(readFileSync(deploymentFile, 'utf8'));
    addresses[contractName] = deployment.address;
  }
}

writeFileSync(
  join(OUTPUT_DIR, 'addresses.ts'),
  `// Auto-generated from deployments/${network}
export const addresses = ${JSON.stringify(addresses, null, 2)} as const;

export const BambooHydraTrackerAddress = addresses.BambooHydraTracker;
export const BambooHydraBadgesAddress = addresses.BambooHydraBadges;
`
);

console.log(`✅ Generated addresses.ts`);

// Generate ABI files
for (const contractName of contracts) {
  const deploymentFile = join(deploymentsPath, `${contractName}.json`);
  if (existsSync(deploymentFile)) {
    const deployment = JSON.parse(readFileSync(deploymentFile, 'utf8'));
    writeFileSync(
      join(OUTPUT_DIR, `${contractName}ABI.ts`),
      `// Auto-generated from deployments/${network}/${contractName}.json
export const ${contractName}ABI = ${JSON.stringify(deployment.abi, null, 2)} as const;
`
    );
    console.log(`✅ Generated ${contractName}ABI.ts`);
  }
}

console.log(`\n✨ ABI generation complete for network: ${network}`);

