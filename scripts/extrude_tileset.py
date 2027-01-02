#!/usr/bin/env python3
"""
Extrudes each 32x32 tile in world_tileset.png by 2px on all 4 sides (margin=2, spacing=4).
This permanently eliminates WebGL subpixel tile seam lines during camera scrolling
on high-DPI / Retina iPad (60Hz / 120Hz ProMotion) and fractional zoom levels.
"""

import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "client", "public", "assets", "tilesets", "world_tileset.png")
DST = os.path.join(ROOT, "client", "public", "assets", "tilesets", "world_tileset_extruded.png")

TILE = 32
EXT = 2  # 2px border on each side -> margin=2, spacing=4


def main():
    src = Image.open(SRC).convert("RGBA")
    cols = src.width // TILE
    rows = src.height // TILE
    cell = TILE + EXT * 2
    out = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))

    for r in range(rows):
        for c in range(cols):
            tile = src.crop((c * TILE, r * TILE, (c + 1) * TILE, (r + 1) * TILE))
            ox = c * cell + EXT
            oy = r * cell + EXT

            # Center 32x32
            out.paste(tile, (ox, oy))

            # Extrude top & bottom edges
            top_row = tile.crop((0, 0, TILE, 1))
            bot_row = tile.crop((0, TILE - 1, TILE, TILE))
            for k in range(1, EXT + 1):
                out.paste(top_row, (ox, oy - k))
                out.paste(bot_row, (ox, oy + TILE - 1 + k))

            # Extrude left & right edges (including already-extruded top/bottom corners)
            left_col = out.crop((ox, oy - EXT, ox + 1, oy + TILE + EXT))
            right_col = out.crop((ox + TILE - 1, oy - EXT, ox + TILE, oy + TILE + EXT))
            for k in range(1, EXT + 1):
                out.paste(left_col, (ox - k, oy - EXT))
                out.paste(right_col, (ox + TILE - 1 + k, oy - EXT))

    out.save(DST)
    print(f"Extruded {cols}x{rows} tiles: {src.size} -> {out.size} (margin={EXT}, spacing={EXT*2}) -> {DST}")


if __name__ == "__main__":
    main()
