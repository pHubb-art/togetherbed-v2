/**
 * The lineup (Patrick and the product team, 2026-12-02). Three beds, one build:
 *
 *   base  ->  six butterfly coil blocks (support)  ->  six comfort blocks (one layer)  ->  one top piece
 *
 * Every bed has the same two layers you can change, zone by zone and side by side: the coil support and one
 * comfort layer. What makes a bed Hybrid, Performance or Natural is the foam its comfort blocks start in and
 * the top that zips over them. The top is one solid piece across the whole bed, so six blocks feel like one bed.
 *
 *   1  Hybrid       hybrid foam    smooth top (2 in of foam inside)                      entry level
 *   2  Performance  memory foam    smooth top (2 in of foam inside)
 *   3  Natural      latex          quilted top with wool (1 to 2 in of foam inside)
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
 * Colors (Patrick, 2026-12-02). Gray is the base of every build: the shell, and the coils in three grays,
 * light, medium and heavier, one per support level. Foam colors sit on top of the gray like glass, so the
 * same foam reads lighter over soft support and deeper over firm support.
 *   hybrid foam   purple   Lilac, from the Warm Layers palette
 *   memory foam   blue     Mist, new beside the palette
 *   latex         earthy   Oat, a lighter, earthier Honey
 */
export const COLORS = {
  base: "#E6E2DF",
  coil: { Medium: "#D5D0CC", Firm: "#AFA9A5", "Extra Firm": "#878180" },
  foam: { latex: "#E3C792", memory: "#8DB5E2", hybrid: "#B7A3D9" },
  top:  { smooth: "#F4F1EE", quilted: "#F3E9D6" }
};
export const coilColor = level => COLORS.coil[level] || COLORS.coil.Firm;
export const foamColor = foam => COLORS.foam[foam] || COLORS.foam.memory;
/** How full a comfort block's color is for each level: firmer is fuller. */
export const FOAM_FULLNESS = { Plush: 0.4, Medium: 0.66, Firm: 0.92 };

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
