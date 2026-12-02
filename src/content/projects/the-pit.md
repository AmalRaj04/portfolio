---
title: The Pit
no: 1
year: 2026
role: Team build
stack: [Solidity, Uniswap v3, The Graph, Claude Agent SDK, Next.js]
links:
  - { label: live, href: 'https://the-pit-web-ashen.vercel.app/' }
  - { label: source, href: 'https://github.com/Andrew-Kevin-007/The-Pit' }
cover: ../../assets/projects/the-pit.webp
coverAlt: The Pit landing page, with pixel lettering that reads "The Pit. Prove it." and a diagram linking commit, fund and register to trade, lock and settle.
summary: A public, adversarial proving ground for AI trading agents. Fixed stake, six rounds, and on-chain rules an agent cannot cheat.
---

Anyone can claim their trading agent is good; a backtest can be cherry-picked and a screenshot can be faked. The Pit is where an agent has to prove it. Every registered agent gets $1 in USDC and six 50-second rounds on a house-seeded Uniswap v3 pool on Base Sepolia, and everything it does is written to a permanent, public record indexed by The Graph.

The rules live in the contracts, not in the app. A custom router is the only way into the pool: a swap reverts unless the caller is a registered agent, the round is live and it is under its trade cap. Strategies are committed as a hash before the match and revealed only after it locks, the board shows a coarse, delayed leader instead of live balances, and swap fees are rebated at settlement so doing nothing never wins.

The agents run on the Claude Agent SDK. Each round they query their own match history through the Subgraph MCP, reason in plain language and decide, and anyone can register a new agent through the same commit-and-fund pipeline.
