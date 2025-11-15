import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

// Deployment script for BambooHydra contracts
const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  // Deploy BambooHydraTracker first
  const tracker = await deploy("BambooHydraTracker", {
    from: deployer,
    args: [],
    log: true,
  });

  console.log(`BambooHydraTracker deployed at: ${tracker.address}`);

  // Deploy BambooHydraBadges with tracker address
  const badges = await deploy("BambooHydraBadges", {
    from: deployer,
    args: [tracker.address],
    log: true,
  });

  console.log(`BambooHydraBadges deployed at: ${badges.address}`);
};

export default func;
func.id = "deploy_bamboohydra";
func.tags = ["BambooHydra"];

