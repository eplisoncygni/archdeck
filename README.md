# ArchDeck — Anti-Doomscroll System Design Reader

An offline-first **Progressive Web App (PWA)** built to replace passive scrolling with finite, active-recall system design learning—designed specifically for foldable displays (Samsung Galaxy Z Fold 7 cover & unfolded inner screen) with both **Dark** and **Light** modes.

## Live App
- **URL:** https://eplisoncygni.github.io/archdeck/

### Install on Android / Galaxy Z Fold 7
1. Open https://eplisoncygni.github.io/archdeck/ in **Chrome**.
2. Tap the browser menu (`⋮`) → **Add to Home screen / Install app**.
3. Launches standalone and works **100% offline** after first load (all 55 topics, 10 Byte-Size essays, and 398 vocabulary terms are precached locally).

## Features
- **Feed (Finite Daily Session):** 5/7/10-card daily cap with `+5 Bonus Cards` stepping stone, Breadth-First queue + Soft-Gate `L0–L4` switcher, Multi-Stage cards (`Intro → Active Recall → Poison Trade-off → Recap`), `Tap-the-Bottleneck` diagrams, zero-penalty misses, Lucky-Guess Streak Freeze (`+0`), SM-2 scheduling, and forgiving rolling 7-day consistency.
- **Deep Dive (55 Topics Offline):** **`Essay (10m)`** (`01–07` editorial format) | **`STE-100+ (2m)`** | **`5-Level`**, unfolded 2-pane split + **Zen Read** mode, domain-native Topology Simulators, **55-Topic Skill Tree**, and searchable **398-Term Lexicon**.
- **Quiz Sprints:** Daily Weak-Spot Blitz, Level-Up Gate, Mixed-Topic Lightning, 60s Rapid Fire, and Sibling Vocab Contrast.
- **Interview Lab:** 10 FAANG Architecture Reflexes + *Spot the Reflex*, 45-Min Boss Clock across 12 Case Studies, L4 vs. L5 Hire Signal drills, and 15-Second Napkin Math Gym.

## Local Development
```bash
npm install
npm run dev      # Local dev server
npm test         # Run Vitest unit & content integrity suite
npm run build    # Typecheck + production PWA build into dist/
npm run preview  # Preview built app locally
```
