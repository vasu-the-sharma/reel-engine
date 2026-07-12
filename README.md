# reelengine

A deterministic, frame-accurate motion-graphics render pipeline built on
[Remotion](https://www.remotion.dev/), React, GSAP, and react-three-fiber.

Every scene is a pure function of an integer frame number, so it scrubs
identically in the browser, in Remotion Studio, and in a headless render — no
wall-clock timers, no non-determinism. Shots are declared once in
`src/shotlist.ts` and consumed by everything else: the Remotion composition,
the dev preview/editing UI, and the individual capture routes.

## What's here

This is a trimmed-down, from-scratch demo film that exercises every piece of
the engine. It does not ship any audio, video, or image assets — bring your
own (see [Adding assets](#adding-assets)).

- **`src/effects/`** — a standalone motion-graphics effects library: glow,
  chromatic aberration, glitch, particles, film grain, path-draw, kinetic
  per-character typography, shot-to-shot transition presets (slide/wipe/iris/
  zoom/rotate/glitch-cut), a GLSL shader layer, and react-three-fiber helpers.
  Everything here takes a `frame` prop and returns JSX — no dependencies on
  the rest of the app.
- **`src/shotlist.ts`** — the single source of truth for the film: an ordered
  list of shots with frame ranges, each pointing at either an effects-library
  scene or a typography card. Change this file to build your own film.
- **`src/capture/FilmStage.tsx`** — resolves an absolute frame to the active
  shot and renders its scene. Used directly by the Remotion composition.
- **`src/capture/ShotCapture.tsx`** — an isolated single-shot route
  (`/capture/shot?id=<id>&frame=<f>`) for previewing or screenshotting one
  shot at a time, independent of the full film.
- **`src/capture/TextPlateCapture.tsx`**, **`ConversationCapture.tsx`** —
  example "capture surface" patterns for filming a real product UI (typography
  plates, a chat input) with URL-parameterized state, the kind of thing you'd
  point a headless-browser screenshot pass at.
- **`src/pipeline/gsapShot.ts`** — registers a GSAP timeline and drives it by
  absolute frame (`timeline.time(frame / fps)`) instead of wall-clock time,
  for shots choreographed with GSAP rather than plain interpolation.
- **`src/DirectorBoard.tsx`** — the local dev UI (served at `/`): a shot rail,
  a live preview iframe with play/pause/seek, and an export panel that
  triggers real MP4/GIF renders from the browser.
- **`vite.config.ts`** — two dev-server plugins: a local-only REST API
  (`/__reel-pipeline/*`) that runs `npm run render:*` as a child process and
  streams logs back to DirectorBoard, and byte-range audio serving.
- **`scripts/render.ts`** — renders the composition directly via
  `@remotion/renderer` (not the Remotion CLI), with frame-range/sampling
  support and a WebGL-capable Chromium flag for the react-three-fiber shot.

## Getting started

```bash
npm install
npm run dev        # DirectorBoard at http://localhost:5174
npm run studio      # Remotion Studio
npm run render:1080 # renders/reelengine-1080p.mp4
npm run render:4k    # renders/reelengine-4k.mp4
npm run check        # typecheck + production build
npm run lint          # eslint
npm run format        # prettier --write
```

## Adding assets

Nothing under `public/` is tracked except a placeholder — drop your own
files in and wire them up:

- **Music**: add a file under `public/audio/music/`, then set `MUSIC_ASSET`
  in `src/soundDesign.ts` and add an `<Audio>` `<Sequence>` in
  `src/remotion/SoundDesign.tsx` covering `[0, TOTAL_FRAMES)`.
- **SFX**: add frame-accurate cues to `SOUND_DESIGN_CUES` in
  `src/soundDesign.ts` (see the exported `SoundCue` type); they're already
  rendered by `src/remotion/SoundDesign.tsx`.
- **Fonts**: `src/fonts.ts` loads Inter/JetBrains Mono via
  `@remotion/google-fonts` — swap in your own family the same way.
- **Product UI to film**: adapt `src/capture/ConversationCapture.tsx` (or add
  a new capture route) to render your real UI, then reference it from a shot's
  `captureUrl` if you extend `src/shotlist.ts` to support hosted-link shots.

## Building your own film

1. Edit `src/shotlist.ts` — add/remove/reorder shots, point each at an
   effects-library scene (`sceneId`) or a typography card (`copy`).
2. Add new scenes under `src/effects/` following the existing pattern: a
   component that takes `{ frame }` and returns JSX, registered in
   `EFFECT_SCENES` in `src/capture/FilmStage.tsx`.
3. Preview at `/capture/shot?id=<shotId>` for a single shot, or `/` for the
   full DirectorBoard with the shot rail and export controls.
4. Render with `npm run render:1080` / `render:4k`, or `npm run studio` for
   Remotion's own preview/render UI.

## License

Apache License 2.0 — see [LICENSE](LICENSE) and [NOTICE](NOTICE) for provenance
of the reused effects-library files.
