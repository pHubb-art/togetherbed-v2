# How the builder recommends: one table, three beds

Last changed 2026-12-02 (the lineup around the real foams). Code: `js/shared/lineup.js` (the three beds, foams,
tops and colors), `js/fit/care.js` (care points), `js/fit-page/foams.js` (foam per block, which bed we suggest),
`js/fit-page/build-bed.js` (where it comes together), `js/shared/block-bed.js` (the block bed that shows it).
Tests: `tests/lineup.test.mjs`, `tests/fit-flow.test.mjs`.

## The rule

Every bed is built the same way, so there is one recommendation, not one per bed:
`data/fit-presets.json` (twelve body types x three sleep positions x three zones, each with a comfort level and a
support level). Replacing that table changes all three beds at once.

## What each bed is made of

Bottom up. "Blocks" = six pieces, three per side (shoulders, hips, legs). "One piece" = across the whole bed.

| Bed | Base | Support (quad pocket coils) | Comfort (one layer) | Top (one piece) |
| --- | --- | --- | --- | --- |
| Hybrid | gray, fixed | six blocks | six blocks, start in hybrid foam | smooth, 2 in of foam inside |
| Performance | gray, fixed | six blocks | six blocks, start in memory foam | smooth, 2 in of foam inside |
| Natural | gray, fixed | six blocks | six blocks, start in latex | quilted with wool, 1 to 2 in of foam inside |

This table is `MODELS` in `js/shared/lineup.js`. Names and prices are in `data/beds.json` ("lines") and can be
renamed without touching code.

- Only two layers can be changed: the coil blocks (Medium, Firm, Extra Firm) and the comfort blocks
  (Plush, Medium, Firm). The builder shows those two and never the top or the base.
- The top is fixed by the bed. It is one solid piece, so six blocks feel like one bed. It has no softer or
  firmer setting.
- Foams can be swapped across beds: any comfort block can be latex, memory foam or hybrid foam under any top
  (`flow.foams`, `withFoam` in `js/fit-page/foams.js`). The pattern code (version 3) carries the foam of every block.

## Working it out

1. Each sleeper is fitted from their body type and sleep positions: a comfort level and a support level for
   shoulders, hips and legs. Support comes from the body and is close to locked. Comfort is their preference.
2. "Softer or firmer on top" moves their comfort.
3. Care points adjust it (next section).
4. The comfort blocks start in the bed's own foam. A sleeper who asked for no latex never gets a latex block.
5. A sleeper on their own gets the same build on both sides.

There is no shared sheet any more, so nothing is averaged between two sleepers: every block belongs to one side.

## Care points

"Anything your bed should go easy on?" Answers adjust one side, zone by zone. They are recommendations from the
people who build the beds, not medical advice, and the screen says so. `CARE_RULES` in `js/fit/care.js`:

| Rule | Answer | What changes | Foam we would try first |
| --- | --- | --- | --- |
| CARE-01 | Pressure at the shoulders | shoulder comfort one step softer | memory foam |
| CARE-02 | Pressure at the hips | hip comfort one step softer | memory foam |
| CARE-03 | Lower back pain | hip coils one step firmer; hip comfort never softer than Medium | |
| CARE-04 | Neck pain | shoulder comfort never firmer than Medium; the pillow matters as much | |
| CARE-05 | Arthritis, sore joints all over | every comfort block one step softer | memory foam |
| CARE-06 | Knees and legs | leg comfort one step softer | |

Steps add up first, then floors and ceilings apply, so "never softer than Medium" always wins over a softer step.
The foam is shown as a suggestion on the comfort screen and never applied for the sleeper.

FIRST DRAFT, written from general bed-building practice. Every row is for the team's experts to confirm or change.
The same rows are CARE-01 to CARE-06 in the Sleep Fit rule table.

## Which bed we suggest

`suggestedBed` in `js/fit-page/foams.js`. First match wins:

1. Someone asked for no latex: Performance (Natural is latex).
2. Someone asked for no wool: Performance (Natural's top is quilted with wool).
3. Someone named pressure at the shoulders or hips, or sore joints: Performance (memory foam).
4. Everyone likes it firmer: Natural (latex keeps you on top).
5. Someone likes to sink in: Performance.
6. The bed they came in on, when nothing above speaks against it.
7. Otherwise Hybrid, the feel between the other two.

Also a first draft for the team to confirm.

## Changes by hand

A block changed by hand belongs to its side (`flow.tuned`), level and foam both. Switching bed puts every comfort
block back in the new bed's own foam (`withBedFoams`) and keeps the levels.

## Colors

`COLORS` in `js/shared/lineup.js`, mirrored as CSS tokens. Base and coils are gray (light, medium and heavier gray
for Medium, Firm, Extra Firm). Foam colors sit over the gray: hybrid foam Lilac, memory foam Mist blue, latex Oat.
Firmer comfort shows as fuller color (`FOAM_FULLNESS`).

## To tune it

- New recommendations: replace `data/fit-presets.json`.
- Care rules: `CARE_RULES` in `js/fit/care.js`. Bed suggestion: `suggestedBed` in `js/fit-page/foams.js`.
- A new bed, foam or top: `MODELS`, `FOAMS`, `TOPS` in `js/shared/lineup.js`. Never reorder `FOAMS`: the pattern
  code counts them, and old codes would change.
