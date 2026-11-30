/**
 * The pattern: nine characters, like K7M-4Q2-X9B, that describe one whole bed and nothing about a person.
 * It is self-describing, so any page (or a store's screen) can turn it back into the bed with no
 * database: the model (which layers are one full piece and which are zoned blocks), both sides,
 * three zones each (comfort level, support level and comfort foam), the cover and the size.
 *
 * How it's made: every choice becomes a digit, the digits make one number, the number is shuffled
 * so codes don't all start the same way, and it is written in base 32 with letters that can't be
 * mixed up (no I, L, O or U). Eight characters carry the bed and a format version; the ninth is a
 * check character, so a typo almost always reads as "no such bed" instead of a different bed.
 *
 * Versions
 *   1  six characters (XXX-XXX), 2026-11-29: levels, cover and size only. Still decodes.
 *   2  nine characters (XXX-XXX-XXX), 2026-11-30: adds the model and each block's comfort foam.
 * A new material or level gets a new version number; old codes keep decoding exactly as they did.
 * The full spec, with worked examples: /mnt/project-files/build-code/togetherbed-build-code.html
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";
import { lineForBed } from "../fit/bed-lines.js";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const COVERS = ["performance", "naturals"];
const SIZES = ["Q", "K", "X"];
/** Comfort foams each edition offers, in code order (js/fit-page/foams.js keeps the same lists). */
const FOAMS = { performance: ["memory", "hybrid"], naturals: ["latex"] };

/** Which layers are one full piece (S) and which are zoned blocks (Z), bottom up: support, comfort, top. */
export const MODEL_LAYERS = { 1: "SZS", 2: "ZSS", 3: "ZZZ" };

const checkChar = (chars, weights) => ALPHABET[[...chars].reduce((sum, char, index) => sum + ALPHABET.indexOf(char) * weights[index], 0) % 31];

