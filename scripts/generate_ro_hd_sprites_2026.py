#!/usr/bin/env python3
"""
BOND WORLD ONLINE — 2026 HD Pixel Art RO-Style Job Sprite & Portrait Generator
Generates:
  - 6 Job Class 48x48 sprite sheets (192x720, 4 cols x 15 rows = 60 frames)
    under client/public/assets/characters/player/hero_<job>.png
  - 6 Job Class 64x64 HD portraits
    under client/public/assets/ui/icons/portrait_<job>.png
Uses hue-shifted 4-tone shading, selective colored outlines (no harsh #000),
anime chibi RO proportions, flowing capes/hats, and signature class weapons.
"""

import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLAYER_DIR = os.path.join(ROOT, "client", "public", "assets", "characters", "player")
ICON_DIR = os.path.join(ROOT, "client", "public", "assets", "ui", "icons")
os.makedirs(PLAYER_DIR, exist_ok=True)
os.makedirs(ICON_DIR, exist_ok=True)


def blend(c1, c2, t):
    return tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3)) + (255,)


def shade_ramp(base_rgb):
    """Create a 4-tone hue-shifted ramp: (outline, shadow, base, highlight)."""
    r, g, b = base_rgb
    outline = (max(12, int(r * 0.26)), max(14, int(g * 0.24)), max(22, int(b * 0.34)), 255)
    shadow = (max(18, int(r * 0.62)), max(20, int(g * 0.60)), min(255, int(b * 0.74 + 12)), 255)
    base = (r, g, b, 255)
    hi = (min(255, int(r * 1.24 + 22)), min(255, int(g * 1.22 + 20)), min(255, int(b * 1.12 + 12)), 255)
    return outline, shadow, base, hi


JOBS = {
    "novice": {
        "hair": (162, 96, 54),
        "eye": (64, 138, 214),
        "tunic": (58, 118, 186),
        "trim": (222, 184, 96),
        "cape": (198, 154, 72),
        "pants": (62, 72, 96),
        "boots": (106, 68, 44),
        "hat": None,
        "weapon": "shortsword",
        "bg": (28, 40, 62),
    },
    "swordsman": {
        "hair": (188, 78, 48),
        "eye": (220, 148, 52),
        "tunic": (164, 178, 198),  # polished steel armor
        "trim": (226, 182, 86),
        "cape": (186, 48, 58),     # crimson knight cape
        "pants": (58, 68, 88),
        "boots": (122, 132, 152),
        "hat": "circlet",
        "weapon": "greatsword_shield",
        "bg": (52, 26, 36),
    },
    "mage": {
        "hair": (146, 136, 218),
        "eye": (92, 214, 224),
        "tunic": (54, 86, 174),    # arcane cobalt robe
        "trim": (232, 192, 96),
        "cape": (78, 64, 148),
        "pants": (36, 46, 84),
        "boots": (68, 54, 96),
        "hat": "wizard_hat",
        "weapon": "staff_arcane",
        "bg": (24, 34, 68),
    },
    "archer": {
        "hair": (118, 76, 44),
        "eye": (88, 196, 118),
        "tunic": (64, 142, 88),    # emerald ranger coat
        "trim": (212, 174, 92),
        "cape": (132, 92, 54),     # leather ranger cloak
        "pants": (74, 62, 48),
        "boots": (96, 64, 40),
        "hat": "ranger_cap",
        "weapon": "longbow",
        "bg": (22, 48, 38),
    },
    "acolyte": {
        "hair": (234, 202, 122),
        "eye": (102, 168, 232),
        "tunic": (232, 228, 216),  # ivory vestment
        "trim": (224, 180, 82),
        "cape": (82, 134, 204),    # celestial blue stole
        "pants": (188, 186, 178),
        "boots": (122, 92, 58),
        "hat": "halo_ribbon",
        "weapon": "holy_staff",
        "bg": (38, 44, 68),
    },
    "thief": {
        "hair": (58, 62, 92),
        "eye": (186, 114, 238),
        "tunic": (74, 60, 108),    # shadow violet tunic
        "trim": (176, 186, 204),
        "cape": (146, 54, 118),    # assassin scarf
        "pants": (42, 44, 62),
        "boots": (54, 48, 68),
        "hat": "bandana",
        "weapon": "twin_daggers",
        "bg": (38, 26, 56),
    },
}

