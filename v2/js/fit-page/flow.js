/**
 * Sleep Fit flow: which screen comes next.
 * Pure logic with no page code, so it can be tested on its own.
 *
 * Screens, in order:
 *   intro -> who -> bed -> (how, body, shape, match, sleep, feel, care, allergy) for sleeper 1 -> partner -> the same for sleeper 2 -> materials -> comfort -> result
 *   materials: the three beds again, each defined (top, foam, feel), with the one the answers point to marked
 *              "We suggest". Asked once, after everyone's questions. It sets the top and the foam every block starts in.
 *   comfort:   support is shown as set (it comes from the body type); the comfort blocks we recommend, zone by zone,
 *              each with "softer" and "firmer" and the foam to swap, whichever bed was picked.
 *   bed: which of the three beds to build (or "help me choose"): Hybrid, Performance or Natural. The block bed
 *        beside the questions takes that bed's foam color (lineup of 2026-12-02).
 *   who: your first name, and whether the fitting is for you alone or for you and a partner (then their name too).
 *        "Just me" there means no partner screen later: the questions end on the result, both sides matching.
 *   how: three ways in (Patrick, 2026-12-01): a photo (best results, never uploaded), typing your details in, or
 *        "Pick someone like me": choose one of the twelve characters, which skips body and shape and lands on the match.
 *   body: figure, height, weight. shape: where the weight sits (or a photo). match: the closest body type, shown
 *   as its character, standing at the sleeper's own height; they can adjust height, weight and where it sits there,
 *   or flip to another body type (answers.shape). sleep: every position they sleep in, how much of the night in
 *   each (answers.split) and "if you could pick only one" (answers.one). feel: softer, in between or firmer.
 *   care: where they feel pressure or pain (shoulders, hips, lower back, neck, joints, legs). Our builders' rules
 *   for each (js/fit/care.js) adjust the recommendation. Not medical advice. allergy: latex, wool.
 * "Skip" on the intro and "Just me" on the partner screen jump ahead.
 *
 * The engineer path adds one more screen, "tune", where each zone can be
 * changed by hand. It is reached from the result, or straight after the
 * questions when the visitor chose "Fine-tune it" on the intro.
 */
export const QUESTION_ORDER = ["how", "body", "shape", "match", "sleep", "feel", "care", "allergy"];

export function newFlow() {
  return {
    screen: "intro", sleeper: 0, answers: [emptyAnswers(), emptyAnswers()], solo: false, skipped: false,
    names: ["", ""],          // first names from the "who" screen, only ever used as labels on this page
    together: null,           // true: you and a partner, false: just you, null: not asked yet
    engineer: false,          // true when the visitor asked to fine-tune from the start
    body: [null, null],       // optional { height, weight } per sleeper, in inches and pounds
    tuned: [null, null]       // hand-picked { comfort: [3], support: [3] } per side, or null for the suggestion
  };
}

function emptyAnswers() {
  return { how: null, pick: null, figure: null, height: null, weight: null, sits: null, shape: null, usual: null, also: [], poses: [], split: null, one: null, feel: null, care: [], allergies: [] };
}

/** One sleeper: said "Just me" up front, or "Just me" on the partner screen. Their build fills both sides of the bed. */
export const isSolo = flow => Boolean(flow.solo || flow.together === false);

/** "Get fitted" on a bed page already picked the model: the fitting goes straight from names to the questions (Patrick, 2026-12-01). */
export const skipsBedStep = flow => Boolean(flow.fromBedPage && flow.model?.bed);

/** This sleeper chose a character on the "how" screen, so body and shape are already answered. */
export const pickedCharacter = flow => { const answers = flow.answers?.[flow.sleeper]; return Boolean(answers?.how === "character" && answers.pick); };

/** The screen after the current one. */
export function nextScreen(flow) {
  const position = QUESTION_ORDER.indexOf(flow.screen);
  if (flow.screen === "how" && pickedCharacter(flow)) return { ...flow, screen: "match" };
  if (flow.screen === "intro") return { ...flow, screen: "who", sleeper: 0 };
  if (flow.screen === "who") return { ...flow, screen: skipsBedStep(flow) ? QUESTION_ORDER[0] : "bed", sleeper: 0 };
  if (flow.screen === "bed") return { ...flow, screen: QUESTION_ORDER[0], sleeper: 0 };
  if (flow.screen === "partner") return { ...flow, screen: QUESTION_ORDER[0], sleeper: 1 };
  if (position >= 0 && position < QUESTION_ORDER.length - 1) return { ...flow, screen: QUESTION_ORDER[position + 1] };
  if (flow.screen === QUESTION_ORDER.at(-1)) {
    if (flow.sleeper === 0 && flow.together === false) return { ...flow, screen: "materials", solo: true };   // "Just me" was said up front
    return flow.sleeper === 0 ? { ...flow, screen: "partner" } : { ...flow, screen: "materials" };
  }
  if (flow.screen === "materials") return { ...flow, screen: "comfort" };
  if (flow.screen === "comfort") return { ...flow, screen: lastScreen(flow) };
  if (flow.screen === "tune") return { ...flow, screen: "result" };
  return flow;
}

/** Where the questions lead: the tuning screen on the engineer path, otherwise the result. */
function lastScreen(flow) {
  return flow.engineer ? "tune" : "result";
}

