---
# TODO: all values in this file are sample content.
title: Tidewatch
no: 2
year: 2025
role: Backend and dashboard
stack: [Go, PostgreSQL, React]
links:
  - { label: source, href: 'https://github.com/' }
cover: ../../assets/projects/tidewatch.jpg
coverAlt: Tidewatch dashboard showing a list of pipelines with status lines.
summary: Health checks and alerts for small data pipelines, built for teams too small for a full observability stack.
---

## Problem

Small teams run a handful of nightly jobs and only find out they broke when a report is empty the next morning.

## Approach

Each job pings Tidewatch on start and finish. A Go service tracks expected windows, and a single-page dashboard draws one quiet line per pipeline.

## Result

Used by two teams at work. Mean time to notice a failed job dropped from hours to minutes.
