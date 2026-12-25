// Checks every avatar, cuts its preview.png from the sheet, and writes catalog.json, the one
// file the app reads. `--check` writes nothing and fails if anything is out of date.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PNG } from "pngjs";

export const BASE_URL = "https://raw.githubusercontent.com/clowneon1/agentpaw-avatars/main";
const MAX_SHEET_BYTES = 20 * 1024 * 1024; // the app's own limit
const LICENSES = ["CC0-1.0", "CC-BY-4.0", "MIT"];
const FIELDS = ["name", "categories", "tags", "description", "author", "license", "version"];
// Ids the app uses itself: the characters it ships, and older ones it replaces.
const RESERVED = [
  "bundled", "mochi", "slime", "clad", "puppy", "fluffy-dog", "pixel-slime", "byte-ghost",
  "bolt-bot", "pip-penguin", "claude",
];

const validId = (id) => typeof id === "string" && id.length <= 40 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);
const isText = (v, max) => typeof v === "string" && v.trim() !== "" && v.length <= max;
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

/** The grid of a sheet, by the same rules as the app (avatar.rs, grid_of). */
export function gridOf(width, height) {
  for (const [columns, rows] of [[16, 18], [16, 9]]) {
    if (width === columns * 192 && height === rows * 208) return { frameWidth: 192, frameHeight: 208, columns, rows };
  }
  const [frameWidth, frameHeight] = [width / 8, height / 9];
  if (!Number.isInteger(frameWidth) || !Number.isInteger(frameHeight) || frameWidth < 16 || frameHeight < 16) {
    throw new Error(`sheet.png is ${width}x${height}; it must be 3072x3744, 3072x1872, or 8 columns by 9 rows of equal frames`);
  }
  return { frameWidth, frameHeight, columns: 8, rows: 9 };
}

/** What is wrong with an avatar.json, as a list of messages. */
export function problemsIn(meta, categoryIds) {
  if (meta === null || typeof meta !== "object" || Array.isArray(meta)) return ["avatar.json must be an object"];
  const out = [];
  for (const key of Object.keys(meta)) if (!FIELDS.includes(key)) out.push(`unknown field "${key}"`);
  if (!isText(meta.name, 40)) out.push("name must be 1 to 40 characters");
  const picked = meta.categories;
  if (!Array.isArray(picked) || picked.length === 0 || new Set(picked).size !== picked.length || !picked.every((c) => categoryIds.includes(c))) {
    out.push(`categories must be a list of one or more different ids from: ${categoryIds.join(", ")}`);
  }
  if (!Array.isArray(meta.tags) || meta.tags.length > 8 || !meta.tags.every(validId)) {
    out.push("tags must be a list of up to 8 lowercase words");
  }
  if (!isText(meta.description, 400)) out.push("description must be 1 to 400 characters");
  if (!isText(meta.author, 60)) out.push("author must be 1 to 60 characters");
  if (!LICENSES.includes(meta.license)) out.push(`license must be one of: ${LICENSES.join(", ")}`);
  if (!Number.isInteger(meta.version) || meta.version < 1) out.push("version must be a whole number from 1");
  return out;
}

/** The first idle frame (top left), which is what the gallery shows. */
function cutPreview(sheet, { frameWidth, frameHeight }) {
  const frame = new PNG({ width: frameWidth, height: frameHeight });
  PNG.bitblt(sheet, frame, 0, 0, frameWidth, frameHeight, 0, 0);
  let clear = false;
  let drawn = false;
  for (let i = 3; i < frame.data.length; i += 4) {
    if (frame.data[i] === 0) clear = true;
    else drawn = true;
  }
  if (!drawn) throw new Error("the first frame of sheet.png is empty");
  if (!clear) throw new Error("sheet.png needs a transparent background");
  return frame;
}

function samePicture(path, frame) {
  if (!existsSync(path)) return false;
  const old = PNG.sync.read(readFileSync(path));
  return old.width === frame.width && old.height === frame.height && old.data.equals(frame.data);
}

/** Builds (or with `check` only compares) everything under `root`. Returns { errors, catalog }. */
export function build(root, { check = false } = {}) {
  const errors = [];
  const categories = readJson(join(root, "categories.json"));
  const categoryIds = categories.map((c) => c.id);
  if (!categories.every((c) => validId(c.id) && isText(c.name, 40)) || new Set(categoryIds).size !== categoryIds.length) {
    return { errors: ["categories.json: every category needs its own id and a name"], catalog: null };
  }
  const catalogPath = join(root, "catalog.json");
  const oldText = existsSync(catalogPath) ? readFileSync(catalogPath, "utf8") : null;
  const published = new Map((oldText ? JSON.parse(oldText).avatars : []).map((a) => [a.id, a]));

  const avatars = [];
  const previews = [];
  const folders = readdirSync(join(root, "avatars"), { withFileTypes: true }).filter((e) => e.isDirectory());
  for (const id of folders.map((e) => e.name).sort()) {
    const dir = join(root, "avatars", id);
    const fail = (message) => errors.push(`avatars/${id}: ${message}`);
    try {
      if (!validId(id)) throw new Error("the folder name may use only a-z, 0-9 and single dashes, up to 40");
      if (RESERVED.includes(id)) throw new Error("this name is used by the app itself");
      const meta = readJson(join(dir, "avatar.json"));
      const problems = problemsIn(meta, categoryIds);
      if (problems.length > 0) {
        problems.forEach(fail);
        continue;
      }
      const bytes = readFileSync(join(dir, "sheet.png"));
      if (bytes.length > MAX_SHEET_BYTES) throw new Error("sheet.png is larger than 20 MB");
      const sheet = PNG.sync.read(bytes);
      const grid = gridOf(sheet.width, sheet.height);
      const frame = cutPreview(sheet, grid);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const before = published.get(id);
      if (before && before.sheet.sha256 !== sha256 && meta.version <= before.version) {
        throw new Error(`sheet.png changed: raise version above ${before.version}`);
      }
      previews.push([id, join(dir, "preview.png"), frame]);
      avatars.push({
        id,
        ...Object.fromEntries(FIELDS.map((key) => [key, meta[key]])),
        preview: `${BASE_URL}/avatars/${id}/preview.png`,
        sheet: { url: `${BASE_URL}/avatars/${id}/sheet.png`, bytes: bytes.length, sha256, ...grid },
      });
    } catch (e) {
      fail(e.message);
    }
  }
  if (errors.length > 0) return { errors, catalog: null };

  const catalog = { format: "agentpaw-catalog", version: 1, categories, avatars };
  const text = JSON.stringify(catalog, null, 2) + "\n";
  for (const [id, path, frame] of previews) {
    if (samePicture(path, frame)) continue;
    if (check) errors.push(`avatars/${id}: preview.png is out of date, run "npm run build"`);
    else writeFileSync(path, PNG.sync.write(frame));
  }
  if (text !== oldText) {
    if (check) errors.push('catalog.json is out of date, run "npm run build"');
    else writeFileSync(catalogPath, text);
  }
  return { errors, catalog };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const { errors, catalog } = build(root, { check: process.argv.includes("--check") });
  errors.forEach((e) => console.error(e));
  if (errors.length > 0) process.exit(1);
  console.log(`${catalog.avatars.length} avatars, ${catalog.categories.length} categories: OK`);
}
