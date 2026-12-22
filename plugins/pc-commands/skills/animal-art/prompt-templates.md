# Prompt templates cho animal-art

Giữ nguyên phần `art_bible` trong cùng một batch. Với art mới, thay `subject` và `concept`. Với reskin, thay `source_asset` và `reskin_delta`. Với variant, thay `state_delta`.

## Style lock sheet

```text
Create a 4-option style lock sheet for {subject_family} for a cute mobile Animal Makeover ASMR game.
Keep the same orthographic {camera}, full-body silhouette, {palette}, {lighting}, {material}, and {outline} in all four options.
Each option is one complete subject on a {width}x{height} canvas with at least {padding}% empty margin on every side.
No text, logo, watermark, frame, sticker, extra subject, cropped ears, cropped feet, or busy background.
```

## Production asset

```text
Create one production-ready Unity 2D game asset for {game_name}.
Subject: {subject}.
State: {state}.
Match the locked art bible and reference exactly in camera, proportions, silhouette, outline, palette, lighting, and material.
Canvas: {width}x{height}, centered anchor {anchor}, at least {padding}% safe margin on every side.
One complete subject only. Preserve all ears, feet, tail, tools, fur tufts, and intended accessories inside the canvas.
True transparent alpha background with clean anti-aliased edges. No cast shadow unless explicitly requested.
No text, logo, watermark, border, frame, duplicate limbs, extra eyes, extra objects, scenery, matte, halo, or crop.
```


## New asset

```text
Create a new production-ready Unity 2D game asset for {game_name}.
Concept: {concept}.
Subject and silhouette: {subject}.
Gameplay role: {gameplay_role}.
Use the locked art bible for camera, proportions language, outline, palette, lighting, material and readability. Design the subject from scratch while keeping the same visual family as the other assets.
Canvas: {width}x{height}, centered anchor {anchor}, at least {padding}% safe margin on every side.
One complete subject only. True transparent alpha background with clean anti-aliased edges. No text, logo, watermark, border, duplicate parts, scenery, matte, halo or crop.
```

## Reskin asset

```text
Reskin source asset {source_asset} while preserving its approved silhouette, pose, camera, canvas, scale and anchor.
Change only this reskin delta: {reskin_delta}.
Keep the locked art bible and all non-target details unchanged. True transparent alpha, same safe margin, no crop, matte, halo, text or watermark.
```

## State or variant

```text
Recreate approved asset {asset_id} with the same canvas, camera, anchor, scale, pose, proportions, outline, palette, lighting, and material.
Change only this state delta: {state_delta}.
Keep every other visible feature unchanged. One complete centered subject, {padding}% safe margin, true transparent alpha.
No text, logo, watermark, border, extra objects, anatomy errors, matte, halo, or crop.
```

## Targeted repair

```text
Repair the attached current asset using the locked art bible and reference.
Preserve the approved silhouette, camera, scale, anchor, palette, lighting, and every correct detail.
Fix only: {issues}.
Output one complete subject on the exact {width}x{height} canvas with the same safe margin and true transparent alpha.
No crop, no resize to hide the issue, no new accessories, no text, logo, watermark, border, extra limbs, or extra subject.
```
