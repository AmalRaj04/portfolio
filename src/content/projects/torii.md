---
title: Torii
no: 3
year: 2026
role: Agent and interface
stack: [TypeScript, RYO, LLM agents]
links: []
cover: ../../assets/projects/torii.webp
coverAlt: The Torii home page. A red gate labelled "ETH, leans long" stands on six pillars; regime, sentiment and trend are solid red and support the call, the others are hollow.
summary: Shows what a market call is resting on. No verdict stands on fewer than two independent pillars, and you can pull any pillar out to see whether it still stands.
---

RYO's six tools each answer one narrow, real question about a token. Torii turns each answer into an independent pillar, with a vote, a weight and a reason, and refuses to call a verdict unless at least two independent pillars agree, the way a torii gate's crossbeam needs two uprights to stand on.

Every call is then broken on purpose. Each pillar is removed, one at a time and in pairs, to show exactly which single points of failure the verdict depends on, and whether the AI-written explanation actually named them. Only one pillar, catalysts and risks, needs a model; the rest are plain arithmetic over RYO's structured data.

The agent runs this every hour against live data: it fuses the pillars, asks a model, checks the gates and sizes a practice position by how robust the call is. It never places a real order, only a local ledger. The interface makes the same reasoning inspectable for any token with no agent running: type a symbol, get the map and break it yourself in the browser. The engine is pure, with no I/O, clock or randomness, so the browser runs the exact same code the server used.
