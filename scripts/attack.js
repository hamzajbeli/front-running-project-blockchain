const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Front-running with mempool visibility", function () {
  let vulnerable, secure, owner, victim, attacker;

  beforeEach(async function () {
    [owner, victim, attacker] = await ethers.getSigners();

    const Vulnerable = await ethers.getContractFactory("VulnerableAuction");
    vulnerable = await Vulnerable.deploy();
    await vulnerable.waitForDeployment();

    const Secure = await ethers.getContractFactory("SecureAuction");
    secure = await Secure.deploy();
    await secure.waitForDeployment();

    // Disable automining so txs stay in mempool
    await ethers.provider.send("evm_setAutomine", [false]);
  });

  afterEach(async function () {
    // Re-enable automining for safety
    await ethers.provider.send("evm_setAutomine", [true]);
  });

  it("VulnerableAuction: attacker front-runs using the mempool", async function () {
    console.log("\n--- Vulnerable auction mempool demo ---");

    // Victim sends bid (pending)
    const victimTx = await vulnerable.connect(victim).placeBid({
      value: ethers.parseEther("2.5"),
    });
    console.log("Victim bid sent → pending in mempool (2.5 ETH)");

    // Attacker sees it and sends higher bid
    const attackerTx = await vulnerable.connect(attacker).placeBid({
      value: ethers.parseEther("3"),
    });
    console.log("Attacker bid sent → pending in mempool (3 ETH)");

    // Mine block
    await ethers.provider.send("evm_mine");

    await attackerTx.wait();
    await victimTx.wait().catch(() => {}); // victim reverts

    expect(await vulnerable.highestBidder()).to.equal(attacker.address);
    console.log("Result: attacker wins due to front-running");
  });

  it("SecureAuction: mempool visible but front-running fails", async function () {
    console.log("\n--- Secure auction mempool demo ---");

    const amount = ethers.parseEther("2.5");
    const nonce = ethers.hexlify(ethers.randomBytes(32));
    const abiCoder = new ethers.AbiCoder();

    const hash = ethers.keccak256(
      abiCoder.encode(["uint256", "bytes32"], [amount, nonce])
    );

    // Commit phase (pending)
    const commitTx = await secure.connect(victim).commitBid(hash);
    console.log("Victim commit sent → pending in mempool (hash only)");

    await ethers.provider.send("evm_mine");
    await commitTx.wait();

    // Reveal phase (pending)
    const revealTx = await secure.connect(victim).revealBid(amount, nonce, {
      value: amount,
    });
    console.log("Victim reveal sent → pending in mempool (amount visible)");

    // Attacker tries to copy reveal (fails)
    await expect(
      secure.connect(attacker).revealBid(amount, nonce, { value: amount })
    ).to.be.revertedWith("Invalid reveal");

    await ethers.provider.send("evm_mine");
    await revealTx.wait();

    expect(await secure.highestBidder()).to.equal(victim.address);
    console.log("Result: attacker fails, victim wins");
  });
});
