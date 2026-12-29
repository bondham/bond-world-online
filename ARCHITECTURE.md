# BOND WORLD ONLINE — Technical Architecture

## 1. High-Level Overview

BOND WORLD ONLINE is a retro 16-bit/32-bit open-world multiplayer RPG built with a modular monorepo architecture that strictly separates client rendering, shared game rules/types, server-authoritative multiplayer state, and database persistence.

```
bond-world-online/
├── client/     # Phaser 3 + TypeScript + Vite browser client
├── server/     # Node.js + TypeScript + Colyseus authoritative game server
├── shared/     # Shared types, RPG formulas, item/monster/map catalogs
├── prisma/     # PostgreSQL schema & migrations (Prisma ORM)
├── docker/     # Container builds for client and server
└── public/     # Static assets
```

## 2. Technology Stack

| Layer | Technology | Rationale |
|---|---|---|
| Frontend Engine | Phaser 3 + TypeScript + Vite | Pixel-perfect 2D tilemaps, Arcade Physics collisions, smooth camera, 60fps WebGL/Canvas |
| Art Direction | Procedural 16-bit Pixel Art (`pixelArt: true`) | Crisp 16x16 / 32x32 sprites & tiles with consistent retro palette, zero blurry scaling |
| Audio | Web Audio API Chiptune Synth | Authentic retro SFX & BGM with zero external asset dependency and mute/volume controls |
| Multiplayer Server | Node.js + Colyseus (WebSockets) | Room/zone-based authoritative state sync (20+ players/zone), binary delta patches |
| Database | PostgreSQL + Prisma ORM | ACID-compliant character, inventory, equipment, and quest persistence |
| Auth & Security | JWT + bcrypt + server-side validation | Never trust client EXP, HP, damage, inventory, or positions |
| DevOps | Docker + docker-compose | Reproducible local and production environments |

## 3. Client Architecture (`client/src/`)

- `game/`: Phaser configuration (`pixelArt: true`, `roundPixels: true`, `Scale.RESIZE`), `PixelArtFactory` (generates crisp 16-bit tilesets, 4-direction hero sprites, monsters, items, effects).
- `scenes/`:
  - `BootScene`: Generates all pixel-art textures, animations, and hands off to `WorldScene` + `HUDScene`.
  - `WorldScene`: Renders the multi-layer tilemap, spawns player/entities/objects, runs physics & collisions, camera following, and interactive world triggers.
  - `HUDScene`: Fixed screen-space retro RPG overlay (portrait, HP/MP/EXP bars, mini-map, chat/log, action bar, modal panels for Inventory/Equipment/Character/Map).
- `entities/`: `Player` (movement, animations, attack hitbox, stats), `Monster` (AI FSM: idle/patrol/chase/attack/return/dead), `WorldItemDrop` (loot pickup).
- `systems/`: `MapBuilder` (interconnected zone tilemaps & collision layers), `InputSystem` (WASD/Arrows, Space, E, I, C, M, K, Enter), `CombatSystem`, `ProgressionSystem`, `InventorySystem`, `AudioSystem`.
- `network/`: `NetworkClient` abstraction so local single-player Phase 1–2 seamlessly connects to Colyseus `WorldRoom` in Phase 3.

## 4. Shared Domain (`shared/`)

Single source of truth for both client and server:
- `types/`: `CharacterState`, `MonsterState`, `ItemDefinition`, `InventorySlot`, `EquipmentSlots`, `ZoneDefinition`, `CombatEvent`.
- `constants/`:
  - `progression.ts`: Configurable EXP curve (Levels 1–100), attribute scaling, derived stat formulas (Max HP, Max MP, Attack, Defense, Crit Rate, Speed).
  - `items.ts`: Weapons, armor, helmets, boots, accessories, potions, materials with 5 rarity tiers (Common -> Legendary).
  - `monsters.ts`: Slime, Wild Boar, Wolf, Goblin, Skeleton, Orc, Dark Knight, Dragon templates with drop tables.
  - `world.ts`: Zone metadata for all 6 world regions (Starting Town, Green Forest, Abandoned City, Dark Cave, Desert Wasteland, Mysterious Island).

## 5. Server & Persistence Architecture (Phase 3+)

- `server/src/rooms/WorldRoom.ts`: Authoritative Colyseus room per zone (capacity 20 players). Validates movement speed/collisions, runs monster AI and combat damage calculations, awards EXP/drops, broadcasts chat.
- `server/src/auth/`: Registration, login, bcrypt password hashing, JWT verification.
- `server/src/database/`: Prisma repository layer saving character state on disconnect and periodic checkpoints.
