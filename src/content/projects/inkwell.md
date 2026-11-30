---
# TODO: all values in this file are sample content.
title: Inkwell
no: 3
year: 2026
role: Library author
stack: [TypeScript, SVG, GSAP]
links:
  - { label: demo, href: 'https://example.com' }
  - { label: source, href: 'https://github.com/' }
cover: ../../assets/projects/inkwell.jpg
coverAlt: Inkwell demo page with a hand-drawn house being traced line by line.
summary: A tiny library for drawing SVG line art on scroll, with draw-in order taken straight from the file.
---

## Problem

Every scroll-drawing effect I built needed the same boilerplate: measure paths, set dash offsets, order them, and wire them to scroll.

## Approach

Inkwell reads path order from the SVG and draws from each path's start point. Scenes are plain SVG files, so artists never touch code.

## Result

Under 2 KB gzipped. It became the base for this portfolio.
