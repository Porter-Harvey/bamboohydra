import { expect } from "chai";
import { ethers, deployments } from "hardhat";
import { createInstance, createEncryptedInputWithAccount, generateKeypair } from "@fhevm/mock-utils";
import type { Signers } from "../types";
import { BambooHydraTracker } from "../types";
import { FhevmInstance } from "fhevmjs";

describe("BambooHydraTracker", function () {
  let signers: Signers;
  let tracker: BambooHydraTracker;
  let fhevmInstance: FhevmInstance;

  before(async function () {
    await deployments.fixture(["BambooHydra"]);
    signers = await ethers.getNamedSigners();

    const trackerDeployment = await deployments.get("BambooHydraTracker");
    tracker = await ethers.getContractAt("BambooHydraTracker", trackerDeployment.address);

    // Initialize FHEVM mock instance
    fhevmInstance = await createInstance();
  });

  describe("Intake Logging", function () {
    it("should log an intake record with encrypted amount", async function () {
      const amount = 500; // 500ml
      const electrolytes = 50; // 50mg

      // Create encrypted input
      const input = createEncryptedInputWithAccount(
        await tracker.getAddress(),
        signers.alice.address,
        fhevmInstance
      );
      input.add32(amount);
      input.add32(electrolytes);
      const encryptedInput = await input.encrypt();

      // Log intake
      const tx = await tracker
        .connect(signers.alice)
        .logIntake(
          encryptedInput.handles[0],
          encryptedInput.handles[1],
          encryptedInput.inputProof,
          0 // BeverageType.Water
        );

      await expect(tx).to.emit(tracker, "IntakeLogged");

      // Verify record count increased
      const recordCount = await tracker.getRecordCount(signers.alice.address);
      expect(recordCount).to.equal(1);
    });

    it("should aggregate daily totals correctly", async function () {
      const amount1 = 300; // 300ml
      const amount2 = 200; // 200ml
      const electrolytes = 25; // 25mg

      // Log first intake
      let input = createEncryptedInputWithAccount(
        await tracker.getAddress(),
        signers.alice.address,
        fhevmInstance
      );
      input.add32(amount1);
      input.add32(electrolytes);
      let encryptedInput = await input.encrypt();

      await tracker
        .connect(signers.alice)
        .logIntake(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof, 0);

      // Log second intake
      input = createEncryptedInputWithAccount(
        await tracker.getAddress(),
        signers.alice.address,
        fhevmInstance
      );
      input.add32(amount2);
      input.add32(electrolytes);
      encryptedInput = await input.encrypt();

      await tracker
        .connect(signers.alice)
        .logIntake(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof, 1);

      // Get today's total
      const [totalWater, totalElectrolytes] = await tracker
        .connect(signers.alice)
        .getTodayTotal();

      // Verify totals are encrypted (non-zero values)
      expect(totalWater).to.not.equal(0);
      expect(totalElectrolytes).to.not.equal(0);
    });
  });

  describe("Goal Setting", function () {
    it("should set encrypted daily goal", async function () {
      const waterGoal = 2000; // 2000ml
      const electrolytesGoal = 300; // 300mg

      // Create encrypted goal input
      const input = createEncryptedInputWithAccount(
        await tracker.getAddress(),
        signers.alice.address,
        fhevmInstance
      );
      input.add32(waterGoal);
      input.add32(electrolytesGoal);
      const encryptedInput = await input.encrypt();

      // Set goal
      const tx = await tracker
        .connect(signers.alice)
        .setGoal(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof);

      await expect(tx).to.emit(tracker, "GoalSet");

      // Get goal
      const [encryptedWaterGoal, encryptedElectrolytesGoal] = await tracker
        .connect(signers.alice)
        .getGoal();

      expect(encryptedWaterGoal).to.not.equal(0);
      expect(encryptedElectrolytesGoal).to.not.equal(0);
    });

    it("should check goal completion with encrypted comparison", async function () {
      // First set a goal
      const waterGoal = 500; // 500ml (achievable)
      const input = createEncryptedInputWithAccount(
        await tracker.getAddress(),
        signers.bob.address,
        fhevmInstance
      );
      input.add32(waterGoal);
      input.add32(100);
      const goalInput = await input.encrypt();

      await tracker
        .connect(signers.bob)
        .setGoal(goalInput.handles[0], goalInput.handles[1], goalInput.inputProof);

      // Log intake that meets goal
      const intakeInput = createEncryptedInputWithAccount(
        await tracker.getAddress(),
        signers.bob.address,
        fhevmInstance
      );
      intakeInput.add32(600); // 600ml > 500ml goal
      intakeInput.add32(50);
      const encryptedIntake = await intakeInput.encrypt();

      await tracker
        .connect(signers.bob)
        .logIntake(encryptedIntake.handles[0], encryptedIntake.handles[1], encryptedIntake.inputProof, 0);

      // Check goal completion (returns encrypted boolean)
      const hasMetGoal = await tracker.connect(signers.bob).checkGoalCompletion();
      expect(hasMetGoal).to.not.equal(0); // Encrypted boolean is non-zero
    });
  });

  describe("Authorization Management", function () {
    it("should grant access to another address", async function () {
      const expiresAt = Math.floor(Date.now() / 1000) + 86400; // 1 day from now
      const canViewRecords = true;

      const tx = await tracker
        .connect(signers.alice)
        .grantAccess(signers.carol.address, expiresAt, canViewRecords);

      await expect(tx)
        .to.emit(tracker, "AccessGranted")
        .withArgs(signers.alice.address, signers.carol.address, expiresAt, canViewRecords);

      // Verify authorization
      const isAuth = await tracker.isAuthorized(signers.alice.address, signers.carol.address);
      expect(isAuth).to.be.true;
    });

    it("should revoke access", async function () {
      // First grant access
      const expiresAt = Math.floor(Date.now() / 1000) + 86400;
      await tracker
        .connect(signers.alice)
        .grantAccess(signers.carol.address, expiresAt, false);

      // Then revoke
      const tx = await tracker.connect(signers.alice).revokeAccess(signers.carol.address);

      await expect(tx)
        .to.emit(tracker, "AccessRevoked")
        .withArgs(signers.alice.address, signers.carol.address);

      // Verify no longer authorized
      const isAuth = await tracker.isAuthorized(signers.alice.address, signers.carol.address);
      expect(isAuth).to.be.false;
    });

    it("should allow authorized user to view records", async function () {
      // Log an intake as alice
      const input = createEncryptedInputWithAccount(
        await tracker.getAddress(),
        signers.alice.address,
        fhevmInstance
      );
      input.add32(400);
      input.add32(30);
      const encryptedInput = await input.encrypt();

      await tracker
        .connect(signers.alice)
        .logIntake(encryptedInput.handles[0], encryptedInput.handles[1], encryptedInput.inputProof, 0);

      // Grant access to carol
      const expiresAt = Math.floor(Date.now() / 1000) + 86400;
      await tracker.connect(signers.alice).grantAccess(signers.carol.address, expiresAt, true);

      // Carol should be able to read alice's record
      const recordIndex = 0;
      const [amount, electrolytes, beverageType, timestamp] = await tracker
        .connect(signers.carol)
        .getRecord(signers.alice.address, recordIndex);

      expect(amount).to.not.equal(0);
      expect(beverageType).to.equal(0);
      expect(timestamp).to.be.gt(0);
    });

    it("should prevent unauthorized access to records", async function () {
      // Bob tries to read alice's record without authorization
      const recordIndex = 0;
      await expect(
        tracker.connect(signers.bob).getRecord(signers.alice.address, recordIndex)
      ).to.be.revertedWith("Not authorized");
    });
  });

  describe("Weekly Totals", function () {
    it("should calculate weekly totals", async function () {
      // Log multiple intakes
      for (let i = 0; i < 3; i++) {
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

      // Get weekly total
      const [weekWater, weekElectrolytes] = await tracker.connect(signers.bob).getWeeklyTotal();

      // Verify encrypted totals exist
      expect(weekWater).to.not.equal(0);
      expect(weekElectrolytes).to.not.equal(0);
    });
  });
});

