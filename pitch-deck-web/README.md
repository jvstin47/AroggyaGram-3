# AroggyaGram 3 — Interactive Web Pitch Deck & Live Triage Demo

**Live Deployment:** [https://aroggyagram-3.vercel.app](https://aroggyagram-3.vercel.app)

Self-contained, zero-dependency static web pitch deck and interactive Care-Case triage simulator for **AroggyaGram 3** (1st Place, ACM Vibefest 2026).

## Features
- **Scrollytelling + Slide Navigation**: Smooth vertical scrolling paired with keyboard arrow navigation (`←` / `→`, `PageUp` / `PageDown`, or `1`–`7`) and a floating presenter HUD.
- **2-Minute Stage Timer**: Built-in countdown toggle in the top header for live hackathon demos.
- **Interactive Care-Case Flow Explorer**: Step through the 4-stage pipeline and 10-stage Care-Case state machine.
- **Live Clinical Triage Simulator**: Runs AroggyaGram's deterministic `SafetyEngine` red-flag rules, vulnerability scoring, and `MatchingService` 100-point responder breakdown directly in-browser with an interactive Kanjirappally dispatch map.

## Deploy to Vercel
This folder is completely self-contained and has zero impact on the parent Capacitor Android project.

1. Import the repository in Vercel.
2. Set **Root Directory** to `pitch-deck-web`.
3. Leave **Build Command** empty (static site) and **Output Directory** as `.` (default).
4. Deploy.
