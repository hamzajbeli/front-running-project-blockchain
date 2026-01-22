# Front-Running Project

Demo project showing a front-running vulnerability and a secure commit-reveal mitigation.

Quick start

1. Install dependencies:

```bash
npm install
```

2. Compile:

```bash
npm run compile
```

3. Run tests:

```bash
npm test
```

What is included

- `contracts/VulnerableAuction.sol` — simple auction vulnerable to front-running.
- `contracts/SecureAuction.sol` — commit-reveal auction preventing front-running.
- `test/attack.test.js` — tests demonstrating attack success against the vulnerable contract and protection with commit-reveal.
- `scripts/deploy.js` — deploy both contracts locally.

Notes

This project runs on the Hardhat local network. Tests simulate front-running by ordering transactions in tests; in a real mempool scenario an attacker would submit a competing transaction with higher gas to get mined first.
