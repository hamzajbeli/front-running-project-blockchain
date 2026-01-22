const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Front-running demo", function () {
  let vulnerable, secure, owner, victim, attacker;

  beforeEach(async function () {
    [owner, victim, attacker] = await ethers.getSigners();

    const Vulnerable = await ethers.getContractFactory("VulnerableAuction");
    vulnerable = await Vulnerable.deploy();
    await vulnerable.waitForDeployment();

    const Secure = await ethers.getContractFactory("SecureAuction");
    secure = await Secure.deploy();
    await secure.waitForDeployment();
  });

  it("Vulnerable contract: attacker front-runs and wins the auction", async function () {
    // Attacker sees victim's intent and sends a higher bid first
    await vulnerable.connect(attacker).placeBid({ value: ethers.parseEther("3") });

    // Victim's tx (sent later / mined after) tries to bid less
    await expect(
      vulnerable.connect(victim).placeBid({ value: ethers.parseEther("2.5") })
    ).to.be.revertedWith("Bid too low");

    expect(await vulnerable.highestBidder()).to.equal(attacker.address);
    expect(await vulnerable.highestBid()).to.equal(ethers.parseEther("3"));
  });

  it("Secure contract (commit-reveal): attacker can't front-run a hidden bid", async function () {
    // Victim commits a bid of 2.5 ETH with a nonce
    const amount = ethers.parseEther("2.5");
    const nonce = ethers.hexlify(ethers.randomBytes(32));
    const abiCoder = new ethers.AbiCoder();
    const hash = ethers.keccak256(abiCoder.encode(["uint256","bytes32"], [amount, nonce]));

    await secure.connect(victim).commitBid(hash);

    // Attacker cannot learn the amount from the commit; if attacker tries to reveal without commit, it fails
    await expect(
      secure.connect(attacker).revealBid(amount, nonce, { value: amount })
    ).to.be.revertedWith("Invalid reveal");

    // Victim reveals successfully
    await secure.connect(victim).revealBid(amount, nonce, { value: amount });
    expect(await secure.highestBidder()).to.equal(victim.address);
    expect(await secure.highestBid()).to.equal(amount);
  });
});
