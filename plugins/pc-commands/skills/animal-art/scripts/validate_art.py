#!/usr/bin/env python3
"""QA checks for generated game art PNGs.

The script is intentionally deterministic and dependency-light. Pillow is the only
runtime dependency. It emits JSON suitable for CI or a handoff manifest.
"""
from __future__ import annotations
import argparse
import json
import sys
import warnings
from pathlib import Path
from typing import Any


def load_manifest(path: Path) -> list[dict[str, Any]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, list):
        return data
    if isinstance(data, dict) and isinstance(data.get("assets"), list):
        return data["assets"]
    raise ValueError("manifest must be an array or an object with an 'assets' array")


def check_asset(item: dict[str, Any], root: Path, Image: Any, manifest_errors: list[str] | None = None) -> dict[str, Any]:
    asset_id = str(item.get("id", ""))
    rel = item.get("final_path") or item.get("path") or f"{asset_id}.png"
    path = Path(rel)
    if not path.is_absolute():
        path = root / path
    result: dict[str, Any] = {"id": asset_id, "path": str(path), "passed": False, "errors": list(manifest_errors or []), "warnings": []}
    if not path.exists():
        result["errors"].append("missing_file")
        return result
    try:
        runtime_width = item.get("runtime_width", item.get("width"))
        runtime_height = item.get("runtime_height", item.get("height"))
        if runtime_width is not None and int(runtime_width) != int(item.get("width", runtime_width)):
            result["errors"].append("width_does_not_match_runtime_width")
        if runtime_height is not None and int(runtime_height) != int(item.get("height", runtime_height)):
            result["errors"].append("height_does_not_match_runtime_height")
        master_rel = item.get("master_path")
        if master_rel:
            master_path = Path(master_rel)
            if not master_path.is_absolute():
                master_path = root / master_path
            if not master_path.exists():
                result["errors"].append("missing_master_file")
            else:
                with Image.open(master_path) as master:
                    result["master_width"], result["master_height"] = master.size
                    source_width = int(item.get("source_width", master.width))
                    source_height = int(item.get("source_height", master.height))
                    if master.width != source_width or master.height != source_height:
                        result["errors"].append("master_dimensions_mismatch")
                    if runtime_width and master.width < int(runtime_width) * 4:
                        result["errors"].append("master_below_4x_runtime_width")
                    if runtime_height and master.height < int(runtime_height) * 4:
                        result["errors"].append("master_below_4x_runtime_height")
        with Image.open(path) as im:
            if im.format != "PNG":
                result["errors"].append(f"format_is_not_PNG:{im.format or 'unknown'}")
            result["mode"] = im.mode
            result["width"], result["height"] = im.size
            expected_w = item.get("width")
            expected_h = item.get("height")
            if expected_w is not None and im.width != int(expected_w):
                result["errors"].append(f"width:{im.width}!={expected_w}")
            if expected_h is not None and im.height != int(expected_h):
                result["errors"].append(f"height:{im.height}!={expected_h}")
            wants_alpha = bool(item.get("transparent", True))
            if wants_alpha and im.mode != "RGBA":
                result["errors"].append("mode_is_not_RGBA")
            if "A" not in im.getbands():
                if wants_alpha:
                    result["errors"].append("missing_alpha_channel")
                result["passed"] = not result["errors"]
                return result
            alpha = im.getchannel("A")
            bbox = alpha.getbbox()
            result["alpha_bbox"] = list(bbox) if bbox else None
            if bbox is None:
                result["errors"].append("empty_alpha")
            else:
                left, top, right, bottom = bbox
                if left <= 0 or top <= 0 or right >= im.width or bottom >= im.height:
                    result["errors"].append("subject_touches_image_edge")
                pad = item.get("padding")
                if pad is not None:
                    p = float(pad)
                    margins = (left, top, im.width - right, im.height - bottom)
                    if min(margins) < min(im.width, im.height) * p:
                        result["errors"].append(f"padding_below_{p:g}")
                extrema = alpha.getextrema()
                result["alpha_extrema"] = list(extrema)
                if extrema[1] == 0:
                    result["errors"].append("empty_alpha")
                # Low-alpha pixels on the visible contour often indicate a matte/halo.
                pix = im.convert("RGBA")
                low_alpha_light = 0
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore", DeprecationWarning)
                    pixel_values = pix.getdata()
                for r, g, b, a in pixel_values:
                    if 1 <= a <= 80 and min(r, g, b) >= 180 and max(r, g, b) - min(r, g, b) <= 24:
                        low_alpha_light += 1
                result["possible_halo_pixels"] = low_alpha_light
                if low_alpha_light > max(32, int(im.width * im.height * 0.002)):
                    result["warnings"].append("possible_light_matte_or_halo")
    except Exception as exc:
        result["errors"].append(f"unreadable_png:{type(exc).__name__}")
    result["passed"] = not result["errors"]
    return result


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--json", type=Path, required=True)
    parser.add_argument("--fail-on-warning", action="store_true", help="treat warnings as QA failures")
    args = parser.parse_args()
    try:
        from PIL import Image
    except ImportError:
        print("Pillow is required. Install with: python -m pip install pillow", file=sys.stderr)
        return 2
    try:
        items = load_manifest(args.manifest)
        seen_ids: dict[str, int] = {}
        seen_paths: dict[str, int] = {}
        manifest_errors: list[list[str]] = [[] for _ in items]
        for index, item in enumerate(items):
            for required_field in ("id", "final_path", "width", "height", "transparent"):
                if required_field not in item:
                    manifest_errors[index].append(f"missing_manifest_field:{required_field}")
            asset_id = str(item.get("id", "")).strip()
            if not asset_id:
                manifest_errors[index].append("missing_asset_id")
            elif asset_id in seen_ids:
                manifest_errors[index].append(f"duplicate_asset_id:{asset_id}")
                manifest_errors[seen_ids[asset_id]].append(f"duplicate_asset_id:{asset_id}")
            else:
                seen_ids[asset_id] = index
            rel = str(item.get("final_path") or item.get("path") or f"{asset_id}.png")
            normalized_path = Path(rel)
            if not normalized_path.is_absolute():
                normalized_path = args.root / normalized_path
            normalized = str(normalized_path.resolve())
            if normalized in seen_paths:
                manifest_errors[index].append(f"duplicate_asset_path:{rel}")
                manifest_errors[seen_paths[normalized]].append(f"duplicate_asset_path:{rel}")
            else:
                seen_paths[normalized] = index
        results = [check_asset(item, args.root, Image, manifest_errors[index]) for index, item in enumerate(items)]
        if args.fail_on_warning:
            for result in results:
                if result["warnings"]:
                    result["passed"] = False
                    result["errors"].append("warnings_present")
    except Exception as exc:
        print(f"manifest_error:{exc}", file=sys.stderr)
        return 2
    passed = sum(1 for item in results if item["passed"])
    report = {"passed": passed == len(results) and bool(results), "summary": {"passed": passed, "total": len(results)}, "assets": results}
    args.json.parent.mkdir(parents=True, exist_ok=True)
    args.json.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

