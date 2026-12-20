const root = document.documentElement;
function setTheme(theme) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}
try {
  setTheme(localStorage.getItem("theme") === "light" ? "light" : "dark");
} catch {
  setTheme("dark");
}
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".mode");
  function label() {
    toggle.setAttribute(
      "aria-label",
      "Switch to " +
        (root.dataset.theme === "dark" ? "light" : "dark") +
        " mode",
    );
  }
  label();
  toggle.onclick = () => {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark");
    label();
    try {
      localStorage.setItem("theme", root.dataset.theme);
    } catch {}
  };
});
