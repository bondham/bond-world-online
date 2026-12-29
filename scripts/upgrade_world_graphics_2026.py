#!/usr/bin/env python3
"""
BOND WORLD ONLINE — Next-Gen 32-Bit World Graphics & Tileset Overhaul (2026)
Upgrades world_tileset.png (all 26 tiles) and portrait_hero.png from flat 16-bit
blocks to rich, atmospheric, painterly 32-bit JRPG pixel art with organic shading,
dithering, beveled masonry, architectural eaves/shadows, and glowing details.
"""

import math
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path("/home/antigravity/bond-world-online")
ASSETS = ROOT / "client" / "public" / "assets"

OUTLINE = (18, 15, 28, 255)
SHADOW = (12, 14, 26, 128)


def rgba(hex_str: str, alpha: int = 255):
    h = hex_str.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)


def h2(x: int, y: int, seed: int = 0) -> float:
    """Deterministic pseudo-random float in [0, 1)."""
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def blend(c1, c2, t: float):
    t = max(0.0, min(1.0, t))
    return (
        int(c1[0] + (c2[0] - c1[0]) * t),
        int(c1[1] + (c2[1] - c1[1]) * t),
        int(c1[2] + (c2[2] - c1[2]) * t),
        int(c1[3] + (c2[3] - c1[3]) * t),
    )


def add_outline(img: Image.Image, outline_color=OUTLINE) -> Image.Image:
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


def paint_meadow_grass(img: Image.Image, seed=11, dark=False):
    px = img.load()
    if dark:
        pal = [rgba("#254a34"), rgba("#2d5a3b"), rgba("#376b43"), rgba("#447e4b"), rgba("#5b9956")]
    else:
        pal = [rgba("#34693b"), rgba("#417d43"), rgba("#4f914a"), rgba("#63a854"), rgba("#82c462")]

    for y in range(32):
        for x in range(32):
            # Smooth organic wave + micro-dither
            wave = (math.sin(x * 0.28 + seed) + math.cos(y * 0.31 - seed) + math.sin((x + y) * 0.22)) / 3.0
            n = h2(x, y, seed)
            v = (wave + 1.0) * 0.5 * 0.68 + n * 0.32
            if v < 0.22:
                c = pal[0]
            elif v < 0.48:
                c = pal[1]
            elif v < 0.74:
                c = pal[2]
            elif v < 0.90:
                c = pal[3]
            else:
                c = pal[4]
            px[x, y] = c

    # Painterly grass tufts (2-3px curved blades with tiny dark root)
    d = ImageDraw.Draw(img)
    tufts = [(4, 7), (15, 4), (25, 11), (9, 19), (21, 24), (28, 27), (3, 26), (17, 15)]
    for tx, ty in tufts:
        d.point((tx, ty + 1), fill=pal[0])
        d.point((tx + 1, ty + 1), fill=pal[0])
        d.point((tx, ty), fill=pal[3])
        d.point((tx + 1, ty - 1), fill=pal[4])
        d.point((tx - 1, ty), fill=pal[3])


