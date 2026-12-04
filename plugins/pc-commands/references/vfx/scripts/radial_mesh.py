"""Create a UV-mapped annulus or arc as an OBJ for Unity VFX."""

import argparse
import math
from pathlib import Path


def write_mesh(out, inner, outer, degrees, rise, segments):
    out.write("o RadialStrip\n")
    normal_length = math.hypot(outer - inner, rise)
    for step in range(segments + 1):
        u = step / segments
        angle = math.radians(degrees * u)
        if step == segments and degrees == 360:
            angle = 0.0  # Coincident seam positions carry different U coordinates.
        x, z = math.cos(angle), math.sin(angle)
        nx = -rise * x / normal_length
        ny = (outer - inner) / normal_length
        nz = -rise * z / normal_length
        for radius, y, v in ((inner, 0, 0), (outer, rise, 1)):
            out.write(f"v {radius * x:.9g} {y:.9g} {radius * z:.9g}\n")
            out.write(f"vt {u:.9g} {v}\n")
            out.write(f"vn {nx:.9g} {ny:.9g} {nz:.9g}\n")

    for step in range(segments):
        inside = 2 * step + 1
        outside = inside + 1
        for triangle in ((inside, inside + 2, outside), (outside, inside + 2, outside + 2)):
            out.write("f " + " ".join(f"{i}/{i}/{i}" for i in triangle) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--inner", type=float, default=0.75)
    parser.add_argument("--outer", type=float, default=1.0)
    parser.add_argument("--degrees", type=float, default=360)
    parser.add_argument("--rise", type=float, default=0, help="height of the outer edge above the inner edge")
    parser.add_argument("--segments", type=int, default=48)
    args = parser.parse_args()
    if args.output.suffix.lower() != ".obj":
        parser.error("choose an .obj output path")
    if not 0 < args.inner < args.outer < math.inf or not math.isfinite(args.rise):
        parser.error("use finite radii with 0 < inner < outer and a finite rise")
    if not 0 < args.degrees <= 360 or args.segments < 1 or args.degrees / args.segments >= 180:
        parser.error("use 0 < degrees <= 360 and enough segments to span less than 180 degrees each")
    try:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        out = args.output.open("x", encoding="ascii", newline="\n")
        try:
            with out:
                write_mesh(out, args.inner, args.outer, args.degrees, args.rise, args.segments)
        except BaseException:
            args.output.unlink()
            raise
    except OSError as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
