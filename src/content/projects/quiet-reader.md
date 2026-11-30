---
# TODO: all values in this file are sample content.
title: Quiet Reader
no: 1
year: 2025
role: Design and development
stack: [TypeScript, Astro, Readability]
links:
  - { label: live, href: 'https://example.com' }
  - { label: source, href: 'https://github.com/' }
cover: ../../assets/projects/quiet-reader.jpg
coverAlt: The Quiet Reader article view, a single column of text on a pale page.
summary: A browser extension and web app that turns any article into one calm column of text, with sensible type and nothing else on the page.
---

## Problem

Reading on the web means fighting pop-ups, autoplaying video and three sidebars. The existing reader modes were good but ugly, and none of them remembered where I stopped.

## Approach

I parsed pages with Readability, then spent most of the time on typography: a fixed measure, a quiet serif, and spacing that adapts to the length of the piece. Progress is saved locally per URL.

## Result

About 400 weekly users from a single blog post. Average reading session went from four minutes to eleven in my own logs.