def paint_cobble_plaza(img: Image.Image):
    px = img.load()
    mortar = rgba("#353b4a")
    moss = rgba("#476e42")
    for y in range(32):
        for x in range(32):
            px[x, y] = mortar if h2(x, y, 71) > 0.14 else rgba("#292e3b")

    d = ImageDraw.Draw(img)
    # 4 staggered rows of hand-beveled warm medieval granite stones
    rows = [
        (0, [(0, 10), (11, 10), (22, 10)]),
        (8, [(0, 6), (7, 11), (19, 12)]),
        (16, [(0, 11), (12, 9), (22, 10)]),
        (24, [(0, 8), (9, 10), (20, 12)]),
    ]
    stone_tones = [
        (rgba("#7d8596"), rgba("#9ca6b8"), rgba("#575e6e")),
        (rgba("#8a8d96"), rgba("#abaeb8"), rgba("#61646e")),
        (rgba("#768091"), rgba("#95a0b3"), rgba("#515866")),
        (rgba("#87827d"), rgba("#a8a29c"), rgba("#615c57")),
    ]
    for r_idx, (y0, spans) in enumerate(rows):
        for s_idx, (x0, w) in enumerate(spans):
            x1 = min(31, x0 + w - 1)
            y1 = min(31, y0 + 6)
            base, hi, lo = stone_tones[(r_idx * 3 + s_idx) % len(stone_tones)]
            # Stone body with subtle grain
            for yy in range(y0 + 1, y1):
                for xx in range(x0 + 1, x1):
                    t = (h2(xx, yy, 99) - 0.5) * 0.25
                    px[xx, yy] = blend(base, hi if t > 0 else lo, abs(t))
            # Top & left specular bevel
            d.line([x0 + 1, y0 + 1, x1 - 1, y0 + 1], fill=hi)
            d.line([x0 + 1, y0 + 1, x0 + 1, y1 - 1], fill=blend(base, hi, 0.55))
            # Bottom & right shadow bevel
            d.line([x0 + 1, y1, x1, y1], fill=lo)
            d.line([x1, y0 + 1, x1, y1], fill=lo)
            # Rounded corner mortar nip
            px[x0, y0] = mortar
            px[x1, y0] = mortar

    # Tiny mossy crevices
    for mx, my in [(10, 7), (21, 15), (7, 23), (19, 31)]:
        d.rectangle([mx, my, min(31, mx + 1), my], fill=moss)


