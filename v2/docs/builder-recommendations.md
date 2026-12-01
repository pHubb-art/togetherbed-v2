# How the builder recommends: one table, three beds

Last changed 2026-12-01. Code: `js/fit/model-fit.js` (the working out), `js/fit-page/build-bed.js` (where it is
used), `js/shared/block-bed.js` (the block bed that shows it). Tests: `tests/model-fit.test.mjs`.

## The rule

Recommendations exist in one place only: the fully zoned table, `data/fit-presets.json`
(twelve body types x three sleep positions x three zones, each with a comfort level and a support level).
That is the Bespoke bed, "6.6.6". Fit and Tailored have no table of their own. They are worked out from the
Bespoke recommendation every time a bed is built, so replacing the table changes all three beds at once.

## What each bed is made of

Bottom up. "Sheet" = one piece across the whole bed, shared by both sleepers. "Blocks" = six pieces, three per side.

| Bed | Support (coils, 8 in) | Comfort (4 in) | Top (2 in) |
| --- | --- | --- | --- |
| Fit, zoned comfort | sheet | blocks | sheet |
| Tailored, zoned support | blocks | sheet | sheet |
| Bespoke, fully zoned | blocks | blocks | blocks |

This table is `MODEL_LAYERS` in `js/fit/model-fit.js`. The top has no softer or firmer setting today: it follows the
edition (Naturals or Performance), which is already one choice for the whole bed.

## Working it out

1. Every sleeper is first fitted as if the bed were Bespoke: a comfort level and a support level for shoulders,
   hips and legs (body type, sleep positions, softer or firmer on top).
2. A layer that is in blocks on the chosen bed keeps those levels, block for block.
3. A layer that is a sheet gets one level, the weighted middle of everything it lies over:
   - Levels are counted 0, 1, 2 from softest to firmest (support: Medium, Firm, Extra Firm; comfort: Plush, Medium, Firm).
   - Each sleeper's three zones become one number. Zones count by `ZONE_WEIGHT`:
     support: shoulders 0.25, hips 0.5, legs 0.25 (the hips carry the most weight);
     comfort: shoulders 0.4, hips 0.4, legs 0.2 (pressure is felt most at shoulders and hips).
   - Two sleepers become one number. For support each person counts by body weight, because support follows weight
     and the heavier body loads the coils more. For comfort each person counts the same, because comfort is preference.
   - The number is rounded to the nearest level. Exactly half way goes firmer for support (too soft is the risk)
     and softer for comfort (too firm on top is the risk).
4. A sleeper on their own skips the two-sleeper step. Their build fills both sides.

### Worked example

Elena, 128 lb, Bespoke support Medium / Medium / Medium. Nico, 245 lb, Bespoke support Firm / Extra Firm / Firm.

- Elena alone: 0. Nico alone: 0.25 x 1 + 0.5 x 2 + 0.25 x 1 = 1.5, half way, so Extra Firm.
- Together on Fit: (0 x 128 + 1.5 x 245) / 373 = 0.99, so the shared support sheet is Firm.
- On Tailored the same two keep their own support blocks, and their comfort becomes one sheet the same way,
  each counting half.

## Changes by hand

- A block changed by hand belongs to its side (`flow.tuned`). What is kept is the sleeper's own levels, before any
  shared sheet, so a sheet never leaks into one person's build.
- A sheet changed by hand belongs to the whole bed (`flow.shared`). It wins over the worked-out level, both sides
  follow it, and the screen keeps saying what we would have picked.
- Switching bed keeps everything: blocks that become a sheet are worked out again from whatever each side holds.

## To tune it

- New recommendations: replace `data/fit-presets.json`. Nothing else changes.
- How much each zone or each person counts, or which way a tie goes: `ZONE_WEIGHT` and `HALF_WAY_GOES` at the top of
  `js/fit/model-fit.js`.
- A new bed, or a bed whose layers change: one row in `MODEL_LAYERS`.

## Not decided here

Which bed "Help me choose" points to still follows the older rule in `js/fit/bed-lines.js` (same support head to
foot on each side = Fit). With the support sheet now shared across the whole bed, two sleepers who need different
support get a middle on Fit and their own on Tailored or Bespoke. Whether the fitting should then point them to
Tailored is a business choice, left as it was.
