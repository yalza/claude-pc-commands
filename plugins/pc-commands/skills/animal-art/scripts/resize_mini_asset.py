#!/usr/bin/env python3
"""Downsample an RGBA master with premultiplied alpha to avoid cutout halos."""
from __future__ import annotations
import argparse
import warnings
from pathlib import Path
from typing import Any


def resize_premultiplied(image: Any, size: tuple[int, int], Image: Any) -> Any:
    rgba = image.convert("RGBA")
    alpha = rgba.getchannel("A")
    resized_alpha = alpha.resize(size, Image.Resampling.LANCZOS)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", DeprecationWarning)
        source_pixels = list(rgba.getdata())
    channels = []
    for channel_index in range(3):
        premul = Image.new("L", rgba.size)
        premul.putdata([round(pixel[channel_index] * pixel[3] / 255) for pixel in source_pixels])
        channels.append(premul.resize(size, Image.Resampling.LANCZOS))
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", DeprecationWarning)
        alpha_values = list(resized_alpha.getdata())
        channel_values = [list(channel.getdata()) for channel in channels]
    pixels = []
    for index, a in enumerate(alpha_values):
        if a == 0:
            pixels.append((0, 0, 0, 0))
        else:
            colors = tuple(max(0, min(255, round(channel_values[c][index] * 255 / a))) for c in range(3))
            pixels.append((*colors, a))
    output = Image.new("RGBA", size)
    output.putdata(pixels)
    return output


def main() -> int:
    parser = argparse.ArgumentParser(description="Create a crisp runtime PNG from a larger transparent master.")
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--width", type=int, required=True)
    parser.add_argument("--height", type=int, required=True)
    parser.add_argument("--min-source-scale", type=float, default=4.0)
    args = parser.parse_args()
    if args.width <= 0 or args.height <= 0:
        parser.error("target dimensions must be positive")
    try:
        from PIL import Image
    except ImportError:
        print("Pillow is required. Install with: python -m pip install pillow")
        return 2
    with Image.open(args.input) as source:
        if source.format != "PNG" or source.mode != "RGBA":
            print(f"input_must_be_RGBA_PNG:{source.format}:{source.mode}")
            return 1
        if source.width < args.width * args.min_source_scale or source.height < args.height * args.min_source_scale:
            print(f"source_too_small:{source.width}x{source.height}")
            return 1
        if source.width * args.height != source.height * args.width:
            print(f"aspect_ratio_mismatch:{source.width}x{source.height}->{args.width}x{args.height}")
            return 1
        if source.getchannel("A").getbbox() is None:
            print("empty_alpha")
            return 1
        result = resize_premultiplied(source, (args.width, args.height), Image)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    result.save(args.output, format="PNG", optimize=True, compress_level=9)
    print(f"created:{args.output}:{args.width}x{args.height}:premultiplied-alpha:lanczos")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
