#!/usr/bin/env python3
"""
BOND WORLD ONLINE — Graphic Asset Director Pipeline
Generates cohesive 16-bit / 32-bit retro pixel art transparent PNG spritesheets,
32x32 biome tilesets, item icons, combat/magic VFX, UI graphics, retro WAV audio,
Phaser-compatible multi-layer Tiled JSON maps, and asset-manifest.json.
"""

import json
import math
import os
import struct
import wave
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path("/home/antigravity/bond-world-online")
ASSETS = ROOT / "client" / "public" / "assets"

OUTLINE = (20, 16, 29, 255)
SHADOW = (14, 12, 22, 110)

MANIFEST = []


def reg(rel_path: str, category: str, img_or_size, frames: int, usage: str):
    if isinstance(img_or_size, Image.Image):
        w, h = img_or_size.size
        dims = f"{w}x{h}"
    else:
        dims = str(img_or_size)
    MANIFEST.append({
        "filename": f"assets/{rel_path}",
        "category": category,
        "dimensions": dims,
        "frames": frames,
        "source": "Original Procedural 16-Bit Pixel Art (Bond World Studio)",
        "license": "Original — Project Owned",
        "usage": usage,
    })


def save_png(img: Image.Image, rel_path: str, category: str, frames: int, usage: str):
    full = ASSETS / rel_path
    full.parent.mkdir(parents=True, exist_ok=True)
    img.save(full, format="PNG", optimize=True)
    reg(rel_path, category, img, frames, usage)


def rgba(hex_str: str, alpha: int = 255):
    h = hex_str.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)


def add_outline(img: Image.Image, outline_color=OUTLINE) -> Image.Image:
    """Adds a crisp 1px retro pixel-art dark outline around opaque pixels."""
    w, h = img.size
    src = img.load()
    out = img.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 180:
                        dst[x, y] = outline_color
                        break
    return out


# ============================================================================
# 1. HIGH-CRAFT 32x32 BIOME TILESETS (26 Tiles -> world_tileset.png + biome sheets)
# ============================================================================

def draw_grass_base(d: ImageDraw.ImageDraw, ox: int, oy: int, base="#539e46", mid="#468c3c", hi="#72bf52", lo="#326b32"):
    d.rectangle([ox, oy, ox + 31, oy + 31], fill=rgba(base))
    # Subtle organic pixel texture clusters
    patches = [
        (2, 3, 5, 4, mid), (16, 2, 6, 4, mid), (24, 12, 5, 5, mid),
        (5, 18, 6, 4, mid), (14, 24, 7, 4, mid), (22, 26, 5, 3, mid),
        (4, 5, 2, 2, hi), (18, 4, 2, 2, hi), (10, 14, 2, 2, hi),
        (25, 14, 2, 2, hi), (7, 22, 2, 2, hi), (20, 27, 2, 2, hi),
        (12, 8, 2, 1, lo), (28, 6, 2, 1, lo), (3, 28, 2, 1, lo), (17, 19, 2, 1, lo),
    ]
    for x, y, w, h, c in patches:
        d.rectangle([ox + x, oy + y, ox + x + w - 1, oy + y + h - 1], fill=rgba(c))
    # Tiny sunlit grass blades
    for bx, by in [(6, 10), (14, 6), (22, 18), (9, 26), (26, 24)]:
        d.point((ox + bx, oy + by), fill=rgba(hi))
        d.point((ox + bx + 1, oy + by + 1), fill=rgba(lo))


