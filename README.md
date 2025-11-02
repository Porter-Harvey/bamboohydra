# BambooHydra - Privacy-Preserving Hydration Tracker

BambooHydra is a fully homomorphic encryption (FHE) enabled dApp for tracking daily hydration intake while maintaining complete privacy. Built with FHEVM, users can log encrypted water and electrolyte intake, set encrypted goals, and track progress without exposing sensitive health data.

## Features

- 🔐 **End-to-End Encryption**: All hydration data is encrypted on-chain using FHEVM
- 💧 **Intake Logging**: Record water and electrolyte consumption with encrypted values
- 🎯 **Goal Setting**: Set and track encrypted daily hydration goals
- 📊 **Progress Tracking**: View encrypted totals and progress percentages
- 📜 **History**: Access historical intake records with on-demand decryption
- 🏆 **Badges**: Earn achievements based on hydration milestones
- 🔑 **Authorization Management**: Control access permissions for third-party services

## Project Structure

```
.
├── fhevm-hardhat-template/    # Smart contracts, deployment, and tests
│   ├── contracts/             # Solidity contracts
│   ├── deploy/                # Deployment scripts
│   ├── test/                  # Contract tests
│   └── tasks/                 # Hardhat tasks
└── bamboohydra-frontend/      # Next.js frontend application
    ├── app/                   # Next.js app router pages
    ├── components/            # React components
    ├── hooks/                 # Custom React hooks
    ├── fhevm/                 # FHEVM integration utilities
    └── abi/                   # Contract ABIs and addresses
```

## Tech Stack

- **Smart Contracts**: Solidity 0.8.27 with FHEVM
- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS
- **Wallet**: MetaMask with EIP-6963 support
- **FHE Operations**: @fhevm/mock-utils (local) / @zama-fhe/relayer-sdk (production)

## Quick Start

### Prerequisites

- Node.js 20+
- npm or yarn
- MetaMask or compatible wallet

### Local Development (Mock Mode)

1. **Start Hardhat node** (in `fhevm-hardhat-template/`):
   ```bash
   cd fhevm-hardhat-template
   npm install
   npx hardhat node
   ```

2. **Deploy contracts** (in a new terminal):
   ```bash
   cd fhevm-hardhat-template
   npx hardhat deploy --network localhost
   ```

3. **Generate ABIs**:
   ```bash
   cd bamboohydra-frontend
   npm install
   node scripts/genabi.mjs
   ```

4. **Start frontend** (in mock mode):
   ```bash
   npm run dev:mock
   ```

### Production Deployment (Sepolia Testnet)

1. **Set up environment variables** (in `fhevm-hardhat-template/`):
   ```bash
   npx hardhat vars set INFURA_API_KEY
   npx hardhat vars set ETHERSCAN_API_KEY
   npx hardhat vars set MNEMONIC
   ```

2. **Deploy to Sepolia**:
   ```bash
   npx hardhat deploy --network sepolia
   ```

3. **Generate ABIs from Sepolia deployments**:
   ```bash
   cd bamboohydra-frontend
   node scripts/genabi.mjs
   ```

4. **Start frontend** (production mode):
   ```bash
   npm run dev
   ```

## Smart Contracts

### BambooHydraTracker

Main contract for logging intake and tracking encrypted aggregates.

**Key Functions**:
- `logIntake(encryptedAmount, encryptedElectrolytes, inputProof)`: Log encrypted water and electrolyte intake
- `setGoal(encryptedDailyWaterGoal, encryptedDailyElectrolyteGoal)`: Set encrypted daily goals
- `getTodayTotal()`: Get encrypted totals for today
- `checkGoalCompletion()`: Check if daily goals are met (encrypted comparison)

### BambooHydraBadges

Contract for managing achievement badges based on hydration milestones.

## Frontend Development

### Available Scripts

- `npm run dev:mock`: Start dev server with local Hardhat node detection and mock FHEVM
- `npm run dev`: Start dev server with production Relayer SDK
- `npm run build`: Build static export
- `npm run check:static`: Validate static export compliance

### Architecture

- **Wallet Integration**: EIP-6963 compatible wallet connection with silent reconnection
- **FHEVM Management**: Dynamic instance creation based on network (mock vs production)
- **State Management**: React hooks for wallet, FHEVM, and contract interactions
- **Static Export**: Fully static Next.js export for deployment

## Security Considerations

- All user data is encrypted using FHEVM before being sent on-chain
- Decryption requires explicit user authorization via EIP-712 signatures
- Access Control Lists (ACL) manage on-chain decryption permissions
- No sensitive data is stored in plaintext on-chain or in local storage

## License

See LICENSE files in respective directories.

## Acknowledgments

Built with [FHEVM](https://docs.zama.ai/fhevm) by Zama.


