const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const fflate = require("fflate");

test("desktop loads the same stylesheet as web and mobile", () => {
  const script = readFileSync(require.resolve("../assets/builder.js"), "utf8");
  const createBundle = runInNewContext(script + "\ncreateThemeBundle", { fflate, URL });
  const folder = new URL("https://example.org/sea-glass/");
  const css = "body { color: teal; }";
  const icon = {
    type: "circle",
    background_color: "#83e6c3",
    foreground_color: "#000000",
    border_color: "#3e445c",
  };
  const hosted = fflate.unzipSync(createBundle(css, "Sea Glass", "abc", folder, icon));
  assert.deepEqual(Object.keys(hosted).sort(), ["ext.json", "theme.css", "theme.zip"]);
  const manifest = JSON.parse(fflate.strFromU8(hosted["ext.json"]));
  assert.deepEqual(manifest.dock_icon, icon);
  assert.equal(manifest.url, folder + "theme.css");
  assert.equal(manifest.download_url, folder + "theme.zip");
  assert.equal(manifest.latest_url, folder + "ext.json");
  assert.equal(fflate.strFromU8(hosted["theme.css"]), css);

  const installed = fflate.unzipSync(hosted["theme.zip"]);
  assert.deepEqual(installed["ext.json"], hosted["ext.json"]);
  const pkg = JSON.parse(fflate.strFromU8(installed["package.json"]));
  assert.equal(pkg.version, manifest.version);
  assert.equal(pkg.sn.main, "theme.css");
  assert.deepEqual(installed[pkg.sn.main], hosted["theme.css"]);
});

test("hosting ZIP preserves the theme name and handles unsafe filenames", () => {
  const script = readFileSync(require.resolve("../assets/builder.js"), "utf8");
  const filename = runInNewContext(script + "\nhostingZipFilename");
  assert.equal(filename(" Sea Glass "), "Sea Glass.zip");
  assert.equal(filename("夜空 🌙"), "夜空 🌙.zip");
  assert.equal(filename("Day/Night"), "Day-Night.zip");
  assert.equal(filename("CON"), "_CON.zip");
  assert.equal(filename("  "), "My theme.zip");
});
