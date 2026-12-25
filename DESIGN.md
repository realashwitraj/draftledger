---
name: DraftLedger
description: The Flight, the design system for DraftLedger's public pages and Studio.
colors:
  day-background: "#f7fbfd"
  day-surface: "#ffffff"
  day-ink: "#0d3242"
  day-muted: "#4a6675"
  day-line: "#d5e5ed"
  day-accent: "#0f4a63"
  day-accent-ink: "#ffffff"
  day-ok: "#0b7350"
  day-pov: "#a35405"
  day-danger: "#bf3018"
  sky-day: "#8fcdec to #d5eef8 to #fff3dc"
  night-background: "#0b1c2b"
  night-surface: "#12293c"
  night-ink: "#eef7fb"
  night-muted: "#a5bfcc"
  night-accent: "#ffd75e"
  sky-night: "#061427 to #143a5c to #3d6484"
  peach: "#ffe6cb"
  sky: "#d3ecf9"
  mint: "#d8f0d9"
  rose: "#ffd9cf"
  tally: "#f59e0b"
typography:
  display:
    fontFamily: "Newsreader Variable, Georgia, serif"
    fontSize: "clamp(56px, 8.3vw, 150px)"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "-0.045em"
  body:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(17px, 1.35vw, 20px)"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Figtree, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "12px"
rounded:
  control: "8px"
  card: "22px"
  panel: "44px"
  pill: "99px"
---

# Design System: The Flight

## Idea

A sheet of notes gets one line marked, folds into a paper plane, picks up Tally, is reviewed line by line, and flies once you approve it. That is the product: **write, review and publish LinkedIn posts in one place.** Every page is set in the same sky.

## Where things live

- `src/app/globals.css`: colour tokens for day and night, Studio primitives, Tally.
- `src/app/flight.css`: everything on the public pages.
- `src/lib/flight-scene.ts`: the 3D flight. The whole scene is a function of one number, the scroll "beat" (0 to 8.2).
- `src/components/flight/`: hero, studio tour, boarding passes, take-off, sky band, still plane.
- `src/components/totem/`: Tally, the mascot. Shape, face and hat never change; only the body colour does, per page.

## Audience pages

`/for/*` do not extend the homepage. Each has its own idea, layout, type and colours (`src/components/routes/`, `src/app/routes.css`) and shares only the header, the footer and Tally:

- **Founders:** a weekly planner in mint and brick. It lifts off the desk and fills with client work; one sitting feeds three posts. On wide screens the steps are a second scene: the idea turns into three drafts, and the drafts into three slots.
- **B2B teams:** a case file in slate and green, set in heavy Figtree. Claims on one side, evidence on the other, a sheet that three people sign in turn, a stamp.
- **Agencies:** colour blocks in lime, pink and blue, set very large and black. One idea in three client voices, then the steps run past sideways and end on a tick.
- **Professionals:** a pocketful of notes in blush and plum, set in italics. The notes gather into one finished post, and the steps are a pad: each sheet slides off and shows a better draft. Paper stays light at night.

Each one plays as you scroll. Scenes that hold still are pinned in `routes.css` only where they fit the screen; those that switch steps set `--pinned: 1`, which `useScrollStep.ts` reads. Without motion every page is complete as it stands.

Each page lands once when it opens, with its text readable from the first frame. Arrivals ease out, journeys ease in and out, falling things speed up. Tally cheers (`totem.cheer()`, or a `TotemCheer` mark in a tall scene) when a story lands, never with do not disturb on or without motion.

iPhone Safari lets pages run on under its glass bars, but paints a solid bar once anything pinned touches the edge of the screen, and keeps its last colour for the rest of the visit. `EdgeTint.tsx` keeps that bar the colour of the page next to it. Check this only on a real iPhone or in the simulator; no other browser does it.

Two traps in pinned scenes. The page's `scroll-padding-top` counts as already scrolled in a view timeline, so a scene at the very top needs `view-timeline-inset: 0px`. Phones grow taller than `100svh` when their address bar hides, so a pinned stage is not clipped at its edges.

## Colour

Ink on sky. Deep sea ink with white paper by day; moon-yellow actions on navy by night. The four soft tones (peach, sky, mint, rose) mark the four studio steps, nothing else. Each boarding pass on the homepage wears the colours and lettering of the audience page it leads to. Green means sourced or approved, orange-brown means your opinion, red means cut it.

## Type

Newsreader for headlines, light, large and tight, with one phrase in italics. Figtree for everything you read or press. Nothing below 12px. JetBrains Mono only for citations and counters.

## Motion

- The still page comes first. An inline script sets `html[data-motion="full"]` before first paint when the browser has WebGL and the visitor has not asked for less motion; only then does the flight pin and play. If the scene fails to load, the page falls back to the still version.
- Scroll effects use CSS `animation-timeline` behind `@supports`. Lenis smooths wheel scrolling on public pages only; the Studio scrolls natively.
- Animate `transform` and `opacity` only. Nothing blinks, and the corner Tally leaves before the one on the plane appears.
- Textures with soft gradients are computed, never drawn on a canvas: Safari adds noise to canvas pixels.

## Layout

- Portrait-shaped screens (narrower than 116/100) put words on top and the plane underneath; wide ones put them side by side. The same limit is used in `flight.css` and `flight-scene.ts`.
- Page edges share one gutter, `--gut`.
- Studio columns are always `minmax(0, …fr)`, never a bare `fr`, and the Studio's `main` breaks long words: a pasted link must never widen a panel. The carousel and infographic editors take the whole card, with the inspector below them.
- The colour behind the page (`--canvas`) follows the sky on iPhones only.
- Touch targets are at least 40px and form fields use 16px text on touch screens.

## Do

- Say what the product does in plain words: write, review, schedule, publish, one place.
- Keep the headline and the main button visible from the first paint.
- Check text over the sky by measuring contrast on the rendered picture, day and night.

## Don't

- No invented numbers, quotes, customers or logos.
- No violet, gradient text, tracked uppercase eyebrows, or numbered badges on things that are not steps.
- Never put the moon, the sun or a plane behind small text.
- Never overwrite what someone is typing in the Studio.
