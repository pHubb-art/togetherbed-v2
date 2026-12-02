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
