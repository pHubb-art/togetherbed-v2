/**
 * Guardrails for the configurator: how far a hand-picked zone has moved from the fit, and whether that is
 * a matter of taste or a risk to the body.
 *   Support follows the body, so going softer than the fit is the risk: hips and shoulders can sink out of line.
 *   Going firmer is allowed but flagged: pressure builds where the body presses hardest.
 *   Comfort is preference: one step either way is fine, two steps is flagged.
 * Returns ids only; the sentences live in data/copy.json ("fit.config.flags").
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";

/** @returns { level: "ok" | "taste" | "caution" | "danger", reason } for one zone */
export function zoneFlag(levels, fit, zone) {
  const support = SUPPORT_LEVELS.indexOf(levels.support[zone]) - SUPPORT_LEVELS.indexOf(fit.support[zone]);
  const comfort = COMFORT_LEVELS.indexOf(levels.comfort[zone]) - COMFORT_LEVELS.indexOf(fit.comfort[zone]);
  if (support < 0) return { level: "danger", reason: "support-softer" };
  if (support > 1) return { level: "danger", reason: "support-much-firmer" };
  if (Math.abs(comfort) > 1) return { level: "caution", reason: comfort > 0 ? "comfort-much-firmer" : "comfort-much-softer" };
  if (support > 0) return { level: "caution", reason: "support-firmer" };
  if (comfort !== 0) return { level: "taste", reason: comfort > 0 ? "comfort-firmer" : "comfort-softer" };
  return { level: "ok", reason: "fit" };
}

/** The worst flag on a side, for its summary line; the engine's alignment check can raise it too. */
export function sideFlag(levels, fit, alignmentRank = 0) {
  if (!levels.isTuned) alignmentRank = 0;   // the fit itself is never flagged; only hand changes are
  const order = ["ok", "taste", "caution", "danger"];
  let worst = [0, 1, 2].map(zone => zoneFlag(levels, fit, zone).level).reduce((a, b) => (order.indexOf(b) > order.indexOf(a) ? b : a), "ok");
  if (alignmentRank >= 2 && order.indexOf(worst) < 3) worst = "danger";
  else if (alignmentRank === 1 && order.indexOf(worst) < 2) worst = "caution";
  return worst;
}
