"""Draws the cover designs (PRD F1, v1.13.0): original art for the
"Or pick a design" row in Settings > Profile. Every picture here is made from
code, so there's nothing to license. Run it from the repo root to redraw them:

    python3 scripts/cover-designs.py

Each design is saved twice in public/covers/: a 1500 x 500 JPEG, the size every
cover is stored at, and a 480 x 160 preview for the picker. Seeded, so a rerun
draws the same pictures.
"""

import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1500, 500
OUT = os.path.join("public", "covers")
rng = np.random.default_rng(7)


def rgb(hex_: str) -> np.ndarray:
    hex_ = hex_.lstrip("#")
    return np.array([int(hex_[i : i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)


def grid():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    return x / W, y / H


def blob(cx, cy, r, aspect=3.0):
    """A soft round falloff, 1 at the centre, in cover space."""
    x, y = grid()
    d = ((x - cx) * aspect) ** 2 + (y - cy) ** 2
    return np.exp(-d / (2 * r * r))[..., None]


def noise(scale: int, seed: int) -> np.ndarray:
    """Smooth value noise in 0..1, by blowing up a small random grid."""
    r = np.random.default_rng(seed)
    small = Image.fromarray((r.random((max(2, H // scale), max(2, W // scale))) * 255).astype(np.uint8))
    return np.asarray(small.resize((W, H), Image.BICUBIC), dtype=np.float32) / 255


def xnoise(scale: int, seed: int) -> np.ndarray:
    """Noise that only changes across, for vertical streaks and rays."""
    r = np.random.default_rng(seed)
    row = Image.fromarray((r.random((1, W // scale)) * 255).astype(np.uint8)).resize((W, 1), Image.BICUBIC)
    return np.repeat(np.asarray(row, np.float32) / 255, H, axis=0)


def grain(a: np.ndarray, amount=10.0) -> np.ndarray:
    return a + rng.normal(0, amount, (H, W, 1)).astype(np.float32)


def to_image(a: np.ndarray) -> Image.Image:
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


def ss_canvas(color, factor=2):
    """A supersampled canvas for crisp drawn shapes."""
    img = Image.new("RGB", (W * factor, H * factor), color)
    return img, ImageDraw.Draw(img), factor


def golden_hour():
    x, y = grid()
    a = rgb("#2b1a4a") * (1 - y[..., None]) + rgb("#f06a3c") * y[..., None]
    a = a * (1 - blob(0.2, 0.2, 0.35)) + rgb("#7a3b8f") * blob(0.2, 0.2, 0.35)
    a = a * (1 - blob(0.75, 0.95, 0.4)) + rgb("#ffb347") * blob(0.75, 0.95, 0.4)
    sun = blob(0.72, 0.62, 0.11, aspect=3.0)
    a = a * (1 - sun) + rgb("#ffe3a3") * sun
    return to_image(grain(a, 9))


def neon_noir():
    a = np.zeros((H, W, 3), np.float32) + rgb("#0b0d1f")
    a += rgb("#ff2e88") * blob(0.25, 0.7, 0.3) * 0.9
    a += rgb("#21d4fd") * blob(0.78, 0.3, 0.3) * 0.8
    a += rgb("#6c2bd9") * blob(0.52, 0.5, 0.25) * 0.6
    img = to_image(grain(a, 7))
    # Rain: thin bright slashes.
    rain = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(rain)
    for _ in range(260):
        x0, y0 = rng.uniform(-100, W), rng.uniform(-50, H)
        n = rng.uniform(18, 60)
        d.line([(x0, y0), (x0 + n * 0.25, y0 + n)], fill=int(rng.uniform(40, 120)), width=1)
    return Image.composite(Image.new("RGB", (W, H), (220, 235, 255)), img, rain)


def film_strip():
    img, d, f = ss_canvas((18, 16, 15))
    tones = ["#c8553d", "#f2a65a", "#588b8b", "#f4e3c1", "#6b4e71", "#93b5c6", "#e9c46a"]
    hole_w, hole_h, gap = 26, 18, 22
    band = 56
    for row_y in (band // 2 - hole_h // 2, H - band // 2 - hole_h // 2):
        for x in range(8, W, hole_w + gap):
            d.rounded_rectangle([x * f, row_y * f, (x + hole_w) * f, (row_y + hole_h) * f], radius=5 * f, fill=(236, 230, 218))
    frame_w, frame_gap = 300, 26
    x = -120
    i = 0
    while x < W:
        c = tuple(int(v) for v in rgb(tones[i % len(tones)]))
        d.rounded_rectangle([x * f, (band + 14) * f, (x + frame_w) * f, (H - band - 14) * f], radius=10 * f, fill=c)
        x += frame_w + frame_gap
        i += 1
    img = img.resize((W, H), Image.LANCZOS)
    a = np.asarray(img, np.float32)
    # A warm light leak down the left.
    a = a * (1 - blob(0.0, 0.5, 0.3) * 0.5) + rgb("#ff8a3d") * blob(0.0, 0.5, 0.3) * 0.5
    return to_image(grain(a, 11))


def marquee():
    base = np.zeros((H, W, 3), np.float32) + rgb("#5a0f1a")
    base = base * (0.75 + 0.25 * (1 - np.abs(grid()[1] - 0.5)[..., None] * 2))
    glow = Image.new("L", (W, H), 0)
    bulbs = Image.new("L", (W * 2, H * 2), 0)
    gd, bd = ImageDraw.Draw(glow), ImageDraw.Draw(bulbs)
    step = 62
    for j, cy in enumerate(range(40, H, step)):
        off = step // 2 if j % 2 else 0
        for cx in range(20 + off, W, step):
            r = 9
            gd.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill=150)
            bd.ellipse([(cx - r) * 2, (cy - r) * 2, (cx + r) * 2, (cy + r) * 2], fill=255)
    glow = np.asarray(glow.filter(ImageFilter.GaussianBlur(14)), np.float32)[..., None] / 255
    bulbs = np.asarray(bulbs.resize((W, H), Image.LANCZOS), np.float32)[..., None] / 255
    a = base + rgb("#ffb347") * glow * 0.8
    a = a * (1 - bulbs) + rgb("#fff4d6") * bulbs
    return to_image(grain(a, 6))


def velvet():
    x, y = grid()
    folds = (
        np.sin(x * 2 * math.pi * 9 + np.sin(x * 7) * 1.5) * 0.55
        + np.sin(x * 2 * math.pi * 23 + 1.3) * 0.2
        + np.sin(x * 2 * math.pi * 4.3) * 0.25
    )
    shade = 0.55 + 0.35 * folds - 0.25 * (1 - y) ** 3
    a = rgb("#8e0e1c") * shade[..., None]
    a += rgb("#ff6b6b") * (np.clip(folds, 0.6, 1) - 0.6)[..., None] * 0.6
    # The valance: a darker swag along the top.
    swag = 60 + 22 * np.abs(np.sin(x * math.pi * 6))
    a = np.where((y * H < swag)[..., None], a * 0.55, a)
    a += rgb("#d4a24c") * ((np.abs(y * H - swag) < 3)[..., None]) * 0.7
    return to_image(grain(a, 8))


def synthwave():
    x, y = grid()
    horizon = 0.62
    sky = rgb("#1a0b3d") * (1 - y[..., None] / horizon) + rgb("#ff4f8b") * (y[..., None] / horizon)
    a = np.where((y < horizon)[..., None], sky, rgb("#12062b"))
    # The sun, cut by stripes that widen toward the horizon.
    sx, sy, sr = 0.5, 0.48, 0.3
    d = np.sqrt(((x - sx) * 3) ** 2 + (y - sy) ** 2)
    sun = (d < sr) & (y < horizon)
    t = np.clip((y - 0.3) / (horizon - 0.3), 0, 1)
    cut = (np.sin(y * H / 5.5) > 1 - t * 1.6) & (y > 0.38)
    sun_col = rgb("#ffd166") * (1 - ((y - 0.18) / 0.45)[..., None]) + rgb("#ff6f61") * ((y - 0.18) / 0.45)[..., None]
    a = np.where((sun & ~cut)[..., None], sun_col, a)
    a += rgb("#ff4f8b") * blob(0.5, horizon, 0.12, 3) * 0.5
    # Perspective grid below the horizon.
    g = y > horizon
    depth = (y - horizon) / (1 - horizon) + 1e-3
    hz = np.abs(np.sin(1.0 / depth * 3.2)) < 0.06 + depth * 0.04
    vx = np.abs(((x - 0.5) / depth * 9) % 1 - 0.5) < 0.04 + depth * 0.02
    lines = g & (hz | vx)
    a = np.where(lines[..., None], rgb("#ff5ec4") * (0.5 + 0.5 * depth[..., None]), a)
    return to_image(grain(a, 6))


def nebula():
    n1, n2, n3 = noise(160, 1), noise(70, 2), noise(250, 3)
    soft = lambda n: np.asarray(Image.fromarray((n * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18)), np.float32) / 255
    n1, n2, n3 = soft(n1), soft(n2), soft(n3)
    band = np.exp(-((grid()[1] - 0.5 - 0.15 * np.sin(grid()[0] * 5)) ** 2) / 0.06)
    cloud = np.clip((n1 * 0.65 + n2 * 0.35 - 0.3) * 2.0 * band, 0, 1) ** 1.3
    a = np.zeros((H, W, 3), np.float32) + rgb("#060818")
    a += rgb("#9b4dff") * (cloud * n3)[..., None] * 1.6
    a += rgb("#00d4b8") * (cloud * (1 - n3))[..., None] * 1.3
    a += rgb("#ff7eb6") * blob(0.62, 0.45, 0.16) * cloud[..., None] * 1.4
    img = to_image(grain(a, 5))
    d = ImageDraw.Draw(img)
    for _ in range(900):
        sx, sy = rng.uniform(0, W), rng.uniform(0, H)
        r = rng.choice([0.6, 0.8, 1.2, 1.8], p=[0.55, 0.3, 0.12, 0.03])
        v = int(rng.uniform(150, 255))
        d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(v, v, min(255, v + 20)))
    return img


def halftone():
    img, d, f = ss_canvas((255, 209, 102))
    step = 22
    for j, cy in enumerate(range(0, H + step, step)):
        off = step / 2 if j % 2 else 0
        for cx in np.arange(off, W + step, step):
            t = cx / W
            wave = 0.5 + 0.5 * math.sin(cy / H * math.pi * 1.2 + t * 4)
            r = step * 0.62 * (t * 0.85 + 0.1) * (0.55 + 0.45 * wave)
            if r > 0.6:
                d.ellipse([(cx - r) * f, (cy - r) * f, (cx + r) * f, (cy + r) * f], fill=(239, 71, 111))
    img = img.resize((W, H), Image.LANCZOS)
    return to_image(grain(np.asarray(img, np.float32), 5))


def riso_waves():
    paper = rgb("#f3ead8")
    layers = []
    for color, phase, dx in (("#2f5dff", 0.0, 0), ("#ff5f8f", 1.7, 7)):
        img, d, f = ss_canvas((0, 0, 0))
        for k in range(-2, 30):
            base = k * 20
            pts = []
            for px in range(0, W + 10, 6):
                yy = base + 30 * math.sin(px / 160 + k * 0.35 + phase) + 14 * math.sin(px / 61 + phase * 2)
                pts.append(((px + dx) * f, yy * f))
            d.line(pts, fill=(255, 255, 255), width=5 * f)
        layers.append((rgb(color), np.asarray(img.resize((W, H), Image.LANCZOS), np.float32)[..., :1] / 255))
    a = np.zeros((H, W, 3), np.float32) + paper
    for color, mask in layers:
        # Multiply, like ink on paper.
        a = a * (1 - mask) + a * (color / 255) * mask
    return to_image(grain(a, 12))


def aurora():
    x, y = grid()
    a = rgb("#04121a") * (1 - y[..., None]) + rgb("#0a2a33") * y[..., None]
    for color, k, amp, w in (("#2cf6b3", 0.0, 0.12, 0.05), ("#8a5cff", 2.1, 0.1, 0.045), ("#4fd1ff", 4.0, 0.08, 0.03)):
        centre = 0.45 + amp * np.sin(x * 6 + k) + 0.05 * np.sin(x * 17 + k * 2)
        band = np.exp(-((y - centre) ** 2) / (2 * w * w))
        streaks = 0.55 + 0.45 * xnoise(12, int(k * 10) + 5)
        curtain = np.clip(band + np.exp(-np.clip(y - centre, 0, None) / 0.002) * 0, 0, 1)
        # Rays fall from the band toward the top.
        rays = np.exp(-np.clip(centre - y, 0, None) / 0.22) * (y < centre) * 0.9 * xnoise(5, int(k * 10) + 9) ** 2
        a += rgb(color) * ((curtain + rays) * streaks)[..., None] * 0.55
    # A dark ridge along the bottom.
    ridge = 0.86 - 0.08 * np.abs(np.sin(x * 3.1 + 0.4)) - 0.04 * np.sin(x * 11) - 0.015 * np.sin(x * 37)
    a = np.where((y > ridge)[..., None], rgb("#02090d"), a)
    img = to_image(grain(a, 6))
    d = ImageDraw.Draw(img)
    for _ in range(220):
        sx, sy = rng.uniform(0, W), rng.uniform(0, H * 0.6)
        r = rng.choice([0.5, 0.9, 1.3], p=[0.6, 0.3, 0.1])
        d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(230, 245, 255))
    return img


def groovy():
    x, y = grid()
    px, py = (x - 0.5) * 3, y - 0.5
    r = np.sqrt(px**2 + py**2)
    ang = np.arctan2(py, px) + r * 2.6
    rings = np.sin(r * 26 - ang * 2)
    colors = [rgb("#f25c05"), rgb("#f2a007"), rgb("#f2e8cf"), rgb("#7c3a2d")]
    idx = ((rings + 1) / 2 * 3.999).astype(int)
    a = np.stack(colors)[idx]
    img = to_image(a).filter(ImageFilter.GaussianBlur(0.8))
    return to_image(grain(np.asarray(img, np.float32), 8))


def terrazzo():
    img, d, f = ss_canvas((246, 239, 228))
    palette = ["#e76f51", "#2a9d8f", "#264653", "#e9c46a", "#f4a261", "#8ab17d", "#d62828"]
    for _ in range(170):
        cx, cy = rng.uniform(-20, W + 20), rng.uniform(-20, H + 20)
        size = rng.choice([6, 10, 16, 26, 40], p=[0.35, 0.3, 0.2, 0.1, 0.05])
        n = int(rng.integers(3, 7))
        rot = rng.uniform(0, 2 * math.pi)
        pts = []
        for k in range(n):
            ang = rot + k * 2 * math.pi / n + rng.uniform(-0.4, 0.4)
            rr = size * rng.uniform(0.6, 1.1)
            pts.append(((cx + rr * math.cos(ang)) * f, (cy + rr * math.sin(ang)) * f))
        c = palette[int(rng.integers(0, len(palette)))]
        d.polygon(pts, fill=tuple(int(v) for v in rgb(c)))
    img = img.resize((W, H), Image.LANCZOS)
    return to_image(grain(np.asarray(img, np.float32), 6))


DESIGNS = {
    "golden-hour": golden_hour,
    "neon-noir": neon_noir,
    "film-strip": film_strip,
    "marquee": marquee,
    "velvet": velvet,
    "synthwave": synthwave,
    "nebula": nebula,
    "halftone": halftone,
    "riso-waves": riso_waves,
    "aurora": aurora,
    "groovy": groovy,
    "terrazzo": terrazzo,
}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, draw in DESIGNS.items():
        img = draw()
        img.save(os.path.join(OUT, f"{name}.jpg"), "JPEG", quality=86, optimize=True, progressive=True)
        img.resize((480, 160), Image.LANCZOS).save(os.path.join(OUT, f"{name}-preview.jpg"), "JPEG", quality=82, optimize=True)
        print(name)
