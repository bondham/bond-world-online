#!/usr/bin/env python3
"""
BOND WORLD ONLINE — CANVA UI DESIGN STUDIO 2026 ASSET EXPORTER
Exports separated, transparent PNG and scalable SVG UI components
(Next-Gen Pixel Art 2026: dimensional layered borders, metallic bronze/gold bevels,
embossed dark-slate surfaces, recessed item slots, crisp 24x24 pixel HUD icons)
into client/public/assets/ui/ and updates asset-manifest.json.
"""

import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path("/home/antigravity/bond-world-online")
UI_DIR = ROOT / "client" / "public" / "assets" / "ui"
MANIFEST_PATH = ROOT / "client" / "public" / "assets" / "asset-manifest.json"

OUTLINE = (16, 13, 24, 255)


def rgba(hex_str: str, alpha: int = 255):
    h = hex_str.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)


def add_outline(img: Image.Image, color=OUTLINE) -> Image.Image:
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
                        dst[x, y] = color
                        break
    return out


new_entries = []


def save_ui_png(img: Image.Image, rel: str, usage: str):
    full = UI_DIR / rel
    full.parent.mkdir(parents=True, exist_ok=True)
    img.save(full, format="PNG", optimize=True)
    w, h = img.size
    new_entries.append({
        "filename": f"assets/ui/{rel}",
        "category": "ui_2026",
        "dimensions": f"{w}x{h}",
        "frames": 1,
        "source": "BOND WORLD ONLINE — UI Design Studio 2026",
        "license": "Original — Project Owned",
        "usage": usage,
    })


def save_ui_svg(svg_text: str, rel: str, dims: str, usage: str):
    full = UI_DIR / rel
    full.parent.mkdir(parents=True, exist_ok=True)
    full.write_text(svg_text.strip() + "\n", encoding="utf-8")
    new_entries.append({
        "filename": f"assets/ui/{rel}",
        "category": "ui_2026_svg",
        "dimensions": dims,
        "frames": 1,
        "source": "BOND WORLD ONLINE — UI Design Studio 2026",
        "license": "Original — Project Owned",
        "usage": usage,
    })


