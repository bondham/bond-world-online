# BOND WORLD ONLINE — UI DESIGN SYSTEM 2026
## Canva UI Design Studio Integration & Specification

---

## 1. Visual Identity & Art Direction
- **Theme**: Next-Gen Pixel Art 2026 — Premium Dimensional Retro RPG
- **Surface Materiality**: Layered dark midnight-slate interiors (`#151c2e` → `#0e1322`) framed by embossed burnished bronze & gold metallic bevels (`#f2cf78` highlight / `#b58b42` mid / `#4f3616` deep shadow) with riveted corners and sapphire crest inlays (`#5cd6ff`).
- **Lighting & Depth**: Multi-layered inner top-bevel highlights, recessed dark item slots with inset top-shadow, and soft ambient drop shadows (`0 10px 28px rgba(4, 7, 15, 0.78)`).
- **Typography**: `'Silkscreen'` for crisp retro numeric badges/stats + `'Chakra Petch'` (500/700) for sharp Thai & Latin UI headers and labels.

## 2. Design Tokens (`tokens.css`)
- **Primary Gold Accent**: `--gold-hi: #ffe082`, `--gold-mid: #cfa048`, `--gold-lo: #61431a`
- **Metallic Slate Surface**: `--bg-panel-top: #1d2740`, `--bg-panel-bot: #111728`, `--bg-recess: #0b101c`
- **Vital Gauges**:
  - HP: `#ff5464` → `#b51d30`
  - MP: `#4ea3ff` → `#1f59b0`
  - EXP: `#ffd447` → `#c48512`
- **Item Rarity System**:
  - Common `#d4d8e0` | Uncommon `#52e07a` | Rare `#4da6ff` | Epic `#c66bff` | Legendary `#ffb830`
- **Button States**: Default (beveled slate-bronze) → Hover (lit gold rim + lifted glow) → Pressed (`translateY(1px)` recessed inset) → Active (royal arcane violet `#3e2c61` + `#ffe082` border) → Disabled (`opacity: 0.45`, desaturated).

## 3. Canva 14-Page Architecture (`BOND WORLD ONLINE — UI DESIGN SYSTEM 2026`)
| Page | Screen | Live Game Status | Exported Assets Used |
|---|---|---|---|
| **PAGE 01** | Main Game HUD | Implemented & Live | `panel_frame_gold.png`, `portrait_bezel.png`, `portrait_hero.png`, `gold_coin.png` |
| **PAGE 02** | Inventory Interface (24-Slot Grid) | Implemented & Live | `slot_frame.png`, `header_ornament.svg`, `items/*/*.png` |
| **PAGE 03** | Character Status | Implemented & Live | `panel_frame_gold.png`, `ui_stats.png`, `header_ornament.svg` |
| **PAGE 04** | Equipment Interface (Tabbed) | Implemented & Live | `slot_frame.png`, `items/weapons/*.png`, `items/armor/*.png` |
| **PAGE 05** | Skill & Action Bar | Implemented & Live | `btn_rpg_*.png`, `ui_slash.png`, `ui_talk.png`, `ui_sit.png`, `ui_emote.png` |
| **PAGE 06** | World Map & Mini Map | Implemented & Live | `panel_frame_gold.png`, `ui_map.png`, live Canvas Minimap |
| **PAGE 07** | Quest Interface | Implemented & Live | `ui_quest.png`, `header_ornament.svg` |
| **PAGE 08** | Multiplayer Chat Window | Implemented & Live | Recessed translucent chat tray + channel colors |
| **PAGE 09** | Party Interface | Implemented & Live | `ui_party.png`, live member HP/MP gauge card (Phase 5 ready) |
| **PAGE 10** | NPC Dialogue, Shop, Forge & Bank | Implemented & Live | `panel_frame_gold.png`, `slot_frame.png`, item icons |
| **PAGE 11** | Login Screen | Implemented & Live | `canva/canva_emblem_crest.png`, `canva/canva_header_ornament.png`, `panel_frame_gold.png` |
| **PAGE 12** | Character Selection & Customize | Implemented & Live | `canva/canva_portrait_frame.png`, `portrait_hero.png`, live Name & Title selector |
| **PAGE 13** | Settings Interface | Implemented & Live | `ui_settings.png`, live SFX Volume, Mute, Camera Zoom, Hero Name, Character Select shortcut |
| **PAGE 14** | Item Tooltip & Toast Notifications | Implemented & Live | Floating rarity hover tooltip + top-center toast notification banners |

## 4. Live Canva Project & Exported Assets
- **Canva Project Folder (`BOND WORLD ONLINE — UI DESIGN SYSTEM 2026`)**: https://www.canva.com/folder/FAHfFo2PPnI
- **14-Page UI Design System Deck (`DAHfFqt7NDo`)**: https://canva.link/j21444xd33zycjs
- **Separated Transparent Canva Pixel-Art Assets (`client/public/assets/ui/canva/`)**:
  - `canva_emblem_crest.png` (`MAHfFlkncYo`) — Royal metallic shield, crossed silver swords & sapphire crystal emblem
  - `canva_portrait_frame.png` (`MAHfFuhfR4Y`) — Riveted bronze & burnished gold square portrait frame with 4 corner sapphire gems
  - `canva_header_ornament.png` (`MAHfFgJxi2M`) — Symmetrical gold & sapphire filigree header ornament used across all modals & NPC dialogue
- All functional UI components remain modular and live-wired to Phaser game state (HP, MP, EXP, Level, Gold, Inventory, Equipment, Quests, Chat, Party, NPCs, Settings).
