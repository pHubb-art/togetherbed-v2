/**
 * The pattern: a short code, like NQ1H-232-343-BH, that describes one whole bed and nothing about a person.
 * It is self-describing, so any page (or a store's screen) can turn it back into the bed with no database.
 *
 * How it reads (version 5, Patrick 2026-12-10): left to right, every character means one thing.
 *   N Q 1 M - 2 3 2 - 3 4 3 - B G
 *   1  the bed (sets the top): N Natural, P Performance, H Hybrid
 *   2  the size: Q Queen, K King, T Twin XL, C California King
 *   3  the build, which says how the layers are cut and so how long the rest is:
 *        1 quad pocket coils in six zones, comfort split by side (one piece per side)  -> 2 comfort characters
 *        2 quad pocket coils in six zones, one full comfort sheet                     -> 1 comfort character
 *        3 quad pocket coils in six zones, comfort in six zones (foams can mix)       -> 6 comfort characters
 *      New support systems or extra layers get new build characters.
 *   4  a check character: one wrong character almost always reads as "no such bed"
 *   then support, one digit per zone: first side head, hips, legs, then the second side.
 *      Levels 1-5, higher is firmer: today 2 medium, 3 firm, 4 extra firm.
 *   then comfort, one character per piece from the foam x feel chart (COMFORT_CHART):
 *      a row per foam, a column per level 1-5 (today 2 plush, 3 medium, 4 firm).
 *      natural latex foam A B C D E, memory foam F G H J K, hybrid foam M N P Q R,
 *      next foams S T V W X and Y Z 0 1 2 (reserved).
 * Lengths: 11 (full sheet), 12 (split, today's), 16 (six comfort zones). Letters skip I, L, O and U.
 *
 * Older versions still decode (and the lookup page shows the bed's new pattern):
 *   1  six characters (XXX-XXX), 2026-11-29.
 *   2  nine characters, 2026-11-30, the retired three-model lineup.
 *   3  nine characters, 2026-12-02, packed and shuffled: no single character meant anything.
 * Never reuse a letter or a number. Full spec: /mnt/project-files/build-code/togetherbed-build-code.html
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
 * @returns a nine-character packed code (no longer written by the site)
 */
