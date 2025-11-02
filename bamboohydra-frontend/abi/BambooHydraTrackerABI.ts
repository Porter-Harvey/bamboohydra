// Auto-generated from deployments/sepolia/BambooHydraTracker.json
export const BambooHydraTrackerABI = [
  {
    "inputs": [],
    "name": "ZamaProtocolUnsupported",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "authorized",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "expiresAt",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "canViewRecords",
        "type": "bool"
      }
    ],
    "name": "AccessGranted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "authorized",
        "type": "address"
      }
    ],
    "name": "AccessRevoked",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "name": "GoalSet",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "dayKey",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "enum BambooHydraTracker.BeverageType",
        "name": "beverageType",
        "type": "uint8"
      }
    ],
    "name": "IntakeLogged",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "authorizations",
    "outputs": [
      {
        "internalType": "bool",
        "name": "active",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "expiresAt",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "canViewRecords",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "checkGoalCompletion",
    "outputs": [
      {
        "internalType": "ebool",
        "name": "hasMetGoal",
        "type": "bytes32"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "confidentialProtocolId",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "dayKey",
        "type": "uint256"
      }
    ],
    "name": "getDailyTotal",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "totalWater",
        "type": "bytes32"
      },
      {
        "internalType": "euint32",
        "name": "totalElectrolytes",
        "type": "bytes32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getGoal",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "waterGoal",
        "type": "bytes32"
      },
      {
        "internalType": "euint32",
        "name": "electrolytesGoal",
        "type": "bytes32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "index",
        "type": "uint256"
      }
    ],
    "name": "getRecord",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "amount",
        "type": "bytes32"
      },
      {
        "internalType": "euint32",
        "name": "electrolytes",
        "type": "bytes32"
      },
      {
        "internalType": "enum BambooHydraTracker.BeverageType",
        "name": "beverageType",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      }
    ],
    "name": "getRecordCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getTodayTotal",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "totalWater",
        "type": "bytes32"
      },
      {
        "internalType": "euint32",
        "name": "totalElectrolytes",
        "type": "bytes32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getTodayTotalAndAllow",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "totalWater",
        "type": "bytes32"
      },
      {
        "internalType": "euint32",
        "name": "totalElectrolytes",
        "type": "bytes32"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getWeeklyTotal",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "totalWater",
        "type": "bytes32"
      },
      {
        "internalType": "euint32",
        "name": "totalElectrolytes",
        "type": "bytes32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "authorized",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "expiresAt",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "canViewRecords",
        "type": "bool"
      }
    ],
    "name": "grantAccess",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "authorized",
        "type": "address"
      }
    ],
    "name": "isAuthorized",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "externalEuint32",
        "name": "encryptedAmount",
        "type": "bytes32"
      },
      {
        "internalType": "externalEuint32",
        "name": "encryptedElectrolytes",
        "type": "bytes32"
      },
      {
        "internalType": "bytes",
        "name": "inputProof",
        "type": "bytes"
      },
      {
        "internalType": "enum BambooHydraTracker.BeverageType",
        "name": "beverageType",
        "type": "uint8"
      }
    ],
    "name": "logIntake",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "authorized",
        "type": "address"
      }
    ],
    "name": "revokeAccess",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "externalEuint32",
        "name": "encryptedWaterGoal",
        "type": "bytes32"
      },
      {
        "internalType": "externalEuint32",
        "name": "encryptedElectrolytesGoal",
        "type": "bytes32"
      },
      {
        "internalType": "bytes",
        "name": "inputProof",
        "type": "bytes"
      }
    ],
    "name": "setGoal",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "userDailyAggregates",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "totalWater",
        "type": "bytes32"
      },
      {
        "internalType": "euint32",
        "name": "totalElectrolytes",
        "type": "bytes32"
      },
      {
        "internalType": "uint256",
        "name": "dayKey",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "recordCount",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "userGoals",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "dailyWaterGoal",
        "type": "bytes32"
      },
      {
        "internalType": "euint32",
        "name": "dailyElectrolytesGoal",
        "type": "bytes32"
      },
      {
        "internalType": "uint256",
        "name": "setAt",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "userRecords",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "amount",
        "type": "bytes32"
      },
      {
        "internalType": "euint32",
        "name": "electrolytes",
        "type": "bytes32"
      },
      {
        "internalType": "enum BambooHydraTracker.BeverageType",
        "name": "beverageType",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "dayKey",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
] as const;
