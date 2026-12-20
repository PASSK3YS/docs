const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const script = readFileSync(require.resolve("../assets/theme.js"), "utf8");

function storage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

function page(localStorage, sessionStorage = storage()) {
  const window = new EventTarget();
  const document = new EventTarget();
  const root = (document.documentElement = { dataset: {}, style: {} });
  const toggle = { setAttribute: (key, value) => (toggle[key] = value) };
  document.querySelector = () => null;
  runInNewContext(script, { localStorage, sessionStorage, window, document });
  const initial = root.style.colorScheme;
  document.querySelector = () => toggle;
  document.dispatchEvent(new Event("DOMContentLoaded"));
  return {
    initial,
    check(theme) {
      assert.equal(root.dataset.theme, theme);
      assert.equal(root.style.colorScheme, theme);
      assert.equal(
        toggle["aria-label"],
        theme === "light" ? "Switch to dark mode" : "Switch to light mode",
      );
    },
    click() {
      const e = new Event("click");
      Object.defineProperty(e, "target", { value: { closest: () => toggle } });
      document.dispatchEvent(e);
    },
    restore() {
      window.dispatchEvent(
        Object.assign(new Event("pageshow"), { persisted: true }),
      );
    },
    update(key) {
      window.dispatchEvent(Object.assign(new Event("storage"), { key }));
    },
  };
}

test("new pages and Back/Forward use the latest saved mode", () => {
  const local = storage();
  const home = page(local);
  home.check("dark");
  home.click();
  home.check("light");
  const guide = page(local);
  assert.equal(guide.initial, "light");
  guide.click();
  home.restore();
  home.check("dark");
  home.click();
  guide.restore();
  guide.check("light");
});
test("a tab follows another tab's changes and storage resets", () => {
  const local = storage(),
    first = page(local),
    second = page(local);
  first.click();
  second.update("theme");
  second.check("light");
  local.removeItem("theme");
  second.update(null);
  second.check("dark");
});
test("a tab can remember a theme when persistent writes fail", () => {
  const local = storage(),
    session = storage();
  local.setItem = () => {
    throw new Error("storage denied");
  };
  page(local, session).click();
  page(local, session).check("light");
});
