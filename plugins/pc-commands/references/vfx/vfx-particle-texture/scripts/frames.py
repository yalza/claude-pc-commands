"""Pack a numbered PNG sequence as a Unity flipbook or review frames from a fixed-FPS take."""

import argparse
import math
import re
from pathlib import Path

from PIL import Image, ImageDraw


def sequence(directory):
    numbered = []
    prefixes = set()
    for path in directory.iterdir():
        match = re.fullmatch(r"(.*?)([0-9]+)", path.stem)
        if match and path.suffix.lower() == ".png" and path.is_file():
            prefixes.add(match[1])
            numbered.append((int(match[2]), path))
    if len(prefixes) != 1:
        raise ValueError("use one numbered PNG sequence, for example frame_1.png through frame_24.png")
    numbered.sort()
    for index, (number, path) in enumerate(numbered):
        if number != numbered[0][0] + index:
            raise ValueError(f"missing or repeated frame number near {path.name}")
    return [path for _, path in numbered]


def atlas(paths, columns, max_size):
    if columns < 1 or max_size < 1:
        raise ValueError("columns and maximum texture size must be positive")
    with Image.open(paths[0]) as first:
        width, height = first.size
    rows = (len(paths) + columns - 1) // columns
    size = (columns * width, rows * height)
    if max(size) > max_size:
        raise ValueError(f"atlas {size} exceeds --max-size {max_size}")
    image = Image.new("RGBA", size)
    for slot, path in enumerate(paths):
        with Image.open(path) as src:
            if src.size != (width, height):
                raise ValueError(f"frame dimensions differ at {path.name}")
            frame = src.convert("RGBA")
        image.paste(frame, (slot % columns * width, slot // columns * height))
    for slot in range(len(paths), columns * rows):
        image.paste(frame, (slot % columns * width, slot // columns * height))
    end_hold = columns * rows - len(paths)
    return image, f"Tiles X={columns}, Y={rows}, frames 0..{len(paths) - 1}, {end_hold} end hold tiles"


def review_sheet(paths, fps, times):
    if not math.isfinite(fps) or fps <= 0:
        raise ValueError("fps must be positive and finite")
    if times is None:
        indices = list(dict.fromkeys(round((len(paths) - 1) * step / 4) for step in range(5)))
    else:
        if any(not 0 <= t < len(paths) / fps for t in times):
            raise ValueError(f"timestamps must be within the take [0, {len(paths)/fps:g}) seconds")
        indices = [min(len(paths) - 1, math.floor(t * fps + 1e-9)) for t in times]
    columns = min(4, len(indices))
    rows = (len(indices) + columns - 1) // columns
    sheet = Image.new("RGB", (columns * 240, rows * 168), "#30343b")
    draw = ImageDraw.Draw(sheet)
    for tile, index in enumerate(indices):
        with Image.open(paths[index]) as src:
            frame = src.convert("RGBA")
        frame.thumbnail((240, 144), Image.Resampling.LANCZOS)
        x, y = tile % columns * 240, tile // columns * 168
        sheet.paste(frame, (x + (240 - frame.width) // 2, y + (144 - frame.height) // 2), frame)
        draw.text((x + 8, y + 147), f"#{index}   {index / fps:.3f} s", fill="white")
    return sheet, f"{len(indices)} samples from {len(paths)} frames at {fps:g} fps"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    pack = actions.add_parser("atlas", help="pack RGBA tiles left to right, top row first")
    review = actions.add_parser("sheet", help="view timestamps from a recorded sequence")
    for action in (pack, review):
        action.add_argument("directory", type=Path)
        action.add_argument("output", type=Path)
    pack.add_argument("--columns", type=int, required=True)
    pack.add_argument("--max-size", type=int, default=16384, help="maximum width or height in pixels")
    review.add_argument("--fps", type=float, required=True)
    review.add_argument("--times", type=float, nargs="+", metavar="SECONDS")
    args = parser.parse_args()
    try:
        if args.output.suffix.lower() != ".png":
            raise ValueError("choose a .png output path")
        paths = sequence(args.directory)
        if args.action == "atlas":
            image, info = atlas(paths, args.columns, args.max_size)
        else:
            image, info = review_sheet(paths, args.fps, args.times)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        out = args.output.open("xb")
        try:
            with out:
                image.save(out, format="PNG")
        except BaseException:
            args.output.unlink()
            raise
        print(f"{args.output}: {info}")
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
