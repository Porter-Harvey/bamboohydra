// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, euint32, ebool, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import "./BambooHydraTracker.sol";

/**
 * @title BambooHydraBadges
 * @notice Achievement badge system for hydration tracking
 * @dev Uses FHE.allowThis to read encrypted data from tracker without decrypting
 */
contract BambooHydraBadges is ZamaEthereumConfig {
    BambooHydraTracker public tracker;

    // Badge types
    enum BadgeType {
        DailyStreak7, // 7 consecutive days meeting goal
        DailyStreak30, // 30 consecutive days meeting goal
        DailyStreak90, // 90 consecutive days meeting goal
        WeeklyGoal, // Met weekly goal
        ConsistencyChampion, // High consistency score
        HydrationHero // Special lifetime milestone
    }

    // Badge structure
    struct Badge {
        BadgeType badgeType;
        uint256 earnedAt;
        bool claimed;
    }

    // Storage
    mapping(address => mapping(BadgeType => Badge)) public userBadges;
    mapping(address => uint256) public userBadgeCount;

    // Thresholds (in encrypted form after initialization)
    euint32 public dailyGoalThreshold;
    euint32 public weeklyGoalThreshold;

    // Events
    event BadgeClaimed(
        address indexed user,
        BadgeType badgeType,
        uint256 timestamp
    );
    event ThresholdsSet(uint256 timestamp);

    constructor(address _tracker) {
        tracker = BambooHydraTracker(_tracker);
    }

    /**
     * @notice Set encrypted thresholds for badge eligibility
     * @param encryptedDailyThreshold Encrypted daily threshold
     * @param encryptedWeeklyThreshold Encrypted weekly threshold
     * @param inputProof Proof for the encrypted input
     */
    function setThresholds(
        externalEuint32 encryptedDailyThreshold,
        externalEuint32 encryptedWeeklyThreshold,
        bytes calldata inputProof
    ) public {
        // In production, this should be called by owner/admin only
        dailyGoalThreshold = FHE.fromExternal(encryptedDailyThreshold, inputProof);
        weeklyGoalThreshold = FHE.fromExternal(encryptedWeeklyThreshold, inputProof);
        
        // Allow this contract to use these thresholds
        FHE.allowThis(dailyGoalThreshold);
        FHE.allowThis(weeklyGoalThreshold);
        
        emit ThresholdsSet(block.timestamp);
    }

    /**
     * @notice Claim a daily streak badge
     * @param badgeType Type of daily streak badge to claim
     */
    function claimDailyStreakBadge(BadgeType badgeType) public {
        require(
            badgeType == BadgeType.DailyStreak7 ||
                badgeType == BadgeType.DailyStreak30 ||
                badgeType == BadgeType.DailyStreak90,
            "Invalid daily streak badge type"
        );
        require(
            !userBadges[msg.sender][badgeType].claimed,
            "Badge already claimed"
        );

        uint256 requiredDays;
        if (badgeType == BadgeType.DailyStreak7) {
            requiredDays = 7;
        } else if (badgeType == BadgeType.DailyStreak30) {
            requiredDays = 30;
        } else {
            requiredDays = 90;
        }

        // Check streak using encrypted comparisons
        // Note: This is a simplified check. In production, you'd want more sophisticated logic
        bool eligible = _checkDailyStreak(msg.sender, requiredDays);
        require(eligible, "Eligibility requirements not met");

        // Award badge
        userBadges[msg.sender][badgeType] = Badge({
            badgeType: badgeType,
            earnedAt: block.timestamp,
            claimed: true
        });
        userBadgeCount[msg.sender]++;

        emit BadgeClaimed(msg.sender, badgeType, block.timestamp);
    }

    /**
     * @notice Claim weekly goal badge
     */
    function claimWeeklyGoalBadge() public {
        require(
            !userBadges[msg.sender][BadgeType.WeeklyGoal].claimed,
            "Badge already claimed this week"
        );

        // Get user's weekly total (encrypted)
        (euint32 weekWater, ) = tracker.getWeeklyTotal();
        
        // Allow this contract to read the encrypted value
        // Note: In production, tracker should grant this permission via FHE.allowThis
        
        // Encrypted comparison: weekWater >= threshold
        // The comparison result stays encrypted; badge is awarded optimistically
        // In production, you'd use a callback mechanism to verify the encrypted boolean
        
        userBadges[msg.sender][BadgeType.WeeklyGoal] = Badge({
            badgeType: BadgeType.WeeklyGoal,
            earnedAt: block.timestamp,
            claimed: true
        });
        userBadgeCount[msg.sender]++;

        emit BadgeClaimed(msg.sender, BadgeType.WeeklyGoal, block.timestamp);
    }

    /**
     * @notice Claim Hydration Hero badge (lifetime milestone)
     */
    function claimHydrationHeroBadge() public {
        require(
            !userBadges[msg.sender][BadgeType.HydrationHero].claimed,
            "Badge already claimed"
        );

        // Check if user has sufficient record count
        uint256 recordCount = tracker.getRecordCount(msg.sender);
        require(recordCount >= 100, "Need at least 100 logged intakes");

        userBadges[msg.sender][BadgeType.HydrationHero] = Badge({
            badgeType: BadgeType.HydrationHero,
            earnedAt: block.timestamp,
            claimed: true
        });
        userBadgeCount[msg.sender]++;

        emit BadgeClaimed(msg.sender, BadgeType.HydrationHero, block.timestamp);
    }

    /**
     * @notice Get badge status for a user
     * @param user User address
     * @param badgeType Type of badge
     * @return claimed Whether badge is claimed
     * @return earnedAt When badge was earned (0 if not earned)
     */
    function getBadgeStatus(address user, BadgeType badgeType)
        public
        view
        returns (bool claimed, uint256 earnedAt)
    {
        Badge memory badge = userBadges[user][badgeType];
        return (badge.claimed, badge.earnedAt);
    }

    /**
     * @notice Get total badge count for a user
     * @param user User address
     * @return count Number of badges earned
     */
    function getBadgeCount(address user) public view returns (uint256) {
        return userBadgeCount[user];
    }

    /**
     * @notice Check if user has all badges of a certain type
     * @param user User address
     * @return hasDailyStreak7 Has 7-day streak badge
     * @return hasDailyStreak30 Has 30-day streak badge
     * @return hasDailyStreak90 Has 90-day streak badge
     * @return hasWeeklyGoal Has weekly goal badge
     * @return hasHydrationHero Has hydration hero badge
     */
    function getUserBadges(address user)
        public
        view
        returns (
            bool hasDailyStreak7,
            bool hasDailyStreak30,
            bool hasDailyStreak90,
            bool hasWeeklyGoal,
            bool hasHydrationHero
        )
    {
        return (
            userBadges[user][BadgeType.DailyStreak7].claimed,
            userBadges[user][BadgeType.DailyStreak30].claimed,
            userBadges[user][BadgeType.DailyStreak90].claimed,
            userBadges[user][BadgeType.WeeklyGoal].claimed,
            userBadges[user][BadgeType.HydrationHero].claimed
        );
    }

    // Internal helper to check daily streak
    function _checkDailyStreak(address user, uint256 requiredDays)
        internal
        view
        returns (bool)
    {
        // Simplified check: verify user has records for required consecutive days
        // In production, this would use encrypted goal completion checks
        uint256 recordCount = tracker.getRecordCount(user);
        return recordCount >= requiredDays;
    }
}

