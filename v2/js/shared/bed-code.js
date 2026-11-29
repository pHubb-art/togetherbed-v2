/**
 * The bed code: six characters, like K7M-4Q2, that describe one whole bed and nothing about a person.
 * It is self-describing, so any page (or a store's screen) can turn it back into the bed with no
 * database: both sides, three zones each (comfort and support level), the top, and the size.
 *
 * How it's made: every choice becomes a digit, the digits make one number, and that number is
 * written in base 32 with letters that can't be mixed up (no I, L, O or U). Five characters
 * carry the bed and a format version; the sixth is a check character, so a typo almost always
 * reads as "no such bed" instead of a different bed.
 * Version 1 covers the three comfort and three support levels we make today. A new material or
 * level gets a new version number; old codes keep decoding exactly as they did.
 */
import { COMFORT_LEVELS, SUPPORT_LEVELS } from "../fit/constants.js";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const COVERS = ["performance", "naturals"];
const SIZES = ["Q", "K", "X"];
const VERSION = 1, VERSIONS = 10, BODY = 5, WEIGHTS = [3, 5, 7, 11, 13];

const checkChar = chars => ALPHABET[[...chars].reduce((sum, char, index) => sum + ALPHABET.indexOf(char) * WEIGHTS[index], 0) % 31];

/**
 * @param bed { sides: [{ comfort: [3 levels], support: [3 levels] }, (second side)], cover, size }
 *            A one-sleeper bed (Twin XL) can pass one side; it is written as both.
 * @returns "K7M-4Q2", or null if a level isn't one we make
 */
export function encodeBed({ sides, cover = "performance", size = "Q" }) {
  const both = [sides[0], sides[1] || sides[0]];
  let number = 0;
  for (const side of both) {
    for (let zone = 0; zone < 3; zone++) {
      const comfort = COMFORT_LEVELS.indexOf(side.comfort[zone]), support = SUPPORT_LEVELS.indexOf(side.support[zone]);
      if (comfort < 0 || support < 0) return null;
      number = number * 9 + comfort * 3 + support;
    }
  }
  number = (number * COVERS.length + Math.max(0, COVERS.indexOf(cover))) * SIZES.length + Math.max(0, SIZES.indexOf(size));
  number = number * VERSIONS + VERSION;
  let body = "";
  for (let index = 0; index < BODY; index++) { body = ALPHABET[number % 32] + body; number = Math.floor(number / 32); }
  const code = body + checkChar(body);
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

/** What someone typed, tidied: capitals, no spaces or dashes, and the look-alike letters read as digits. */
export const tidyCode = typed => String(typed).toUpperCase().replace(/[\s\-–—.]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");

/**
 * @returns { sides, cover, size, code } or null when the code isn't a bed (wrong length, typo, unknown version)
 */
export function decodeBed(typed) {
  const chars = tidyCode(typed);
  if (chars.length !== BODY + 1 || [...chars].some(char => !ALPHABET.includes(char))) return null;
  const body = chars.slice(0, BODY);
  if (checkChar(body) !== chars[BODY]) return null;
  let number = [...body].reduce((sum, char) => sum * 32 + ALPHABET.indexOf(char), 0);
  if (number % VERSIONS !== VERSION) return null;
  number = Math.floor(number / VERSIONS);
  const size = SIZES[number % SIZES.length]; number = Math.floor(number / SIZES.length);
  const cover = COVERS[number % COVERS.length]; number = Math.floor(number / COVERS.length);
  if (number >= 9 ** 6) return null;
  const zones = [];
  for (let index = 0; index < 6; index++) { zones.unshift(number % 9); number = Math.floor(number / 9); }
  const sides = [0, 1].map(side => ({
    comfort: zones.slice(side * 3, side * 3 + 3).map(value => COMFORT_LEVELS[Math.floor(value / 3)]),
    support: zones.slice(side * 3, side * 3 + 3).map(value => SUPPORT_LEVELS[value % 3])
  }));
  return { sides, cover, size, code: `${chars.slice(0, 3)}-${chars.slice(3)}` };
}
