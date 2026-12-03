"""Create tintable straight-alpha particle masks with Pillow."""

import argparse
import math
from pathlib import Path

from PIL import Image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("shape", choices=("glow", "ring", "streak"))
    parser.add_argument("output", type=Path)
    parser.add_argument("--size", type=int, default=256)
    parser.add_argument("--radius", type=float, default=0.7)
    parser.add_argument("--width", type=float, default=0.09)
    args = parser.parse_args()
    if not 16 <= args.size <= 2048 or not 0 < args.radius < 1 or not 0 < args.width < 1:
        parser.error("size must be 16..2048 and radius and width must lie between 0 and 1")
    if args.shape == "ring" and args.radius + args.width >= 1:
        parser.error("ring radius plus width must be below 1 for transparent padding")
    coords = [2 * i / (args.size - 1) - 1 for i in range(args.size)]
    alpha = bytearray()
    for y in coords:
        for x in coords:
            if args.shape == "ring":
                distance = abs(math.hypot(x, y) - args.radius) / args.width
            elif args.shape == "streak":
                distance = math.hypot(x / args.width, y / args.radius)
            else:
                distance = math.hypot(x, y) / args.radius
            value = max(0.0, 1.0 - distance)
            alpha.append(round(255 * value * value * (3 - 2 * value)))
    image = Image.new("RGBA", (args.size, args.size), "white")
    image.putalpha(Image.frombytes("L", image.size, bytes(alpha)))
    if not any(alpha):
        parser.error("mask is empty at this resolution; increase size or feature width")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("xb") as dest:
        image.save(dest, format="PNG")


if __name__ == "__main__":
    main()
