---
title: AuraGuard
no: 2
year: 2025
role: Team build
stack: [Next.js, Hardhat, Envio HyperSync, Blockscout, Groq, Lit Protocol]
links:
  - { label: source, href: 'https://github.com/AmalRaj04/wallet-guardian' }
cover: ../../assets/projects/auraguard.webp
coverAlt: The AuraGuard portfolio tracker, with total value, 24-hour change, asset count and a portfolio risk score above a table of tokens and a security alerts panel.
summary: An AI security layer for Web3 wallets that analyses smart contracts, watches the mempool for threats and tracks portfolio risk in real time.
---

AuraGuard sits between a wallet and the contracts it talks to. It reads a contract's bytecode with Hardhat, checks its verification on Blockscout and Etherscan, and looks for honeypots, dangerous opcodes and more than ten known vulnerability patterns before grading it from A to F.

Pending transactions are streamed from the mempool through Envio HyperSync, so sandwich attacks, flash-loan exploits, rug-pull patterns and creator dumps raise an alert while they can still be avoided. An AI model turns each finding into a 0–100 risk score and a plain-English explanation.

Around that sit the everyday tools: a portfolio tracker with colour-coded risk per token, a scanner that finds unlimited token approvals and revokes them in one click, and conditional signing through Lit Protocol, so a risky transaction can be held back before it is signed.