SKIN_OUT, SKIN_SH, SKIN_BASE, SKIN_HI = (
    (112, 68, 56, 255),
    (222, 168, 136, 255),
    (248, 206, 174, 255),
    (255, 228, 204, 255),
)
CHEEK = (242, 148, 142, 180)
WHITE = (252, 250, 246, 255)


def rect(draw, x1, y1, x2, y2, fill, outline=None):
    draw.rectangle([x1, y1, x2, y2], fill=fill, outline=outline)


def draw_weapon(draw, weapon, cx, cy, facing, atk_phase, trim_ramp):
    """Draw signature RO class weapon with swing/cast animation."""
    t_out, t_sh, t_base, t_hi = trim_ramp
    steel_out, steel_sh, steel_base, steel_hi = shade_ramp((196, 210, 226))
    wood_out, wood_sh, wood_base, wood_hi = shade_ramp((146, 98, 58))

    # Weapon hand anchor based on facing & attack phase (0=idle/walk, 1..4=attack)
    swing = atk_phase
    if facing == "left":
        wx, wy = cx - 9 - (swing * 2 if swing else 0), cy + 3 - (swing if swing else 0)
    elif facing == "right":
        wx, wy = cx + 9 + (swing * 2 if swing else 0), cy + 3 - (swing if swing else 0)
    elif facing == "up":
        wx, wy = cx + 8, cy + 1 - (swing * 2 if swing else 0)
    else:
        wx, wy = cx + 9, cy + 4 + (swing * 2 if swing else 0)

    if weapon == "shortsword":
        # Blade pointing up-right or forward on swing
        if swing >= 2:
            rect(draw, wx - 1, wy + 1, wx + 2, wy + 11, steel_base, steel_out)
            draw.line([(wx, wy + 2), (wx, wy + 10)], fill=steel_hi)
            rect(draw, wx - 3, wy, wx + 4, wy + 1, t_base, t_out)
        else:
            rect(draw, wx - 1, wy - 10, wx + 2, wy, steel_base, steel_out)
            draw.line([(wx, wy - 9), (wx, wy - 1)], fill=steel_hi)
            rect(draw, wx - 3, wy, wx + 4, wy + 2, t_base, t_out)

    elif weapon == "greatsword_shield":
        # Heavy knight broadsword + kite shield on off-hand
        sx = cx - 10 if facing != "left" else cx + 7
        rect(draw, sx - 2, cy - 1, sx + 4, cy + 8, steel_sh, steel_out)
        rect(draw, sx - 1, cy, sx + 3, cy + 6, t_base)
        draw.point((sx + 1, cy + 2), fill=t_hi)

        if swing >= 2:
            rect(draw, wx - 2, wy, wx + 3, wy + 13, steel_base, steel_out)
            draw.line([(wx, wy + 1), (wx, wy + 12)], fill=steel_hi)
            rect(draw, wx - 4, wy - 1, wx + 5, wy + 1, t_base, t_out)
        else:
            rect(draw, wx - 1, wy - 14, wx + 3, wy, steel_base, steel_out)
            draw.line([(wx, wy - 13), (wx, wy - 1)], fill=steel_hi)
            rect(draw, wx - 4, wy, wx + 5, wy + 2, t_base, t_out)

    elif weapon == "staff_arcane":
        # Tall wooden/gold staff with glowing sapphire crystal
        rect(draw, wx, wy - 13, wx + 2, wy + 8, wood_base, wood_out)
        rect(draw, wx - 2, wy - 17, wx + 4, wy - 12, (74, 178, 242, 255), (30, 56, 112, 255))
        draw.point((wx, wy - 16), fill=WHITE)
        draw.point((wx + 1, wy - 15), fill=(182, 244, 255, 255))
        if swing >= 2:
            # Arcane cast sparkles around staff tip
            draw.ellipse([wx - 5, wy - 20, wx + 7, wy - 9], outline=(120, 224, 255, 210))
            draw.point((wx - 4, wy - 14), fill=WHITE)
            draw.point((wx + 6, wy - 16), fill=(241, 210, 138, 255))

    elif weapon == "longbow":
        # Curved recurve bow
        bx = wx + (1 if facing == "right" else -1)
        draw.arc([bx - 5, wy - 10, bx + 5, wy + 8], start=270 if facing != "left" else 90,
                 end=90 if facing != "left" else 270, fill=wood_out, width=3)
        draw.arc([bx - 4, wy - 9, bx + 4, wy + 7], start=270 if facing != "left" else 90,
                 end=90 if facing != "left" else 270, fill=wood_hi, width=1)
        draw.line([(bx, wy - 9), (bx, wy + 7)], fill=(224, 218, 204, 220))
        if swing >= 2:
            # Arrow drawn/released
            ax_dir = -1 if facing == "left" else 1
            draw.line([(bx, wy - 1), (bx + ax_dir * 10, wy - 1)], fill=t_hi, width=2)
            draw.point((bx + ax_dir * 11, wy - 1), fill=WHITE)

    elif weapon == "holy_staff":
        # Radiant gold crosier staff
        rect(draw, wx, wy - 12, wx + 2, wy + 8, t_base, t_out)
        rect(draw, wx - 3, wy - 16, wx + 5, wy - 13, t_hi, t_out)
        rect(draw, wx, wy - 18, wx + 2, wy - 11, t_hi, t_out)
        if swing >= 2:
            draw.ellipse([wx - 6, wy - 20, wx + 8, wy - 8], outline=(248, 226, 148, 220))
            draw.point((wx + 1, wy - 15), fill=WHITE)

    elif weapon == "twin_daggers":
        # Gleaming twin curved daggers in both hands
        lx = cx - 9 - (swing if swing else 0)
        rx = cx + 9 + (swing if swing else 0)
        for dx_pos, flip in [(lx, -1), (rx, 1)]:
            rect(draw, dx_pos - 1, wy - 5, dx_pos + 1, wy + 2, steel_base, steel_out)
            draw.point((dx_pos, wy - 4), fill=WHITE)
            draw.point((dx_pos + flip, wy - 6), fill=steel_hi)
            rect(draw, dx_pos - 2, wy + 1, dx_pos + 2, wy + 2, t_base)