def make_panel_frame_gold():
    """64x64 9-slice dimensional bronze/gold beveled RPG window frame with corner rivets."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Outer dark outline
    d.rectangle([0, 0, 63, 63], fill=rgba("#0f1320"))
    # Outer metallic bronze/gold bevel
    d.rectangle([1, 1, 62, 62], fill=rgba("#8c6530"))
    d.line([1, 1, 62, 1], fill=rgba("#f2cf78"))
    d.line([1, 1, 1, 62], fill=rgba("#d9ae57"))
    d.line([1, 62, 62, 62], fill=rgba("#4f3616"))
    d.line([62, 1, 62, 62], fill=rgba("#5c401a"))
    # Inner dark recess rim
    d.rectangle([4, 4, 59, 59], fill=rgba("#121726"))
    # Inner subtle blue-slate bevel
    d.rectangle([5, 5, 58, 58], fill=rgba("#192136"), outline=rgba("#34446b"))
    # Ornate metallic corner studs (rivets)
    for cx, cy in [(2, 2), (57, 2), (2, 57), (57, 57)]:
        d.rectangle([cx, cy, cx + 4, cy + 4], fill=rgba("#c99944"), outline=rgba("#291c0b"))
        d.rectangle([cx + 1, cy + 1, cx + 2, cy + 2], fill=rgba("#fff0a8"))
    save_ui_png(img, "panels/panel_frame_gold.png", "9-slice ornate metallic gold-bronze RPG panel frame")


def make_slot_frame():
    """44x44 recessed embossed inventory/equipment slot with inner top shadow."""
    img = Image.new("RGBA", (44, 44), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, 43, 43], fill=rgba("#0b0f1a"))
    d.rectangle([1, 1, 42, 42], fill=rgba("#2b3652"))
    d.line([1, 1, 42, 1], fill=rgba("#141a2b"))
    d.line([1, 1, 1, 42], fill=rgba("#141a2b"))
    d.line([1, 42, 42, 42], fill=rgba("#4f618a"))
    d.line([42, 1, 42, 42], fill=rgba("#445478"))
    # Recessed dark interior
    d.rectangle([3, 3, 40, 40], fill=rgba("#111726"))
    d.line([3, 3, 40, 3], fill=rgba("#080c14"))
    d.line([3, 3, 3, 40], fill=rgba("#080c14"))
    save_ui_png(img, "panels/slot_frame.png", "Recessed embossed 44x44 inventory/skill slot")


def make_portrait_bezel():
    """60x60 layered gold-oak portrait bezel with corner gems."""
    img = Image.new("RGBA", (60, 60), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, 59, 59], fill=rgba("#101420"))
    d.rectangle([1, 1, 58, 58], fill=rgba("#9c7032"))
    d.line([1, 1, 58, 1], fill=rgba("#ffe082"))
    d.line([1, 1, 1, 58], fill=rgba("#e0b354"))
    d.line([1, 58, 58, 58], fill=rgba("#4d3414"))
    d.line([58, 1, 58, 58], fill=rgba("#5c3f18"))
    d.rectangle([4, 4, 55, 55], fill=(0, 0, 0, 0), outline=rgba("#24180a"))
    # Corner sapphire gems
    for gx, gy in [(1, 1), (53, 1), (1, 53), (53, 53)]:
        d.rectangle([gx, gy, gx + 5, gy + 5], fill=rgba("#d4a446"), outline=rgba("#1c1308"))
        d.rectangle([gx + 2, gy + 2, gx + 3, gy + 3], fill=rgba("#5cd6ff"))
    save_ui_png(img, "panels/portrait_bezel.png", "Ornate gold-sapphire hero portrait bezel")


def make_buttons():
    states = {
        "default": ("#273454", "#3d507d", "#141b2e", "#b58b42"),
        "hover": ("#354770", "#556ea6", "#1a243d", "#f5cf73"),
        "pressed": ("#1b243b", "#121829", "#3c4f7a", "#d9a94e"),
        "active": ("#3d2e5c", "#6c529e", "#1e1630", "#ffe082"),
    }
    for st, (fill, hi, lo, border) in states.items():
        img = Image.new("RGBA", (64, 48), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rectangle([0, 0, 63, 47], fill=rgba("#0c101c"))
        d.rectangle([1, 1, 62, 46], fill=rgba(border))
        d.rectangle([3, 3, 60, 44], fill=rgba(fill))
        d.line([3, 3, 60, 3], fill=rgba(hi), width=2)
        d.line([3, 43, 60, 43], fill=rgba(lo), width=2)
        save_ui_png(img, f"buttons/btn_rpg_{st}.png", f"Dimensional RPG button ({st} state)")


def make_hud_icons():
    """Crisp 24x24 transparent pixel-art HUD action icons."""
    def finish(raw, name, usage):
        save_ui_png(add_outline(raw), f"icons/{name}.png", usage)

    # 1. Sword Slash Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i in range(11):
        d.rectangle([17 - i, 4 + i, 19 - i, 6 + i], fill=rgba("#dce8f5"))
        d.point((18 - i, 4 + i), fill=rgba("#ffffff"))
    d.line([5, 13, 11, 19], fill=rgba("#f5c842"), width=2)
    d.line([4, 20, 8, 16], fill=rgba("#7a4a24"), width=2)
    finish(im, "ui_slash", "HUD Attack / Slash icon")

    # 2. Talk / Speech Bubble Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([3, 4, 20, 16], radius=4, fill=rgba("#ffe89e"))
    d.polygon([(8, 16), (6, 21), (13, 16)], fill=rgba("#ffe89e"))
    d.rectangle([7, 9, 9, 11], fill=rgba("#472f1d"))
    d.rectangle([11, 9, 13, 11], fill=rgba("#472f1d"))
    d.rectangle([15, 9, 17, 11], fill=rgba("#472f1d"))
    finish(im, "ui_talk", "HUD Interact / Talk icon")

    # 3. Sit / Campfire Rest Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.line([5, 19, 18, 16], fill=rgba("#7d4a26"), width=3)
    d.line([5, 16, 18, 19], fill=rgba("#5c3419"), width=3)
    d.polygon([(12, 4), (7, 15), (17, 15)], fill=rgba("#ff6b2b"))
    d.polygon([(12, 8), (9, 15), (15, 15)], fill=rgba("#ffe156"))
    finish(im, "ui_sit", "HUD Sit / Rest recovery icon")

    # 4. Emote Heart-Smile Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([4, 4, 19, 19], fill=rgba("#ffd84d"))
    d.rectangle([8, 9, 10, 11], fill=rgba("#3b2310"))
    d.rectangle([14, 9, 16, 11], fill=rgba("#3b2310"))
    d.arc([8, 11, 16, 16], 15, 165, fill=rgba("#3b2310"), width=2)
    finish(im, "ui_emote", "HUD Emotes icon")

    # 5. Inventory Bag Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([8, 4, 15, 7], fill=rgba("#e0a943"))
    d.rounded_rectangle([4, 7, 19, 20], radius=4, fill=rgba("#9c5b2e"))
    d.rectangle([6, 9, 17, 13], fill=rgba("#bd7542"))
    d.rectangle([10, 12, 13, 15], fill=rgba("#ffe169"))
    finish(im, "ui_bag", "HUD Inventory Bag icon")

    # 6. Character Status Shield-Crest Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(5, 4), (18, 4), (18, 13), (12, 20), (5, 13)], fill=rgba("#3a78c9"))
    d.polygon([(7, 6), (16, 6), (16, 12), (12, 17), (7, 12)], fill=rgba("#5ca0f2"))
    d.rectangle([11, 7, 12, 15], fill=rgba("#ffe169"))
    d.rectangle([8, 10, 15, 11], fill=rgba("#ffe169"))
    finish(im, "ui_stats", "HUD Character Status & Equipment icon")

    # 7. Quest Scroll Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([6, 4, 18, 19], fill=rgba("#f2dfb6"))
    d.rectangle([4, 3, 20, 6], fill=rgba("#cfa263"))
    d.rectangle([4, 17, 20, 20], fill=rgba("#cfa263"))
    d.rectangle([11, 8, 13, 13], fill=rgba("#d93848"))
    d.rectangle([11, 14, 13, 16], fill=rgba("#d93848"))
    finish(im, "ui_quest", "HUD Quest Scroll icon")

    # 8. World Map Compass Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(4, 6), (9, 4), (15, 6), (20, 4), (20, 18), (15, 20), (9, 18), (4, 20)], fill=rgba("#e8d39e"))
    d.line([9, 4, 9, 18], fill=rgba("#b59862"))
    d.line([15, 6, 15, 20], fill=rgba("#b59862"))
    d.rectangle([11, 10, 13, 12], fill=rgba("#e63946"))
    finish(im, "ui_map", "HUD World Map icon")

    # 9. Party Banner Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([6, 5, 11, 10], fill=rgba("#fad2ac"))
    d.ellipse([13, 6, 18, 11], fill=rgba("#fad2ac"))
    d.rectangle([5, 11, 12, 19], fill=rgba("#3c8ce7"))
    d.rectangle([12, 12, 19, 19], fill=rgba("#52d681"))
    finish(im, "ui_party", "HUD Party Interface icon")

    # 10. Settings Gear Icon
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([5, 5, 18, 18], fill=rgba("#9aa9bf"))
    for gx, gy in [(10, 2), (10, 18), (2, 10), (18, 10)]:
        d.rectangle([gx, gy, gx + 3, gy + 3], fill=rgba("#c2d0e3"))
    d.ellipse([9, 9, 14, 14], fill=rgba("#192136"))
    finish(im, "ui_settings", "HUD Settings Gear icon")


def make_svg_ornaments():
    divider_svg = """
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 14" shape-rendering="crispEdges">
  <rect x="0" y="6" width="136" height="2" fill="#8c6530"/>
  <rect x="0" y="5" width="136" height="1" fill="#f2cf78"/>
  <rect x="184" y="6" width="136" height="2" fill="#8c6530"/>
  <rect x="184" y="5" width="136" height="1" fill="#f2cf78"/>
  <polygon points="160,1 174,7 160,13 146,7" fill="#c99944" stroke="#18120a" stroke-width="1"/>
  <polygon points="160,3 168,7 160,11 152,7" fill="#5cd6ff"/>
  <rect x="159" y="5" width="2" height="2" fill="#ffffff"/>
