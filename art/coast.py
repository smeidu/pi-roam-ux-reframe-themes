"""Sunset Save Point — original pixel art for Pineapple.

Run with Python 3.9+ and Pillow 11.3.0 to redraw the four local wallpapers.
Each composition uses its own pixel grid, with a deeper sky for tall panes.
The seeded brush scatters highlights and foliage without a runtime renderer.
"""

from math import cos, hypot, pi, sin, sqrt
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw


def rgb(code):
    return tuple(bytes.fromhex(code))


def colors(codes):
    return [rgb(code) for code in codes.split()]


def mix(a, b, t):
    return tuple(round(x + (y - x) * max(0, min(1, t))) for x, y in zip(a, b))


def lerp(points, x):
    for (a, y), (b, z) in zip(points, points[1:]):
        if x <= b:
            return y + (z - y) * (x - a) / (b - a)
    return points[-1][-1]


def scene(w, h, phone=False):
    rng = Random(128)
    r = rng.randint
    pick = rng.choice
    im = Image.new("RGB", (w, h))
    g = ImageDraw.Draw(im)

    def dot(x, y, c):
        g.point((round(x), round(y)), c)

    def line(x, y, x2, y2, c, n=1):
        g.line((round(x), round(y), round(x2), round(y2)), c, n)

    def bar(x, y, length, c):
        line(x, y, x + length - 1, y, c)

    def oval(x, y, a, b, c):
        g.ellipse((round(x - a), round(y - b), round(x + a), round(y + b)), c)

    def poly(pts, c):
        g.polygon([(round(x), round(y)) for x, y in pts], c)

    def sparkle(x, y, c, s=2):
        line(x, y - s, x, y + s, c)
        bar(x - s + 1, y, s * 2 - 1, c)

    # Sunset sky, limited bands with a little ordered dithering at the edges.
    sea = round(h * (0.627 if phone else 0.53))
    sx = round(w * (0.62 if phone else 0.656))
    rad = round(min(w * 0.092, h * 0.095))
    sy = sea - rad - 7
    sky = colors("282456 43458b 7253a7 b364a5 e77997 ff927b ffb378 ffda89")
    cream, lemon, orange, pink = colors("fff4c0 ffe093 ffad64 ff8973")
    for y in range(sea):
        pos = y / sea * (len(sky) - 1)
        n = int(pos)
        for x in range(w):
            k = round((pos - n) * 4 + 0.18 * ((x + y) % 2 - 0.5)) / 4
            col = mix(sky[n], sky[n + 1], k)
            dist = hypot(x - sx, y - sy)
            if dist < rad * 2.7:
                glow = max(0, round((1 - dist / (rad * 2.7)) * 6) / 6)
                col = mix(col, lemon, glow * 0.75)
            dot(x, y, col)
    for _ in range(w // 3):
        x, y = r(0, w), r(0, sea // 2)
        dot(x, y, mix(im.getpixel((x % w, y)), cream, r(2, 7) * 0.1))
    for x, y in [(0.22, 0.15), (0.55, 0.085), (0.72, 0.22), (0.435, 0.24), (0.89, 0.11)]:
        sparkle(w * x, sea * y, cream)
    oval(sx, sy, rad, rad, cream)
    for j in [3, 8, 13, 16, 19, 21, 23, 25]:
        if j < rad:
            a = int(sqrt(rad**2 - j * j))
            bar(sx - a, sy + j, 2 * a + 1, mix(cream, orange, 0.15 + 0.7 * j / rad))

    # Stepped anvil and trade-wind clouds, lit from below.
    def cloud(x, y, size, shade):
        rim, mid, under = shade
        lobes = [(x, y, size, 2)]
        for _ in range(10):
            dx = r(-size + 4, size - 4)
            a = r(3, max(4, size // 3))
            b = max(2, round(a * (1 - abs(dx) / size)))
            lobes.append((x + dx, y - 1, a, b))
        for off, col in [(2, rim), (0, mid), (-3, under)]:
            for cx, cy, a, b in lobes:
                if b + off < 2:
                    continue
                g.pieslice((cx - a, cy - b - off, cx + a, cy + b + off), 180, 360, col)
        for j in range(8):
            bar(x + r(-size, size), y + r(-2, 3), r(4, size // 2), pick([mid, rim, mid]))
        bar(x - size - 3, y + 3, size * 2 + 10, rim)

    for x, y, size in [
        (0.12, 0.21, 35),
        (0.78, 0.32, 35),
        (0.95, 0.23, 56),
        (0.43, 0.39, 23),
        (0.22, 0.45, 51),
    ]:
        cloud(int(x * w), int(y * sea), size, colors("ffac85 d779a1 94579a"))
    for x, y, size in [(0.48, 0.69, 27), (0.84, 0.72, 37), (0.95, 0.59, 47), (0.16, 0.71, 29)]:
        cloud(int(x * w), int(y * sea), size, colors("ffcf85 ff9c71 f68780"))
    for _ in range(w // 8):
        x, y = r(0, w), r(round(sea * 0.69), sea - 2)
        if abs(x - sx) > rad + 4:
            bar(x, y, r(3, 28), pick([lemon, orange, pink]))
    for j in [4, 10, 16]:
        bar(sx - rad - r(1, 10), sy + j, r(8, rad + 5), lemon)
    # Sea and shimmering path of light.
    water = colors("494889 286092 117da2 09969f 15b1ac 2fc5b2 66d9b6 a3edd1")
    surf, foam, shadow = colors("fff4cd b4f3d9 399fa4")
    bottom = round(h * 0.87)
    for y in range(sea, h):
        t = min(1, (y - sea) / (bottom - sea))
        base = round(7 * (t**0.63))
        bar(0, y, w, water[base])
        for j in range(w // 7):
            x = r(0, w)
            a = r(1, 5 + int(t * 9))
            k = min(7, max(0, base + r(-1, 1)))
            bar(x, y, a, water[k])
        for j in range(9):
            x = round(rng.gauss(sx, rad * (0.45 + t)))
            if rng.random() > 0.8 * t:
                bar(
                    x,
                    y,
                    r(1, 8),
                    pick([pink, orange, lemon, cream]) if t < 0.24 else pick([surf, foam, lemon, water[5]]),
                )
    for _ in range(w // 2):
        x = r(0, w)
        y = r(sea + 1, bottom)
        bar(x, y, r(1, 6), pick([surf, foam, water[3]]))
    for x, y in [(0.56, 0.08), (0.81, 0.17), (0.67, 0.22), (0.73, 0.09), (0.5, 0.2), (0.89, 0.245)]:
        sparkle(x * w, sea + (h - sea) * y, surf, 2)

    # Distant islands in layers of violet haze.
    def far(pts, base, c1, c2):
        for x in range(w):
            ht = int(lerp(pts, x / w) * h)
            if ht < 1:
                continue
            ht += r(-1, 1)
            line(x, base - ht, x, base, c1)
            line(x, base - ht, x, base - ht + min(ht, int(0.17 * ht) + r(0, 2)), c2)
            if r(0, 4) == 1:
                bar(x, base, r(1, 5), c2)

    far(
        [
            (0, 0.17),
            (0.23, 0.18),
            (0.39, 0.075),
            (0.46, 0.13),
            (0.51, 0.058),
            (0.56, 0.045),
            (0.608, 0),
            (0.71, 0),
            (0.77, 0.028),
            (0.81, 0.073),
            (0.84, 0.04),
            (0.91, 0.093),
            (1, 0.11),
        ],
        sea,
        rgb("8a5692"),
        rgb("c66493"),
    )
    far(
        [
            (0, 0.17),
            (0.39, 0.10),
            (0.455, 0.066),
            (0.485, 0.083),
            (0.56, 0),
            (0.78, 0),
            (0.82, 0.024),
            (0.87, 0.03),
            (0.93, 0.086),
            (1, 0.102),
        ],
        sea + 1,
        rgb("514b81"),
        rgb("74518a"),
    )
    # Fluted lava cliffs. Each face has a shadow, a sunward facet and a broken moss lip.
    rock = colors("172d50 204062 275975 348375 47a673 89c85f c8d469")

    def ridge(pts, base, pal):
        top = []
        for x in range(int(w * pts[-1][0])):
            depth = int(h * lerp(pts, x / w))
            top.append(base - depth + r(-1, 1) + int(sin(x * 0.77) + 1.2 * sin(x * 0.31)))
        for x, y in enumerate(top):
            if y >= base:
                continue
            line(x, y, x, base, pal[0])
            for j in range(y, base):
                k = x - (base - j) * 0.23
                v = (
                    sin(k * 0.29)
                    + 0.5 * sin(k * 0.65)
                    + 0.35 * sin(0.095 * x + j * 0.085)
                    + 0.15 * sin(j * 0.64)
                )
                level = 0 if v < -0.55 else 1 if v < 0.4 else 2 if v < 0.95 else 3
                if j - y < (base - y) * (0.11 + 0.12 * sin(x * 0.38)) + r(0, 4):
                    level += 2
                elif r(0, 20) == 0:
                    level += 1
                dot(x, j, pal[min(level, len(pal) - 1)])
            if x + 1 < len(top) and top[x + 1] > y:
                line(x, y, x, y + r(0, 3), pick(pal[-3:]))

    ridge(
        [
            (0, 0.14),
            (0.21, 0.21),
            (0.28, 0.155),
            (0.35, 0.25),
            (0.38, 0.23),
            (0.405, 0.15),
            (0.455, 0.11),
            (0.475, 0.058),
            (0.52, 0.04),
            (0.56, 0),
        ],
        sea + 3,
        colors("313a6b 434c78 4e6981 568889 5ea290 a1bc7e"),
    )
    ridge(
        [
            (0, 0.19),
            (0.072, 0.268),
            (0.125, 0.24),
            (0.21, 0.38),
            (0.24, 0.375),
            (0.27, 0.29),
            (0.299, 0.26),
            (0.332, 0.17),
            (0.346, 0.21),
            (0.38, 0.19),
            (0.403, 0.1),
            (0.438, 0.05),
            (0.48, 0),
        ],
        sea + 9,
        rock,
    )
    # Falls against the shaded side of the main ridge.
    fx = int(0.276 * w)
    fy = sea - int(h * 0.21)
    for i in [0, 1, 2, 4]:
        x = fx + i
        for y in range(fy + r(-1, 2), sea):
            if y == fy + 19:
                x += 2
            if y == fy + 20:
                x += 1
            dot(x, y, pick(colors("63cdd2 8ce2d2 fef4c9")) if i == 1 else rgb("54aec4"))
    for _ in range(22):
        oval(fx + r(-4, 12), sea - r(1, 6), r(2, 6), r(2, 5), pick(colors("46afb4 61cdba 8ce2d2")))
    # Clusters of canopy pixels, with lit, irregular upper edges.
    jungle = colors("102b42 0b4247 096053 148461 40a960 86c75d d5df72")

    def tree(x, y, a, pal=jungle):
        oval(x, y, a, a * 0.77, pal[0])
        for k in range(12):
            cx = x + r(-a, a)
            cy = y + r(-a, a // 3)
            b = r(max(1, a // 4), max(2, a // 2))
            n = min(len(pal) - 3, max(1, int((y - cy) / a * 2.5 + 1)))
            oval(cx, cy, b, b * 0.75, pal[n])
            bar(cx - b // 2, cy - b // 2, b + 1, pal[n + 1])
            bar(cx, cy - b // 2 - 1, max(1, b // 2), pal[n + 2])

    for i in range(3):
        for x in range(0, int(w * (0.5 - 0.04 * i)), 3):
            y = sea + 5 + i * 5 - round((0.5 - x / w) * 32 + 3 * sin(0.11 * x))
            tree(x, y, r(3, 7), jungle if i > 0 else rock)
    for x in range(int(w * 0.88), w, 3):
        tree(x, sea + 4 - int(80 * (x / w - 0.88)), r(3, 6))
    for x in range(int(w * 0.86), w, 5):
        y = sea + 6 + r(0, 3)
        oval(x, y, r(2, 6), r(2, 4), rock[0])
        bar(x, y + 3, r(3, 9), foam)
    # Sandy cove and foam ribbons. The beach curves away into a small spit.
    sand = colors("a95467 d66e66 f39161 ffb068 ffca7a ffdc91 fff0b2")

    def beach(x):
        t = x / w
        return int(sea + (h - sea) * lerp([(0, 0.12), (0.25, 0.125), (0.36, 0.127), (0.43, 0.145)], t))

    def edge(x):
        t = x / w
        return int(sea + (h - sea) * (0.21 + 0.65 * t**2.25) + sin(0.09 * x) * 1.25 + sin(x * 0.29) * 0.65)

    for x in range(w):
        y = edge(x)
        gap = r(-1, 1)
        line(x, y, x, h, sand[4])
        line(x, y, x, y + 4 + gap, sand[2])
        line(x, y, x, y + 2, sand[3])
        line(x, y - 3 - gap, x, y, foam)
        line(x, y - 1 + gap, x, y + 1 + gap, surf)
        for d in [9, 20]:
            yy = y - d - 3 * sin(0.048 * x + d) - 1.4 * sin(0.21 * x)
            if yy > sea + 6 and sin(0.05 * x + d) > -0.6:
                line(x, yy - 2, x, yy, water[4])
                dot(x, yy, foam)
                if r(0, 2):
                    dot(x, yy + 1, surf)
        if x < w * 0.43:
            y0 = beach(x)
            y1 = int(y0 + 4 + (1 - x / (w * 0.43)) * 11)
            if x < w * 0.3:
                line(x, sea + 11, x, y0, sand[1])
            line(x, y0, x, y1, sand[4])
            bar(x, y1, 2, surf)
    for i in range(w * 2):
        x = r(0, w)
        y = r(edge(x) + 3, h)
        bar(x, y, r(1, 5), pick(sand[2:6]))
    for x in range(0, int(w * 0.31), 2):
        y = round(sea + (h - sea) * (0.19 - 0.22 * (x / w))) + r(-1, 1)
        g.rectangle((x, y - 18, x + 1, y + 1), jungle[0])
        tree(x, y - 5, r(3, 7))
        bar(x, y + 3, r(1, 9), sand[1])
        bar(x, y + 1, 3, sand[0])
    # A tiny outrigger under a cream and hibiscus sail.
    bx = round(w * 0.742)
    by = sea + int((h - sea) * 0.163)
    dark = rgb("25274c")
    bar(bx - 8, by + 2, 18, shadow)
    bar(bx - 5, by + 3, 11, foam)
    line(bx, by - 17, bx, by, dark)
    poly([(bx - 9, by - 1), (bx + 9, by - 1), (bx + 6, by + 1), (bx - 6, by + 1)], dark)
    poly([(bx - 1, by - 17), (bx - 8, by - 3), (bx - 1, by - 3)], cream)
    poly([(bx + 1, by - 14), (bx + 7, by - 3), (bx + 1, by - 3)], rgb("fb5d56"))
    bar(bx - 5, by - 7, 5, orange)
    bar(bx + 1, by - 5, 5, lemon)
    for x, y, k in [(0.56, 0.63, 2), (0.65, 0.53, 3), (0.72, 0.61, 2), (0.505, 0.59, 2)]:
        x = int(x * w)
        y = int(y * sea)
        for d in [-1, 1]:
            line(x, y, x + d * k, y - k + 1, dark)
            dot(x + d * (k + 1), y - k + 1, dark)

    # Leaning palms. Draw the leaflets individually along the arched ribs.
    def palm(x, y, dx, height, span, near=False):
        px = x + dx
        py = y - height
        bark = (
            colors("14203b 342844 66384c b45a50 ee9860")
            if near
            else colors("19324a 23354a 52314a 8f4a51 c37952")
        )
        for j in range(height + 1):
            t = j / height
            cx = x + dx * (0.34 * t + 0.66 * t * t)
            a = max(1, round(height * (0.043 - 0.024 * t)))
            bar(cx - a, y - j, a * 2 + 1, bark[0])
            bar(cx - a + 1, y - j, a, bark[1])
            if j % max(3, height // 14) > 1:
                bar(cx - a + 1, y - j, max(1, a // 2), bark[2])
                dot(cx - a + 1, y - j, bark[3])
            if j % max(3, height // 14) == 1:
                line(cx - a, y - j, cx + a, y - j + 2, bark[0])
        pal = colors("091f36 0b3741 0b504c 117859 3ca657 87c95b") if near else jungle
        for idx, (u, v, bend) in enumerate(
            [
                (-0.74, -0.49, 0.18),
                (0.54, -0.54, 0.09),
                (-0.32, -0.58, 0.11),
                (0.97, -0.21, 0.19),
                (-1, 0.03, 0.28),
                (0.83, 0.23, 0.26),
                (-0.72, 0.29, 0.31),
                (0.37, 0.6, 0.25),
                (-0.29, 0.61, 0.18),
            ]
        ):

            def pt(t, u=u, v=v, bend=bend):
                return px + u * span * t, py + span * (v * t - 4 * bend * t * (1 - t))

            last = pt(0)
            count = max(6, int(span * 0.48))
            c = idx % 3
            for j in range(1, count + 1):
                t = j / count
                ax, ay = pt(t)
                length = span * (0.21 - 0.11 * t) * rng.uniform(0.68, 1.3)
                if j % 7 == 0:
                    length *= 0.52
                end = (ax + span * u * 0.12, ay + length)
                poly(
                    [last, (ax, ay), end, (end[0] - (ax - last[0]) * 0.65, end[1] - length * 0.42)], pal[c]
                )
                line(*last, ax, ay, pal[c + 1], 2)
                if j % 3 != 0:
                    line(ax, ay, end[0], end[1] - 1, pal[c + 1])
                if j % 4:
                    line(*last, ax, ay - 1, pal[c + 2])
                last = ax, ay
        for i in range(3):
            oval(px + r(-2, 2), py + i, r(1, 2), 2, bark[1])

    for x, dx, ht, s in [
        (0.09, 10, 43, 23),
        (0.16, 12, 35, 18),
        (0.24, 6, 24, 13),
        (0.28, 6, 18, 10),
        (0.04, 1, 26, 13),
        (0.93, -5, 19, 11),
        (0.98, -8, 26, 14),
    ]:
        palm(int(x * w), sea + int((h - sea) * (0.144 if x < 0.5 else 0.036)), dx, ht, s)
    palm(w + 3, int(h * 0.84), -int(w * 0.15), int(h * 0.61), int(min(0.34 * w, 0.32 * h)), True)
    palm(-9, int(h * 0.78), int(w * 0.096), int(h * 0.694), int(min(0.33 * w, 0.28 * h)), True)
    # Foreground.
    foreground(w, h, phone, im, g, rng)
    return im


def foreground(w, h, phone, im, g, rng):
    r = rng.randint
    greens = colors("0a1830 102e3e 07504e 0b805c 59be55 b4de5c")
    ink = greens[0]

    def poly(pts, c):
        g.polygon([(round(x), round(y)) for x, y in pts], c)

    def leaf(x, y, dx, dy, a, c):
        arc = abs(dx) * 0.24
        mid = (x + dx * 0.53, y + dy * 0.57 - arc)
        far = (x + dx, y + dy)
        offx = a * (-dy) / hypot(dx, dy)
        offy = a * dx / hypot(dx, dy)
        for side in (-1, 1):
            b = mid[0] + offx * side, mid[1] + offy * side
            poly([(x, y), b, far, mid], greens[c + (1 if side * dx < 0 else 0)])
        g.line([mid, far], greens[c + 2])

    def bush(x, y, s, c):
        for j in range(11):
            a = j * pi / 11 + 0.13
            d = r(s // 2, s)
            leaf(
                x,
                y,
                round(cos(a) * d),
                -max(1, round(sin(a) * d * 0.82)),
                max(2, d // 7),
                min(3, c + r(0, 1)),
            )

    def bloom(x, y, k):
        petal, hi, mid = colors("b52555 ff5350 ff9270")
        for i in range(5):
            a = i * 1.257
            cx = x + int(k * cos(a))
            cy = y + int(k * sin(a))
            q = max(1, int(k * 0.72))
            g.ellipse((cx - q, cy - q, cx + q, cy + q), petal)
            g.ellipse((cx - q + 1, cy - q, cx + q, cy + q - 1), hi)
            g.point((cx, cy - 1), mid)
        g.line([x, y, x + k - 1, y - k], rgb("ffbc4c"))
        g.point((x + k, y - k), rgb("fff280"))

    def pineapple(x, y, k, shades=False, flip=1):
        # Sprite coordinates: centre of a 27 x 34 diamond-scaled fruit.
        def pt(a, b):
            return round(x + a * k * flip), round(y + b * k)

        def path(points, col):
            poly([pt(a, b) for a, b in points], col)

        def stroke(points, col):
            g.line([pt(a, b) for a, b in points], col, max(1, round(k)))

        for u, v, dx, dy, c in [
            (0, -11, -7, -24, 1),
            (1, -12, 6, -21, 2),
            (0, -8, -2, -23, 3),
            (2, -9, 12, -17, 2),
            (-2, -11, -13, -13, 1),
            (1, -11, 4, -15, 2),
            (3, -10, 12, -9, 2),
            (-3, -9, -11, -10, 2),
            (0, -9, -4, -14, 3),
        ]:
            leaf(*pt(u, v), dx * k * flip, dy * k, 3.8 * k, c)
        outline = [
            (-6, -16),
            (6, -16),
            (11, -12),
            (13, -6),
            (13, 8),
            (10, 14),
            (6, 16),
            (-6, 16),
            (-11, 13),
            (-13, 8),
            (-13, -6),
            (-11, -12),
        ]
        violet, brown, ochre, orange, gold, yellow, cream = colors(
            "381f3e 9d3e2e d96422 f48a1b ffb526 ffdd47 fff699"
        )
        path(outline, violet)
        for i in range(-15, 16):
            width = min(12, round(12 * sqrt(1 - (max(0, abs(i) - 5) / 11.5) ** 2)))
            for j in range(-width, width + 1):
                hue = j / 12 - 0.52 * (abs(i) / 15) ** 2
                a = (j + (i // 4 % 2) * 3) % 6
                b = i % 4
                lattice = abs(a - 3) + abs(b - 2) * 1.5
                if lattice > 3.5:
                    color = brown if hue < -0.2 else ochre
                elif b < 2:
                    color = orange if hue < -0.25 else yellow
                elif b == 2 and 2 <= a <= 3:
                    color = brown if hue < -0.1 else ochre
                else:
                    color = ochre if hue < -0.65 else gold if hue < 0.4 else yellow
                if hue > 0.25 and a == 3 and b == 1:
                    color = cream
                ax, ay = pt(j, i)
                bx, by = pt(j + 1, i + 1)
                g.rectangle((min(ax, bx), ay, max(ax, bx), by), color)
        if shades:
            path(
                [
                    (-13, -6),
                    (12, -6),
                    (12, -3),
                    (10, -3),
                    (9, 1),
                    (7, 3),
                    (3, 3),
                    (1, 1),
                    (0, -3),
                    (-2, -3),
                    (-3, 1),
                    (-5, 3),
                    (-9, 3),
                    (-11, 1),
                    (-12, -3),
                    (-13, -3),
                ],
                ink,
            )
            for a in [-10, 2]:
                stroke([(a, -2), (a + 2, -4)], rgb("a7f6da"))
                stroke([(a + 2, 0), (a + 6, -4)], rgb("a7f6da"))
            stroke([(-3, 6), (-2, 7), (2, 7), (4, 5)], violet)
            stroke([(-1, 6), (2, 6)], cream)

    def floor(x):
        return int(h * (0.932 - 0.17 * (abs(x / w - 0.5) * 2) ** 2) + sin(x * 0.07) * 3)

    for x in range(w):
        g.line([(x, floor(x)), (x, h)], ink)
    for x in range(0, w + 8, 9):
        bush(x, floor(x) + 9, r(18, 36), 1)
    scale = 0.87 if phone else 1.03
    for a, b, k, glasses, f in [
        (0.24, 0.819, 0.72, False, 1),
        (0.836, 0.744, 1.04, False, -1),
        (0.155, 0.742, 1.24, True, 1),
    ]:
        x, y = int(a * w), int(b * h)
        k *= scale
        bush(x, int(y + 24 * k), int(36 * k), 1)
        pineapple(x, y, k, glasses, f)
        for dx in [-1, 1]:
            leaf(x, y + 21 * k, dx * 21 * k, -13 * k, 4 * k, 2)
    for x in range(0, w + 10, 12):
        y = floor(x) + r(24, 36)
        bush(x, y, r(19, 31), 0)
        if r(0, 2) == 1:
            bloom(x + 3, y - 17, r(2, 4))
    for a, b in [(0.064, 0.738), (0.28, 0.858), (0.765, 0.822), (0.938, 0.75)]:
        x, y = int(a * w), int(b * h)
        bloom(x, y, 4)
        bloom(x + 6, y - 8, 2)


if __name__ == "__main__":
    images = Path(__file__).resolve().parents[1] / "images"
    for name, w, h in [
        ("coast", 384, 320),
        ("coast-phone", 216, 380),
        ("coast-wide", 528, 288),
        ("coast-tall", 272, 320),
    ]:
        art = scene(w, h, name in ("coast-phone", "coast-tall"))
        # Expand before encoding to maintain crisp pixels at web sizes without
        # inheriting pixelated image rendering on chat attachments.
        art.resize((w * 5, h * 5), Image.Resampling.NEAREST).save(
            images / (name + ".webp"), lossless=True, method=6
        )
