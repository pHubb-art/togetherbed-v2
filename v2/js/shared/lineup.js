/**
 * The lineup (Patrick and the product team, 2026-12-02). Three beds, one build:
 *
 *   base  ->  six quad pocket coil blocks (support)  ->  six comfort blocks (one layer)  ->  one top piece
 *
 * Every bed has the same two layers you can change, zone by zone and side by side: the coil support and one
 * comfort layer. What makes a bed Hybrid, Performance or Natural is the foam its comfort blocks start in and
 * the top that zips over them. The top is one solid piece across the whole bed, so six blocks feel like one bed.
 *
 *   1  Hybrid       hybrid foam    quilted top (about an inch of foam inside)                      entry level
 *   2  Performance  memory foam    quilted top (about an inch of foam inside)
 *   3  Natural      latex          quilted top with wool (about an inch of foam inside)
 *
 * The foams can be swapped across beds: any comfort block can be latex, memory foam or hybrid foam under any
 * top. So "Natural" means the quilted wool top, with latex unless you swap it.
 *
 * Plain values with no page code, so the browser, the build tools and the tests share them.
 * Names and prices live in data/beds.json ("lines"), so they can be renamed without touching code.
 */

/** Model number -> its address, the foam its comfort blocks start in, and its top. */
export const MODELS = {
  1: { slug: "hybrid",      foam: "hybrid", top: "smooth" },
  2: { slug: "performance", foam: "memory", top: "smooth" },
  3: { slug: "natural",     foam: "latex",  top: "quilted" }
};
export const MODEL_IDS = [1, 2, 3];
export const modelOf = id => MODELS[id] || MODELS[2];
export const modelIdOfSlug = slug => MODEL_IDS.find(id => MODELS[id].slug === slug) || null;

/** The three comfort foams, in the order the bed code counts them. Never reorder: old codes would change. */
export const FOAMS = ["latex", "memory", "hybrid"];
/** The bed each foam comes from. */
export const MODEL_OF_FOAM = { hybrid: 1, memory: 2, latex: 3 };
export const TOPS = ["smooth", "quilted"];

/**
 * Colors: the system Patrick approved on 2026-12-02 (/mnt/project-files/design-system/team-colors-1202/COLOR-SYSTEM.md).
 * Gray is the base of every build: the shell, and the coils in three neutral grays, one per support level.
 * Each foam is its brand color in three depths, and the depth IS the firmness: lighter is softer.
 *   natural latex foam   Apricot   plush #F7DBB7, medium #E8A875, firm #D16F6C
 *   hybrid foam          Orchid    plush #F3C8EF, medium #D199CC, firm #8070A7
 *   memory foam          Sky       plush #D6FCFF, medium #78C2E8, firm #6185AB
 * A foam block over a coil block mixes into that zone's own color (the glass does the mixing on screen). The two
 * sides of a bed never overlap: the overlap is foam over coil, zone by zone.
 */
export const COLORS = {
  base: "#ECEBEB",   // the E4E2E2 family, a shade lighter than a medium coil so the two never read as one piece
  coil: { Medium: "#E4E2E2", Firm: "#9F9E9E", "Extra Firm": "#595959" },
  foam: { latex: "#E8A875", memory: "#78C2E8", hybrid: "#D199CC" },   // each foam at medium: its brand color
  foamTints: {
    latex:  { Plush: "#F7DBB7", Medium: "#E8A875", Firm: "#D16F6C" },
    hybrid: { Plush: "#F3C8EF", Medium: "#D199CC", Firm: "#8070A7" },
    memory: { Plush: "#D6FCFF", Medium: "#78C2E8", Firm: "#6185AB" }
  },
  top:  { smooth: "#F4F1EE", quilted: "#F3E9D6" },
  /* The three tops as glass (Patrick, 2026-12-02): light purple, blue and green, each etched with the lightning lines. */
  tops: { 1: "#CFC2EA", 2: "#A9C8EC", 3: "#B4D2B3" }
};
export const topColor = line => COLORS.tops[line] || COLORS.tops[2];
export const coilColor = level => COLORS.coil[level] || COLORS.coil.Firm;
/** A foam's color at a firmness (Plush, Medium or Firm). Firmness left out: medium, the foam's brand color. */
export const foamColor = (foam, feel = "Medium") => (COLORS.foamTints[foam] || COLORS.foamTints.memory)[feel] || COLORS.foam[foam] || COLORS.foam.memory;
/** How full a comfort block's glass is. The same at every level since 2026-12-02: firmness is the tint now. */
export const FOAM_FULLNESS = { Plush: 0.66, Medium: 0.66, Firm: 0.66 };

/**
 * The price of one bed before its size (Patrick, 2026-12-02): the Hybrid bed's price, plus what the top adds,
 * plus what each of the six comfort blocks' foam adds. Sleep Fit, Customize your own and Enter your pattern
 * all use this, so one bed never has two prices.
 * @param line     1, 2 or 3: the bed, which is also its top
 * @param foams    [[3 foams], [3 foams]] per side (left out: the bed's own foam on every block)
 * @param pricing  data/beds.json "pricing": { topAdd: [3 dollars], foamPerZone: { hybrid, memory, latex } }
 * @param base     the Hybrid bed's price (data/beds.json lines)
 * @param size     one of data/beds.json "sizes" { sides, priceAdd, upgrade }; left out, the price is the queen's.
 *                 priceAdd is what the Hybrid costs more (or less) in this size; upgrade scales every step up,
 *                 because a king's blocks are wider; a one-sided bed (Twin XL) has three blocks and half a top.
 */
export function bedPrice(line, foams, pricing, base, size = null) {
  const sides = size?.sides === 1 ? 1 : 2, own = Array(3).fill(modelOf(line).foam);
  const blocks = (foams ? [foams[0], foams[1] || foams[0]] : [own, own]).slice(0, sides).flat();
  return base + (size?.priceAdd || 0) + topStep(line, pricing, size) + blocks.reduce((sum, foam) => sum + foamStep(foam, pricing, size), 0);
}
/** What a top adds in this size: the queen step, scaled by the size, and half of it for a one-sided bed (Twin XL). */
export const topStep = (line, pricing, size = null) => Math.round((pricing.topAdd[line - 1] || 0) * (size?.upgrade || 1) * (size?.sides === 1 ? 0.5 : 1));
/** What a foam adds for one block (one zone of one side) in this size. */
export const foamStep = (foam, pricing, size = null) => Math.round((pricing.foamPerZone[foam] || 0) * (size?.upgrade || 1));