</svg>
"""
    save_ui_svg(divider_svg, "panels/header_ornament.svg", "320x14", "Scalable SVG ornate bronze-sapphire modal header divider")

    corner_svg = """
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">
  <path d="M0 0 H24 V4 H4 V24 H0 Z" fill="#c99944"/>
  <path d="M0 0 H24 V2 H2 V24 H0 Z" fill="#ffe082"/>
  <rect x="3" y="3" width="5" height="5" fill="#5cd6ff" stroke="#18120a" stroke-width="1"/>
</svg>
"""
    save_ui_svg(corner_svg, "panels/corner_filigree.svg", "24x24", "Scalable SVG metallic pixel corner filigree")


def update_manifest():
    doc = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    existing = [a for a in doc["assets"] if not a["category"].startswith("ui_2026")]
    existing.extend(new_entries)
    doc["assets"] = existing
    doc["totalAssets"] = len(existing)
    doc["uiDesignSystem"] = "BOND WORLD ONLINE — UI DESIGN SYSTEM 2026"
    MANIFEST_PATH.write_text(json.dumps(doc, indent=2), encoding="utf-8")


def main():
    make_panel_frame_gold()
    make_slot_frame()
    make_portrait_bezel()
    make_buttons()
    make_hud_icons()
    make_svg_ornaments()
    update_manifest()
    print(f"Exported {len(new_entries)} separated 2026 UI assets (PNG + SVG) and updated manifest.")


if __name__ == "__main__":
    main()
