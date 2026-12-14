# Panorama ACC — Redesign concept

A working prototype of a redesigned **Application Command Center (ACC)** for Palo Alto Networks Panorama / PAN-OS.

**Live:** https://ivadimus.github.io/PaloAlto_Dashboard/

## What you can do
- **Before / After** — switch between the current ACC (documentation screenshot) and the redesign.
- **Explanation** — shows numbered pins on both versions and opens a panel: what changed, what moved from where to where, and why.
- The prototype works: all six activity tabs, time range and device scope, filters (add, remove, click the treemap), Show / Sort, risk drivers, app and threat details, the “Set up User-ID” and “Create blocking rule” flows with a commit step.
- Deep links: `?view=before`, `?explain=1`.

## Idea
The old ACC shows *what is happening* and leaves the analysis to the admin. The redesign keeps the same tabs and widgets and adds two answers on top: **is this bad?** and **what should I do?** Visual language follows Cortex Cloud Command Center 2.0.

## Design review
Mentor feedback (Storytelling with Data principles) and decisions are in the Explanation panel: linear risk scale instead of a gauge, sorted category bars instead of a treemap, conclusion headlines, gray by default with color only for Critical and High.

## Data
Network tab traffic, threat and user numbers come from the original ACC screenshot in the PAN-OS docs. Everything else is illustrative. Concept work, not affiliated with Palo Alto Networks.

Plain HTML, CSS and JavaScript. No build step.

## Case 2: Cortex XDR / XSIAM All Cases (triage table)

Prototype: [`/cases/`](https://ivadimus.github.io/PaloAlto_Dashboard/cases/) — Before/After, Explanation panel with pins 1–8 and the mentor review.
Two donuts replaced by one filter row with counters, severity in natural order with icons, full case names, default sort by Score, bulk-action bar on selection, visible ownership.
