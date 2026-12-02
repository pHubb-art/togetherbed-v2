/**
 * The pattern: nine characters, like K7M-4Q2-X9B, that describe one whole bed and nothing about a person.
 * It is self-describing, so any page (or a store's screen) can turn it back into the bed with no
 * database: which of the three beds it is (that sets the top), both sides, three zones each (comfort
 * level, support level and comfort foam), and the size.
 *
 * How it's made: every choice becomes a digit, the digits make one number, the number is shuffled
 * so codes don't all start the same way, and it is written in base 32 with letters that can't be
 * mixed up (no I, L, O or U). Eight characters carry the bed and a format version; the ninth is a
 * check character, so a typo almost always reads as "no such bed" instead of a different bed.
 *
 * Versions
 *   1  six characters (XXX-XXX), 2026-11-29: levels, cover and size only. Still decodes.
 *   2  nine characters (XXX-XXX-XXX), 2026-11-30: the old lineup (Fit, Tailored, Bespoke), an edition and
 *      two foams per edition. Still decodes: a Naturals code opens as Natural, a Performance code as
 *      Performance (or Hybrid when every block was hybrid foam).
 *   3  nine characters, 2026-12-02: the lineup by foam. The bed (Hybrid, Performance, Natural) sets the top,
 *      and every comfort block can be any of the three foams, so foams can be swapped across beds.
 * A new material or level gets a new version number; old codes keep decoding exactly as they did.
 * The full spec, with worked examples: /mnt/project-files/build-code/togetherbed-build-code.html
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { FOAMS, MODELS, modelOf } from "./lineup.js";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const SIZES = ["Q", "K", "X", "C"];   // C (California King) was added 2026-12-02 in the fourth slot the pattern already had
const V1_SIZES = ["Q", "K", "X"];

const checkChar = (chars, weights) => ALPHABET[[...chars].reduce((sum, char, index) => sum + ALPHABET.indexOf(char) * weights[index], 0) % 31];

/** What someone typed, tidied: capitals, no spaces or dashes, and the look-alike letters read as digits. */
export const tidyCode = typed => String(typed).toUpperCase().replace(/[\s\-–—.]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");

/* ---------- Shared by versions 2 and 3: eight characters and a check ---------- */

const NINE = { versions: 4, body: 8, weights: [3, 5, 7, 11, 13, 17, 19, 23] };
const SPACE = 1n << 40n;                       // 32^8
const MIX = 0x5DEECE66Dn | 1n;                 // any odd number shuffles 0..2^40 one-to-one
const MIX_BACK = (() => { let x = 1n; for (let i = 0; i < 6; i++) x = (x * (2n - MIX * x)) % SPACE; return (x + SPACE) % SPACE; })();
const dashed = chars => `${chars.slice(0, 3)}-${chars.slice(3, 6)}-${chars.slice(6)}`;

/* ---------- Version 3: the lineup by foam ---------- */

const V3 = 3, CELL = 27;   // one block: 3 comfort levels x 3 support levels x 3 foams

/**
 * @param bed { sides: [{ comfort: [3 levels], support: [3 levels] }, (second side)], line, size, foams }
 *            line: 1 Hybrid, 2 Performance, 3 Natural (left out: Performance).
 *            foams: [[3 foams], [3 foams]] per side, head to foot (left out: the bed's own foam).
 *            A one-sleeper bed (Twin XL) can pass one side; it is written as both.
 * @returns "K7M-4Q2-X9B", or null if a level isn't one we make
 */
export function encodeBed({ sides, size = "Q", line = 2, foams }) {
  const both = [sides[0], sides[1] || sides[0]];
  const model = MODELS[line] ? line : 2, own = FOAMS.indexOf(MODELS[model].foam);
  const sideFoams = [foams?.[0], foams?.[1] || foams?.[0]];
  let number = 0;
  for (const [sideIndex, side] of both.entries()) {
    for (let zone = 0; zone < 3; zone++) {
      const comfort = COMFORT_LEVELS.indexOf(side.comfort[zone]), support = SUPPORT_LEVELS.indexOf(side.support[zone]);
      if (comfort < 0 || support < 0) return null;
      const foam = FOAMS.indexOf(sideFoams[sideIndex]?.[zone]);
      number = number * CELL + (comfort * 3 + support) * 3 + (foam >= 0 ? foam : own);
    }
  }
  number = (number * 4 + (model - 1)) * 4 + Math.max(0, SIZES.indexOf(size));
  number = number * NINE.versions + V3;
  let mixed = (BigInt(number) * MIX) % SPACE, body = "";
  for (let index = 0; index < NINE.body; index++) { body = ALPHABET[Number(mixed % 32n)] + body; mixed /= 32n; }
  return dashed(body + checkChar(body, NINE.weights));
}

function decodeV3(number, chars) {
  const size = SIZES[number % 4]; number = Math.floor(number / 4);
  const line = number % 4 + 1; number = Math.floor(number / 4);
  if (!size || line > 3 || number >= CELL ** 6) return null;
  const cells = [];
  for (let index = 0; index < 6; index++) { cells.unshift(number % CELL); number = Math.floor(number / CELL); }
  const own = side => cells.slice(side * 3, side * 3 + 3);
  const sides = [0, 1].map(side => ({
    comfort: own(side).map(value => COMFORT_LEVELS[Math.floor(value / 9)]),
    support: own(side).map(value => SUPPORT_LEVELS[Math.floor(value / 3) % 3])
  }));
  return { sides, line, top: modelOf(line).top, size, foams: [0, 1].map(side => own(side).map(value => FOAMS[value % 3])), version: 3, code: dashed(chars) };
}

/* ---------- Version 2: the old lineup (still read, no longer written) ---------- */

const V2_COVERS = ["performance", "naturals"], V2_FOAMS = { performance: ["memory", "hybrid"], naturals: ["latex"] };

function decodeV2(number, chars) {
  const size = SIZES[number % 4]; number = Math.floor(number / 4);
  const cover = V2_COVERS[number % 2]; number = Math.floor(number / 2);
  const oldLine = number % 4 + 1; number = Math.floor(number / 4);
  if (!size || oldLine > 3 || number >= 18 ** 6) return null;
  const cells = [];
  for (let index = 0; index < 6; index++) { cells.unshift(number % 18); number = Math.floor(number / 18); }
  if (cover === "naturals" && cells.some(value => value % 2)) return null;   // latex was the only Naturals foam
  const own = side => cells.slice(side * 3, side * 3 + 3);
  const sides = [0, 1].map(side => ({
    comfort: own(side).map(value => COMFORT_LEVELS[Math.floor(value / 6)]),
    support: own(side).map(value => SUPPORT_LEVELS[Math.floor(value / 2) % 3])
  }));
  const foams = [0, 1].map(side => own(side).map(value => V2_FOAMS[cover][value % 2] || V2_FOAMS[cover][0]));
  const line = cover === "naturals" ? 3 : foams.flat().every(foam => foam === "hybrid") ? 1 : 2;
  return { sides, line, top: modelOf(line).top, size, foams, version: 2, code: dashed(chars) };
}

function decodeNine(chars) {
  const body = chars.slice(0, NINE.body);
  if (checkChar(body, NINE.weights) !== chars[NINE.body]) return null;
  const mixed = [...body].reduce((sum, char) => sum * 32n + BigInt(ALPHABET.indexOf(char)), 0n);
  const number = Number((mixed * MIX_BACK) % SPACE), version = number % NINE.versions, rest = Math.floor(number / NINE.versions);
  return version === V3 ? decodeV3(rest, chars) : version === 2 ? decodeV2(rest, chars) : null;
}

/* ---------- Version 1: six characters (still read, no longer written) ---------- */

const V1 = { version: 1, versions: 10, body: 5, weights: [3, 5, 7, 11, 13] };

function decodeV1(chars) {
  const body = chars.slice(0, V1.body);
  if (checkChar(body, V1.weights) !== chars[V1.body]) return null;
  let number = [...body].reduce((sum, char) => sum * 32 + ALPHABET.indexOf(char), 0);
  if (number % V1.versions !== V1.version) return null;
  number = Math.floor(number / V1.versions);
  const size = V1_SIZES[number % V1_SIZES.length]; number = Math.floor(number / V1_SIZES.length);
  const cover = V2_COVERS[number % V2_COVERS.length]; number = Math.floor(number / V2_COVERS.length);
  if (number >= 9 ** 6) return null;
  const zones = [];
  for (let index = 0; index < 6; index++) { zones.unshift(number % 9); number = Math.floor(number / 9); }
  const sides = [0, 1].map(side => ({
    comfort: zones.slice(side * 3, side * 3 + 3).map(value => COMFORT_LEVELS[Math.floor(value / 3)]),
    support: zones.slice(side * 3, side * 3 + 3).map(value => SUPPORT_LEVELS[value % 3])
  }));
  const line = cover === "naturals" ? 3 : 2, foam = modelOf(line).foam;
  return { sides, line, top: modelOf(line).top, size, foams: [0, 1].map(() => [foam, foam, foam]), version: 1, code: `${chars.slice(0, 3)}-${chars.slice(3)}` };
}

/**
 * @returns { sides, line, top ("smooth" or "quilted"), size, foams, version, code },
 *          or null when the code isn't a bed (wrong length, typo, unknown version)
 */
export function decodeBed(typed) {
  const chars = tidyCode(typed);
  if ([...chars].some(char => !ALPHABET.includes(char))) return null;
  if (chars.length === NINE.body + 1) return decodeNine(chars);
  if (chars.length === V1.body + 1) return decodeV1(chars);
  return null;
}
