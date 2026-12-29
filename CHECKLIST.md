# BOND WORLD ONLINE — Development Checklist

## Setup & Architecture
- [x] Inspect workspace and environment
- [x] Create technical architecture (`ARCHITECTURE.md`)
- [x] Create monorepo project structure (`client/`, `server/`, `shared/`, `prisma/`, `docker/`)
- [x] Configure Prisma database schema (`prisma/schema.prisma`) & Docker files

## PHASE 1 — PLAYABLE FOUNDATION (Verified in Browser)
- [x] Configure TypeScript, Vite, and Phaser 3 in `client/`
- [x] Build shared types & constants in `shared/`
- [x] Implement 16-bit procedural pixel-art generator (tiles, buildings, props, animated hero, NPCs)
- [x] Build initial pixel-art map (Area 01: Starting Town — Bondhaven + Forest Gate & Whispering Glade)
- [x] Implement 8-direction player movement (WASD / Arrow keys) + 4-direction animations
- [x] Implement tile & object collision detection + world bounds
- [x] Implement smooth camera following with pixel-perfect scaling
- [x] Implement initial retro RPG HUD (HP/MP/EXP bars, portrait, mini-map, chat log, action bar, controls)
- [x] Implement basic interactions (Space action/slash, E interact with NPCs/signposts, retro audio SFX)
- [x] Start dev server and verify actual gameplay in browser (movement, collision, rendering, UI, 0 console errors)

## PHASE 2 — RPG CORE (Verified in Browser)
- [x] Implement Monster entities with AI state machine (idle, patrol, detect, chase, attack, return, respawn)
- [x] Populate Green Forest & Whispering Glade with monsters (Slime, Wild Boar, Timber Wolf, Goblin Raider)
- [x] Implement real-time action combat (player attack hitbox, monster attacks, damage calculation, floating damage numbers, hit flash, knockback)
- [x] Implement EXP & Level Progression (Level 1–100 curve, level-up effect, attribute points allocation in Character panel `[C]`)
- [x] Implement Item Drops & Loot Pickup on monster death
- [x] Implement Inventory `[I]` & Equipment `[C]` system (weapons, armor, helmets, boots, accessories, potions, stacking, sorting, rarity colors)
- [x] Implement consumable usage (HP/MP potions via inventory click or hotbar `[1-2]`)
- [x] Run unit tests for RPG formulas (`npm run test:shared` — 4/4 passing) & verify Phase 2 gameplay in browser

## PHASE 4 — OPEN WORLD (Verified in Browser — Completed before Phase 3/5 per request)
- [x] Additional maps (Abandoned City, Dark Cave, Desert Wasteland, Mysterious Island) in 120×84 seamless open world
- [x] Interactive NPCs (Quest Giver Elder Rowan, Merchant Mara Buy/Sell, Blacksmith Torin Forge, Healer Sister Lyra, Banker Bram Vault)
- [x] Quest system & Quest Log `[Q]` (Kill, Collect, Explore, Deliver quests + reward claiming)
- [x] Dungeons, hidden treasure chests, & Boss encounters (Mini-Boss Shadow Dark Knight, Boss Ancient Crimson Dragon with AoE telegraphs & Boss Health Bar)
- [x] Unit tests (`npm run test:shared` — 6/6 passing) & live browser verification (0 console errors)

## GRAPHIC ASSET PIPELINE, RO CONTROLS & THAI LOCALIZATION (Verified in Browser)
- [x] Structured asset library (`client/public/assets/{characters,monsters,tilesets,maps,items,ui,effects,audio}`) + `asset-manifest.json` (91 verified assets)
- [x] Upgraded 16-bit/32-bit spritesheets (60-frame hero with idle/walk/4-frame slash/hit/death/sit/cheer, animated NPCs, 8 monsters & Bosses, Tiled JSON maps)
- [x] Ragnarok Online-style mouse controls (click/hold ground walk + green marker, click monster lock-on + red ring + auto-attack, click NPC/chest/loot interact)
- [x] Character postures & pixel emotes (`/sit` regen posture, emote bubble cycling)
- [x] Complete Thai UI, NPC dialogue, quest, item, and zone localization

## CANVA UI DESIGN STUDIO — UI DESIGN SYSTEM 2026 (Verified on Live Cloud Run)
- [x] 14-Page UI Design System 2026 blueprint (`design-system/canva-ui-studio/UI_DESIGN_SYSTEM_2026.md` + interactive studio board)
- [x] Separated transparent PNG & SVG UI components (`panels/`, `buttons/`, 10 custom 24×24 pixel HUD icons in `icons/`)
- [x] Next-Gen 2026 Dimensional HUD (`tokens.css`, `hud.css`, `HudController.ts`) connected to live game state (HP/MP/EXP, 12-button Action Bar, 24-slot Inventory Grid + live Hover Tooltip, Tabbed Status/Equipment, Quest Log, World Map, Party, Settings with live rename/zoom/volume, Top-Center Toasts)
- [x] Deployed to Google Cloud Run (`https://bond-world-online-588803133849.asia-southeast1.run.app`) & verified in browser (0 JS errors, 0 asset 404s)

## PHASE 3 — ONLINE MULTIPLAYER (Deferred — Next when ready)
- [ ] Authentication API (register, login, JWT, bcrypt)
- [ ] Colyseus WebSocket server & `WorldRoom`
- [ ] Real-time multiplayer sync (other players, names, levels, combat, monsters, drops)
- [ ] Global & local chat
- [ ] PostgreSQL + Prisma persistence

## PHASE 5 — ADVANCED FEATURES (Upcoming)
- [ ] Party system & EXP sharing
- [ ] PVP zones & safe zones
- [ ] Trading, achievements, guild preparation

## PHASE 6 — PRODUCTION (Upcoming)
- [ ] Full automated test suite, security audit, performance tuning, production deployment
