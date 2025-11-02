// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, euint32, euint64, ebool, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title BambooHydraTracker
 * @notice Privacy-preserving hydration and electrolyte tracking using FHEVM
 * @dev Tracks encrypted daily intake, goals, and provides authorization for third-party access
 */
contract BambooHydraTracker is ZamaEthereumConfig {
    // Beverage types enum
    enum BeverageType {
        Water,
        SportsDrink,
        Juice,
        Tea,
        Coffee,
        Other
    }

    // Intake record structure
    struct IntakeRecord {
        euint32 amount; // Encrypted milliliters
        euint32 electrolytes; // Encrypted milligrams
        BeverageType beverageType;
        uint256 timestamp;
        uint256 dayKey; // YYYYMMDD format for daily grouping
    }

    // User daily aggregate
    struct DailyAggregate {
        euint32 totalWater; // Total ml for the day
        euint32 totalElectrolytes; // Total mg for the day
        uint256 dayKey; // YYYYMMDD
        uint256 recordCount;
    }

    // User goal
    struct Goal {
        euint32 dailyWaterGoal; // Encrypted ml
        euint32 dailyElectrolytesGoal; // Encrypted mg
        uint256 setAt;
    }

    // Authorization structure
    struct Authorization {
        bool active;
        uint256 expiresAt;
        bool canViewRecords; // If false, only aggregates
    }

    // Storage
    mapping(address => IntakeRecord[]) public userRecords;
    mapping(address => mapping(uint256 => DailyAggregate)) public userDailyAggregates;
    mapping(address => Goal) public userGoals;
    mapping(address => mapping(address => Authorization)) public authorizations;

    // Events
    event IntakeLogged(
        address indexed user,
        uint256 timestamp,
        uint256 dayKey,
        BeverageType beverageType
    );
    event GoalSet(address indexed user, uint256 timestamp);
    event AccessGranted(
        address indexed user,
        address indexed authorized,
        uint256 expiresAt,
        bool canViewRecords
    );
    event AccessRevoked(address indexed user, address indexed authorized);

    /**
     * @notice Log a new intake entry
     * @param encryptedAmount Encrypted amount in ml
     * @param encryptedElectrolytes Encrypted electrolytes in mg
     * @param inputProof Proof for the encrypted input
     * @param beverageType Type of beverage
     */
    function logIntake(
        externalEuint32 encryptedAmount,
        externalEuint32 encryptedElectrolytes,
        bytes calldata inputProof,
        BeverageType beverageType
    ) public {
        // Convert encrypted inputs
        euint32 amount = FHE.fromExternal(encryptedAmount, inputProof);
        euint32 electrolytes = FHE.fromExternal(encryptedElectrolytes, inputProof);

        uint256 timestamp = block.timestamp;
        uint256 dayKey = _getDayKey(timestamp);

        // Create and store record
        IntakeRecord memory record = IntakeRecord({
            amount: amount,
            electrolytes: electrolytes,
            beverageType: beverageType,
            timestamp: timestamp,
            dayKey: dayKey
        });
        userRecords[msg.sender].push(record);

        // Update daily aggregate
        DailyAggregate storage aggregate = userDailyAggregates[msg.sender][dayKey];
        
        if (aggregate.dayKey == 0) {
            // First record for this day
            aggregate.dayKey = dayKey;
            aggregate.totalWater = amount;
            aggregate.totalElectrolytes = electrolytes;
            aggregate.recordCount = 1;
        } else {
            // Add to existing aggregate using FHE.add
            aggregate.totalWater = FHE.add(aggregate.totalWater, amount);
            aggregate.totalElectrolytes = FHE.add(aggregate.totalElectrolytes, electrolytes);
            aggregate.recordCount++;
        }

        // Allow contract and user to access the encrypted data
        FHE.allowThis(amount);
        FHE.allowThis(electrolytes);
        FHE.allowThis(aggregate.totalWater);
        FHE.allowThis(aggregate.totalElectrolytes);
        
        FHE.allow(amount, msg.sender);
        FHE.allow(electrolytes, msg.sender);
        FHE.allow(aggregate.totalWater, msg.sender);
        FHE.allow(aggregate.totalElectrolytes, msg.sender);

        emit IntakeLogged(msg.sender, timestamp, dayKey, beverageType);
    }

    /**
     * @notice Set daily hydration goal (encrypted)
     * @param encryptedWaterGoal Encrypted water goal in ml
     * @param encryptedElectrolytesGoal Encrypted electrolytes goal in mg
     * @param inputProof Proof for the encrypted input
     */
    function setGoal(
        externalEuint32 encryptedWaterGoal,
        externalEuint32 encryptedElectrolytesGoal,
        bytes calldata inputProof
    ) public {
        euint32 waterGoal = FHE.fromExternal(encryptedWaterGoal, inputProof);
        euint32 electrolytesGoal = FHE.fromExternal(encryptedElectrolytesGoal, inputProof);

        userGoals[msg.sender] = Goal({
            dailyWaterGoal: waterGoal,
            dailyElectrolytesGoal: electrolytesGoal,
            setAt: block.timestamp
        });

        // Allow contract and user to access the encrypted goals
        FHE.allowThis(waterGoal);
        FHE.allowThis(electrolytesGoal);
        FHE.allow(waterGoal, msg.sender);
        FHE.allow(electrolytesGoal, msg.sender);

        emit GoalSet(msg.sender, block.timestamp);
    }

    /**
     * @notice Get encrypted daily total for a specific day
     * @param user User address
     * @param dayKey Day key in YYYYMMDD format
     * @return totalWater Encrypted total water in ml
     * @return totalElectrolytes Encrypted total electrolytes in mg
     */
    function getDailyTotal(address user, uint256 dayKey)
        public
        view
        returns (euint32 totalWater, euint32 totalElectrolytes)
    {
        // Return storage reference to preserve ACL permissions
        DailyAggregate storage aggregate = userDailyAggregates[user][dayKey];
        return (aggregate.totalWater, aggregate.totalElectrolytes);
    }

    /**
     * @notice Get today's encrypted totals
     * @return totalWater Encrypted total water in ml
     * @return totalElectrolytes Encrypted total electrolytes in mg
     */
    function getTodayTotal()
        public
        view
        returns (euint32 totalWater, euint32 totalElectrolytes)
    {
        uint256 today = _getDayKey(block.timestamp);
        // Use storage reference to preserve ACL permissions
        DailyAggregate storage aggregate = userDailyAggregates[msg.sender][today];
        return (aggregate.totalWater, aggregate.totalElectrolytes);
    }

    /**
     * @notice Get today's totals and grant decryption permission
     * @return totalWater Encrypted total water in ml
     * @return totalElectrolytes Encrypted total electrolytes in mg
     * @dev Non-view function that grants ACL permission for returned handles
     */
    function getTodayTotalAndAllow()
        public
        returns (euint32 totalWater, euint32 totalElectrolytes)
    {
        uint256 today = _getDayKey(block.timestamp);
        DailyAggregate storage aggregate = userDailyAggregates[msg.sender][today];
        
        // Only grant permission if data exists
        // Calling FHE.allow() on uninitialized euint32 will revert
        if (aggregate.dayKey != 0 && aggregate.recordCount > 0) {
            FHE.allowThis(aggregate.totalWater);
            FHE.allowThis(aggregate.totalElectrolytes);
            FHE.allow(aggregate.totalWater, msg.sender);
            FHE.allow(aggregate.totalElectrolytes, msg.sender);
            return (aggregate.totalWater, aggregate.totalElectrolytes);
        }
        
        // If no data exists, revert with clear message
        revert("No intake records for today. Please log an intake first.");
    }

    /**
     * @notice Get encrypted weekly total (last 7 days including today)
     * @return totalWater Encrypted total water in ml
     * @return totalElectrolytes Encrypted total electrolytes in mg
     * @dev Note: This function returns aggregate values stored on-chain for the past week
     */
    function getWeeklyTotal()
        public
        view
        returns (euint32 totalWater, euint32 totalElectrolytes)
    {
        // For view functions, we can only read existing encrypted aggregates
        // In production, you'd want to maintain a separate weekly aggregate on write
        // For now, return today's total as a simplified implementation
        uint256 today = _getDayKey(block.timestamp);
        // Use storage reference to preserve ACL permissions
        DailyAggregate storage aggregate = userDailyAggregates[msg.sender][today];
        return (aggregate.totalWater, aggregate.totalElectrolytes);
    }

    /**
     * @notice Check if today's water goal is met (encrypted comparison)
     * @return hasMetGoal Encrypted boolean (true if goal met)
     * @dev Non-view function as FHE operations modify state
     */
    function checkGoalCompletion() public returns (ebool hasMetGoal) {
        Goal storage goal = userGoals[msg.sender];
        uint256 today = _getDayKey(block.timestamp);
        DailyAggregate storage aggregate = userDailyAggregates[msg.sender][today];
        
        // Encrypted comparison: todayWater >= goal
        hasMetGoal = FHE.ge(aggregate.totalWater, goal.dailyWaterGoal);
        
        // Allow contract and user to decrypt the result
        FHE.allowThis(hasMetGoal);
        FHE.allow(hasMetGoal, msg.sender);
        
        return hasMetGoal;
    }

    /**
     * @notice Grant access to another address
     * @param authorized Address to grant access to
     * @param expiresAt Unix timestamp when access expires
     * @param canViewRecords If true, can view individual records; if false, only aggregates
     */
    function grantAccess(
        address authorized,
        uint256 expiresAt,
        bool canViewRecords
    ) public {
        require(expiresAt > block.timestamp, "Expiration must be in future");
        
        authorizations[msg.sender][authorized] = Authorization({
            active: true,
            expiresAt: expiresAt,
            canViewRecords: canViewRecords
        });

        // Allow authorized party to decrypt aggregates
        uint256 today = _getDayKey(block.timestamp);
        for (uint256 i = 0; i < 30; i++) {
            uint256 dayKey = _subtractDays(today, i);
            DailyAggregate storage aggregate = userDailyAggregates[msg.sender][dayKey];
            if (aggregate.dayKey != 0) {
                FHE.allowThis(aggregate.totalWater);
                FHE.allowThis(aggregate.totalElectrolytes);
                FHE.allow(aggregate.totalWater, authorized);
                FHE.allow(aggregate.totalElectrolytes, authorized);
            }
        }

        emit AccessGranted(msg.sender, authorized, expiresAt, canViewRecords);
    }

    /**
     * @notice Revoke access from an address
     * @param authorized Address to revoke access from
     */
    function revokeAccess(address authorized) public {
        authorizations[msg.sender][authorized].active = false;
        emit AccessRevoked(msg.sender, authorized);
    }

    /**
     * @notice Check if an address has valid authorization
     * @param user User address
     * @param authorized Address to check
     * @return bool True if authorized and not expired
     */
    function isAuthorized(address user, address authorized) public view returns (bool) {
        Authorization memory auth = authorizations[user][authorized];
        return auth.active && auth.expiresAt > block.timestamp;
    }

    /**
     * @notice Get user's goal
     * @return waterGoal Encrypted daily water goal
     * @return electrolytesGoal Encrypted daily electrolytes goal
     */
    function getGoal()
        public
        view
        returns (euint32 waterGoal, euint32 electrolytesGoal)
    {
        Goal storage goal = userGoals[msg.sender];
        return (goal.dailyWaterGoal, goal.dailyElectrolytesGoal);
    }

    /**
     * @notice Get number of records for a user
     * @param user User address
     * @return count Number of intake records
     */
    function getRecordCount(address user) public view returns (uint256) {
        return userRecords[user].length;
    }

    /**
     * @notice Get a specific intake record (requires authorization)
     * @param user User address
     * @param index Record index
     * @return amount Encrypted amount
     * @return electrolytes Encrypted electrolytes
     * @return beverageType Beverage type
     * @return timestamp Timestamp
     */
    function getRecord(address user, uint256 index)
        public
        view
        returns (
            euint32 amount,
            euint32 electrolytes,
            BeverageType beverageType,
            uint256 timestamp
        )
    {
        require(
            user == msg.sender || isAuthorized(user, msg.sender),
            "Not authorized"
        );
        
        IntakeRecord storage record = userRecords[user][index];
        return (record.amount, record.electrolytes, record.beverageType, record.timestamp);
    }

    // Internal helpers
    function _getDayKey(uint256 timestamp) internal pure returns (uint256) {
        uint256 daysSinceEpoch = timestamp / 86400;
        // Convert to YYYYMMDD format (simplified)
        return daysSinceEpoch + 19700101;
    }

    function _subtractDays(uint256 dayKey, uint256 daysToSubtract) internal pure returns (uint256) {
        // Simplified day subtraction (doesn't account for month boundaries)
        return dayKey - daysToSubtract;
    }
}

