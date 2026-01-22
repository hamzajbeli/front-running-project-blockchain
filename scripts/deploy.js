const hre = require("hardhat");

async function main() {
  const Vulnerable = await hre.ethers.getContractFactory("VulnerableAuction");
  const vulnerable = await Vulnerable.deploy();
  await vulnerable.waitForDeployment();
  console.log("VulnerableAuction deployed to:", vulnerable.address);

  const Secure = await hre.ethers.getContractFactory("SecureAuction");
  const secure = await Secure.deploy();
  await secure.waitForDeployment();
  console.log("SecureAuction deployed to:", secure.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
