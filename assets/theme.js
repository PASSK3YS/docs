(() => {
  const root = document.documentElement;
  const key = "theme";
  const fallback = "docs-tab-theme";

  function readTheme() {
    // A tab can still remember a choice if local storage rejects writes.
    try {
      const tab = sessionStorage.getItem(fallback);
      if (tab === "light" || tab === "dark") return tab;
    } catch {}
    try {
      return localStorage.getItem(key) === "light" ? "light" : "dark";
    } catch {
      return root.dataset.theme || "dark";
    }
  }

  function saveTheme(theme) {
    let saved = false;
    try {
      localStorage.setItem(key, theme);
      saved = true;
    } catch {}
    try {
      if (saved) sessionStorage.removeItem(fallback);
      else sessionStorage.setItem(fallback, theme);
    } catch {}
  }

  function apply(theme) {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    const label =
      theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    document.querySelector("header .mode")?.setAttribute("aria-label", label);
  }

  function sync() {
    apply(readTheme());
  }

  // Apply before first paint. Cached history entries skip DOMContentLoaded.
  sync();
  document.addEventListener("DOMContentLoaded", sync, { once: true });
  window.addEventListener("pageshow", sync);
  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) sync();
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest("header .mode")) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    saveTheme(next);
  });
})();