function encodeV3({ sides, size = "Q", line = 2, foams }) {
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

/* ---------- Version 5: readable, one character per thing ---------- */

const LEVEL_OF = { Plush: 2, Medium: 3, Firm: 4 };                       // comfort feels on the 1-5 scale
const SUPPORT_OF = { Medium: 2, Firm: 3, "Extra Firm": 4 };              // support levels on the 1-5 scale
const COMFORT_BY_LEVEL = Object.fromEntries(Object.entries(LEVEL_OF).map(([name, level]) => [level, name]));
const SUPPORT_BY_LEVEL = Object.fromEntries(Object.entries(SUPPORT_OF).map(([name, level]) => [level, name]));
/** Comfort chart: a row of five characters per foam, levels 1-5. Never reorder; new foams take the next row. */
export const COMFORT_CHART = { latex: "ABCDE", memory: "FGHJK", hybrid: "MNPQR" };
const BEDS = { N: 3, P: 2, H: 1 };
const SIZE_LETTERS = { Q: "Q", K: "K", T: "X", C: "C" };                 // T on the code is Twin XL, X inside the site
export const BUILDS = {
  1: { comfort: "split", pieces: 2 },
  2: { comfort: "full", pieces: 1 },
  3: { comfort: "zoned", pieces: 6 }
};
const WEIGHTS = Array.from({ length: 16 }, (_, index) => index + 1);
const v5Check = chars => ALPHABET[[...chars.slice(0, 3) + chars.slice(4)].reduce((sum, char, index) => sum + ALPHABET.indexOf(char) * WEIGHTS[index], 0) % 31];
const keyOf = (table, value) => Object.keys(table).find(key => table[key] === value);
const groups = chars => [chars.slice(0, 4), chars.slice(4, 7), chars.slice(7, 10), chars.slice(10)].map((group, index) =>
  index === 3 && group.length === 6 ? `${group.slice(0, 3)}-${group.slice(3)}` : group).filter(Boolean).join("-");

/**
 * @param bed { sides: [{ comfort: [3 feels], support: [3 levels] }, (second side)], line, size, foams, comfortShape }
 *            line: 1 Hybrid, 2 Performance, 3 Natural (left out: Performance).
 *            foams: [[3 foams], [3 foams]] per side, head to foot (left out: the bed's own foam).
 *            comfortShape: "split", "full" or "zoned"; left out, the shortest that holds the bed
 *            (split when each side's comfort is one feel and one foam, else zoned).
 *            A one-sleeper bed (Twin XL) can pass one side; it is written as both.
 * @returns "NQ1H-232-343-BH", or null if a level, foam or shape doesn't fit the bed
 */
export function encodeBed({ sides, size = "Q", line = 2, foams, comfortShape }) {
  const both = [sides[0], sides[1] || sides[0]];
  const model = MODELS[line] ? line : 2, own = MODELS[model].foam;
  const sideFoams = [0, 1].map(index => [0, 1, 2].map(zone => (foams?.[index] || foams?.[0])?.[zone] || own));
  const support = both.flatMap(side => side.support.map(level => SUPPORT_OF[level]));
  const pieces = both.map((side, index) => side.comfort.map((feel, zone) => {
    const row = COMFORT_CHART[sideFoams[index][zone]], level = LEVEL_OF[feel];
    return row && level ? row[level - 1] : null;
  }));
  if (support.some(level => !level) || pieces.flat().some(piece => !piece)) return null;
  const evenSide = side => side.every(piece => piece === side[0]);
  const shape = comfortShape || (pieces.every(evenSide) ? "split" : "zoned");
  let comfort;
  if (shape === "zoned") comfort = pieces.flat().join("");
  else if (shape === "split" && pieces.every(evenSide)) comfort = pieces[0][0] + pieces[1][0];
  else if (shape === "full" && pieces.flat().every(piece => piece === pieces[0][0])) comfort = pieces[0][0];
  else return null;
  const build = keyOf(Object.fromEntries(Object.entries(BUILDS).map(([key, value]) => [key, value.comfort])), shape);
  const head = keyOf(BEDS, model) + (keyOf(SIZE_LETTERS, size) || "Q") + build;
  const body = head + "_" + support.join("") + comfort;
  return groups(head + v5Check(body) + body.slice(4));
}

function decodeV5(chars) {
  const line = BEDS[chars[0]], size = SIZE_LETTERS[chars[1]], build = BUILDS[chars[2]];
  if (!line || !size || !build || chars.length !== 10 + build.pieces || v5Check(chars) !== chars[3]) return null;
  const support = [...chars.slice(4, 10)].map(digit => SUPPORT_BY_LEVEL[digit]);
  if (support.some(level => !level)) return null;
  const read = char => {
    for (const [foam, row] of Object.entries(COMFORT_CHART)) if (row.includes(char)) return { foam, feel: COMFORT_BY_LEVEL[row.indexOf(char) + 1] };
    return null;
  };
  const comfort = [...chars.slice(10)].map(read);
  if (comfort.some(piece => !piece?.feel)) return null;
  const zoneOf = (side, zone) => build.pieces === 6 ? comfort[side * 3 + zone] : build.pieces === 2 ? comfort[side] : comfort[0];
  const sides = [0, 1].map(side => ({ comfort: [0, 1, 2].map(zone => zoneOf(side, zone).feel), support: support.slice(side * 3, side * 3 + 3) }));
  const foams = [0, 1].map(side => [0, 1, 2].map(zone => zoneOf(side, zone).foam));
  return { sides, line, top: modelOf(line).top, size, foams, comfortShape: build.comfort, version: 5, code: groups(chars) };
}

/** The same bed written the old packed way (version 3). Kept only so the tests can make old codes. */
export const encodeBedV3 = encodeV3;

/**
 * @returns { sides, line, top ("smooth" or "quilted"), size, foams, version, code },
 *          or null when the code isn't a bed (wrong length, typo, unknown version)
 */
export function decodeBed(typed) {
  const chars = tidyCode(typed);
  if ([...chars].some(char => !ALPHABET.includes(char))) return null;
  if ([11, 12, 16].includes(chars.length)) return decodeV5(chars);
  if (chars.length === NINE.body + 1) return decodeNine(chars);
  if (chars.length === V1.body + 1) return decodeV1(chars);
  return null;
}