def draw_hat(draw, hat, cx, hy, facing, hair_ramp, tunic_ramp, trim_ramp):
    """Draw signature RO headgear."""
    t_out, t_sh, t_base, t_hi = tunic_ramp
    g_out, g_sh, g_base, g_hi = trim_ramp
    if hat == "circlet":
        rect(draw, cx - 7, hy + 2, cx + 7, hy + 4, g_base, g_out)
        draw.rectangle([cx - 1, hy + 1, cx + 1, hy + 4], fill=(224, 74, 86, 255))
        draw.point((cx, hy + 2), fill=WHITE)
    elif hat == "wizard_hat":
        # Classic RO wide-brim pointed wizard hat
        draw.ellipse([cx - 13, hy, cx + 13, hy + 6], fill=t_base, outline=t_out)
        draw.polygon([(cx - 8, hy + 2), (cx + 8, hy + 2), (cx + 2, hy - 10)], fill=t_base, outline=t_out)
        draw.line([(cx - 5, hy + 1), (cx + 1, hy - 8)], fill=t_hi)
        rect(draw, cx - 7, hy + 1, cx + 7, hy + 3, g_base)
        draw.point((cx, hy + 2), fill=g_hi)
    elif hat == "ranger_cap":
        # Emerald feathered hunter cap
        draw.polygon([(cx - 9, hy + 3), (cx + 9, hy + 3), (cx + 6, hy - 4), (cx - 7, hy - 3)],
                     fill=t_base, outline=t_out)
        draw.line([(cx - 6, hy - 2), (cx + 5, hy - 2)], fill=t_hi)
        # Red-gold feather plume
        draw.line([(cx + 6, hy - 1), (cx + 11, hy - 7)], fill=(236, 98, 76, 255), width=2)
        draw.point((cx + 11, hy - 7), fill=g_hi)
    elif hat == "halo_ribbon":
        # Soft golden circlet / holy ribbon
        draw.arc([cx - 7, hy - 5, cx + 7, hy], start=180, end=360, fill=g_hi, width=2)
        draw.point((cx, hy - 5), fill=WHITE)
    elif hat == "bandana":
        # Midnight assassin headband with trailing tails
        rect(draw, cx - 8, hy + 1, cx + 8, hy + 4, (146, 54, 118, 255), (54, 22, 48, 255))
        draw.line([(cx - 6, hy + 2), (cx + 6, hy + 2)], fill=(214, 112, 178, 255))
        if facing != "down":
            draw.line([(cx + 7, hy + 3), (cx + 11, hy + 7)], fill=(146, 54, 118, 255), width=2)


