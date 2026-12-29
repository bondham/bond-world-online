# BOND WORLD ONLINE

A retro 16-bit/32-bit browser-based open-world multiplayer RPG built with **Phaser 3**, **TypeScript**, **Vite**, **Colyseus**, and **PostgreSQL / Prisma**.

## Current Status

- **Live Playable Build (Cloud Run)**: https://bond-world-online-588803133849.asia-southeast1.run.app
- **Architecture & Project Structure**: Complete ([ARCHITECTURE.md](./ARCHITECTURE.md))
- **Phase 1 — Playable Foundation**: Complete & Verified in Browser
- **Phase 2 — RPG Core (Monsters, Combat, EXP/Levels, Loot, Inventory & Equipment)**: Complete & Verified in Browser
- **Phase 4 — Open World (All 6 Regions, Quests, Shop/Forge/Bank NPCs, Dungeons, Chests & Bosses)**: Complete & Verified in Browser
- **Graphic Asset Pipeline, RO Mouse Controls & Thai Localization**: Complete & Verified in Browser
- **Canva UI Design Studio — UI Design System 2026**: Complete (14-page blueprint, separated PNG/SVG UI assets, dimensional live HUD) & Verified in Browser
- **Phase 3 (Online Multiplayer) & Phase 5 (Party/PVP)**: Deferred for next step

See [CHECKLIST.md](./CHECKLIST.md) for the full phase-by-phase development checklist.

## Implemented Features (Phases 1, 2, 4 + 2026 Graphics & UI Upgrades)

- **120×84 Seamless 6-Region 16-Bit/32-Bit Open World (`MapBuilder` + `client/public/assets/`)**:
  - **AREA 01: เมืองเริ่มต้น (Bondhaven — Safe Zone)**: Cobblestone square, central stone fountain, Healer Sanctuary, Blacksmith Forge, Merchant Shop, Bank Vault Hall, signposts, and 5 animated Thai NPCs.
  - **AREA 02: ป่าสีเขียว & ลานกระซิบ (Green Forest)**: Slimes, Wild Boars, Timber Wolves, Goblin Raiders, forest stream & bridges, hidden chest.
  - **AREA 03: เมืองร้าง (Abandoned City)**: Ruined stone plazas, Ruins Skeletons & Orc Vanguards, relic chest.
  - **AREA 04: ถ้ำมืด (Dark Cave)**: Subterranean dungeon, **Mini-Boss Shadow Dark Knight** with *Shadow Nova* AoE, cavern chest.
  - **AREA 05: ทะเลทรายรกร้าง (Desert Wasteland)**: Sand dunes, oasis, cacti, ancient pillars, Orcs & Dark Knight patrol.
  - **AREA 06: เกาะลึกลับ (Mysterious Island)**: Sea-bridge access, mystic sanctum, legendary chest, and **Boss Ancient Crimson Dragon** with *Crimson Inferno* AoE & top-center Boss Health Bar.
- **Graphic Asset Pipeline (`client/public/assets/asset-manifest.json` — 91 Assets)**:
  - Structured folders: `characters/`, `monsters/`, `tilesets/`, `maps/` (6-layer Tiled JSON), `items/`, `ui/`, `effects/`, `audio/`.
  - 60-frame Hero spritesheet (`hero_sheet.png`) with idle, walk, 4-frame sword slash, hit recoil, death, sit, and cheer animations plus pixel emotes.
- **Ragnarok Online-Style Mouse & Keyboard Controls**:
  - Click or hold ground to walk (green ring marker), click monsters to lock target (red ring) and auto-attack, click NPCs/chests/loot to auto-walk & interact, `/sit` posture with HP/MP regen, and pixel emote bubbles.
- **Next-Gen Pixel Art 2026 Dimensional UI (`design-system/canva-ui-studio/UI_DESIGN_SYSTEM_2026.md`)**:
  - Metallic bronze/gold beveled frames, embossed dark-slate surfaces, separated transparent PNG & SVG UI components, 12 custom pixel-icon Action Bar buttons, 24-slot recessed Inventory Grid with live Hover Tooltips, tabbed Status/Equipment, Quest Log, World Map with fast travel, Party window, Settings window (live Hero Name rename, Mute, SFX Volume, Camera Zoom), and Top-Center Toast notifications—all localized in Thai.
- **Interactive NPCs & Quest System (`[Q]` Quest Log)**:
  - **ผู้เฒ่าโรแวน (Quest Giver)**: 7 quests spanning Kill, Collect, Deliver, and Explore objectives with EXP, Gold & gear rewards.
  - **มาร่า (Merchant)**, **ทอริน (Blacksmith)**, **แบรม (Banker)**, and **ซิสเตอร์ไลร่า (Healer)**.
- **Real-Time Combat, Progression, Loot, Inventory & Equipment**:
  - 8 monster types with full AI state machines, Level 1–100 EXP curve, `STR`/`AGI`/`INT` stat allocation, 5 rarity tiers (`Common` → `Legendary`), 5 equipment slots, consumables (`[1]` / `[2]`), and Web Audio retro SFX.

## Project Structure

```
bond-world-online/
├── client/                  # Phaser 3 + Vite + TypeScript browser game
│   └── public/assets/       # 91 structured pixel-art, UI PNG/SVG, Tiled maps & audio assets
├── design-system/           # Canva UI Design Studio — UI Design System 2026 spec
├── server/                  # Colyseus + Node.js multiplayer backend (Phase 3+)
├── shared/                  # Shared RPG types, formulas, items, monsters, world data, unit tests
├── prisma/                  # PostgreSQL Prisma schema & migrations
├── deploy-web/              # Cloud Run static web deployment bundle
├── scripts/                 # Asset & 2026 UI studio generators
├── docker/                  # Dockerfiles for client & server
├── ARCHITECTURE.md          # System architecture
├── CHECKLIST.md             # Development checklist
├── docker-compose.yml
└── .env.example
```

## Controls

| Input | Action |
|---|---|
| `Left-Click / Hold Ground` | Walk to destination (Ragnarok Online style) |
| `Left-Click Monster / NPC / Loot` | Lock target & auto-attack / Auto-walk & interact |
| `W / A / S / D` or `Arrow Keys` | Move character (8-directional) |
| `Space` | Primary Sword Slash / Advance Dialogue |
| `E` | Interact with NPCs, signs, chests, or pick up loot |
| `X` (or `/sit`) / `V` | Toggle Sit posture (HP/MP regen) / Cycle pixel emotes |
| `1` / `2` | Drink HP / MP Potion |
| `I` / `C` / `Q` / `M` / `P` | Inventory / Status & Equipment / Quests / World Map / Party |
| `Enter` | Focus / Send Chat |

## Local Development

### Prerequisites
- Node.js 22+
- npm 10+
- Docker (for PostgreSQL in Phase 3+)

### Install Dependencies
```bash
npm install
```

### Run Client (Phaser 3 + Vite)
```bash
npm run dev:client
```
The game will be served at `http://localhost:5173`.

### Build & Typecheck Client
```bash
npm run build:client
```

### Run Shared Formula Unit Tests
```bash
npm run test:shared
```

### Environment Variables
Copy `.env.example` to `.env` and configure values as needed:
```bash
cp .env.example .env
```

### Database Setup (Phase 3+)
```bash
docker compose up -d postgres
npm run db:generate
npm run db:migrate
```
