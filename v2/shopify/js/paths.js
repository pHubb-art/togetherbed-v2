/**
 * The theme's version of js/shared/paths.js (the build swaps it in). Same paths in, Shopify addresses out.
 * window.tbTheme is written by snippets/tb-globals.liquid: { files, assets } are the Shopify Files and
 * theme-asset base addresses for this store.
 */
import { mapPath } from "./routes.js";

const theme = () => window.tbTheme || { files: "/", assets: "/" };

export function siteUrl(path) {
  if (!path) return "";
  if (/^(https?:)?\/\//.test(path) || path.startsWith("/")) return path;   // already an address (Shopify cart lines)
  const { kind, value } = mapPath(String(path).replace(/^(\.\.?\/)+/, ""));
  if (kind === "file") return theme().files + value;
  if (kind === "data") return theme().assets + value;
  return value;
}
