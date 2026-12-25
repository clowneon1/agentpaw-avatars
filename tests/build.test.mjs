import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { PNG } from "pngjs";
import { build, gridOf } from "../scripts/build.mjs";

const META = {
  name: "Fox", categories: ["animals", "pets"], tags: ["forest"], description: "A small fox.",
  author: "someone", license: "CC0-1.0", version: 1,
};

/** A sheet of 16 x 16 frames with a dot of this colour in the first one. */
function sheet({ red = 255, width = 128, height = 144, fill = false } = {}) {
  const png = new PNG({ width, height });
  if (fill) png.data.fill(255);
  else if (red !== null) png.data.set([red, 0, 0, 255], 0);
  return PNG.sync.write(png);
}

function repo(t, id = "fox", meta = META, png = sheet()) {
  const root = mkdtempSync(join(tmpdir(), "avatars-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "avatars", id), { recursive: true });
  writeFileSync(join(root, "categories.json"), JSON.stringify([{ id: "animals", name: "Animals" }, { id: "pets", name: "Pets" }]));
  writeFileSync(join(root, "avatars", id, "avatar.json"), JSON.stringify(meta));
  writeFileSync(join(root, "avatars", id, "sheet.png"), png);
  return root;
}

test("the grids match the app's", () => {
  assert.deepEqual(gridOf(3072, 3744), { frameWidth: 192, frameHeight: 208, columns: 16, rows: 18 });
  assert.deepEqual(gridOf(3072, 1872), { frameWidth: 192, frameHeight: 208, columns: 16, rows: 9 });
  assert.deepEqual(gridOf(1536, 1872), { frameWidth: 192, frameHeight: 208, columns: 8, rows: 9 });
  assert.throws(() => gridOf(1000, 1000));
  assert.throws(() => gridOf(8, 9));
});

test("build writes the catalog and preview, then check passes", (t) => {
  const root = repo(t);
  assert.equal(build(root, { check: true }).errors.length, 2);
  assert.ok(!existsSync(join(root, "catalog.json")), "check writes nothing");
  assert.deepEqual(build(root).errors, []);
  const catalog = JSON.parse(readFileSync(join(root, "catalog.json"), "utf8"));
  assert.equal(catalog.avatars[0].id, "fox");
  assert.deepEqual(catalog.avatars[0].categories, ["animals", "pets"]);
  assert.match(catalog.avatars[0].sheet.sha256, /^[0-9a-f]{64}$/);
  const preview = PNG.sync.read(readFileSync(join(root, "avatars/fox/preview.png")));
  assert.deepEqual([preview.width, preview.height, preview.data[0]], [16, 16, 255]);
  assert.deepEqual(build(root, { check: true }).errors, []);
});

test("a changed sheet needs a higher version", (t) => {
  const root = repo(t);
  build(root);
  writeFileSync(join(root, "avatars/fox/sheet.png"), sheet({ red: 100 }));
  assert.match(build(root).errors[0], /raise version above 1/);
  writeFileSync(join(root, "avatars/fox/avatar.json"), JSON.stringify({ ...META, version: 2 }));
  assert.deepEqual(build(root).errors, []);
});

for (const [what, id, meta, png, error] of [
  ["an unknown category", "fox", { ...META, categories: ["animals", "cars"] }, sheet(), /categories must be/],
  ["no category", "fox", { ...META, categories: [] }, sheet(), /categories must be/],
  ["a repeated category", "fox", { ...META, categories: ["pets", "pets"] }, sheet(), /categories must be/],
  ["a category that is not a list", "fox", { ...META, categories: "pets" }, sheet(), /categories must be/],
  ["a misspelt field", "fox", { ...META, tag: [] }, sheet(), /unknown field "tag"/],
  ["a missing license", "fox", { ...META, license: undefined }, sheet(), /license must be/],
  ["a bad folder name", "Red_Fox", META, sheet(), /folder name/],
  ["an app name", "slime", META, sheet(), /used by the app/],
  ["a wrong size", "fox", META, sheet({ width: 100 }), /it must be/],
  ["an empty first frame", "fox", META, sheet({ red: null }), /empty/],
  ["a solid background", "fox", META, sheet({ fill: true }), /transparent/],
  ["a file that is not a PNG", "fox", META, Buffer.from("hello"), /avatars\/fox/],
]) {
  test(`${what} is refused and nothing is written`, (t) => {
    const root = repo(t, id, meta, png);
    assert.match(build(root).errors.join("\n"), error);
    assert.ok(!existsSync(join(root, "catalog.json")));
  });
}

test("the README's steps use commands that exist, and its links to headings work", () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  const readme = read("README.md"), { scripts } = JSON.parse(read("package.json"));
  for (const [, name] of readme.matchAll(/npm run ([\w-]+)/g)) assert.ok(scripts[name], name);
  const headings = [...readme.matchAll(/^#+ (.+?)\r?$/gm)].map((m) => `#${m[1].toLowerCase().replaceAll(" ", "-")}`);
  for (const [, to] of readme.matchAll(/\]\((#[^)]+)\)/g)) assert.ok(headings.includes(to), to);
  assert.ok(headings.includes("#send-it-in"), "agentpaw's README links here");
});
