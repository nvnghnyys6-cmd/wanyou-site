from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import math


ROOT = Path(__file__).resolve().parent
SCALE = 3

BLACK = (5, 5, 5, 255)
INK = (17, 19, 21, 255)
PAPER = (246, 245, 241, 255)
WHITE = (246, 245, 241, 255)
BLUE = (127, 183, 216, 255)
BLUE_DARK = (77, 145, 184, 255)
SILVER = (215, 220, 225, 255)


def rgba(color, alpha):
    return color[:3] + (int(255 * alpha),)


def bezier(p0, p1, p2, p3, steps=90):
    points = []
    for i in range(steps + 1):
        t = i / steps
        x = (
            (1 - t) ** 3 * p0[0]
            + 3 * (1 - t) ** 2 * t * p1[0]
            + 3 * (1 - t) * t**2 * p2[0]
            + t**3 * p3[0]
        )
        y = (
            (1 - t) ** 3 * p0[1]
            + 3 * (1 - t) ** 2 * t * p1[1]
            + 3 * (1 - t) * t**2 * p2[1]
            + t**3 * p3[1]
        )
        points.append((x, y))
    return points


def scale_points(points, size, base=1024):
    factor = size / base
    return [(x * factor, y * factor) for x, y in points]


def draw_polyline(draw, points, fill, width):
    draw.line(points, fill=fill, width=width, joint="curve")


def draw_radial_aura(image, center, radius, color, max_alpha=0.22):
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    rings = 48
    for index in range(rings, 0, -1):
        pct = index / rings
        r = radius * pct
        alpha = max_alpha * (1 - pct) ** 1.9
        bbox = [center[0] - r, center[1] - r, center[0] + r, center[1] + r]
        draw.ellipse(bbox, fill=rgba(color, alpha))
    image.alpha_composite(overlay)


def draw_mark(size=1024, dark=True):
    canvas = Image.new("RGBA", (size * SCALE, size * SCALE), BLACK if dark else PAPER)
    canvas = canvas.resize((size * SCALE, size * SCALE))
    draw = ImageDraw.Draw(canvas)

    if dark:
        for y in range(size * SCALE):
            shade = int(5 + 16 * abs((y / (size * SCALE)) - 0.5))
            draw.line([(0, y), (size * SCALE, y)], fill=(shade, shade + 2, shade + 3, 255))
    else:
        draw.rectangle([0, 0, size * SCALE, size * SCALE], fill=PAPER)

    draw_radial_aura(canvas, (size * SCALE / 2, size * SCALE * 0.47), size * SCALE * 0.58, BLUE, 0.22)
    draw = ImageDraw.Draw(canvas)

    f = size * SCALE / 1024
    center = (512 * f, 512 * f)

    line_color = WHITE if dark else INK
    blue = BLUE if dark else BLUE_DARK
    bg = BLACK if dark else PAPER

    for radius in (358, 244):
        r = radius * f
        draw.ellipse(
            [center[0] - r, center[1] - r, center[0] + r, center[1] + r],
            outline=rgba(line_color, 0.08),
            width=max(1, int(1.5 * f)),
        )

    orbit_1 = bezier((247, 512), (326, 309), (674, 309), (753, 512))
    orbit_1 += bezier((753, 512), (674, 715), (326, 715), (247, 512))
    orbit_2 = bezier((512, 247), (715, 326), (715, 674), (512, 753))
    orbit_2 += bezier((512, 753), (309, 674), (309, 326), (512, 247))

    draw_polyline(draw, scale_points(orbit_1, size * SCALE), rgba(line_color, 0.88), int(30 * f))
    draw_polyline(draw, scale_points(orbit_2, size * SCALE), rgba(blue, 0.74), int(18 * f))

    r_outer = 80 * f
    draw.ellipse(
        [center[0] - r_outer, center[1] - r_outer, center[0] + r_outer, center[1] + r_outer],
        fill=bg,
        outline=rgba(line_color, 0.9),
        width=int(22 * f),
    )

    glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for point in [(512, 512), (247, 512), (512, 247), (753, 512), (512, 753)]:
        px, py = point[0] * f, point[1] * f
        radius = 44 * f if point == (512, 512) else 36 * f
        gd.ellipse([px - radius, py - radius, px + radius, py + radius], fill=rgba(blue, 0.24))
    glow = glow.filter(ImageFilter.GaussianBlur(int(14 * f)))
    canvas.alpha_composite(glow)
    draw = ImageDraw.Draw(canvas)

    draw.ellipse(
        [center[0] - 26 * f, center[1] - 26 * f, center[0] + 26 * f, center[1] + 26 * f],
        fill=rgba(blue, 0.9),
    )
    for point in [(247, 512), (512, 247), (753, 512), (512, 753)]:
        px, py = point[0] * f, point[1] * f
        draw.ellipse([px - 22 * f, py - 22 * f, px + 22 * f, py + 22 * f], fill=line_color)

    cross = [(356, 356), (644, 644), (644, 356), (356, 644)]
    draw.line(scale_points(cross[:2], size * SCALE), fill=rgba(SILVER if dark else INK, 0.14), width=max(1, int(2 * f)))
    draw.line(scale_points(cross[2:], size * SCALE), fill=rgba(SILVER if dark else INK, 0.14), width=max(1, int(2 * f)))

    return canvas.resize((size, size), Image.Resampling.LANCZOS)


def font(path, size):
    return ImageFont.truetype(path, size)


def draw_lockup():
    width, height = 1600, 560
    image = Image.new("RGBA", (width * SCALE, height * SCALE), PAPER)
    mark = draw_mark(440, dark=True).resize((440 * SCALE, 440 * SCALE), Image.Resampling.LANCZOS)
    image.alpha_composite(mark, (80 * SCALE, 60 * SCALE))

    draw = ImageDraw.Draw(image)
    cjk = "/System/Library/Fonts/STHeiti Medium.ttc"
    latin = "/System/Library/Fonts/Avenir Next.ttc"
    fallback = "/System/Library/Fonts/Helvetica.ttc"

    try:
        cjk_font = font(cjk, 124 * SCALE)
        tag_font = font(cjk, 30 * SCALE)
    except OSError:
        cjk_font = font(fallback, 124 * SCALE)
        tag_font = font(fallback, 30 * SCALE)

    try:
        latin_font = font(latin, 34 * SCALE)
    except OSError:
        latin_font = font(fallback, 34 * SCALE)

    x = 620 * SCALE
    y = 132 * SCALE
    draw.text((x, y), "万有", fill=INK, font=cjk_font)
    draw.text((x + 4 * SCALE, y + 132 * SCALE), "WANYOU", fill=rgba(INK, 0.58), font=latin_font)
    draw.line([(x + 4 * SCALE, y + 222 * SCALE), (x + 560 * SCALE, y + 222 * SCALE)], fill=rgba(INK, 0.14), width=SCALE)
    draw.text((x + 4 * SCALE, y + 246 * SCALE), "AI 时代独立主理人的共创场域", fill=rgba(INK, 0.7), font=tag_font)

    return image.resize((width, height), Image.Resampling.LANCZOS)


def main():
    draw_mark(1024, dark=True).save(ROOT / "wanyou-logo-mark.png")
    draw_mark(1024, dark=False).save(ROOT / "wanyou-logo-mark-light.png")
    draw_lockup().save(ROOT / "wanyou-logo-lockup.png")


if __name__ == "__main__":
    main()
