// Auto-generated from deployments/sepolia/BambooHydraBadges.json
export const BambooHydraBadgesABI = [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_tracker",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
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
        "indexed": false,
        "internalType": "enum BambooHydraBadges.BadgeType",
        "name": "badgeType",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "name": "BadgeClaimed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "name": "ThresholdsSet",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "enum BambooHydraBadges.BadgeType",
        "name": "badgeType",
        "type": "uint8"
      }
    ],
    "name": "claimDailyStreakBadge",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "claimHydrationHeroBadge",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "claimWeeklyGoalBadge",
    "outputs": [],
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
    "inputs": [],
    "name": "dailyGoalThreshold",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "",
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
      }
    ],
    "name": "getBadgeCount",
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
        "internalType": "enum BambooHydraBadges.BadgeType",
        "name": "badgeType",
        "type": "uint8"
      }
    ],
    "name": "getBadgeStatus",
    "outputs": [
      {
        "internalType": "bool",
        "name": "claimed",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "earnedAt",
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
    "name": "getUserBadges",
    "outputs": [
      {
        "internalType": "bool",
        "name": "hasDailyStreak7",
        "type": "bool"
      },
      {
        "internalType": "bool",
        "name": "hasDailyStreak30",
        "type": "bool"
      },
      {
        "internalType": "bool",
        "name": "hasDailyStreak90",
        "type": "bool"
      },
      {
        "internalType": "bool",
        "name": "hasWeeklyGoal",
        "type": "bool"
      },
      {
        "internalType": "bool",
        "name": "hasHydrationHero",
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
        "name": "encryptedDailyThreshold",
        "type": "bytes32"
      },
      {
        "internalType": "externalEuint32",
        "name": "encryptedWeeklyThreshold",
        "type": "bytes32"
      },
      {
        "internalType": "bytes",
        "name": "inputProof",
        "type": "bytes"
      }
    ],
    "name": "setThresholds",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "tracker",
    "outputs": [
      {
        "internalType": "contract BambooHydraTracker",
        "name": "",
        "type": "address"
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
    "name": "userBadgeCount",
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
        "name": "",
        "type": "address"
      },
      {
        "internalType": "enum BambooHydraBadges.BadgeType",
        "name": "",
        "type": "uint8"
      }
    ],
    "name": "userBadges",
    "outputs": [
      {
        "internalType": "enum BambooHydraBadges.BadgeType",
        "name": "badgeType",
        "type": "uint8"
      },
      {
        "internalType": "uint256",
        "name": "earnedAt",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "claimed",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "weeklyGoalThreshold",
    "outputs": [
      {
        "internalType": "euint32",
        "name": "",
        "type": "bytes32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
] as const;
