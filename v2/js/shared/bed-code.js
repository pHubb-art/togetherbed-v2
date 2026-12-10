/**
 * The pattern: nine characters, like NQ1-454-787, that describe one whole bed and nothing about a person.
 * It is self-describing, so any page (or a store's screen) can turn it back into the bed with no
 * database: which of the three beds it is (that sets the top), both sides, three zones each (comfort
 * level, support level and comfort foam), and the size.
 *
 * How it reads (version 4, 2026-12-10), left to right, three groups of three:
 *   N Q 1 - 4 5 4 - 7 8 7
 *   the bed | your side (head, hips, legs) | their side (head, hips, legs)
 *   1st  the bed: H Hybrid, P Performance, N Natural
 *   2nd  the size: Q Queen, K King, T Twin XL, C California King
 *   3rd  a check character, so a typo almost always reads as "no such bed" instead of a different bed
 *   4-9  one character per comfort block. A digit 1-9 is a block in the bed's own foam:
 *        support down (medium 1-3, firm 4-6, extra firm 7-9), comfort across (plush, medium, firm).
 *        5 = firm support, medium comfort. A block in another foam uses the same grid in letters:
 *        A-J (no I) for the first other foam, K-V (no L, O, U) for the second, in FOAMS order.
 *   Letters come from an alphabet with no I, L, O or U, so nothing can be misread.
 * Patrick asked for this on 2026-12-10 so each character means one thing; versions 2 and 3 were
 * packed, shuffled base 32, where no single character meant anything.
 *
 * Versions
 *   1  six characters (XXX-XXX), 2026-11-29: levels, cover and size only. Still decodes.
 *   2  nine characters (XXX-XXX-XXX), 2026-11-30: the old lineup (Fit, Tailored, Bespoke), an edition and
 *      two foams per edition. Still decodes: a Naturals code opens as Natural, a Performance code as
 *      Performance (or Hybrid when every block was hybrid foam).
 *   3  nine characters, 2026-12-02: the lineup by foam. The bed (Hybrid, Performance, Natural) sets the top,
 *      and every comfort block can be any of the three foams, so foams can be swapped across beds.
 *      Packed and shuffled. Still decodes.
 *   4  nine characters, 2026-12-10: the readable layout above. Same contents as version 3.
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
 * @returns "NQ1-454-787", or null if a level isn't one we make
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

/* ---------- Version 4: readable, one character per thing ---------- */

const V4 = {
  beds: { H: 1, P: 2, N: 3 },
  sizes: { Q: "Q", K: "K", T: "X", C: "C" },          // the code says T for Twin XL; inside the site it is X
  letters: ["ABCDEFGHJ", "KMNPQRSTV"],               // the two other foams, in FOAMS order
  weights: [3, 5, 7, 11, 13, 17, 19, 23]             // over every character except the check (3rd)
};
const bedLetter = line => Object.keys(V4.beds).find(letter => V4.beds[letter] === line);
const sizeLetter = size => Object.keys(V4.sizes).find(letter => V4.sizes[letter] === size);
const otherFoams = own => FOAMS.filter(foam => foam !== own);
const v4Check = chars => checkChar(chars.slice(0, 2) + chars.slice(3), V4.weights);

/** One comfort block as one character: digit 1-9 in the bed's own foam, a letter in another foam. */
function blockChar(comfort, support, foam, own) {
  const cell = support * 3 + comfort;                // 0-8: support down, comfort across
  if (!foam || foam === own) return String(cell + 1);
  const set = otherFoams(own).indexOf(foam);
  return set < 0 ? null : V4.letters[set][cell];
}

/**
 * @param bed { sides: [{ comfort: [3 levels], support: [3 levels] }, (second side)], line, size, foams }
 *            line: 1 Hybrid, 2 Performance, 3 Natural (left out: Performance).
 *            foams: [[3 foams], [3 foams]] per side, head to foot (left out: the bed's own foam).
 *            A one-sleeper bed (Twin XL) can pass one side; it is written as both.
 * @returns "NQ1-454-787", or null if a level or foam isn't one we make
 */
export function encodeBed({ sides, size = "Q", line = 2, foams }) {
  const both = [sides[0], sides[1] || sides[0]];
  const model = MODELS[line] ? line : 2, own = MODELS[model].foam;
  const sideFoams = [foams?.[0], foams?.[1] || foams?.[0]];
  let blocks = "";
  for (const [sideIndex, side] of both.entries()) {
    for (let zone = 0; zone < 3; zone++) {
      const comfort = COMFORT_LEVELS.indexOf(side.comfort[zone]), support = SUPPORT_LEVELS.indexOf(side.support[zone]);
      if (comfort < 0 || support < 0) return null;
      const char = blockChar(comfort, support, sideFoams[sideIndex]?.[zone], own);
      if (!char) return null;
      blocks += char;
    }
  }
  const head = bedLetter(model) + (sizeLetter(size) || "Q");
  return dashed(head + v4Check(head + "_" + blocks) + blocks);
}

function decodeV4(chars) {
  const line = V4.beds[chars[0]], size = V4.sizes[chars[1]];
  if (!line || !size || v4Check(chars) !== chars[2]) return null;
  const own = MODELS[line].foam, others = otherFoams(own), cells = [];
  for (const char of chars.slice(3)) {
    if (/[1-9]/.test(char)) { cells.push([Number(char) - 1, own]); continue; }
    const set = V4.letters.findIndex(letters => letters.includes(char));
    if (set < 0) return null;
    cells.push([V4.letters[set].indexOf(char), others[set]]);
  }
  const sides = [0, 1].map(side => {
    const own3 = cells.slice(side * 3, side * 3 + 3);
    return { comfort: own3.map(([cell]) => COMFORT_LEVELS[cell % 3]), support: own3.map(([cell]) => SUPPORT_LEVELS[Math.floor(cell / 3)]) };
  });
  const foams = [0, 1].map(side => cells.slice(side * 3, side * 3 + 3).map(([, foam]) => foam));
  return { sides, line, top: modelOf(line).top, size, foams, version: 4, code: dashed(chars) };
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
  if (chars.length === NINE.body + 1) return decodeV4(chars) || decodeNine(chars);
  if (chars.length === V1.body + 1) return decodeV1(chars);
  return null;
}
