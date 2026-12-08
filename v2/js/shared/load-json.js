/** Load a JSON content file. Paths are written from the v2 folder, like "data/beds.json". */
import { siteUrl } from "./paths.js";

export async function loadJson(path) {
  const response = await fetch(siteUrl(path));
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.json();
}
