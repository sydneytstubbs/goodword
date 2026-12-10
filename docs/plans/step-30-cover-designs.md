# Step 30 plan: Cover designs

Status: **built 2026-12-10** on `claude/profile-banners`, released at Sydney's request. Spec: PRD F1 and slice 30 (v1.13.0), DS 5.16 (v3.13.0).

## The ask

"Add the ability to give a background to your profile like a banner on Facebook. Give some stock options but make them cool and fun, however designers choose stock backgrounds."

The banner already exists: it's the cover photo (v1.10.0), with four plain colors (v1.11.0). This step adds the stock options.

## What you'll see

Settings › Profile › Cover photo gains **Or pick a design**, above Or use a color: a grid of twelve previews with their names. Tap one and it becomes your cover, on My Recs and on your Recs for friends.

| Design | Idea |
|---|---|
| Golden hour | A warm dusk sky with a low sun |
| Neon noir | Pink and cyan city glow through rain |
| Film strip | A strip of colored frames with sprocket holes |
| Marquee | Rows of theatre bulbs on deep red |
| Velvet curtain | A red stage curtain with a gold-trimmed valance |
| Synthwave | A striped sun over a neon grid |
| Nebula | Deep space with violet and teal clouds |
| Aurora | Northern lights over a dark ridge |
| Halftone | Pop-art dots, coral on yellow |
| Riso waves | Two-ink wavy lines on paper, slightly off-register |
| Groovy | A 70s orange and brown swirl |
| Terrazzo | Confetti chips on cream |

## How designers pick stock banners, and what we did

Good banner art is wide, calm in the middle (the avatar and name sit just below, not on it), works when cropped from 3:1 to 4:1, and has grain or texture so it doesn't look flat. Stock photo sites would need license tracking and credits, and film stills are copyrighted, so every design here is **drawn from code** (`scripts/cover-designs.py`, seeded so a rerun draws the same pictures). Nothing to license or credit.

## How it works

- `public/covers/<id>.jpg` (1500 × 500, the size every cover is saved at) and `<id>-preview.jpg` (480 × 160) for the grid.
- `lib/profile-images/cover-designs.ts` lists them with their message keys.
- Picking one fetches the JPEG and uploads it to your own folder of the `covers` bucket, exactly like a photo or a color, then sets `profiles.cover_path`. No migration, no new column; retiring a design later never changes anyone's cover.

## Files

- `scripts/cover-designs.py`, `public/covers/*`
- `lib/profile-images/cover-designs.ts` and its test
- `app/(app)/(shell)/you/settings/profile/profile-images.tsx`
- `messages/en.json` (`profile.coverDesigns`, `profile.coverDesign`, `profile.design*`)
- PRD v1.13.0, DS v3.13.0, CLAUDE.md step 30

## To redraw or add a design

Edit `scripts/cover-designs.py`, run `python3 scripts/cover-designs.py` from the repo root (needs numpy and Pillow), add the id and name to `cover-designs.ts` and `messages/en.json`.
