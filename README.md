# New World English — Pokémon Tournament

A zero-build, kid-friendly Pokémon League Swiss + Playoff tournament platform built for classroom teaching and student club events at **New World English (NWE)**.

🔗 **Live App (GitHub Pages):** https://nwebob0520.github.io/pokemon-tournament/

## Educational & Non-Commercial Disclaimer
- This project is created **exclusively for internal classroom teaching and student club activities at New World English (NWE)**.
- **Non-commercial, educational use only.** No copyright is claimed over any third-party intellectual property.
- *Pokémon* and all Pokémon names, characters, official artwork, sprites, and cries are trademarks and copyrights of **Nintendo, Creatures Inc., Game Freak, and The Pokémon Company**, loaded via [PokéAPI](https://pokeapi.co/) strictly for educational fan use.

## Features
- **Rotom National Pokédex OS 2.0**: Browse all **1,025 Pokémon across 9 Regions** plus **Fan Favorites**, **Mega & Gigantamax Forms**, and **Regional Forms** (Alolan, Galarian, Hisuian, Paldean), with Shiny Mode and live search.
- **Official Pokémon Cries & Retro SFX**: Hear real Pokémon cries when selecting partners, spotlighting matches, or crowning Champions, paired with retro chimes (with one-click mute).
- **Daylight Stadium ☀️ & Night Arena 🌙 Themes**: Switch between bright classroom mode and esports broadcast dark mode.
- **Live-Synced Multi-Window Projector Mode (`📺 Projector`)**: Open a dedicated 2nd window (`?projector=1`) on the classroom TV/projector that live-syncs pairings, standings, timer, VS Spotlight, bracket, podium, and confetti in real time via `BroadcastChannel` + `localStorage`.
- **Play! Pokémon-Style Swiss Engine**: Minimum-rematch pairing solver, fair bye rotation, `Shuffle Seating & Re-Pair`, `Shuffle Tables Only`, `OMW%` + `OOMW%` tiebreakers, and `Form` bubbles (`W`/`L`/`T`/`B`).
- **Playoffs, Hall of Fame & Collector Certificates**: Top 2 / 4 / 8 brackets with optional **🥉 3rd Place Bronze Match** and **Best-of-3** scores (`2-0` / `2-1`), Confetti Podium, **Every Trainer's Achievement Ribbon**, **Collector-Grade Printable Certificates** (*Partner Foil* & *Classic Gold* styles with editable Judge Signature), and **📋 Copy Results Summary** for ClassDojo.

## Local Testing
```bash
node tests/engine.test.js
```
