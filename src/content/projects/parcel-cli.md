---
# TODO: all values in this file are sample content.
title: Parcel CLI
no: 4
year: 2024
role: Solo project
stack: [Python, SQLite]
links:
  - { label: source, href: 'https://github.com/' }
cover: ../../assets/projects/parcel-cli.jpg
coverAlt: A terminal window listing three parcels and their delivery status.
summary: A command-line tool that tracks parcels across couriers and prints one clean line per package.
---

## Problem

Tracking three parcels meant three websites, three cookie banners and three different date formats.

## Approach

Small adapters per courier normalise status into one model stored in SQLite. A single command lists everything that is on its way.

## Result

Used daily by me and a few friends. Adding a new courier takes about forty lines.