/** What someone typed, tidied: capitals, no spaces or dashes, and the look-alike letters read as digits. */
export const tidyCode = typed => String(typed).toUpperCase().replace(/[\s\-–—.]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");

/* ---------- Version 2: nine characters ---------- */

const V2 = { version: 2, versions: 4, body: 8, weights: [3, 5, 7, 11, 13, 17, 19, 23] };
const SPACE = 1n << 40n;                       // 32^8
const MIX = 0x5DEECE66Dn | 1n;                 // any odd number shuffles 0..2^40 one-to-one
const MIX_BACK = (() => { let x = 1n; for (let i = 0; i < 6; i++) x = (x * (2n - MIX * x)) % SPACE; return (x + SPACE) % SPACE; })();

const foamIndex = (cover, foam, sideIndex) => {
  const list = FOAMS[cover];
  const at = list.indexOf(foam);
  return at >= 0 ? at : sideIndex % list.length;   // same fallback as foamsFor(): sleeper one memory, sleeper two hybrid
};

/**
 * @param bed { sides: [{ comfort: [3 levels], support: [3 levels] }, (second side)], cover, size, line, foams }
 *            line: 1 Fit, 2 Tailored, 3 Bespoke (left out: worked out from the levels).
 *            foams: [[3 foams], [3 foams]] per side, head to foot (left out: each edition's default).
 *            A one-sleeper bed (Twin XL) can pass one side; it is written as both.
 * @returns "K7M-4Q2-X9B", or null if a level isn't one we make
 */
export function encodeBed({ sides, cover = "performance", size = "Q", line, foams }) {
  const both = [sides[0], sides[1] || sides[0]];
  const edition = COVERS.includes(cover) ? cover : "performance";
  const model = line || lineForBed(sides.slice(0, sides[1] ? 2 : 1));
  const sideFoams = [foams?.[0], foams?.[1] || foams?.[0]];
  let number = 0;
  for (const [sideIndex, side] of both.entries()) {
    for (let zone = 0; zone < 3; zone++) {
      const comfort = COMFORT_LEVELS.indexOf(side.comfort[zone]), support = SUPPORT_LEVELS.indexOf(side.support[zone]);
      if (comfort < 0 || support < 0) return null;
      number = number * 18 + (comfort * 3 + support) * 2 + foamIndex(edition, sideFoams[sideIndex]?.[zone], sideIndex);
    }
  }
  number = ((number * 4 + (model - 1)) * 2 + COVERS.indexOf(edition)) * 4 + Math.max(0, SIZES.indexOf(size));
  number = number * V2.versions + V2.version;
  let mixed = (BigInt(number) * MIX) % SPACE, body = "";
  for (let index = 0; index < V2.body; index++) { body = ALPHABET[Number(mixed % 32n)] + body; mixed /= 32n; }
  const code = body + checkChar(body, V2.weights);
  return `${code.slice(0, 3)}-${code.slice(3, 6)}-${code.slice(6)}`;
}

function decodeV2(chars) {
  const body = chars.slice(0, V2.body);
  if (checkChar(body, V2.weights) !== chars[V2.body]) return null;
  const mixed = [...body].reduce((sum, char) => sum * 32n + BigInt(ALPHABET.indexOf(char)), 0n);
  let number = Number((mixed * MIX_BACK) % SPACE);
  if (number % V2.versions !== V2.version) return null;
  number = Math.floor(number / V2.versions);
  const size = SIZES[number % 4]; number = Math.floor(number / 4);
  const cover = COVERS[number % 2]; number = Math.floor(number / 2);
  const line = number % 4 + 1; number = Math.floor(number / 4);
  if (!size || line > 3 || number >= 18 ** 6) return null;
  const cells = [];
  for (let index = 0; index < 6; index++) { cells.unshift(number % 18); number = Math.floor(number / 18); }
  const sides = [0, 1].map(side => {
    const own = cells.slice(side * 3, side * 3 + 3);
    return {
      comfort: own.map(value => COMFORT_LEVELS[Math.floor(value / 6)]),
      support: own.map(value => SUPPORT_LEVELS[Math.floor(value / 2) % 3])
    };
  });
  const foams = [0, 1].map(side => cells.slice(side * 3, side * 3 + 3).map(value => FOAMS[cover][value % 2] || FOAMS[cover][0]));
  if (cover === "naturals" && cells.some(value => value % 2)) return null;   // latex is the only Naturals foam
  return { sides, cover, size, line, layers: MODEL_LAYERS[line], foams, version: 2, code: `${chars.slice(0, 3)}-${chars.slice(3, 6)}-${chars.slice(6)}` };
}

/* ---------- Version 1: six characters (still read, no longer written) ---------- */

const V1 = { version: 1, versions: 10, body: 5, weights: [3, 5, 7, 11, 13] };

function decodeV1(chars) {
  const body = chars.slice(0, V1.body);
  if (checkChar(body, V1.weights) !== chars[V1.body]) return null;
  let number = [...body].reduce((sum, char) => sum * 32 + ALPHABET.indexOf(char), 0);
  if (number % V1.versions !== V1.version) return null;
  number = Math.floor(number / V1.versions);
  const size = SIZES[number % SIZES.length]; number = Math.floor(number / SIZES.length);
  const cover = COVERS[number % COVERS.length]; number = Math.floor(number / COVERS.length);
  if (number >= 9 ** 6) return null;
  const zones = [];
  for (let index = 0; index < 6; index++) { zones.unshift(number % 9); number = Math.floor(number / 9); }
  const sides = [0, 1].map(side => ({
    comfort: zones.slice(side * 3, side * 3 + 3).map(value => COMFORT_LEVELS[Math.floor(value / 3)]),
    support: zones.slice(side * 3, side * 3 + 3).map(value => SUPPORT_LEVELS[value % 3])
  }));
  const line = lineForBed(size === "X" ? [sides[0]] : sides);
  return { sides, cover, size, line, layers: MODEL_LAYERS[line], version: 1, code: `${chars.slice(0, 3)}-${chars.slice(3)}` };
}

/**
 * @returns { sides, cover, size, line, layers, foams (version 2 only), version, code },
 *          or null when the code isn't a bed (wrong length, typo, unknown version)
 */
export function decodeBed(typed) {
  const chars = tidyCode(typed);
  if ([...chars].some(char => !ALPHABET.includes(char))) return null;
  if (chars.length === V2.body + 1) return decodeV2(chars);
  if (chars.length === V1.body + 1) return decodeV1(chars);
  return null;
}