def draw_tile_32(tile_id: int) -> Image.Image:
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if tile_id == 0:  # Grass
        draw_grass_base(d, 0, 0)

    elif tile_id == 1:  # GrassFlower
        draw_grass_base(d, 0, 0)
        flowers = [
            (6, 7, "#ffe45e", "#fff9c4"),
            (22, 11, "#ff7aa2", "#ffd966"),
            (12, 23, "#78d5ff", "#ffffff"),
            (25, 24, "#ffe45e", "#ffffff"),
        ]
        for fx, fy, petal, center in flowers:
            d.rectangle([fx, fy + 2, fx + 1, fy + 4], fill=rgba("#2a5e2c"))
            d.rectangle([fx - 1, fy, fx + 2, fy + 2], fill=rgba(petal))
            d.point((fx, fy + 1), fill=rgba(center))

    elif tile_id == 2:  # GrassDark
        draw_grass_base(d, 0, 0, "#3a783a", "#2f6632", "#529947", "#214d28")

    elif tile_id == 3:  # DirtPath (warm sandy ochre like Reference Image 2)
        d.rectangle([0, 0, 31, 31], fill=rgba("#cfa163"))
        for x, y, w, h, c in [
            (2, 2, 6, 4, "#deb373"), (18, 4, 8, 5, "#deb373"), (8, 16, 9, 5, "#deb373"),
            (21, 22, 7, 5, "#deb373"), (4, 10, 5, 3, "#b8894d"), (14, 12, 5, 3, "#b8894d"),
            (24, 14, 5, 3, "#b8894d"), (11, 26, 6, 3, "#b8894d"), (2, 24, 4, 3, "#a1743e"),
        ]:
            d.rectangle([x, y, x + w - 1, y + h - 1], fill=rgba(c))
        for px, py in [(5, 6), (20, 9), (12, 20), (27, 26), (7, 29)]:
            d.rectangle([px, py, px + 1, py + 1], fill=rgba("#ebd099"))

    elif tile_id == 4:  # Cobble (beveled medieval stone plaza)
        d.rectangle([0, 0, 31, 31], fill=rgba("#4b5363"))
        for row in range(4):
            off = 0 if row % 2 == 0 else 4
            for col in range(4):
                bx = (col * 8 + off) % 32
                by = row * 8
                tone = "#8e99ab" if (row + col) % 2 == 0 else "#7d8899"
                d.rectangle([bx, by, min(31, bx + 6), by + 6], fill=rgba(tone))
                d.line([bx, by, min(31, bx + 6), by], fill=rgba("#aeb9cc"))
                d.line([bx, by + 6, min(31, bx + 6), by + 6], fill=rgba("#5c6578"))
        # Subtle grass tuft in crack
        d.rectangle([14, 15, 16, 16], fill=rgba("#4f8f45"))

    elif tile_id == 5:  # Water (sparkling turquoise-blue like Reference Image 2)
        d.rectangle([0, 0, 31, 31], fill=rgba("#1f6eb8"))
        for y in range(0, 32, 8):
            d.rectangle([0, y, 31, y + 3], fill=rgba("#287ecc"))
        ripples = [(3, 4, 8), (18, 9, 9), (7, 17, 10), (20, 23, 8), (4, 28, 7)]
        for rx, ry, rw in ripples:
            d.rectangle([rx, ry, rx + rw, ry + 1], fill=rgba("#54aef0"))
            d.rectangle([rx + 2, ry, rx + 5, ry], fill=rgba("#a6e1ff"))

    elif tile_id == 6:  # Bridge (detailed timber slats + railings)
        d.rectangle([0, 0, 31, 31], fill=rgba("#1f6eb8"))
        d.rectangle([0, 2, 31, 29], fill=rgba("#734724"))
        for x in range(0, 32, 6):
            d.rectangle([x, 4, min(31, x + 4), 27], fill=rgba("#a86e3b"))
            d.line([x, 4, min(31, x + 4), 4], fill=rgba("#c98f55"))
            d.line([x + 5, 4, x + 5, 27], fill=rgba("#4f2f16"))
            d.point((x + 2, 6), fill=rgba("#3b2310"))
            d.point((x + 2, 25), fill=rgba("#3b2310"))
        # Top & bottom wooden rail beams
        d.rectangle([0, 1, 31, 4], fill=rgba("#593518"))
        d.line([0, 2, 31, 2], fill=rgba("#bd844d"))
        d.rectangle([0, 27, 31, 30], fill=rgba("#593518"))
        d.line([0, 28, 31, 28], fill=rgba("#bd844d"))

    elif tile_id == 7:  # Oak Tree (rich 4-tone layered foliage like Reference Image 2)
        draw_grass_base(d, 0, 0, "#3a783a", "#2f6632", "#529947", "#214d28")
        # Ground cast shadow
        d.ellipse([4, 24, 27, 31], fill=SHADOW)
        # Trunk with bark shading
        d.rectangle([12, 18, 19, 28], fill=rgba("#5e371f"))
        d.rectangle([13, 18, 16, 28], fill=rgba("#824f2d"))
        d.line([11, 18, 11, 28], fill=OUTLINE)
        d.line([20, 18, 20, 28], fill=OUTLINE)
        # Layered foliage clusters
        tree_layer = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        td = ImageDraw.Draw(tree_layer)
        td.ellipse([3, 4, 28, 23], fill=rgba("#1f592c"))
        td.ellipse([4, 3, 27, 20], fill=rgba("#2e7a37"))
        td.ellipse([6, 3, 25, 17], fill=rgba("#47a346"))
        td.ellipse([8, 4, 21, 12], fill=rgba("#70c752"))
        td.ellipse([10, 5, 17, 9], fill=rgba("#9ae067"))
        # Secondary leaf puffs
        td.ellipse([4, 11, 13, 19], fill=rgba("#388f3d"))
        td.ellipse([18, 10, 27, 19], fill=rgba("#2a6e33"))
        tree_layer = add_outline(tree_layer)
        img.alpha_composite(tree_layer)

    elif tile_id == 8:  # Pine Tree (tiered evergreen)
        draw_grass_base(d, 0, 0, "#3a783a", "#2f6632", "#529947", "#214d28")
        d.ellipse([6, 25, 25, 31], fill=SHADOW)
        d.rectangle([13, 21, 18, 28], fill=rgba("#5e371f"))
        pine = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        pd = ImageDraw.Draw(pine)
        pd.polygon([(16, 2), (4, 24), (28, 24)], fill=rgba("#194734"))
        pd.polygon([(16, 2), (6, 18), (26, 18)], fill=rgba("#236647"))
        pd.polygon([(16, 2), (9, 12), (23, 12)], fill=rgba("#348a5b"))
        pd.polygon([(16, 3), (12, 9), (19, 9)], fill=rgba("#52b374"))
        pine = add_outline(pine)
        img.alpha_composite(pine)

    elif tile_id == 9:  # Rock (chiseled boulder with highlights)
        draw_grass_base(d, 0, 0)
        d.ellipse([4, 22, 27, 29], fill=SHADOW)
        rock = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        rd = ImageDraw.Draw(rock)
        rd.polygon([(6, 24), (4, 15), (10, 8), (21, 8), (27, 14), (26, 24)], fill=rgba("#5d6878"))
        rd.polygon([(7, 19), (6, 14), (11, 9), (20, 9), (24, 14), (20, 19)], fill=rgba("#8491a3"))
        rd.polygon([(10, 10), (18, 10), (15, 14), (9, 14)], fill=rgba("#b4c0d1"))
        rock = add_outline(rock)
        img.alpha_composite(rock)

    elif tile_id == 10:  # Fence
        draw_grass_base(d, 0, 0)
        d.rectangle([2, 10, 7, 28], fill=rgba("#754623"), outline=OUTLINE)
        d.rectangle([24, 10, 29, 28], fill=rgba("#754623"), outline=OUTLINE)
        d.rectangle([0, 13, 31, 17], fill=rgba("#a66b3a"), outline=OUTLINE)
        d.rectangle([0, 21, 31, 25], fill=rgba("#945d31"), outline=OUTLINE)
        d.line([3, 11, 6, 11], fill=rgba("#cc8f58"))
        d.line([25, 11, 28, 11], fill=rgba("#cc8f58"))

    elif tile_id == 11:  # WallStone (medieval fortress masonry)
        d.rectangle([0, 0, 31, 31], fill=rgba("#464f61"))
        d.rectangle([0, 0, 31, 6], fill=rgba("#8e9aad"))
        d.line([0, 0, 31, 0], fill=rgba("#b5c2d4"))
        d.line([0, 6, 31, 6], fill=rgba("#2c3240"))
        for row, y in enumerate([8, 16, 24]):
            off = 0 if row % 2 == 0 else 8
            for x in range(-8, 32, 16):
                bx = x + off
                x0, x1 = max(0, bx), min(31, bx + 14)
                if x0 <= x1:
                    d.rectangle([x0, y, x1, min(31, y + 6)], fill=rgba("#69748a"))
                    d.line([x0, y, x1, y], fill=rgba("#8894ab"))
        d.rectangle([0, 29, 31, 31], fill=rgba("#292f3b"))

    elif tile_id == 12:  # RoofRed (warm terracotta shingles like Ref Image 1 & 2)
        d.rectangle([0, 0, 31, 31], fill=rgba("#8c272c"))
        for y in range(0, 32, 8):
            d.rectangle([0, y, 31, y + 5], fill=rgba("#ba3a38"))
            d.line([0, y, 31, y], fill=rgba("#de5f4e"))
            d.line([0, y + 6, 31, y + 6], fill=rgba("#5c181d"))
            off = 0 if (y // 8) % 2 == 0 else 4
            for x in range(off, 32, 8):
                d.line([x, y, x, y + 6], fill=rgba("#6e1d22"))

    elif tile_id == 13:  # RoofBlue (slate medieval shingles)
        d.rectangle([0, 0, 31, 31], fill=rgba("#25456e"))
        for y in range(0, 32, 8):
            d.rectangle([0, y, 31, y + 5], fill=rgba("#38659e"))
            d.line([0, y, 31, y], fill=rgba("#5689c7"))
            d.line([0, y + 6, 31, y + 6], fill=rgba("#182e4d"))
            off = 0 if (y // 8) % 2 == 0 else 4
            for x in range(off, 32, 8):
                d.line([x, y, x, y + 6], fill=rgba("#1e395e"))

    elif tile_id == 14:  # HouseWall (timber-framed medieval plaster + glowing window)
        d.rectangle([0, 0, 31, 31], fill=rgba("#e3d2b3"))
        # Timber beams
        d.rectangle([0, 0, 31, 3], fill=rgba("#5e3a20"))
        d.rectangle([0, 0, 3, 25], fill=rgba("#5e3a20"))
        d.rectangle([28, 0, 31, 25], fill=rgba("#5e3a20"))
        # Stone foundation
        d.rectangle([0, 25, 31, 31], fill=rgba("#6e7787"))
        d.line([0, 25, 31, 25], fill=rgba("#474e5c"))
        # Glowing leaded window
        d.rectangle([9, 7, 22, 20], fill=rgba("#472b17"), outline=OUTLINE)
        d.rectangle([11, 9, 20, 18], fill=rgba("#ffdb63"))
        d.rectangle([11, 9, 15, 13], fill=rgba("#fff5b8"))
        d.line([15, 9, 15, 18], fill=rgba("#472b17"), width=2)
        d.line([11, 13, 20, 13], fill=rgba("#472b17"), width=2)

    elif tile_id == 15:  # HouseDoor (arched oak door with iron hinges)
        d.rectangle([0, 0, 31, 31], fill=rgba("#e3d2b3"))
        d.rectangle([0, 0, 31, 3], fill=rgba("#5e3a20"))
        d.rectangle([0, 25, 31, 31], fill=rgba("#7d8799"))
        d.rectangle([7, 6, 24, 29], fill=rgba("#4a2914"), outline=OUTLINE)
        d.rectangle([9, 8, 22, 28], fill=rgba("#7a4624"))
        d.line([13, 8, 13, 28], fill=rgba("#5c3318"))
        d.line([18, 8, 18, 28], fill=rgba("#5c3318"))
        d.rectangle([19, 17, 21, 20], fill=rgba("#f5c842"))

    elif tile_id == 16:  # Bush (berry shrub)
        draw_grass_base(d, 0, 0)
        d.ellipse([4, 21, 27, 28], fill=SHADOW)
        b = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        bd = ImageDraw.Draw(b)
        bd.ellipse([5, 10, 26, 26], fill=rgba("#23612c"))
        bd.ellipse([7, 8, 24, 22], fill=rgba("#3b9141"))
        bd.ellipse([9, 9, 19, 16], fill=rgba("#63bd57"))
        for rx, ry in [(10, 14), (19, 16), (14, 19)]:
            bd.rectangle([rx, ry, rx + 2, ry + 2], fill=rgba("#e84855"))
        b = add_outline(b)
        img.alpha_composite(b)

    elif tile_id == 17:  # Fountain (ornate stone plaza fountain)
        img = draw_tile_32(4)  # cobble base
        d = ImageDraw.Draw(img)
        f = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        fd = ImageDraw.Draw(f)
        fd.ellipse([2, 4, 29, 28], fill=rgba("#7c8799"))
        fd.ellipse([4, 6, 27, 26], fill=rgba("#2675bf"))
        fd.ellipse([6, 8, 25, 24], fill=rgba("#4eaef5"))
        fd.rectangle([13, 9, 18, 21], fill=rgba("#aeb9cc"))
        fd.ellipse([12, 6, 19, 11], fill=rgba("#b8f0ff"))
        fd.point((10, 16), fill=rgba("#ffffff"))
        fd.point((21, 14), fill=rgba("#ffffff"))
        f = add_outline(f)
        img.alpha_composite(f)

    elif tile_id == 18:  # Signpost
        draw_grass_base(d, 0, 0)
        s = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        sd = ImageDraw.Draw(s)
        sd.rectangle([14, 16, 17, 28], fill=rgba("#6e4223"))
        sd.rectangle([6, 6, 25, 17], fill=rgba("#a86f3e"))
        sd.rectangle([8, 8, 23, 15], fill=rgba("#c99057"))
        sd.line([10, 10, 21, 10], fill=rgba("#5c361a"))
        sd.line([10, 13, 18, 13], fill=rgba("#5c361a"))
        s = add_outline(s)
        img.alpha_composite(s)

    elif tile_id == 19:  # Sand (rippled desert dunes)
        d.rectangle([0, 0, 31, 31], fill=rgba("#e3c581"))
        for y in range(4, 30, 8):
            d.arc([0, y - 3, 20, y + 4], 0, 180, fill=rgba("#cfa963"))
            d.arc([12, y - 2, 31, y + 5], 180, 360, fill=rgba("#f2da99"))
        for px, py in [(6, 10), (22, 16), (14, 26)]:
            d.point((px, py), fill=rgba("#b58f4c"))

    elif tile_id == 20:  # CaveFloor
        d.rectangle([0, 0, 31, 31], fill=rgba("#383345"))
        for x, y, w, h, c in [
            (3, 4, 7, 5, "#464057"), (18, 7, 8, 6, "#464057"),
            (8, 19, 9, 6, "#2c2838"), (21, 22, 6, 5, "#464057"),
        ]:
            d.rectangle([x, y, x + w, y + h], fill=rgba(c))

    elif tile_id == 21:  # CaveWall
        d.rectangle([0, 0, 31, 31], fill=rgba("#1b1724"))
        d.rectangle([1, 1, 30, 10], fill=rgba("#362f47"))
        d.line([1, 1, 30, 1], fill=rgba("#524869"))
        d.rectangle([1, 12, 14, 22], fill=rgba("#292436"))
        d.rectangle([16, 12, 30, 22], fill=rgba("#241f30"))
        d.rectangle([2, 24, 29, 30], fill=rgba("#14111c"))

    elif tile_id == 22:  # RuinsFloor (mossy ancient flagstones)
        d.rectangle([0, 0, 31, 31], fill=rgba("#585f6b"))
        for rx, ry in [(1, 1), (17, 1), (1, 17), (17, 17)]:
            d.rectangle([rx, ry, rx + 13, ry + 13], fill=rgba("#757d8c"))
            d.line([rx, ry, rx + 13, ry], fill=rgba("#929bab"))
        d.rectangle([12, 12, 18, 16], fill=rgba("#3d783d"))  # moss patch

    elif tile_id == 23:  # Cactus
        img = draw_tile_32(19)
        c = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        cd = ImageDraw.Draw(c)
        cd.rectangle([12, 5, 19, 27], fill=rgba("#2f8a47"))
        cd.rectangle([14, 6, 16, 26], fill=rgba("#4db564"))
        cd.rectangle([6, 11, 12, 16], fill=rgba("#2f8a47"))
        cd.rectangle([6, 8, 10, 15], fill=rgba("#4db564"))
        cd.rectangle([19, 13, 25, 18], fill=rgba("#2f8a47"))
        cd.rectangle([21, 10, 25, 17], fill=rgba("#4db564"))
        c = add_outline(c)
        img.alpha_composite(c)

    elif tile_id == 24:  # MysticGrass (Aether Isle)
        draw_grass_base(d, 0, 0, "#2c7a78", "#226363", "#48b0ab", "#1a4a4d")
        d.rectangle([8, 9, 9, 10], fill=rgba("#9ef9ff"))
        d.rectangle([22, 21, 23, 22], fill=rgba("#d69cff"))

    elif tile_id == 25:  # ShrineTile (Glowing Aether Sanctum)
        d.rectangle([0, 0, 31, 31], fill=rgba("#313d59"))
        d.rectangle([2, 2, 29, 29], fill=rgba("#47587d"), outline=rgba("#6e84b3"))
        d.rectangle([7, 7, 24, 24], fill=rgba("#242e45"))
        d.rectangle([10, 10, 21, 21], fill=rgba("#3ad7e8"))
        d.rectangle([13, 13, 18, 18], fill=rgba("#b8fcff"))

    return img


def generate_tilesets():
    tile_count = 26
    atlas = Image.new("RGBA", (tile_count * 32, 32), (0, 0, 0, 0))
    biome_groups = {
        "tilesets/grass/grass_tiles.png": [0, 1, 2, 3, 16],
        "tilesets/forest/forest_tiles.png": [7, 8, 9, 5, 6],
        "tilesets/town/town_tiles.png": [4, 10, 11, 12, 13, 14, 15, 17, 18],
        "tilesets/dungeon/dungeon_tiles.png": [20, 21, 22, 24, 25],
        "tilesets/desert/desert_tiles.png": [19, 23],
    }

    tiles = [draw_tile_32(i) for i in range(tile_count)]
    for idx, t in enumerate(tiles):
        atlas.paste(t, (idx * 32, 0))

    save_png(atlas, "tilesets/world_tileset.png", "tileset", tile_count, "Master 32x32 Phaser tilemap atlas (26 tiles)")

    for rel, ids in biome_groups.items():
        sheet = Image.new("RGBA", (len(ids) * 32, 32), (0, 0, 0, 0))
        for i, tid in enumerate(ids):
            sheet.paste(tiles[tid], (i * 32, 0))
        save_png(sheet, rel, "tileset", len(ids), f"Biome tileset sheet ({Path(rel).stem})")


# ============================================================================
# 2. CHARACTER & NPC SPRITE SHEETS (32x32, 1px outline, 3-tone cel shading)
# ============================================================================

def draw_humanoid_frame(
    direction: int,  # 0=down, 1=up, 2=left, 3=right
    phase: int,      # 0..3 frame phase
    pal: dict,
    pose: str = "walk",  # walk | idle | attack | sit | hit | dead | cheer
) -> Image.Image:
    raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(raw)

    if pose == "dead":
        # 0 = collapsing on knees, 1 = fallen flat on ground
        if phase == 0:
            d.rectangle([10, 21, 21, 27], fill=rgba(pal["tunic"]))
            d.rectangle([10, 12, 21, 21], fill=rgba(pal["skin"]))
            d.rectangle([9, 10, 22, 15], fill=rgba(pal["hair"]))
            d.rectangle([11, 16, 13, 17], fill=OUTLINE)
            d.rectangle([18, 16, 20, 17], fill=OUTLINE)
        else:
            d.rectangle([9, 19, 24, 26], fill=rgba(pal["tunic"]))
            d.rectangle([12, 22, 23, 24], fill=rgba(pal["trim"]))
            d.rectangle([23, 21, 28, 26], fill=rgba(pal["boots"]))
            d.rectangle([4, 17, 12, 25], fill=rgba(pal["skin"]))
            d.rectangle([3, 16, 10, 20], fill=rgba(pal["hair"]))
            d.line([6, 21, 9, 21], fill=OUTLINE)
        outlined = add_outline(raw)
        final = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ImageDraw.Draw(final).ellipse([3, 22, 28, 29], fill=SHADOW)
        final.alpha_composite(outlined)
        return final

    if pose == "sit":
        # Classic Ragnarok Online sitting rest pose (compact, legs tucked forward)
        bob = 0
        if direction == 0:
            d.rectangle([9, 17, 22, 25], fill=rgba(pal["cape"]))
        # Tucked boots sitting on ground
        d.rectangle([9, 24, 14, 28], fill=rgba(pal["boots"]))
        d.rectangle([17, 24, 22, 28], fill=rgba(pal["boots"]))
        # Lowered torso
        d.rectangle([10, 17, 21, 25], fill=rgba(pal["tunic"]))
        d.rectangle([11, 17, 16, 22], fill=rgba(pal["tunic_hi"]))
        d.rectangle([10, 22, 21, 24], fill=rgba(pal["trim"]))
        if direction == 1:
            d.rectangle([9, 17, 22, 26], fill=rgba(pal["cape"]))
        # Resting arms on lap
        d.rectangle([8, 18, 11, 24], fill=rgba(pal["tunic"]))
        d.rectangle([20, 18, 23, 24], fill=rgba(pal["tunic"]))
        d.rectangle([9, 23, 12, 25], fill=rgba(pal["skin"]))
        d.rectangle([19, 23, 22, 25], fill=rgba(pal["skin"]))
        # Head lowered by +3px
        d.rectangle([9, 8, 22, 18], fill=rgba(pal["skin"]))
        d.rectangle([10, 16, 21, 18], fill=rgba("#d9a47e"))
        d.rectangle([8, 6, 23, 11], fill=rgba(pal["hair"]))
        d.rectangle([10, 7, 19, 9], fill=rgba(pal["hair_hi"]))
        d.rectangle([7, 8, 9, 15], fill=rgba(pal["hair"]))
        d.rectangle([22, 8, 24, 15], fill=rgba(pal["hair"]))
        if direction == 1:
            d.rectangle([8, 8, 23, 17], fill=rgba(pal["hair"]))
        elif direction == 0:
            # Relaxed half-closed happy resting eyes
            d.line([11, 13, 13, 13], fill=OUTLINE)
            d.line([18, 13, 20, 13], fill=OUTLINE)
        elif direction == 2:
            d.line([10, 13, 12, 13], fill=OUTLINE)
            d.rectangle([16, 8, 23, 16], fill=rgba(pal["hair"]))
        else:
            d.line([19, 13, 21, 13], fill=OUTLINE)
            d.rectangle([8, 8, 15, 16], fill=rgba(pal["hair"]))
        outlined = add_outline(raw)
        final = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ImageDraw.Draw(final).ellipse([7, 25, 24, 30], fill=SHADOW)
        final.alpha_composite(outlined)
        return final

    # Compute posture offsets
    bob = 0
    lean_x = 0
    leg_l = 25
    leg_r = 25
    cape_flare = 0
    swing = 0
    blink = False

    if pose == "idle":
        bob = 1 if phase in (2, 3) else 0
        blink = (phase == 3)
    elif pose == "walk":
        bob = -1 if phase in (1, 3) else 0
        leg_l = 22 if phase == 1 else (26 if phase == 3 else 25)
        leg_r = 22 if phase == 3 else (26 if phase == 1 else 25)
        swing = 3 if phase == 1 else (-3 if phase == 3 else 0)
        cape_flare = 1 if phase in (1, 3) else 0
    elif pose == "attack":
        # 0=windup, 1=wide strike lunge, 2=follow-through, 3=guard recover
        bob = -1 if phase == 1 else (1 if phase == 0 else 0)
        if direction == 3:
            lean_x = -2 if phase == 0 else (2 if phase in (1, 2) else 0)
        elif direction == 2:
            lean_x = 2 if phase == 0 else (-2 if phase in (1, 2) else 0)
        leg_l = 24 if phase in (1, 2) else 25
        leg_r = 25
        cape_flare = 2 if phase in (1, 2) else 0
    elif pose == "hit":
        lean_x = -2 if phase == 0 else 2
        bob = 1
        cape_flare = 2
    elif pose == "cheer":
        bob = -2 if phase in (1, 3) else 0
        cape_flare = 1 if phase in (1, 3) else 0

    # Cape behind
    if direction == 0:
        d.rectangle([9 - cape_flare + lean_x, 14 + bob, 22 + cape_flare + lean_x, 24 + bob], fill=rgba(pal["cape"]))

    # Boots / legs
    d.rectangle([10 + lean_x, leg_l, 14 + lean_x, 28], fill=rgba(pal["boots"]))
    d.rectangle([17 + lean_x, leg_r, 21 + lean_x, 28], fill=rgba(pal["boots"]))

    # Torso tunic + highlight + belt
    d.rectangle([10 + lean_x, 14 + bob, 21 + lean_x, 24 + bob], fill=rgba(pal["tunic"]))
    d.rectangle([11 + lean_x, 14 + bob, 16 + lean_x, 20 + bob], fill=rgba(pal["tunic_hi"]))
    d.rectangle([10 + lean_x, 20 + bob, 21 + lean_x, 22 + bob], fill=rgba(pal["trim"]))
    d.rectangle([15 + lean_x, 20 + bob, 16 + lean_x, 22 + bob], fill=rgba("#fff0a8"))

    # Cape on back when facing up
    if direction == 1:
        d.rectangle([9 - cape_flare + lean_x, 14 + bob, 22 + cape_flare + lean_x, 25 + bob], fill=rgba(pal["cape"]))

    # Arms
    if pose == "cheer":
        # Arms raised high waving / cheering!
        raise_l = -6 if phase in (1, 3) else -4
        raise_r = -6 if phase in (0, 2) else -4
        d.rectangle([6, 14 + bob + raise_l, 10, 19 + bob], fill=rgba(pal["tunic_hi"]))
        d.rectangle([21, 14 + bob + raise_r, 25, 19 + bob], fill=rgba(pal["tunic_hi"]))
        d.rectangle([6, 12 + bob + raise_l, 9, 14 + bob + raise_l], fill=rgba(pal["skin"]))
        d.rectangle([22, 12 + bob + raise_r, 25, 14 + bob + raise_r], fill=rgba(pal["skin"]))
    elif pose == "hit":
        # Arms thrown outward in shock
        d.rectangle([5 + lean_x, 13 + bob, 9 + lean_x, 19 + bob], fill=rgba(pal["tunic"]))
        d.rectangle([22 + lean_x, 13 + bob, 26 + lean_x, 19 + bob], fill=rgba(pal["tunic"]))
        d.rectangle([5 + lean_x, 12 + bob, 8 + lean_x, 14 + bob], fill=rgba(pal["skin"]))
        d.rectangle([23 + lean_x, 12 + bob, 26 + lean_x, 14 + bob], fill=rgba(pal["skin"]))
    elif direction in (0, 1):
        d.rectangle([7 + lean_x, 15 + bob + swing, 10 + lean_x, 22 + bob + swing], fill=rgba(pal["tunic"]))
        d.rectangle([21 + lean_x, 15 + bob - swing, 24 + lean_x, 22 + bob - swing], fill=rgba(pal["tunic"]))
        d.rectangle([7 + lean_x, 21 + bob + swing, 10 + lean_x, 23 + bob + swing], fill=rgba(pal["skin"]))
        d.rectangle([21 + lean_x, 21 + bob - swing, 24 + lean_x, 23 + bob - swing], fill=rgba(pal["skin"]))
    elif direction == 2:
        d.rectangle([12 + lean_x, 15 + bob + swing, 17 + lean_x, 22 + bob + swing], fill=rgba(pal["tunic_hi"]))
        d.rectangle([12 + lean_x, 21 + bob + swing, 15 + lean_x, 23 + bob + swing], fill=rgba(pal["skin"]))
    else:
        d.rectangle([14 + lean_x, 15 + bob + swing, 19 + lean_x, 22 + bob + swing], fill=rgba(pal["tunic_hi"]))
        d.rectangle([16 + lean_x, 21 + bob + swing, 19 + lean_x, 23 + bob + swing], fill=rgba(pal["skin"]))

    # Sword rendering (expressive 4-phase slash arc when attacking!)
    if pal.get("sword"):
        if pose == "attack":
            if direction == 3:  # Right
                if phase == 0:  # Wind-up overhead
                    d.rectangle([15, 2, 18, 12], fill=rgba("#e3f2ff"))
                    d.rectangle([14, 11, 20, 13], fill=rgba("#f5c842"))
                elif phase == 1:  # Full forward thrust/slash
                    d.rectangle([20, 14, 31, 18], fill=rgba("#ffffff"))
                    d.rectangle([21, 15, 30, 17], fill=rgba("#bfe6ff"))
                    d.rectangle([19, 12, 21, 20], fill=rgba("#f5c842"))
                elif phase == 2:  # Low follow-through
                    d.line([20, 19, 29, 28], fill=rgba("#dce8f5"), width=3)
                    d.rectangle([19, 18, 22, 21], fill=rgba("#f5c842"))
                else:  # Guard recover
                    d.rectangle([23, 12, 25, 22], fill=rgba("#dce8f5"))
                    d.rectangle([22, 18, 26, 20], fill=rgba("#f5c842"))
            elif direction == 2:  # Left
                if phase == 0:
                    d.rectangle([14, 2, 17, 12], fill=rgba("#e3f2ff"))
                    d.rectangle([12, 11, 18, 13], fill=rgba("#f5c842"))
                elif phase == 1:
                    d.rectangle([0, 14, 11, 18], fill=rgba("#ffffff"))
                    d.rectangle([1, 15, 10, 17], fill=rgba("#bfe6ff"))
                    d.rectangle([10, 12, 12, 20], fill=rgba("#f5c842"))
                elif phase == 2:
                    d.line([11, 19, 2, 28], fill=rgba("#dce8f5"), width=3)
                    d.rectangle([9, 18, 12, 21], fill=rgba("#f5c842"))
                else:
                    d.rectangle([6, 12, 8, 22], fill=rgba("#dce8f5"))
                    d.rectangle([5, 18, 9, 20], fill=rgba("#f5c842"))
            elif direction == 0:  # Down
                if phase == 0:
                    d.rectangle([23, 6, 26, 16], fill=rgba("#e3f2ff"))
                    d.rectangle([22, 15, 27, 17], fill=rgba("#f5c842"))
                elif phase == 1:
                    d.rectangle([14, 21, 18, 31], fill=rgba("#ffffff"))
                    d.rectangle([12, 20, 20, 22], fill=rgba("#f5c842"))
                elif phase == 2:
                    d.line([12, 22, 4, 29], fill=rgba("#dce8f5"), width=3)
                    d.rectangle([10, 20, 14, 23], fill=rgba("#f5c842"))
                else:
                    d.rectangle([23, 12, 25, 22], fill=rgba("#dce8f5"))
                    d.rectangle([22, 18, 26, 20], fill=rgba("#f5c842"))
            else:  # Up
                if phase == 0:
                    d.rectangle([23, 8, 26, 18], fill=rgba("#e3f2ff"))
                    d.rectangle([22, 17, 27, 19], fill=rgba("#f5c842"))
                elif phase == 1:
                    d.rectangle([14, 0, 18, 11], fill=rgba("#ffffff"))
                    d.rectangle([12, 9, 20, 11], fill=rgba("#f5c842"))
                elif phase == 2:
                    d.line([12, 8, 4, 2], fill=rgba("#dce8f5"), width=3)
                    d.rectangle([10, 7, 14, 10], fill=rgba("#f5c842"))
                else:
                    d.rectangle([23, 12, 25, 22], fill=rgba("#dce8f5"))
                    d.rectangle([22, 18, 26, 20], fill=rgba("#f5c842"))
        elif pose == "cheer":
            # Raised sword in victory!
            d.rectangle([24, 2 + bob, 27, 12 + bob], fill=rgba("#e8f4ff"))
            d.rectangle([23, 11 + bob, 28, 13 + bob], fill=rgba("#f5c842"))
        else:
            if direction in (0, 3):
                d.rectangle([23 + lean_x, 12 + bob, 25 + lean_x, 23 + bob], fill=rgba("#dce8f5"))
                d.rectangle([22 + lean_x, 18 + bob, 26 + lean_x, 20 + bob], fill=rgba("#f5c842"))
            elif direction == 2:
                d.rectangle([6 + lean_x, 12 + bob, 8 + lean_x, 23 + bob], fill=rgba("#dce8f5"))
                d.rectangle([5 + lean_x, 18 + bob, 9 + lean_x, 20 + bob], fill=rgba("#f5c842"))

    # Head + face shading
    d.rectangle([9 + lean_x, 5 + bob, 22 + lean_x, 15 + bob], fill=rgba(pal["skin"]))
    d.rectangle([10 + lean_x, 13 + bob, 21 + lean_x, 15 + bob], fill=rgba("#d9a47e"))
    # Hair (shaded)
    d.rectangle([8 + lean_x, 3 + bob, 23 + lean_x, 8 + bob], fill=rgba(pal["hair"]))
    d.rectangle([10 + lean_x, 4 + bob, 19 + lean_x, 6 + bob], fill=rgba(pal["hair_hi"]))
    d.rectangle([7 + lean_x, 5 + bob, 9 + lean_x, 12 + bob], fill=rgba(pal["hair"]))
    d.rectangle([22 + lean_x, 5 + bob, 24 + lean_x, 12 + bob], fill=rgba(pal["hair"]))

    if direction == 1:
        d.rectangle([8 + lean_x, 5 + bob, 23 + lean_x, 14 + bob], fill=rgba(pal["hair"]))
    elif direction == 0:
        if pose == "hit":
            # > < wince eyes!
            d.line([11 + lean_x, 10 + bob, 13 + lean_x, 11 + bob], fill=OUTLINE)
            d.line([18 + lean_x, 11 + bob, 20 + lean_x, 10 + bob], fill=OUTLINE)
            d.rectangle([14 + lean_x, 13 + bob, 17 + lean_x, 14 + bob], fill=rgba("#a62639"))
        elif blink:
            d.line([11 + lean_x, 11 + bob, 13 + lean_x, 11 + bob], fill=OUTLINE)
            d.line([18 + lean_x, 11 + bob, 20 + lean_x, 11 + bob], fill=OUTLINE)
        else:
            d.rectangle([11 + lean_x, 9 + bob, 13 + lean_x, 12 + bob], fill=OUTLINE)
            d.rectangle([18 + lean_x, 9 + bob, 20 + lean_x, 12 + bob], fill=OUTLINE)
            d.point((11 + lean_x, 9 + bob), fill=rgba("#ffffff"))
            d.point((18 + lean_x, 9 + bob), fill=rgba("#ffffff"))
            if pose == "cheer":
                d.rectangle([14 + lean_x, 13 + bob, 17 + lean_x, 14 + bob], fill=rgba("#d9536f"))
    elif direction == 2:
        if blink:
            d.line([10 + lean_x, 11 + bob, 12 + lean_x, 11 + bob], fill=OUTLINE)
        else:
            d.rectangle([10 + lean_x, 9 + bob, 12 + lean_x, 12 + bob], fill=OUTLINE)
            d.point((10 + lean_x, 9 + bob), fill=rgba("#ffffff"))
        d.rectangle([16 + lean_x, 5 + bob, 23 + lean_x, 13 + bob], fill=rgba(pal["hair"]))
    else:
        if blink:
            d.line([19 + lean_x, 11 + bob, 21 + lean_x, 11 + bob], fill=OUTLINE)
        else:
            d.rectangle([19 + lean_x, 9 + bob, 21 + lean_x, 12 + bob], fill=OUTLINE)
            d.point((20 + lean_x, 9 + bob), fill=rgba("#ffffff"))
        d.rectangle([8 + lean_x, 5 + bob, 15 + lean_x, 13 + bob], fill=rgba(pal["hair"]))

    outlined = add_outline(raw)
    final = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    fd = ImageDraw.Draw(final)
    fd.ellipse([8, 26, 23, 30], fill=SHADOW)
    final.alpha_composite(outlined)
    return final


def generate_characters():
    hero_pal = {
        "hair": "#b8451d", "hair_hi": "#eb6d34",
        "skin": "#fad2ac", "tunic": "#28649e", "tunic_hi": "#3f88c9",
        "trim": "#d49b35", "cape": "#b32b3b", "boots": "#3d261a", "sword": True,
    }
    # 4 cols x 15 rows = 60 frames (128x480):
    # Rows 0-3: Walk (down, up, left, right)
    # Rows 4-7: Idle breathing & blinking (down, up, left, right)
    # Rows 8-11: Attack 4-frame combo (down, up, left, right)
    # Row 12: Sit pose (down, up, left, right)
    # Row 13: Hit recoil (0,1), Death collapse (2,3)
    # Row 14: Cheer / Wave emote (4 frames)
    sheet = Image.new("RGBA", (128, 480), (0, 0, 0, 0))
    for dir_idx in range(4):
        for frame in range(4):
            sheet.paste(draw_humanoid_frame(dir_idx, frame, hero_pal, "walk"), (frame * 32, dir_idx * 32))
            sheet.paste(draw_humanoid_frame(dir_idx, frame, hero_pal, "idle"), (frame * 32, (4 + dir_idx) * 32))
            sheet.paste(draw_humanoid_frame(dir_idx, frame, hero_pal, "attack"), (frame * 32, (8 + dir_idx) * 32))
    for dir_idx in range(4):
        sheet.paste(draw_humanoid_frame(dir_idx, 0, hero_pal, "sit"), (dir_idx * 32, 12 * 32))
    sheet.paste(draw_humanoid_frame(0, 0, hero_pal, "hit"), (0, 13 * 32))
    sheet.paste(draw_humanoid_frame(0, 1, hero_pal, "hit"), (32, 13 * 32))
    sheet.paste(draw_humanoid_frame(0, 0, hero_pal, "dead"), (64, 13 * 32))
    sheet.paste(draw_humanoid_frame(0, 1, hero_pal, "dead"), (96, 13 * 32))
    for frame in range(4):
        sheet.paste(draw_humanoid_frame(0, frame, hero_pal, "cheer"), (frame * 32, 14 * 32))
    save_png(sheet, "characters/player/hero_sheet.png", "character", 60, "Player hero 60-frame spritesheet (walk, idle, 4-frame attack, sit, hit, death, cheer)")

    # Hero Portrait (48x48)
    port = Image.new("RGBA", (48, 48), rgba("#192338"))
    pd = ImageDraw.Draw(port)
    pd.rectangle([2, 2, 45, 45], fill=rgba("#263657"), outline=rgba("#c9a45c"))
    bust = draw_humanoid_frame(0, 0, hero_pal, "idle").crop((4, 1, 28, 25)).resize((42, 42), Image.Resampling.NEAREST)
    port.alpha_composite(bust, (3, 4))
    save_png(port, "ui/icons/portrait_hero.png", "ui", 1, "HUD hero portrait icon")

    # NPCs (4-frame idle breathing & blinking sheets)
    npcs = [
        ("elder", {"hair": "#dce2eb", "hair_hi": "#ffffff", "skin": "#f5caa6", "tunic": "#357845", "tunic_hi": "#4da35c", "trim": "#f0c84b", "cape": "#245431", "boots": "#472f1d"}),
        ("healer", {"hair": "#ebb946", "hair_hi": "#ffe382", "skin": "#fce0c5", "tunic": "#dde8f5", "tunic_hi": "#ffffff", "trim": "#479ce6", "cape": "#bdd4ed", "boots": "#5c4234"}),
        ("blacksmith", {"hair": "#2f313b", "hair_hi": "#4c5061", "skin": "#e3ae86", "tunic": "#5c4234", "tunic_hi": "#785745", "trim": "#d68036", "cape": "#383d47", "boots": "#261d17"}),
        ("merchant", {"hair": "#9c3e26", "hair_hi": "#c95b3a", "skin": "#f7cda8", "tunic": "#a85427", "tunic_hi": "#cc713b", "trim": "#f5cc4c", "cape": "#6e3315", "boots": "#3d2415"}),
        ("banker", {"hair": "#47375c", "hair_hi": "#6e578c", "skin": "#f2c4a0", "tunic": "#673082", "tunic_hi": "#8a48ab", "trim": "#f5c842", "cape": "#3e1b52", "boots": "#291e33"}),
    ]
    for name, pal in npcs:
        ns = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
        for f in range(4):
            ns.paste(draw_humanoid_frame(0, f, pal, "idle"), (f * 32, 0))
        save_png(ns, f"characters/npc/{name}.png", "npc", 4, f"NPC {name} 4-frame idle spritesheet")


# ============================================================================
# 3. MONSTER & BOSS SPRITE SHEETS (Glossy 16-bit shading + 1px outlines)
# ============================================================================

def generate_monsters():
    # 1. Green Slime (4 bounce frames, 32x32)
    slime = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for f in range(4):
        raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(raw)
        squish = [0, 2, -2, 1][f]
        d.ellipse([4 - squish, 10 + squish, 27 + squish, 27], fill=rgba("#20944c"))
        d.ellipse([6 - squish, 11 + squish, 25 + squish, 24], fill=rgba("#38cc68"))
        d.ellipse([8, 12 + squish, 20, 19 + squish], fill=rgba("#6be888"))
        d.rectangle([9, 13 + squish, 12, 16 + squish], fill=rgba("#d4ffde"))  # glossy shine
        d.rectangle([10, 18 + squish, 13, 21 + squish], fill=OUTLINE)
        d.rectangle([19, 18 + squish, 22, 21 + squish], fill=OUTLINE)
        d.point((11, 18 + squish), fill=rgba("#ffffff"))
        d.point((20, 18 + squish), fill=rgba("#ffffff"))
        out = add_outline(raw)
        frame = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ImageDraw.Draw(frame).ellipse([5, 24, 26, 30], fill=SHADOW)
        frame.alpha_composite(out)
        slime.paste(frame, (f * 32, 0))
    save_png(slime, "monsters/slime/slime_sheet.png", "monster", 4, "Green Slime 4-frame bounce spritesheet")

    # 2. Wild Boar (4 frames)
    boar = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for f in range(4):
        raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(raw)
        bob = -1 if f in (1, 3) else 0
        d.ellipse([4, 10 + bob, 27, 25 + bob], fill=rgba("#754529"))
        d.ellipse([6, 11 + bob, 24, 22 + bob], fill=rgba("#995c38"))
        d.rectangle([10, 8 + bob, 21, 12 + bob], fill=rgba("#4f2b17"))  # mane
        d.rectangle([11, 17 + bob, 20, 22 + bob], fill=rgba("#d49072"))  # snout
        d.polygon([(9, 18 + bob), (11, 22 + bob), (12, 18 + bob)], fill=rgba("#fff9e6"))
        d.polygon([(22, 18 + bob), (20, 22 + bob), (19, 18 + bob)], fill=rgba("#fff9e6"))
        d.rectangle([10, 14 + bob, 12, 16 + bob], fill=rgba("#ff3b3b"))
        d.rectangle([19, 14 + bob, 21, 16 + bob], fill=rgba("#ff3b3b"))
        d.rectangle([7, 24, 11, 28], fill=rgba("#3b2112"))
        d.rectangle([20, 24, 24, 28], fill=rgba("#3b2112"))
        out = add_outline(raw)
        frame = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ImageDraw.Draw(frame).ellipse([4, 25, 27, 30], fill=SHADOW)
        frame.alpha_composite(out)
        boar.paste(frame, (f * 32, 0))
    save_png(boar, "monsters/wolf/boar_sheet.png", "monster", 4, "Wild Boar 4-frame spritesheet")

    # 3. Timber Wolf (4 frames)
    wolf = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for f in range(4):
        raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(raw)
        bob = -1 if f in (1, 3) else 0
        d.ellipse([5, 11 + bob, 26, 24 + bob], fill=rgba("#637082"))
        d.ellipse([7, 9 + bob, 24, 21 + bob], fill=rgba("#8696ab"))
        d.polygon([(8, 10 + bob), (6, 4 + bob), (12, 8 + bob)], fill=rgba("#4b5563"))
        d.polygon([(23, 10 + bob), (25, 4 + bob), (19, 8 + bob)], fill=rgba("#4b5563"))
        d.ellipse([10, 16 + bob, 21, 23 + bob], fill=rgba("#d5dfeb"))
        d.rectangle([14, 17 + bob, 17, 19 + bob], fill=OUTLINE)
        d.rectangle([10, 13 + bob, 13, 15 + bob], fill=rgba("#ffd23f"))
        d.rectangle([18, 13 + bob, 21, 15 + bob], fill=rgba("#ffd23f"))
        d.rectangle([8, 23, 11, 28], fill=rgba("#434d5c"))
        d.rectangle([20, 23, 23, 28], fill=rgba("#434d5c"))
        out = add_outline(raw)
        frame = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ImageDraw.Draw(frame).ellipse([5, 25, 26, 30], fill=SHADOW)
        frame.alpha_composite(out)
        wolf.paste(frame, (f * 32, 0))
    save_png(wolf, "monsters/wolf/wolf_sheet.png", "monster", 4, "Timber Wolf 4-frame spritesheet")

    # 4. Goblin Raider (4 frames)
    gob = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for f in range(4):
        raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(raw)
        bob = -1 if f in (1, 3) else 0
        d.rectangle([10, 23, 14, 28], fill=rgba("#4a2d19"))
        d.rectangle([17, 23, 21, 28], fill=rgba("#4a2d19"))
        d.rectangle([9, 15 + bob, 22, 24 + bob], fill=rgba("#823529"))
        d.rectangle([9, 19 + bob, 22, 21 + bob], fill=rgba("#d9ab4e"))
        d.ellipse([8, 5 + bob, 23, 16 + bob], fill=rgba("#5aa844"))
        d.ellipse([10, 6 + bob, 20, 12 + bob], fill=rgba("#78c959"))
        d.polygon([(9, 9 + bob), (3, 7 + bob), (8, 13 + bob)], fill=rgba("#5aa844"))
        d.polygon([(22, 9 + bob), (28, 7 + bob), (23, 13 + bob)], fill=rgba("#5aa844"))
        d.rectangle([11, 10 + bob, 14, 12 + bob], fill=rgba("#ff3d3d"))
        d.rectangle([18, 10 + bob, 21, 12 + bob], fill=rgba("#ff3d3d"))
        d.rectangle([23, 11 + bob, 26, 22 + bob], fill=rgba("#c9d6e3"))  # dagger
        out = add_outline(raw)
        frame = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ImageDraw.Draw(frame).ellipse([7, 26, 24, 30], fill=SHADOW)
        frame.alpha_composite(out)
        gob.paste(frame, (f * 32, 0))
    save_png(gob, "monsters/goblin/goblin_sheet.png", "monster", 4, "Goblin Raider 4-frame spritesheet")

    # 5. Ruins Skeleton (4 frames)
    skel = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for f in range(4):
        raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(raw)
        bob = -1 if f in (1, 3) else 0
        d.rectangle([11, 22, 14, 28], fill=rgba("#dce2eb"))
        d.rectangle([17, 22, 20, 28], fill=rgba("#dce2eb"))
        d.rectangle([10, 14 + bob, 21, 22 + bob], fill=rgba("#cfd6e0"))
        d.line([12, 16 + bob, 19, 16 + bob], fill=OUTLINE)
        d.line([12, 19 + bob, 19, 19 + bob], fill=OUTLINE)
        d.ellipse([9, 4 + bob, 22, 15 + bob], fill=rgba("#f2f6fa"))
        d.rectangle([11, 8 + bob, 14, 11 + bob], fill=OUTLINE)
        d.rectangle([17, 8 + bob, 20, 11 + bob], fill=OUTLINE)
        d.point((12, 9 + bob), fill=rgba("#ff3b4e"))
        d.point((18, 9 + bob), fill=rgba("#ff3b4e"))
        d.rectangle([23, 8 + bob, 26, 22 + bob], fill=rgba("#b2c2d6"))
        out = add_outline(raw)
        frame = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ImageDraw.Draw(frame).ellipse([8, 26, 23, 30], fill=SHADOW)
        frame.alpha_composite(out)
        skel.paste(frame, (f * 32, 0))
    save_png(skel, "monsters/goblin/skeleton_sheet.png", "monster", 4, "Ruins Skeleton 4-frame spritesheet")

    # 6. Orc Vanguard (4 frames)
    orc = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    for f in range(4):
        raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(raw)
        bob = -1 if f in (1, 3) else 0
        d.rectangle([9, 23, 14, 28], fill=rgba("#3b261b"))
        d.rectangle([17, 23, 22, 28], fill=rgba("#3b261b"))
        d.rectangle([7, 13 + bob, 24, 24 + bob], fill=rgba("#4f5a6b"))
        d.rectangle([9, 15 + bob, 22, 21 + bob], fill=rgba("#39414f"))
        d.rectangle([9, 4 + bob, 22, 14 + bob], fill=rgba("#4b8539"))
        d.rectangle([11, 8 + bob, 14, 10 + bob], fill=rgba("#ff4242"))
        d.rectangle([17, 8 + bob, 20, 10 + bob], fill=rgba("#ff4242"))
        d.rectangle([11, 12 + bob, 13, 14 + bob], fill=rgba("#ffffff"))
        d.rectangle([18, 12 + bob, 20, 14 + bob], fill=rgba("#ffffff"))
        d.rectangle([25, 5 + bob, 28, 23 + bob], fill=rgba("#99a7ba"))
        d.rectangle([23, 5 + bob, 30, 11 + bob], fill=rgba("#cfdbe8"))
        out = add_outline(raw)
        frame = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ImageDraw.Draw(frame).ellipse([6, 26, 25, 30], fill=SHADOW)
        frame.alpha_composite(out)
        orc.paste(frame, (f * 32, 0))
    save_png(orc, "monsters/goblin/orc_sheet.png", "monster", 4, "Orc Vanguard 4-frame spritesheet")

    # 7. Shadow Dark Knight Mini-Boss (4 frames of 48x48)
    dk = Image.new("RGBA", (192, 48), (0, 0, 0, 0))
    for f in range(4):
        raw = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(raw)
        bob = -2 if f in (1, 3) else 0
        d.rectangle([11, 18 + bob, 36, 40 + bob], fill=rgba("#251a38"))  # cloak
        d.rectangle([14, 19 + bob, 33, 38 + bob], fill=rgba("#3f3359"))  # armor
        d.rectangle([16, 24 + bob, 31, 27 + bob], fill=rgba("#b56bff"))  # rune belt
        d.rectangle([14, 7 + bob, 33, 20 + bob], fill=rgba("#2b223d"))  # horned helm
        d.polygon([(14, 10 + bob), (7, 3 + bob), (12, 14 + bob)], fill=rgba("#c9d4e3"))
        d.polygon([(33, 10 + bob), (40, 3 + bob), (35, 14 + bob)], fill=rgba("#c9d4e3"))
        d.rectangle([17, 13 + bob, 21, 16 + bob], fill=rgba("#e08cff"))
        d.rectangle([26, 13 + bob, 30, 16 + bob], fill=rgba("#e08cff"))
        # Shadow Greatsword
        d.rectangle([36, 4 + bob, 41, 35 + bob], fill=rgba("#9d52ff"))
        d.rectangle([38, 6 + bob, 39, 32 + bob], fill=rgba("#e5c2ff"))
        d.rectangle([33, 30 + bob, 44, 33 + bob], fill=rgba("#f5c842"))
        out = add_outline(raw)
        frame = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
        ImageDraw.Draw(frame).ellipse([8, 38, 39, 46], fill=(110, 30, 190, 120))
        frame.alpha_composite(out)
        dk.paste(frame, (f * 48, 0))
    save_png(dk, "monsters/boss/dark_knight_sheet.png", "boss", 4, "Shadow Dark Knight Mini-Boss 48x48 spritesheet")

    # 8. Ancient Crimson Dragon Boss (4 wing-flap frames of 64x64)
    dr = Image.new("RGBA", (256, 64), (0, 0, 0, 0))
    for f in range(4):
        raw = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        d = ImageDraw.Draw(raw)
        flap = [-4, 0, 4, 0][f]
        bob = -2 if f == 0 else (2 if f == 2 else 0)
        # Left & right wings
        d.polygon([(20, 26 + bob), (3, 14 + flap), (6, 38 + flap), (22, 36 + bob)], fill=rgba("#8c1b26"))
        d.polygon([(19, 27 + bob), (8, 19 + flap), (10, 34 + flap), (21, 34 + bob)], fill=rgba("#c9303d"))
        d.polygon([(44, 26 + bob), (61, 14 + flap), (58, 38 + flap), (42, 36 + bob)], fill=rgba("#8c1b26"))
        d.polygon([(45, 27 + bob), (56, 19 + flap), (54, 34 + flap), (43, 34 + bob)], fill=rgba("#c9303d"))
        # Tail
        d.polygon([(28, 48 + bob), (36, 48 + bob), (32, 59 + bob)], fill=rgba("#a6212c"))
        # Torso & golden belly scales
        d.ellipse([19, 22 + bob, 45, 52 + bob], fill=rgba("#b52430"))
        d.ellipse([25, 28 + bob, 39, 49 + bob], fill=rgba("#f2bd4b"))
        for sy in range(32, 48, 4):
            d.line([27, sy + bob, 37, sy + bob], fill=rgba("#b87c1d"))
        # Head, horns & fiery snout
        d.ellipse([21, 8 + bob, 43, 27 + bob], fill=rgba("#cf2d3a"))
        d.polygon([(23, 12 + bob), (15, 2 + bob), (27, 9 + bob)], fill=rgba("#f7e3ab"))
        d.polygon([(41, 12 + bob), (49, 2 + bob), (37, 9 + bob)], fill=rgba("#f7e3ab"))
        d.rectangle([25, 16 + bob, 29, 19 + bob], fill=rgba("#ffe94d"))
        d.rectangle([35, 16 + bob, 39, 19 + bob], fill=rgba("#ffe94d"))
        d.rectangle([27, 22 + bob, 37, 25 + bob], fill=rgba("#ff7b29"))
        out = add_outline(raw)
        frame = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        ImageDraw.Draw(frame).ellipse([12, 52, 52, 62], fill=(220, 60, 20, 115))
        frame.alpha_composite(out)
        dr.paste(frame, (f * 64, 0))
    save_png(dr, "monsters/boss/dragon_sheet.png", "boss", 4, "Ancient Crimson Dragon Boss 64x64 spritesheet")


# ============================================================================
# 4. PIXEL ART ITEM ICONS (32x32 transparent PNGs — Ref Image 1 Grid UI)
# ============================================================================

def draw_sword_icon(blade: str, hi: str, guard: str, hilt: str) -> Image.Image:
    raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(raw)
    # Diagonal pixel sword
    for i in range(15):
        x, y = 24 - i, 6 + i
        d.rectangle([x, y, x + 3, y + 3], fill=rgba(blade))
        d.point((x + 1, y + 1), fill=rgba(hi))
    # Crossguard
    d.line([6, 17, 15, 26], fill=rgba(guard), width=3)
    # Hilt & pommel
    d.line([5, 27, 10, 22], fill=rgba(hilt), width=3)
    d.rectangle([4, 25, 7, 28], fill=rgba(guard))
    return add_outline(raw)


def draw_armor_icon(main: str, hi: str, trim: str) -> Image.Image:
    raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(raw)
    d.polygon([(8, 6), (23, 6), (27, 13), (23, 16), (22, 26), (9, 26), (8, 16), (4, 13)], fill=rgba(main))
    d.rectangle([11, 8, 17, 18], fill=rgba(hi))
    d.rectangle([9, 19, 22, 22], fill=rgba(trim))
    return add_outline(raw)


def draw_helm_icon(main: str, hi: str, trim: str, crown=False) -> Image.Image:
    raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(raw)
    if crown:
        d.polygon([(5, 22), (5, 10), (11, 16), (16, 7), (21, 16), (26, 10), (26, 22)], fill=rgba(main))
        d.rectangle([6, 19, 25, 23], fill=rgba(trim))
        d.rectangle([14, 14, 17, 17], fill=rgba("#4de3e8"))
    else:
        d.ellipse([6, 7, 25, 25], fill=rgba(main))
        d.ellipse([9, 9, 20, 17], fill=rgba(hi))
        d.rectangle([10, 17, 21, 22], fill=rgba("#181c2b"))
        d.rectangle([6, 15, 25, 17], fill=rgba(trim))
    return add_outline(raw)


def draw_boots_icon(main: str, hi: str) -> Image.Image:
    raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(raw)
    d.rectangle([7, 8, 14, 24], fill=rgba(main))
    d.rectangle([7, 19, 17, 25], fill=rgba(hi))
    d.rectangle([17, 10, 24, 25], fill=rgba(main))
    d.rectangle([17, 20, 27, 26], fill=rgba(hi))
    return add_outline(raw)


def draw_potion_icon(liquid: str, shine: str) -> Image.Image:
    raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(raw)
    d.rectangle([13, 5, 18, 9], fill=rgba("#b57b42"))  # cork
    d.rectangle([12, 9, 19, 13], fill=rgba("#cfe6f5"))  # neck
    d.ellipse([7, 12, 24, 27], fill=rgba(liquid))
    d.ellipse([10, 15, 15, 20], fill=rgba(shine))
    return add_outline(raw)


def draw_gem_or_mat(main: str, hi: str) -> Image.Image:
    raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(raw)
    d.polygon([(16, 5), (26, 15), (16, 27), (6, 15)], fill=rgba(main))
    d.polygon([(16, 7), (21, 14), (16, 18), (11, 14)], fill=rgba(hi))
    return add_outline(raw)


def generate_items_ui_and_effects():
    weapons = [
        ("wooden_sword", "#b57b42", "#d9a266", "#7a4e26", "#593518"),
        ("iron_shortsword", "#9db4c9", "#dbe9f5", "#c9a45c", "#5e3a20"),
        ("forest_fang_blade", "#48c78e", "#9effcf", "#d4af37", "#2b5e43"),
        ("goblin_cleaver", "#c9424f", "#ff8a95", "#e0b143", "#472226"),
        ("ruin_knight_blade", "#6cb4f5", "#cbe6ff", "#e8eef5", "#364f6e"),
        ("shadowblade", "#9f52f5", "#e2b8ff", "#f5c842", "#2b1c40"),
        ("dragonbone_greatsword", "#ff9929", "#ffe57a", "#c72c38", "#5c1b20"),
    ]
    for wid, b, h, g, hi in weapons:
        save_png(draw_sword_icon(b, h, g, hi), f"items/weapons/{wid}.png", "item", 1, f"Weapon icon: {wid}")

    armors = [
        ("cloth_tunic", draw_armor_icon("#366cb0", "#558fd6", "#d4af37")),
        ("leather_jerkin", draw_armor_icon("#8f5530", "#b57448", "#d4af37")),
        ("emerald_mail", draw_armor_icon("#33945d", "#5bc484", "#e0c253")),
        ("obsidian_plate", draw_armor_icon("#45365e", "#6d5594", "#c66bff")),
        ("leather_cap", draw_helm_icon("#8c5832", "#b37547", "#5c361b")),
        ("iron_helm", draw_helm_icon("#8799ad", "#c2d2e3", "#d4af37")),
        ("aether_crown", draw_helm_icon("#f5c23b", "#fff09e", "#c98b18", crown=True)),
        ("wanderer_boots", draw_boots_icon("#6e4323", "#9c6438")),
        ("windrunner_greaves", draw_boots_icon("#3c9de6", "#8cd4ff")),
        ("wolf_tooth_amulet", draw_gem_or_mat("#e8cf7d", "#fff6d1")),
    ]
    for aid, im in armors:
        save_png(im, f"items/armor/{aid}.png", "item", 1, f"Armor/gear icon: {aid}")

    potions_and_mats = [
        ("hp_potion_small", draw_potion_icon("#e63946", "#ff99a2")),
        ("mp_potion_small", draw_potion_icon("#3a86ff", "#a6d1ff")),
        ("hp_potion_large", draw_potion_icon("#ff1e56", "#ff9ec4")),
        ("slime_gel", draw_gem_or_mat("#38cc68", "#a8ffc4")),
        ("boar_tusk", draw_gem_or_mat("#e6d8b8", "#ffffff")),
        ("wolf_pelt", draw_gem_or_mat("#8a9cb0", "#d4e0ed")),
        ("goblin_badge", draw_gem_or_mat("#f5b041", "#ffe699")),
        ("ancient_bone", draw_gem_or_mat("#d4dde6", "#ffffff")),
        ("orc_iron_shard", draw_gem_or_mat("#697687", "#aebbc9")),
        ("shadow_core", draw_gem_or_mat("#b55cff", "#ecc9ff")),
        ("dragon_scale", draw_gem_or_mat("#ff6b2b", "#ffd269")),
    ]
    for pid, im in potions_and_mats:
        save_png(im, f"items/potions/{pid}.png", "item", 1, f"Potion/material icon: {pid}")

    # UI Icons, Buttons & Panel
    # Chest closed & open
    for state in ("closed", "open"):
        raw = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        d = ImageDraw.Draw(raw)
        if state == "closed":
            d.rectangle([4, 9, 27, 26], fill=rgba("#8c4f23"))
            d.rectangle([6, 11, 25, 16], fill=rgba("#b86d35"))
            d.rectangle([4, 16, 27, 18], fill=rgba("#f5c842"))
            d.rectangle([14, 15, 17, 21], fill=rgba("#ffe680"))
        else:
            d.rectangle([4, 5, 27, 12], fill=rgba("#663818"))
            d.rectangle([4, 13, 27, 26], fill=rgba("#8c4f23"))
            d.rectangle([6, 14, 25, 19], fill=rgba("#24170f"))
            d.rectangle([4, 18, 27, 20], fill=rgba("#c9a45c"))
        out = add_outline(raw)
        final = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ImageDraw.Draw(final).ellipse([4, 24, 27, 30], fill=SHADOW)
        final.alpha_composite(out)
        save_png(final, f"ui/icons/chest_{state}.png", "ui", 1, f"Treasure chest ({state})")

    # Loot bag
    bag = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bag)
    bd.rectangle([9, 3, 14, 6], fill=rgba("#f5c842"))
    bd.ellipse([5, 6, 18, 19], fill=rgba("#a66330"))
    bd.ellipse([7, 8, 14, 14], fill=rgba("#cf8448"))
    bd.rectangle([10, 10, 13, 13], fill=rgba("#ffe680"))
    save_png(add_outline(bag), "ui/icons/loot_bag.png", "ui", 1, "Ground loot pouch sprite")

    # Gold coin
    coin = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    cd = ImageDraw.Draw(coin)
    cd.ellipse([4, 4, 19, 19], fill=rgba("#e0a626"))
    cd.ellipse([6, 6, 17, 17], fill=rgba("#ffd954"))
    cd.rectangle([10, 8, 13, 15], fill=rgba("#c48a14"))
    save_png(add_outline(coin), "ui/icons/gold_coin.png", "ui", 1, "Gold currency icon")

    # Interact [E] button
    btn = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    btd = ImageDraw.Draw(btn)
    btd.rectangle([2, 2, 21, 21], fill=rgba("#182032"), outline=rgba("#f5c842"), width=2)
    btd.rectangle([8, 6, 16, 8], fill=rgba("#ffe680"))
    btd.rectangle([8, 6, 10, 17], fill=rgba("#ffe680"))
    btd.rectangle([8, 11, 14, 13], fill=rgba("#ffe680"))
    btd.rectangle([8, 15, 16, 17], fill=rgba("#ffe680"))
    save_png(btn, "ui/buttons/interact_e.png", "ui", 1, "Floating [E] interaction prompt")

    # 9-slice Panel Frame
    pf = Image.new("RGBA", (48, 48), rgba("#141b2d"))
    pfd = ImageDraw.Draw(pf)
    pfd.rectangle([0, 0, 47, 47], outline=rgba("#c9a45c"), width=2)
    pfd.rectangle([3, 3, 44, 44], outline=rgba("#2c3b5e"), width=2)
    save_png(pf, "ui/panels/panel_frame.png", "ui", 1, "Retro RPG dark-slate gold beveled panel frame")

    # Combat Slash 4-frame VFX (160x40)
    slash = Image.new("RGBA", (160, 40), (0, 0, 0, 0))
    for f in range(4):
        sd = ImageDraw.Draw(slash)
        ox = f * 40
        alpha = [255, 220, 150, 70][f]
        r = 12 + f * 2
        sd.arc([ox + 20 - r, 20 - r, ox + 20 + r, 20 + r], -65, 65, fill=(255, 255, 255, alpha), width=5 - f)
        sd.arc([ox + 20 - r + 3, 20 - r + 3, ox + 20 + r - 3, 20 + r - 3], -55, 55, fill=(110, 220, 255, alpha), width=3)
    save_png(slash, "effects/combat/slash_sheet.png", "effect", 4, "4-frame glowing sword slash arc VFX")

    # Magic Level-Up 4-frame VFX (192x48)
    lvl = Image.new("RGBA", (192, 48), (0, 0, 0, 0))
    for f in range(4):
        ld = ImageDraw.Draw(lvl)
        ox = f * 48
        w = 8 + f * 4
        alpha = [220, 240, 180, 90][f]
        ld.rectangle([ox + 24 - w // 2, 4, ox + 24 + w // 2, 44], fill=(255, 225, 90, alpha))
        ld.ellipse([ox + 10, 34 - f * 4, ox + 38, 44 - f * 4], outline=(255, 245, 160, alpha), width=2)
    save_png(lvl, "effects/magic/levelup_sheet.png", "effect", 4, "4-frame golden level-up pillar VFX")

    # Boss Nova VFX
    nova = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    nd = ImageDraw.Draw(nova)
    nd.ellipse([4, 4, 59, 59], fill=(255, 80, 40, 65), outline=(255, 150, 60, 220), width=3)
    nd.ellipse([14, 14, 49, 49], outline=(255, 230, 120, 190), width=2)
    save_png(nova, "effects/magic/boss_nova.png", "effect", 1, "Boss AoE shockwave VFX")

    # Ragnarok Online Click-to-Walk Green Tile Marker (32x32)
    cm = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    cmd = ImageDraw.Draw(cm)
    cmd.rectangle([2, 2, 29, 29], fill=(72, 240, 138, 55), outline=(120, 255, 168, 235), width=2)
    cmd.rectangle([6, 6, 25, 25], outline=(210, 255, 225, 180), width=1)
    save_png(cm, "ui/icons/click_marker.png", "ui", 1, "RO-style green ground click destination square")

    # Ragnarok Online Red Target-Lock Ring (40x40)
    tr = Image.new("RGBA", (40, 40), (0, 0, 0, 0))
    trd = ImageDraw.Draw(tr)
    trd.ellipse([3, 10, 36, 34], fill=(255, 64, 80, 40), outline=(255, 78, 92, 235), width=2)
    trd.ellipse([8, 14, 31, 30], outline=(255, 196, 102, 200), width=1)
    save_png(tr, "ui/icons/target_ring.png", "ui", 1, "RO-style red monster lock-on ring")

    # Classic RO Pixel Emote Speech Bubbles (5 frames of 32x32 -> 160x32)
    # 0=Hi/Wave, 1=Heart, 2=Star/Cheer, 3=Alert!, 4=Sweat
    em = Image.new("RGBA", (160, 32), (0, 0, 0, 0))
    for i in range(5):
        bub = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        bd = ImageDraw.Draw(bub)
        # Rounded pixel speech bubble
        bd.rounded_rectangle([3, 2, 28, 24], radius=5, fill=rgba("#fffdf5"), outline=OUTLINE, width=2)
        bd.polygon([(12, 24), (16, 30), (20, 24)], fill=rgba("#fffdf5"), outline=OUTLINE)
        bd.line([13, 24, 19, 24], fill=rgba("#fffdf5"))
        if i == 0:  # Hi! / Wave
            bd.rectangle([8, 8, 10, 18], fill=rgba("#28649e"))
            bd.rectangle([10, 12, 14, 14], fill=rgba("#28649e"))
            bd.rectangle([14, 8, 16, 18], fill=rgba("#28649e"))
            bd.rectangle([19, 8, 21, 10], fill=rgba("#eb6d34"))
            bd.rectangle([19, 12, 21, 18], fill=rgba("#eb6d34"))
        elif i == 1:  # Heart
            bd.ellipse([8, 8, 16, 15], fill=rgba("#ff385c"))
            bd.ellipse([15, 8, 23, 15], fill=rgba("#ff385c"))
            bd.polygon([(8, 12), (16, 21), (23, 12)], fill=rgba("#ff385c"))
            bd.rectangle([10, 10, 12, 12], fill=rgba("#ffb3c1"))
        elif i == 2:  # Cheer Star
            bd.polygon([(16, 6), (18, 12), (24, 12), (19, 16), (21, 21), (16, 18), (11, 21), (13, 16), (8, 12), (14, 12)], fill=rgba("#f5b82e"), outline=rgba("#a66a10"))
        elif i == 3:  # Exclamation !
            bd.rectangle([14, 6, 18, 15], fill=rgba("#e63946"))
            bd.rectangle([14, 17, 18, 20], fill=rgba("#e63946"))
        else:  # Sweat drop
            bd.polygon([(16, 6), (11, 15), (21, 15)], fill=rgba("#4ea8ff"))
            bd.ellipse([11, 12, 21, 21], fill=rgba("#4ea8ff"))
            bd.rectangle([13, 14, 15, 17], fill=rgba("#d6f0ff"))
        em.paste(bub, (i * 32, 0))
    save_png(em, "ui/icons/emote_sheet.png", "ui", 5, "5-frame RO-style pixel emote bubbles (Hi, Heart, Cheer, Alert, Sweat)")


# ============================================================================
# 5. RETRO SYNTH WAV AUDIO (audio/sfx/ & audio/music/)
# ============================================================================

def write_wav(rel_path: str, category: str, notes: list, usage: str, sample_rate=22050):
    full = ASSETS / rel_path
    full.parent.mkdir(parents=True, exist_ok=True)
    frames = bytearray()
    for freq, dur, wave_type, vol in notes:
        n_samples = int(sample_rate * dur)
        for i in range(n_samples):
            t = i / sample_rate
            env = max(0.0, 1.0 - (i / max(1, n_samples)))
            if wave_type == "square":
                s = 1.0 if math.sin(2 * math.pi * freq * t) >= 0 else -1.0
            elif wave_type == "triangle":
                s = 2.0 * abs(2.0 * (t * freq - math.floor(t * freq + 0.5))) - 1.0
            else:
                s = math.sin(2 * math.pi * freq * t)
            val = int(max(-1.0, min(1.0, s * vol * env)) * 32767)
            frames.extend(struct.pack("<h", val))
    with wave.open(str(full), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(frames)
    reg(rel_path, category, f"{sample_rate}Hz mono WAV", 1, usage)


def generate_audio():
    write_wav("audio/sfx/sword_slash.wav", "audio_sfx", [(520, 0.05, "square", 0.3), (260, 0.07, "square", 0.25)], "Sword swing SFX")
    write_wav("audio/sfx/hit.wav", "audio_sfx", [(180, 0.08, "square", 0.35), (90, 0.06, "triangle", 0.3)], "Combat hit SFX")
    write_wav("audio/sfx/pickup.wav", "audio_sfx", [(660, 0.06, "square", 0.25), (880, 0.09, "square", 0.25)], "Loot pickup SFX")
    write_wav("audio/sfx/level_up.wav", "audio_sfx", [(523, 0.09, "square", 0.28), (659, 0.09, "square", 0.28), (784, 0.09, "square", 0.28), (1046, 0.22, "square", 0.3)], "Level up fanfare SFX")
    write_wav("audio/sfx/ui_click.wav", "audio_sfx", [(520, 0.04, "square", 0.2)], "UI click SFX")
    write_wav("audio/music/town_theme.wav", "audio_music", [
        (392, 0.25, "triangle", 0.2), (440, 0.25, "triangle", 0.2), (494, 0.25, "triangle", 0.2), (587, 0.4, "triangle", 0.2),
        (523, 0.25, "triangle", 0.2), (494, 0.25, "triangle", 0.2), (440, 0.4, "triangle", 0.2),
    ], "Starting Town chiptune BGM loop")
    write_wav("audio/music/forest_theme.wav", "audio_music", [
        (330, 0.22, "triangle", 0.2), (392, 0.22, "triangle", 0.2), (494, 0.22, "triangle", 0.2), (440, 0.35, "triangle", 0.2),
        (392, 0.22, "triangle", 0.2), (330, 0.35, "triangle", 0.2),
    ], "Green Forest chiptune BGM loop")
    write_wav("audio/music/boss_theme.wav", "audio_music", [
        (220, 0.16, "square", 0.2), (233, 0.16, "square", 0.2), (262, 0.16, "square", 0.2), (220, 0.16, "square", 0.2),
        (294, 0.22, "square", 0.22), (262, 0.22, "square", 0.2),
    ], "Boss Battle chiptune BGM loop")


# ============================================================================
# 6. PHASER-COMPATIBLE TILED JSON MAPS (6 Separate Layers)
# ============================================================================

def build_tiled_map_json(name: str, w: int, h: int, ground_fn, deco_fn, bld_fn, obj_fn, col_fn, fg_fn):
    def make_layer(lid, lname, fn):
        data = []
        for y in range(h):
            for x in range(w):
                val = fn(x, y)
                data.append(0 if val is None else val + 1)  # Tiled GID is 1-based
        return {
            "id": lid,
            "name": lname,
            "type": "tilelayer",
            "visible": lname != "Collision",
            "opacity": 1,
            "width": w,
            "height": h,
            "x": 0,
            "y": 0,
            "data": data,
        }

    tiled = {
        "compressionlevel": -1,
        "height": h,
        "width": w,
        "infinite": False,
        "orientation": "orthogonal",
        "renderorder": "right-down",
        "tiledversion": "1.10.2",
        "tileheight": 32,
        "tilewidth": 32,
        "type": "map",
        "version": "1.10",
        "tilesets": [
            {
                "columns": 26,
                "firstgid": 1,
                "image": "../tilesets/world_tileset.png",
                "imageheight": 32,
                "imagewidth": 832,
                "margin": 0,
                "name": "world_tileset",
                "spacing": 0,
                "tilecount": 26,
                "tileheight": 32,
                "tilewidth": 32,
            }
        ],
        "layers": [
            make_layer(1, "Ground", ground_fn),
            make_layer(2, "Ground Decoration", deco_fn),
            make_layer(3, "Buildings", bld_fn),
            make_layer(4, "Objects", obj_fn),
            make_layer(5, "Collision", col_fn),
            make_layer(6, "Foreground", fg_fn),
        ],
    }

    rel = f"maps/{name}.json"
    full = ASSETS / rel
    full.parent.mkdir(parents=True, exist_ok=True)
    full.write_text(json.dumps(tiled, indent=2), encoding="utf-8")
    reg(rel, "map", f"{w}x{h} tiles (32px)", 6, f"Tiled JSON map ({name}) with 6 separated layers")


def generate_tiled_maps():
    # 1. starting-town.json (32x28)
    build_tiled_map_json(
        "starting-town", 32, 28,
        ground_fn=lambda x, y: 4 if (11 <= x <= 21 and 10 <= y <= 17) or y in (13, 14) or x in (15, 16) else 0,
        deco_fn=lambda x, y: 1 if (x * 7 + y * 11) % 13 == 0 and not (11 <= x <= 21 and 10 <= y <= 17) else None,
        bld_fn=lambda x, y: 13 if (6 <= x <= 10 and 5 <= y <= 6) else (14 if (6 <= x <= 10 and y == 7) else None),
        obj_fn=lambda x, y: 17 if (x == 16 and y == 13) else (18 if (x == 14 and y == 11) else None),
        col_fn=lambda x, y: 11 if (x in (0, 31) or y in (0, 27) or (x == 16 and y == 13)) else None,
        fg_fn=lambda x, y: 7 if (x in (2, 29) and y in (3, 24)) else None,
    )
    # 2. forest.json (36x32)
    build_tiled_map_json(
        "forest", 36, 32,
        ground_fn=lambda x, y: 3 if y in (14, 15) or x in (17, 18) else (2 if (x + y) % 3 == 0 else 0),
        deco_fn=lambda x, y: 1 if (x * 5 + y * 9) % 11 == 0 and y not in (14, 15) else None,
        bld_fn=lambda x, y: 6 if (x in (24, 25) and y in (14, 15)) else None,
        obj_fn=lambda x, y: 9 if (x == 10 and y == 10) else (16 if (x == 14 and y == 19) else None),
        col_fn=lambda x, y: 5 if (x in (24, 25) and y not in (14, 15)) else (7 if (x in (0, 35) or y in (0, 31)) else None),
        fg_fn=lambda x, y: 8 if (x in (4, 30) and y in (6, 25)) else None,
    )
    # 3. dungeon.json (32x28)
    build_tiled_map_json(
        "dungeon", 32, 28,
        ground_fn=lambda x, y: 20,
        deco_fn=lambda x, y: 22 if (12 <= x <= 20 and 16 <= y <= 22) else None,
        bld_fn=lambda x, y: None,
        obj_fn=lambda x, y: 18 if (x == 14 and y == 4) else None,
        col_fn=lambda x, y: 21 if (x in (0, 1, 30, 31) or y in (0, 1, 26, 27)) else None,
        fg_fn=lambda x, y: None,
    )


def main():
    generate_tilesets()
    generate_characters()
    generate_monsters()
    generate_items_ui_and_effects()
    generate_audio()
    generate_tiled_maps()

    manifest_path = ASSETS / "asset-manifest.json"
    manifest_doc = {
        "project": "BOND WORLD ONLINE",
        "artStyle": "16-bit / 32-bit Retro Pixel Art",
        "tileSize": 32,
        "totalAssets": len(MANIFEST),
        "assets": MANIFEST,
    }
    manifest_path.write_text(json.dumps(manifest_doc, indent=2), encoding="utf-8")

    # Verify every manifest file exists on disk
    missing = [a["filename"] for a in MANIFEST if not (ROOT / "client" / "public" / a["filename"]).exists()]
    if missing:
        raise RuntimeError(f"Missing generated assets: {missing}")

    print(f"Generated and verified {len(MANIFEST)} assets -> {manifest_path}")


if __name__ == "__main__":
    main()
