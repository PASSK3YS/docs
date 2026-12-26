// Run after npm run build. Set CHROME_BIN for the optional browser check.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { pathToFileURL } = require("node:url");

const destination = "https://snthemes.colfer.net/builder/";
const legacy = "tools/standard-notes-theme-builder";
const page = path => require.resolve("../dist/" + path + "/index.html");

test("old builder bookmarks redirect without JavaScript and have a fallback", () => {
  const html = readFileSync(page(legacy), "utf8");
  assert.ok(html.includes(`<meta http-equiv="refresh" content="0;url=${destination}">`));
  assert.ok(html.includes(`<link rel="canonical" href="${destination}">`));
  assert.ok(html.includes(`<a href="${destination}">`));
  assert.doesNotMatch(html, /<script|<iframe|id="studio"/);
});

test("all three docs links go directly to the standalone builder", () => {
  for (const path of ["tools", "tools/standard-notes-themes", "docs/create-a-standard-notes-theme"]) {
    const html = readFileSync(page(path), "utf8");
    assert.ok(html.includes(`href="${destination}"`), path);
    assert.ok(!html.includes("standard-notes-theme-builder/"), path);
  }
});

test("the browser follows the legacy redirect", {
  skip: !process.env.CHROME_BIN && "set CHROME_BIN to run Chromium checks",
}, async t => {
  const { chromium } = require("playwright-core");
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  t.after(() => browser.close());
  const tab = await browser.newPage({ javaScriptEnabled: false });
  await tab.route(destination, route => route.fulfill({ contentType: "text/html", body: "Builder" }));
  await tab.goto(pathToFileURL(page(legacy)).href);
  await tab.waitForURL(destination, { timeout: 5000 });
});
