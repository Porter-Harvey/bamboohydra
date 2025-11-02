import { expect } from "chai";
import { ethers, deployments } from "hardhat";
import { createInstance, createEncryptedInputWithAccount } from "@fhevm/mock-utils";
import type { Signers } from "../types";
import { BambooHydraTracker, BambooHydraBadges } from "../types";
import { FhevmInstance } from "fhevmjs";

describe("BambooHydraBadges", function () {
  let signers: Signers;
  let tracker: BambooHydraTracker;
  let badges: BambooHydraBadges;
  let fhevmInstance: FhevmInstance;

  before(async function () {
    await deployments.fixture(["BambooHydra"]);
    signers = await ethers.getNamedSigners();

    const trackerDeployment = await deployments.get("BambooHydraTracker");
    tracker = await ethers.getContractAt("BambooHydraTracker", trackerDeployment.address);

    const badgesDeployment = await deployments.get("BambooHydraBadges");
    badges = await ethers.getContractAt("BambooHydraBadges", badgesDeployment.address);

    // Initialize FHEVM mock instance
    fhevmInstance = await createInstance();
  });

  describe("Threshold Setting", function () {
    it("should set encrypted thresholds", async function () {
      const dailyThreshold = 2000; // 2000ml
      const weeklyThreshold = 14000; // 14000ml

      const input = createEncryptedInputWithAccount(
        await badges.getAddress(),
        signers.deployer.address,
        fhevmInstance
      );
      input.add32(dailyThreshold);
      input.add32(weeklyThreshold);
      const encryptedInput = await input.encrypt();

      const tx = await badges
        .connect(signers.deployer)
        .setThresholds(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof);

      await expect(tx).to.emit(badges, "ThresholdsSet");
    });
  });

  describe("Badge Claiming", function () {
    beforeEach(async function () {
      // Set thresholds
      const input = createEncryptedInputWithAccount(
        await badges.getAddress(),
        signers.deployer.address,
        fhevmInstance
      );
      input.add32(2000);
      input.add32(14000);
      const encryptedInput = await input.encrypt();

      await badges
        .connect(signers.deployer)
        .setThresholds(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof);
    });

    it("should claim Hydration Hero badge after 100 intakes", async function () {
      // Log 100 intakes
      for (let i = 0; i < 100; i++) {
        const input = createEncryptedInputWithAccount(
          await tracker.getAddress(),
          signers.alice.address,
          fhevmInstance
        );
        input.add32(250);
        input.add32(20);
        const encryptedInput = await input.encrypt();

        await tracker
          .connect(signers.alice)
          .logIntake(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof, 0);
      }

      // Claim Hydration Hero badge
      const tx = await badges.connect(signers.alice).claimHydrationHeroBadge();

      await expect(tx)
        .to.emit(badges, "BadgeClaimed")
        .withArgs(signers.alice.address, 5, await ethers.provider.getBlock("latest").then(b => b!.timestamp + 1));

      // Verify badge count
      const badgeCount = await badges.getBadgeCount(signers.alice.address);
      expect(badgeCount).to.equal(1);

      // Verify badge status
      const [claimed, earnedAt] = await badges.getBadgeStatus(signers.alice.address, 5);
      expect(claimed).to.be.true;
      expect(earnedAt).to.be.gt(0);
    });

    it("should not allow claiming same badge twice", async function () {
      // Log enough intakes
      for (let i = 0; i < 100; i++) {
        const input = createEncryptedInputWithAccount(
          await tracker.getAddress(),
          signers.bob.address,
          fhevmInstance
        );
        input.add32(250);
        input.add32(20);
        const encryptedInput = await input.encrypt();

        await tracker
          .connect(signers.bob)
          .logIntake(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof, 0);
      }

      // Claim once
      await badges.connect(signers.bob).claimHydrationHeroBadge();

      // Try to claim again
      await expect(badges.connect(signers.bob).claimHydrationHeroBadge()).to.be.revertedWith(
        "Badge already claimed"
      );
    });

    it("should claim 7-day streak badge", async function () {
      // Log at least 7 intakes to simulate streak
      for (let i = 0; i < 10; i++) {
        const input = createEncryptedInputWithAccount(
          await tracker.getAddress(),
          signers.carol.address,
          fhevmInstance
        );
        input.add32(300);
        input.add32(25);
        const encryptedInput = await input.encrypt();

        await tracker
          .connect(signers.carol)
          .logIntake(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof, 0);
      }

      // Claim 7-day streak badge (BadgeType.DailyStreak7 = 0)
      const tx = await badges.connect(signers.carol).claimDailyStreakBadge(0);

      await expect(tx).to.emit(badges, "BadgeClaimed");

      // Verify badge
      const [claimed] = await badges.getBadgeStatus(signers.carol.address, 0);
      expect(claimed).to.be.true;
    });

    it("should get all user badges status", async function () {
      // Log intakes and claim Hydration Hero
      for (let i = 0; i < 100; i++) {
        const input = createEncryptedInputWithAccount(
          await tracker.getAddress(),
          signers.alice.address,
          fhevmInstance
        );
        input.add32(200);
        input.add32(15);
        const encryptedInput = await input.encrypt();

        await tracker
          .connect(signers.alice)
          .logIntake(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof, 0);
      }

      await badges.connect(signers.alice).claimHydrationHeroBadge();

      // Get all badges
      const [
        hasDailyStreak7,
        hasDailyStreak30,
        hasDailyStreak90,
        hasWeeklyGoal,
        hasHydrationHero,
      ] = await badges.getUserBadges(signers.alice.address);

      expect(hasHydrationHero).to.be.true;
      expect(hasDailyStreak7).to.be.false;
    });
  });

  describe("Weekly Goal Badge", function () {
    it("should claim weekly goal badge", async function () {
      // Set thresholds
      const input = createEncryptedInputWithAccount(
        await badges.getAddress(),
        signers.deployer.address,
        fhevmInstance
      );
      input.add32(2000);
      input.add32(10000); // Lower weekly threshold for testing
      const encryptedInput = await input.encrypt();

      await badges
        .connect(signers.deployer)
        .setThresholds(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof);

      // Log significant intakes for bob
      for (let i = 0; i < 20; i++) {
        const intakeInput = createEncryptedInputWithAccount(
          await tracker.getAddress(),
          signers.bob.address,
          fhevmInstance
        );
        intakeInput.add32(600);
        intakeInput.add32(50);
        const encryptedIntake = await intakeInput.encrypt();

        await tracker
          .connect(signers.bob)
          .logIntake(encryptedIntake.handles[0], encryptedIntake.handles[1], encryptedIntake.inputProof, 0);
      }

      // Claim weekly goal badge (BadgeType.WeeklyGoal = 3)
      const tx = await badges.connect(signers.bob).claimWeeklyGoalBadge();

      await expect(tx).to.emit(badges, "BadgeClaimed");

      // Verify badge
      const badgeCount = await badges.getBadgeCount(signers.bob.address);
      expect(badgeCount).to.be.gt(0);
    });
  });
});