def draw_character_frame(job_cfg, facing, posture, frame_idx):
    """Render one 48x48 RO-inspired 2026 HD Pixel Art frame."""
    img = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    hair_r = shade_ramp(job_cfg["hair"])
    tunic_r = shade_ramp(job_cfg["tunic"])
    trim_r = shade_ramp(job_cfg["trim"])
    cape_r = shade_ramp(job_cfg["cape"])
    pants_r = shade_ramp(job_cfg["pants"])
    boots_r = shade_ramp(job_cfg["boots"])
    eye_col = job_cfg["eye"] + (255,)

    cx = 24
    # Animation bob & stride offsets
    bob = 0
    leg_l = 0
    leg_r = 0
    atk_phase = 0
    sit_offset = 0
    cheer_arms = False

    if posture == "walk":
        bob = -1 if frame_idx in (1, 3) else 0
        stride = [(-2, 2), (0, 0), (2, -2), (0, 0)][frame_idx]
        leg_l, leg_r = stride
    elif posture == "idle":
        bob = -1 if frame_idx in (1, 2) else 0
    elif posture == "attack":
        atk_phase = frame_idx + 1
        bob = -1 if frame_idx in (1, 2) else 0
    elif posture == "sit":
        sit_offset = 5
    elif posture == "hit":
        bob = 1
        cx += -2 if frame_idx == 0 else 1
    elif posture == "death":
        # Collapsed hero on ground
        d.ellipse([10, 31, 38, 42], fill=cape_r[1], outline=cape_r[0])
        rect(d, 14, 30, 32, 39, tunic_r[2], tunic_r[0])
        d.ellipse([8, 28, 20, 39], fill=SKIN_BASE, outline=SKIN_OUT)
        d.arc([9, 27, 21, 36], 180, 360, fill=hair_r[2], width=4)
        return img
    elif posture == "cheer":
        bob = -2 if frame_idx in (1, 3) else 0
        cheer_arms = True

    body_y = 26 + bob + sit_offset
    head_y = 11 + bob + sit_offset

    # 1. Back cape (visible behind torso/legs)
    cape_sway = (-1 if frame_idx == 1 else 1 if frame_idx == 3 else 0) if posture in ("walk", "cheer") else 0
    if facing == "up":
        # Full flowing back cape when facing up
        d.polygon(
            [(cx - 8, body_y - 2), (cx + 8, body_y - 2),
             (cx + 10 + cape_sway, body_y + 13 - sit_offset // 2),
             (cx - 10 + cape_sway, body_y + 13 - sit_offset // 2)],
            fill=cape_r[2], outline=cape_r[0]
        )
        d.line([(cx - 5, body_y), (cx - 6 + cape_sway, body_y + 11 - sit_offset // 2)], fill=cape_r[1], width=2)
        d.line([(cx + 3, body_y), (cx + 4 + cape_sway, body_y + 11 - sit_offset // 2)], fill=cape_r[3], width=1)
    else:
        d.polygon(
            [(cx - 7, body_y - 1), (cx + 7, body_y - 1),
             (cx + 9 + cape_sway, body_y + 11 - sit_offset // 2),
             (cx - 9 + cape_sway, body_y + 11 - sit_offset // 2)],
            fill=cape_r[1], outline=cape_r[0]
        )

    # 2. Legs & Boots
    if posture == "sit":
        # Sitting tucked legs
        rect(d, cx - 6, body_y + 7, cx - 1, body_y + 11, boots_r[2], boots_r[0])
        rect(d, cx + 1, body_y + 7, cx + 6, body_y + 11, boots_r[2], boots_r[0])
    else:
        # Left leg
        rect(d, cx - 6, body_y + 8 + leg_l, cx - 1, body_y + 13 + leg_l, pants_r[2], pants_r[0])
        rect(d, cx - 6, body_y + 12 + leg_l, cx - 1, body_y + 16 + leg_l, boots_r[2], boots_r[0])
        d.point((cx - 4, body_y + 13 + leg_l), fill=boots_r[3])
        # Right leg
        rect(d, cx + 1, body_y + 8 + leg_r, cx + 6, body_y + 13 + leg_r, pants_r[2], pants_r[0])
        rect(d, cx + 1, body_y + 12 + leg_r, cx + 6, body_y + 16 + leg_r, boots_r[2], boots_r[0])
        d.point((cx + 3, body_y + 13 + leg_r), fill=boots_r[3])

    # 3. Torso / Class Armor / Robe
    rect(d, cx - 7, body_y - 2, cx + 7, body_y + 9, tunic_r[2], tunic_r[0])
    # Side shading & top rim highlight
    d.line([(cx - 6, body_y - 1), (cx - 6, body_y + 8)], fill=tunic_r[1])
    d.line([(cx + 6, body_y - 1), (cx + 6, body_y + 8)], fill=tunic_r[1])
    d.line([(cx - 5, body_y - 1), (cx + 5, body_y - 1)], fill=tunic_r[3])
    # Belt & gold buckle
    rect(d, cx - 7, body_y + 5, cx + 7, body_y + 7, trim_r[1], trim_r[0])
    rect(d, cx - 2, body_y + 5, cx + 2, body_y + 7, trim_r[3])
    # Class collar / scarf accent
    rect(d, cx - 5, body_y - 2, cx + 5, body_y, cape_r[2], cape_r[0])
    d.line([(cx - 4, body_y - 1), (cx + 4, body_y - 1)], fill=cape_r[3])

    # 4. Arms
    if cheer_arms:
        rect(d, cx - 10, body_y - 7, cx - 7, body_y + 1, tunic_r[2], tunic_r[0])
        rect(d, cx - 10, body_y - 9, cx - 7, body_y - 6, SKIN_BASE, SKIN_OUT)
        rect(d, cx + 7, body_y - 7, cx + 10, body_y + 1, tunic_r[2], tunic_r[0])
        rect(d, cx + 7, body_y - 9, cx + 10, body_y - 6, SKIN_BASE, SKIN_OUT)
    else:
        arm_swing = leg_l // 2
        rect(d, cx - 10, body_y - 1 + arm_swing, cx - 7, body_y + 6 + arm_swing, tunic_r[2], tunic_r[0])
        rect(d, cx - 10, body_y + 5 + arm_swing, cx - 7, body_y + 7 + arm_swing, SKIN_BASE, SKIN_OUT)
        rect(d, cx + 7, body_y - 1 - arm_swing, cx + 10, body_y + 6 - arm_swing, tunic_r[2], tunic_r[0])
        rect(d, cx + 7, body_y + 5 - arm_swing, cx + 10, body_y + 7 - arm_swing, SKIN_BASE, SKIN_OUT)

    # 5. RO Anime Chibi Head (16x14 px)
    d.rounded_rectangle([cx - 8, head_y, cx + 8, head_y + 14], radius=4, fill=SKIN_BASE, outline=SKIN_OUT)
    # Soft chin/bottom shadow & forehead highlight
    d.line([(cx - 6, head_y + 13), (cx + 6, head_y + 13)], fill=SKIN_SH)
    d.line([(cx - 5, head_y + 2), (cx + 4, head_y + 2)], fill=SKIN_HI)

    # 6. Hair & Expressive Anime Eyes (direction-aware!)
    if facing == "up":
        # Full back hair
        d.rounded_rectangle([cx - 9, head_y - 2, cx + 9, head_y + 13], radius=5, fill=hair_r[2], outline=hair_r[0])
        d.arc([cx - 7, head_y, cx + 7, head_y + 8], 190, 350, fill=hair_r[3], width=2)
        d.line([(cx - 6, head_y + 11), (cx + 6, head_y + 11)], fill=hair_r[1], width=2)
    else:
        # Back & top hair volume
        d.rounded_rectangle([cx - 9, head_y - 2, cx + 9, head_y + 6], radius=4, fill=hair_r[2], outline=hair_r[0])
        # Anime hair shine band
        d.line([(cx - 5, head_y), (cx + 4, head_y)], fill=hair_r[3], width=2)
        # Side bangs framing face
        rect(d, cx - 9, head_y + 3, cx - 7, head_y + 12, hair_r[2], hair_r[0])
        rect(d, cx + 7, head_y + 3, cx + 9, head_y + 12, hair_r[2], hair_r[0])
        # Bangs spikes
        d.polygon([(cx - 6, head_y + 5), (cx - 3, head_y + 8), (cx - 1, head_y + 5)], fill=hair_r[2])
        d.polygon([(cx + 1, head_y + 5), (cx + 4, head_y + 8), (cx + 6, head_y + 5)], fill=hair_r[2])

        # Anime eyes
        ex_shift = -2 if facing == "left" else 2 if facing == "right" else 0
        for ex in (cx - 4 + ex_shift, cx + 3 + ex_shift):
            if cx - 7 <= ex <= cx + 6:
                rect(d, ex - 1, head_y + 7, ex + 1, head_y + 11, (26, 28, 42, 255))
                d.point((ex, head_y + 10), fill=eye_col)
                d.point((ex - 1, head_y + 8), fill=WHITE)
        # Soft cheeks
        if facing == "down":
            d.point((cx - 6, head_y + 11), fill=CHEEK)
            d.point((cx + 6, head_y + 11), fill=CHEEK)

    # 7. Class Headgear
    if job_cfg["hat"]:
        draw_hat(d, job_cfg["hat"], cx, head_y - 1, facing, hair_r, tunic_r, trim_r)

    # 8. Signature Class Weapon (drawn over foreground)
    if posture != "sit":
        draw_weapon(d, job_cfg["weapon"], cx, body_y, facing, atk_phase, trim_r)

    return img


def generate_job_sheet(job_id, job_cfg):
    """Build 192x720 (4 cols x 15 rows of 48x48) sprite sheet matching BootScene layout."""
    sheet = Image.new("RGBA", (48 * 4, 48 * 15), (0, 0, 0, 0))
    dirs = ["down", "up", "left", "right"]

    # Rows 0-3: Walk
    for r, dr in enumerate(dirs):
        for c in range(4):
            sheet.paste(draw_character_frame(job_cfg, dr, "walk", c), (c * 48, r * 48))
    # Rows 4-7: Idle
    for r, dr in enumerate(dirs):
        for c in range(4):
            sheet.paste(draw_character_frame(job_cfg, dr, "idle", c), (c * 48, (4 + r) * 48))
    # Rows 8-11: Attack
    for r, dr in enumerate(dirs):
        for c in range(4):
            sheet.paste(draw_character_frame(job_cfg, dr, "attack", c), (c * 48, (8 + r) * 48))
    # Row 12: Sit (col 0=down, 1=up, 2=left, 3=right)
    for c, dr in enumerate(dirs):
        sheet.paste(draw_character_frame(job_cfg, dr, "sit", 0), (c * 48, 12 * 48))
    # Row 13: Hit (0-1), Death (2-3)
    sheet.paste(draw_character_frame(job_cfg, "down", "hit", 0), (0, 13 * 48))
    sheet.paste(draw_character_frame(job_cfg, "down", "hit", 1), (48, 13 * 48))
    sheet.paste(draw_character_frame(job_cfg, "down", "death", 0), (96, 13 * 48))
    sheet.paste(draw_character_frame(job_cfg, "down", "death", 1), (144, 13 * 48))
    # Row 14: Cheer
    for c in range(4):
        sheet.paste(draw_character_frame(job_cfg, "down", "cheer", c), (c * 48, 14 * 48))

    out_path = os.path.join(PLAYER_DIR, f"hero_{job_id}.png")
    sheet.save(out_path)
    return out_path


def generate_job_portrait(job_id, job_cfg):
    """Build 64x64 HD pixel-art bust-up portrait for each RO Job Class."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    bg = job_cfg["bg"]
    # Atmospheric vertical gradient backdrop
    for y in range(64):
        t = y / 63.0
        col = (
            max(8, int(bg[0] * (1.25 - 0.55 * t))),
            max(10, int(bg[1] * (1.25 - 0.55 * t))),
            max(16, int(bg[2] * (1.25 - 0.55 * t))),
            255,
        )
        d.line([(0, y), (63, y)], fill=col)

    # Subtle radial glow behind head
    d.ellipse([12, 8, 52, 48], fill=(min(255, bg[0] + 24), min(255, bg[1] + 26), min(255, bg[2] + 34), 255))

    # Render crisp idle-down character zoomed cleanly (1.5x -> 72x72 cropped to bust-up 64x64)
    hero_frame = draw_character_frame(job_cfg, "down", "idle", 0)
    # Crop upper bust (x: 4..44, y: 0..40 -> 40x40) and nearest-scale to 60x60 centered
    bust = hero_frame.crop((4, 1, 44, 41)).resize((60, 60), Image.Resampling.NEAREST)
    img.alpha_composite(bust, (2, 4))

    out_path = os.path.join(ICON_DIR, f"portrait_{job_id}.png")
    img.save(out_path)
    return out_path


def main():
    for job_id, cfg in JOBS.items():
        s_path = generate_job_sheet(job_id, cfg)
        p_path = generate_job_portrait(job_id, cfg)
        print(f"Generated {job_id}: {os.path.basename(s_path)} + {os.path.basename(p_path)}")

    # Update default portrait_hero.png to Swordsman portrait
    swordsman_p = Image.open(os.path.join(ICON_DIR, "portrait_swordsman.png"))
    swordsman_p.save(os.path.join(ICON_DIR, "portrait_hero.png"))
    print("Updated portrait_hero.png fallback.")


if __name__ == "__main__":
    main()
