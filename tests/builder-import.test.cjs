const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

const source = readFileSync(require.resolve("../assets/builder.js"), "utf8");
function importer() {
  const nodes = {};
  const el = id => nodes[id] ??= { querySelector: () => el("filename"), focus() {} };
  const dialog = el("theme-import");
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  const applied = [];
  // CSS parsing and rendering are covered in the Chromium integration test.
  const init = runInNewContext(source + "\nhasThemeRules = () => true; setupThemeImport");
  init(el, 65536, JSON.parse, (patch, css) => applied.push([patch, css]));
  el("quick-import").onclick();
  function load(name, text, id = "css-file") {
    const input = el(id);
    input.files = [{ name, size: text.length, text: async () => text }];
    return input.onchange({ target: input });
  }
  return { el, dialog, applied, load };
}

test("CSS upload and paste apply the same editable text only after confirmation", async () => {
  const { el, dialog, applied, load } = importer();
  const css = ":root { --sn-stylekit-info-color: #f09; }";
  await load("test.CSS", css);
  assert.equal(el("import-code").value, css);
  assert.equal(applied.length, 0);
  el("apply-css").onclick();
  assert.equal(dialog.open, false);
  el("load-project").onclick();
  assert.equal(el("import-code").value, "");
  el("import-code").value = css;
  el("apply-css").onclick();
  assert.deepEqual(applied.map(([patch, flag]) => [patch.customCSS, flag]), [[css, true], [css, true]]);
});

test("invalid, empty and oversized input leave the current design untouched", async () => {
  const { el, dialog, applied, load } = importer();
  await load("old.css", "body{color:red}");
  await load("wrong.txt", "body{}");
  assert.equal(el("import-code").value, "");
  assert.match(el("import-error").textContent, /css file/);
  for (const value of ["  ", "x".repeat(65537)]) {
    el("import-code").value = value;
    el("apply-css").onclick();
    assert.ok(el("import-error").textContent);
  }
  await load("broken.json", "bad", "project-file");
  assert.match(el("import-error").textContent, /JSON/);
  assert.ok(dialog.open);
  assert.equal(applied.length, 0);
  await load("test.json", '{"name":"Theme"}', "project-file");
  assert.deepEqual(applied, [[{ name: "Theme" }, false]]);
});

test("a cancelled file read cannot overwrite the next dialog", async () => {
  const { el, load } = importer();
  const reading = load("cancel.css", "body{color:red}");
  el("close-import").onclick();
  el("quick-import").onclick();
  await reading;
  assert.equal(el("import-code").value, "");
});