def paint_water(img: Image.Image):
    px = img.load()
    deep = rgba("#154b8a")
    mid = rgba("#1f6eb5")
    bright = rgba("#3998d6")
    foam = rgba("#9ce6ff")
    glint = rgba("#e8fbff")

    for y in range(32):
        for x in range(32):
            w1 = math.sin(x * 0.35 + y * 0.2)
            w2 = math.cos(x * 0.22 - y * 0.45)
            v = (w1 + w2 + 2.0) / 4.0
            if v < 0.35:
                px[x, y] = deep
            elif v < 0.72:
                px[x, y] = mid
            else:
                px[x, y] = bright

    d = ImageDraw.Draw(img)
    ripples = [(3, 5, 7), (17, 9, 9), (6, 17, 8), (19, 23, 8), (4, 28, 6)]
    for rx, ry, rw in ripples:
        d.line([rx, ry, rx + rw, ry], fill=foam)
        d.line([rx + 2, ry - 1, rx + rw - 2, ry - 1], fill=bright)
        d.point((rx + rw // 2, ry), fill=glint)


def draw_tile_32_hd(tile_id: int) -> Image.Image:
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()

    if tile_id == 0:  # Rich Meadow Grass
        paint_meadow_grass(img, seed=11, dark=False)

    elif tile_id == 1:  # Wildflower Meadow
        paint_meadow_grass(img, seed=23, dark=False)
        flowers = [
            (6, 7, "#ffdf5d", "#fffbe0"),
            (22, 10, "#ff78a5", "#ffe48f"),
            (11, 22, "#7ae2ff", "#ffffff"),
            (25, 24, "#fff2cc", "#ffbe3b"),
        ]
        for fx, fy, petal, center in flowers:
            d.ellipse([fx - 1, fy + 2, fx + 2, fy + 4], fill=(18, 36, 20, 110))
            d.line([fx, fy + 2, fx, fy + 4], fill=rgba("#26592e"))
            d.rectangle([fx - 1, fy, fx + 1, fy + 2], fill=rgba(petal))
            d.point((fx, fy - 1), fill=rgba(petal))
            d.point((fx, fy + 1), fill=rgba(center))

    elif tile_id == 2:  # Deep Forest Grass
        paint_meadow_grass(img, seed=37, dark=True)

    elif tile_id == 3:  # Warm Sunlit Dirt Path
        base = rgba("#c79658")
        hi = rgba("#e0b677")
        lo = rgba("#9e703c")
        pebble = rgba("#f0d49c")
        for y in range(32):
            for x in range(32):
                n = h2(x, y, 41)
                w = (math.sin(x * 0.25) + math.cos(y * 0.25) + 2.0) * 0.25
                t = n * 0.5 + w * 0.5
                px[x, y] = blend(lo, hi, t)
        for px0, py0 in [(5, 6), (19, 9), (12, 20), (26, 25), (8, 28)]:
            d.rectangle([px0, py0, px0 + 1, py0 + 1], fill=pebble)
            d.point((px0 + 1, py0 + 2), fill=lo)

    elif tile_id == 4:  # Beveled Medieval Cobblestone Plaza
        paint_cobble_plaza(img)

    elif tile_id == 5:  # Sparkling Crystal Water
        paint_water(img)

    elif tile_id == 6:  # Carved Oak Timber Bridge
        paint_water(img)
        d.rectangle([0, 2, 31, 29], fill=rgba("#472914"))
        for x in range(0, 32, 6):
            x1 = min(31, x + 4)
            for yy in range(5, 27):
                for xx in range(x, x1 + 1):
                    grain = h2(xx // 2, yy, 55)
                    px[xx, yy] = blend(rgba("#8c572b"), rgba("#bd8046"), grain)
            d.line([x, 5, x1, 5], fill=rgba("#dba165"))
            d.line([x, 26, x1, 26], fill=rgba("#5c3518"))
            d.point((x + 2, 7), fill=rgba("#2b190c"))
            d.point((x + 2, 24), fill=rgba("#2b190c"))
        # Carved top & bottom rails with brass rivets
        d.rectangle([0, 1, 31, 4], fill=rgba("#5e3619"))
        d.line([0, 1, 31, 1], fill=rgba("#d49b63"))
        d.line([0, 4, 31, 4], fill=rgba("#2e1809"))
        d.rectangle([0, 27, 31, 30], fill=rgba("#5e3619"))
        d.line([0, 27, 31, 27], fill=rgba("#d49b63"))
        d.line([0, 30, 31, 30], fill=rgba("#2e1809"))
        for rx in (4, 15, 26):
            d.point((rx, 2), fill=rgba("#ffe082"))
            d.point((rx, 28), fill=rgba("#ffe082"))

    elif tile_id == 7:  # Lush 6-Tone Oak Tree
        paint_meadow_grass(img, seed=77, dark=True)
        d.ellipse([3, 23, 28, 31], fill=(10, 16, 20, 135))
        # Textured bark trunk
        d.rectangle([12, 18, 19, 28], fill=rgba("#4f2c18"))
        d.rectangle([13, 18, 16, 28], fill=rgba("#784527"))
        d.line([14, 19, 14, 27], fill=rgba("#995d36"))
        d.line([11, 18, 11, 28], fill=OUTLINE)
        d.line([20, 18, 20, 28], fill=OUTLINE)
        # Painterly foliage canopy
        tree = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        td = ImageDraw.Draw(tree)
        td.ellipse([2, 4, 29, 24], fill=rgba("#184529"))
        td.ellipse([3, 3, 28, 21], fill=rgba("#246134"))
        td.ellipse([5, 2, 26, 18], fill=rgba("#38853f"))
        td.ellipse([4, 11, 15, 21], fill=rgba("#2e7338"))
        td.ellipse([17, 10, 28, 20], fill=rgba("#21572f"))
        td.ellipse([7, 3, 23, 14], fill=rgba("#56a84c"))
        td.ellipse([9, 3, 19, 10], fill=rgba("#81cc5c"))
        td.ellipse([11, 4, 16, 7], fill=rgba("#b2eb78"))
        tree = add_outline(tree)
        img.alpha_composite(tree)

    elif tile_id == 8:  # Tiered Pine Tree
        paint_meadow_grass(img, seed=88, dark=True)
        d.ellipse([5, 24, 26, 31], fill=(10, 16, 20, 135))
        d.rectangle([13, 21, 18, 28], fill=rgba("#54301a"))
        d.line([14, 21, 14, 28], fill=rgba("#7d4a29"))
        pine = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        pd = ImageDraw.Draw(pine)
        pd.polygon([(16, 2), (3, 25), (29, 25)], fill=rgba("#153d30"))
        pd.polygon([(16, 2), (5, 19), (27, 19)], fill=rgba("#1f5944"))
        pd.polygon([(16, 2), (8, 13), (24, 13)], fill=rgba("#2f7d58"))
        pd.polygon([(16, 2), (11, 9), (20, 9)], fill=rgba("#53ad76"))
        pd.polygon([(16, 3), (13, 7), (18, 7)], fill=rgba("#87db9c"))
        pine = add_outline(pine)
        img.alpha_composite(pine)

    elif tile_id == 9:  # Chiseled Mossy Boulder
        paint_meadow_grass(img, seed=91, dark=False)
        d.ellipse([3, 22, 28, 29], fill=SHADOW)
        rock = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        rd = ImageDraw.Draw(rock)
        rd.polygon([(5, 24), (4, 15), (10, 7), (21, 7), (27, 14), (26, 24)], fill=rgba("#4d5666"))
        rd.polygon([(6, 20), (6, 14), (11, 8), (20, 8), (25, 14), (21, 20)], fill=rgba("#798599"))
        rd.polygon([(9, 9), (19, 9), (16, 14), (8, 14)], fill=rgba("#b2bfd4"))
        rd.polygon([(11, 9), (16, 9), (14, 11), (10, 11)], fill=rgba("#dce6f5"))
        # Moss accent on rock edge
        rd.rectangle([6, 19, 10, 22], fill=rgba("#498245"))
        rock = add_outline(rock)
        img.alpha_composite(rock)

    elif tile_id == 10:  # Carved Wooden Fence
        paint_meadow_grass(img, seed=101, dark=False)
        d.rectangle([2, 26, 29, 30], fill=SHADOW)
        d.rectangle([2, 9, 7, 28], fill=rgba("#6e4120"), outline=OUTLINE)
        d.rectangle([24, 9, 29, 28], fill=rgba("#6e4120"), outline=OUTLINE)
        d.rectangle([0, 13, 31, 17], fill=rgba("#9c6232"), outline=OUTLINE)
        d.rectangle([0, 21, 31, 25], fill=rgba("#8a5429"), outline=OUTLINE)
        d.line([3, 10, 6, 10], fill=rgba("#d99c62"))
        d.line([25, 10, 28, 10], fill=rgba("#d99c62"))
        d.line([1, 14, 30, 14], fill=rgba("#c7884e"))

    elif tile_id == 11:  # Medieval Castle Stone Wall
        for y in range(32):
            for x in range(32):
                px[x, y] = rgba("#394152")
        # Battlement cap
        d.rectangle([0, 0, 31, 6], fill=rgba("#8d99ad"))
        d.line([0, 0, 31, 0], fill=rgba("#c4d1e6"))
        d.line([0, 1, 31, 1], fill=rgba("#a6b3c9"))
        d.line([0, 6, 31, 6], fill=rgba("#252b38"))
        for row, y in enumerate([8, 16, 24]):
            off = 0 if row % 2 == 0 else 8
            for x in range(-8, 32, 16):
                bx = x + off
                x0, x1 = max(0, bx), min(31, bx + 14)
                if x0 <= x1:
                    d.rectangle([x0, y, x1, min(31, y + 6)], fill=rgba("#646f85"))
                    d.line([x0, y, x1, y], fill=rgba("#8b98b0"))
                    d.line([x0, min(31, y + 6), x1, min(31, y + 6)], fill=rgba("#475061"))
        d.rectangle([0, 29, 31, 31], fill=rgba("#232836"))

    elif tile_id == 12:  # Curved Terracotta Red Shingle Roof
        d.rectangle([0, 0, 31, 31], fill=rgba("#6e1c22"))
        for row, y in enumerate(range(0, 32, 8)):
            off = 0 if row % 2 == 0 else 4
            for x in range(-4, 32, 8):
                sx = x + off
                d.rounded_rectangle([sx, y, sx + 7, y + 6], radius=2, fill=rgba("#b53735"))
                d.line([sx + 1, y + 1, sx + 6, y + 1], fill=rgba("#e36854"))
                d.line([sx + 1, y + 6, sx + 6, y + 6], fill=rgba("#521218"))
        # Deep roof eave shadow along bottom
        d.rectangle([0, 29, 31, 31], fill=(20, 8, 12, 160))

    elif tile_id == 13:  # Royal Slate Blue Shingle Roof
        d.rectangle([0, 0, 31, 31], fill=rgba("#1a3152"))
        for row, y in enumerate(range(0, 32, 8)):
            off = 0 if row % 2 == 0 else 4
            for x in range(-4, 32, 8):
                sx = x + off
                d.rounded_rectangle([sx, y, sx + 7, y + 6], radius=2, fill=rgba("#325d94"))
                d.line([sx + 1, y + 1, sx + 6, y + 1], fill=rgba("#6398d6"))
                d.line([sx + 1, y + 6, sx + 6, y + 6], fill=rgba("#162945"))
        d.rectangle([0, 29, 31, 31], fill=(10, 16, 30, 160))

    elif tile_id == 14:  # Half-Timbered Medieval House Wall + Glowing Window + Flowerbox
        # Warm textured plaster
        for y in range(32):
            for x in range(32):
                px[x, y] = blend(rgba("#d9c6a3"), rgba("#ede0c5"), h2(x, y, 141))
        # Roof overhang cast shadow
        d.rectangle([0, 0, 31, 5], fill=(24, 16, 12, 95))
        # Dark oak timber beams
        d.rectangle([0, 0, 31, 3], fill=rgba("#52311b"))
        d.line([0, 1, 31, 1], fill=rgba("#754829"))
        d.rectangle([0, 0, 3, 25], fill=rgba("#52311b"))
        d.rectangle([28, 0, 31, 25], fill=rgba("#52311b"))
        # Stone foundation blocks
        d.rectangle([0, 25, 31, 31], fill=rgba("#687285"))
        d.line([0, 25, 31, 25], fill=rgba("#3f4654"))
        for bx in (8, 16, 24):
            d.line([bx, 25, bx, 31], fill=rgba("#4b5363"))
        # Warm glowing leaded glass window
        d.rectangle([8, 7, 23, 20], fill=rgba("#3d2312"), outline=OUTLINE)
        d.rectangle([10, 9, 21, 18], fill=rgba("#ffcf4d"))
        d.rectangle([10, 9, 15, 13], fill=rgba("#fff6bd"))
        d.line([15, 9, 15, 18], fill=rgba("#3d2312"), width=2)
        d.line([10, 13, 21, 13], fill=rgba("#3d2312"), width=2)
        # Wooden flowerbox with tiny blossoms
        d.rectangle([8, 19, 23, 22], fill=rgba("#6b3f22"), outline=OUTLINE)
        d.rectangle([10, 17, 21, 19], fill=rgba("#38853f"))
        for fx, fc in [(11, "#ff6b8b"), (16, "#ffe36e"), (20, "#ff6b8b")]:
            d.point((fx, 18), fill=rgba(fc))

    elif tile_id == 15:  # Arched Carved Oak Door with Iron Hinges & Lantern Glow
        for y in range(32):
            for x in range(32):
                px[x, y] = blend(rgba("#d9c6a3"), rgba("#ede0c5"), h2(x, y, 151))
        d.rectangle([0, 0, 31, 3], fill=rgba("#52311b"))
        d.rectangle([0, 25, 31, 31], fill=rgba("#707a8c"))
        # Stone arch frame + oak door
        d.rounded_rectangle([6, 5, 25, 30], radius=6, fill=rgba("#4a2914"), outline=OUTLINE)
        d.rounded_rectangle([8, 7, 23, 29], radius=5, fill=rgba("#7a4624"))
        d.line([12, 8, 12, 29], fill=rgba("#593117"))
        d.line([16, 7, 16, 29], fill=rgba("#593117"))
        d.line([20, 8, 20, 29], fill=rgba("#593117"))
        # Iron straps & gold ring handle
        d.rectangle([8, 12, 13, 13], fill=rgba("#2b3140"))
        d.rectangle([8, 22, 13, 23], fill=rgba("#2b3140"))
        d.rectangle([19, 17, 21, 20], fill=rgba("#ffd954"))
        # Stone threshold step
        d.rectangle([5, 29, 26, 31], fill=rgba("#99a3b5"))

    elif tile_id == 16:  # Berry Shrub
        paint_meadow_grass(img, seed=161, dark=False)
        d.ellipse([4, 21, 27, 28], fill=SHADOW)
        b = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        bd = ImageDraw.Draw(b)
        bd.ellipse([4, 10, 27, 26], fill=rgba("#1c5227"))
        bd.ellipse([6, 8, 25, 22], fill=rgba("#34823d"))
        bd.ellipse([8, 8, 20, 16], fill=rgba("#60b854"))
        for rx, ry in [(10, 14), (19, 15), (14, 19), (21, 19)]:
            bd.rectangle([rx, ry, rx + 2, ry + 2], fill=rgba("#ff4d63"))
            bd.point((rx, ry), fill=rgba("#ffb3be"))
        b = add_outline(b)
        img.alpha_composite(b)

    elif tile_id == 17:  # Ornate Marble Town Fountain
        paint_cobble_plaza(img)
        f = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        fd = ImageDraw.Draw(f)
        fd.ellipse([1, 5, 30, 30], fill=(12, 16, 28, 130))
        fd.ellipse([2, 3, 29, 27], fill=rgba("#8c98ab"))
        fd.ellipse([3, 4, 28, 25], fill=rgba("#bcc7d9"))
        fd.ellipse([5, 6, 26, 24], fill=rgba("#1d6eb8"))
        fd.ellipse([7, 8, 24, 22], fill=rgba("#4fc4ff"))
        fd.ellipse([10, 10, 21, 18], fill=rgba("#99eeff"))
        # Central sculpted spire + sparkling jet
        fd.rectangle([13, 8, 18, 20], fill=rgba("#aeb9cc"))
        fd.line([14, 8, 14, 19], fill=rgba("#e3ecfa"))
        fd.ellipse([11, 5, 20, 11], fill=rgba("#d4f7ff"))
        for sx, sy in [(10, 15), (21, 13), (15, 4), (16, 3)]:
            fd.point((sx, sy), fill=rgba("#ffffff"))
        f = add_outline(f)
        img.alpha_composite(f)

    elif tile_id == 18:  # Carved Town Signpost
        paint_meadow_grass(img, seed=181, dark=False)
        d.ellipse([10, 25, 22, 30], fill=SHADOW)
        s = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        sd = ImageDraw.Draw(s)
        sd.rectangle([14, 16, 17, 28], fill=rgba("#5c351a"))
        sd.rectangle([5, 5, 26, 17], fill=rgba("#996234"))
        sd.rectangle([7, 7, 24, 15], fill=rgba("#c98f55"))
        sd.line([9, 9, 22, 9], fill=rgba("#593317"))
        sd.line([9, 12, 19, 12], fill=rgba("#593317"))
        s = add_outline(s)
        img.alpha_composite(s)

    elif tile_id == 19:  # Rippled Desert Dunes
        for y in range(32):
            for x in range(32):
                wave = math.sin(x * 0.28 + math.sin(y * 0.25) * 2.0)
                t = (wave + 1.0) * 0.35 + h2(x, y, 191) * 0.3
                px[x, y] = blend(rgba("#c79e58"), rgba("#f5de9d"), t)

    elif tile_id == 20:  # Dark Cave Obsidian Floor
        for y in range(32):
            for x in range(32):
                t = h2(x, y, 201)
                px[x, y] = blend(rgba("#231f30"), rgba("#3c354f"), t)
        d.rectangle([4, 5, 11, 10], fill=rgba("#453d5c"))
        d.rectangle([18, 17, 26, 23], fill=rgba("#342e47"))

    elif tile_id == 21:  # Dark Cave Wall with Glowing Amethyst Crystals
        for y in range(32):
            for x in range(32):
                px[x, y] = blend(rgba("#13101c"), rgba("#272138"), h2(x, y, 211))
        d.polygon([(0, 0), (31, 0), (31, 12), (20, 16), (9, 11), (0, 14)], fill=rgba("#352d4a"))
        # Glowing crystal shard
        d.polygon([(12, 22), (16, 11), (20, 22)], fill=rgba("#9c4dff"))
        d.polygon([(14, 21), (16, 13), (18, 21)], fill=rgba("#e0b3ff"))

    elif tile_id == 22:  # Desert Cactus
        img = draw_tile_32_hd(19)
        d = ImageDraw.Draw(img)
        d.ellipse([8, 24, 24, 30], fill=SHADOW)
        c = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        cd = ImageDraw.Draw(c)
        cd.rounded_rectangle([13, 6, 18, 27], radius=2, fill=rgba("#2c7a45"))
        cd.line([14, 7, 14, 26], fill=rgba("#52b368"))
        cd.rounded_rectangle([7, 12, 13, 18], radius=2, fill=rgba("#2c7a45"))
        cd.rounded_rectangle([18, 10, 24, 16], radius=2, fill=rgba("#2c7a45"))
        c = add_outline(c)
        img.alpha_composite(c)

    elif tile_id == 23:  # Ruined Stone Floor
        paint_cobble_plaza(img)
        # Weathering overlay
        overlay = Image.new("RGBA", (32, 32), (42, 48, 38, 65))
        img.alpha_composite(overlay)

    elif tile_id == 24:  # Ancient Ruin Pillar
        img = draw_tile_32_hd(23)
        p = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        pd = ImageDraw.Draw(p)
        pd.rectangle([8, 4, 23, 27], fill=rgba("#7d8799"))
        pd.rectangle([9, 4, 14, 27], fill=rgba("#b2bdd1"))
        pd.rectangle([6, 2, 25, 7], fill=rgba("#99a4b8"))
        pd.rectangle([6, 24, 25, 29], fill=rgba("#646d7d"))
        p = add_outline(p)
        img.alpha_composite(p)

    elif tile_id == 25:  # Mystic Island Arcane Floor
        for y in range(32):
            for x in range(32):
                t = h2(x, y, 251)
                px[x, y] = blend(rgba("#283959"), rgba("#3c5582"), t)
        d.rectangle([2, 2, 29, 29], outline=rgba("#5cd6ff"))
        d.polygon([(16, 7), (24, 16), (16, 25), (8, 16)], outline=rgba("#ffe38a"))

    else:
        paint_meadow_grass(img, seed=tile_id + 5)

    return img


def build_world_tileset():
    cols, rows = 26, 1  # Exact 832x32 horizontal strip matching MapBuilder tile indices
    sheet = Image.new("RGBA", (cols * 32, rows * 32), (0, 0, 0, 0))
    for tid in range(26):
        tile = draw_tile_32_hd(tid)
        sheet.paste(tile, (tid * 32, 0))
    out = ASSETS / "tilesets" / "world_tileset.png"
    sheet.save(out, "PNG", optimize=True)
    print(f"Upgraded {out}: {sheet.size}")


def build_hd_hero_portrait():
    """Rich 64x64 32-bit pixel art hero portrait with metallic pauldrons & warm rim light."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    px = img.load()
    # Atmospheric midnight-sapphire radial backdrop
    for y in range(64):
        for x in range(64):
            dist = math.hypot(x - 32, y - 28) / 42.0
            px[x, y] = blend(rgba("#284375"), rgba("#0c1324"), min(1.0, dist))

    # Royal blue cloak & burnished gold pauldrons
    d.polygon([(6, 63), (12, 42), (52, 42), (58, 63)], fill=rgba("#1f4485"), outline=OUTLINE)
    d.polygon([(14, 63), (18, 44), (46, 44), (50, 63)], fill=rgba("#3063b5"))
    # Metallic shoulder armor
    d.ellipse([8, 40, 25, 56], fill=rgba("#b88939"), outline=OUTLINE)
    d.ellipse([10, 42, 22, 50], fill=rgba("#ffe38a"))
    d.ellipse([39, 40, 56, 56], fill=rgba("#b88939"), outline=OUTLINE)
    d.ellipse([42, 42, 54, 50], fill=rgba("#ffe38a"))
    # Chest sapphire brooch
    d.polygon([(32, 46), (37, 52), (32, 58), (27, 52)], fill=rgba("#3db8ff"), outline=OUTLINE)
    d.polygon([(32, 48), (35, 52), (32, 54), (29, 52)], fill=rgba("#b8f2ff"))

    # Neck & head
    d.rectangle([27, 36, 37, 45], fill=rgba("#d69e74"))
    d.rounded_rectangle([19, 14, 45, 40], radius=9, fill=rgba("#f2c29b"), outline=OUTLINE)
    # Soft cheek/chin shading
    d.rectangle([21, 34, 43, 39], fill=rgba("#deaa83"))

    # Expressive RPG hero eyes
    d.rectangle([24, 25, 29, 30], fill=rgba("#ffffff"))
    d.rectangle([26, 26, 29, 30], fill=rgba("#1f57a8"))
    d.point((27, 27), fill=rgba("#ffffff"))
    d.rectangle([35, 25, 40, 30], fill=rgba("#ffffff"))
    d.rectangle([35, 26, 38, 30], fill=rgba("#1f57a8"))
    d.point((36, 27), fill=rgba("#ffffff"))
    # Confident eyebrows & smile
    d.line([23, 23, 29, 24], fill=rgba("#5c2d14"), width=2)
    d.line([35, 24, 41, 23], fill=rgba("#5c2d14"), width=2)
    d.line([29, 35, 35, 35], fill=rgba("#a65e46"), width=1)

    # Chestnut spiky adventure hair + gold headband
    d.polygon([(16, 26), (16, 13), (24, 7), (35, 6), (45, 10), (48, 25), (44, 19), (38, 21), (32, 16), (25, 21), (19, 19)], fill=rgba("#8c431f"), outline=OUTLINE)
    d.polygon([(20, 14), (27, 9), (36, 9), (43, 13), (38, 16), (27, 15)], fill=rgba("#ba6232"))
    d.rectangle([18, 15, 46, 18], fill=rgba("#d4a13c"), outline=OUTLINE)
    d.rectangle([30, 14, 34, 19], fill=rgba("#5cd6ff"), outline=OUTLINE)

    out = ASSETS / "ui" / "icons" / "portrait_hero.png"
    img.save(out, "PNG", optimize=True)
    print(f"Upgraded {out}: {img.size}")


if __name__ == "__main__":
    build_world_tileset()
    build_hd_hero_portrait()