/** The screen before the current one. */
export function previousScreen(flow) {
  const position = QUESTION_ORDER.indexOf(flow.screen);
  if (flow.screen === "match" && pickedCharacter(flow)) return { ...flow, screen: "how" };
  if (position > 0) return { ...flow, screen: QUESTION_ORDER[position - 1] };
  if (flow.screen === QUESTION_ORDER[0]) return flow.sleeper === 0 ? { ...flow, screen: skipsBedStep(flow) ? "who" : "bed" } : { ...flow, screen: "partner", sleeper: 0 };
  if (flow.screen === "bed") return { ...flow, screen: "who" };
  if (flow.screen === "who") return { ...flow, screen: "intro" };
  if (flow.screen === "partner") return { ...flow, screen: QUESTION_ORDER.at(-1), sleeper: 0 };
  if (flow.screen === "tune") return { ...flow, screen: "result" };
  if (flow.screen === "materials") {
    if (flow.solo) return flow.together === false ? { ...flow, screen: QUESTION_ORDER.at(-1), sleeper: 0, solo: false } : { ...flow, screen: "partner", solo: false };
    return { ...flow, screen: QUESTION_ORDER.at(-1), sleeper: 1 };
  }
  if (flow.screen === "comfort") return { ...flow, screen: "materials" };
  if (flow.screen === "result") return flow.skipped ? newFlow() : { ...flow, screen: "comfort" };
  return flow;
}

/** Record an answer for the sleeper currently on screen. */
export function withAnswer(flow, question, value) {
  const answers = flow.answers.map((entry, index) => index === flow.sleeper ? { ...entry, [question]: value } : entry);
  return { ...flow, answers };
}

/** Skip every question and go straight to a balanced starting bed. */
export function skipToResult(flow) {
  return { ...flow, screen: "result", skipped: true };
}

/** One sleeper only: the second side mirrors the first. */
export function continueSolo(flow) {
  return { ...flow, screen: "materials", solo: true };
}

/** How far through the questions the visitor is, from 0 to 1. */
export function progress(flow) {
  const perSleeper = QUESTION_ORDER.length;
  const position = QUESTION_ORDER.indexOf(flow.screen);
  if (flow.screen === "intro") return 0;
  if (flow.screen === "who") return 0.03;
  if (flow.screen === "bed") return 0.05;
  if (flow.screen === "result" || flow.screen === "tune") return 1;
  if (flow.screen === "materials") return 0.95;
  if (flow.screen === "comfort") return 0.98;
  const total = flow.together === false ? perSleeper + 2 : perSleeper * 2 + 3;   // just me: one round of questions fills the bar
  if (flow.screen === "partner") return (perSleeper + 1) / total;
  return (flow.sleeper * (perSleeper + 1) + position + 1) / total;
}

/* ---------- Engineer path ---------- */

/** Start the questions on the engineer path: they end on the tuning screen. */
export function startEngineer(flow) {
  return nextScreen({ ...flow, engineer: true });
}

/** Open the tuning screen from the result. */
export function openTuning(flow) {
  return { ...flow, screen: "tune" };
}

const replaceAt = (list, index, value) => (list || [null, null]).map((entry, position) => position === index ? value : entry);

/**
 * Change one block by hand.
 * @param side     0 or 1
 * @param layer    "comfort" or "support"
 * @param zone     0 shoulders, 1 hips, 2 legs
 * @param current  the side's levels on screen now: { comfort: [3], support: [3] }
 */
export function withZoneLevel(flow, side, layer, zone, value, current, whole = false) {
  const levels = { comfort: [...current.comfort], support: [...current.support] };
  if (whole) levels[layer] = [value, value, value];   // a one-piece layer on this model: the whole side changes together
  else levels[layer][zone] = value;
  return { ...flow, tuned: replaceAt(flow.tuned, side, levels) };
}

/** Go back to the suggested build for one side. */
export function resetTuning(flow, side) {
  return { ...flow, tuned: replaceAt(flow.tuned, side, null) };
}

/** The "who" screen: first names (labels only) and whether a partner is being fitted too. */
export function withWho(flow, { names, together }) {
  return { ...flow, names: (names || flow.names || ["", ""]).map(name => String(name || "").trim().slice(0, 24)), together: together ?? flow.together ?? null };
}

/**
 * The bed being built: "hybrid", "performance", "natural", or "auto" (let the answers choose).
 * Kept on flow.model with the size a bed page may have sent along. A new bed puts every block back on its own foam.
 */
export function withBedPick(flow, pick) {
  const model = flow.model || { size: flow.size || "Q" };
  const changed = pick !== (flow.model?.bed || null);
  return { ...flow, picked: pick, foams: changed ? null : flow.foams, model: pick === "auto" ? (flow.model ? { ...model, bed: null } : undefined) : { ...model, bed: pick, size: model.size || flow.size || "Q" } };
}

/** The size being built. Kept on the flow as well as on the bed, so it survives "Help me choose". A one-sided bed (Twin XL) is for one sleeper. */
export function withSize(flow, size) {
  return { ...flow, size, model: flow.model ? { ...flow.model, size } : flow.model };
}

/** Record height and weight for one sleeper. Either can be null when left empty. */
export function withBody(flow, side, body) {
  const known = body.height || body.weight ? { height: body.height || null, weight: body.weight || null } : null;
  return { ...flow, body: replaceAt(flow.body, side, known) };
}
