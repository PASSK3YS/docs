(() => {
  const root = document.querySelector(".changelog");
  const filters = root.querySelector(".change-filters");
  const buttons = filters.querySelectorAll("button");
  if (buttons.length < 2) return;
  filters.hidden = false;
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const area = button.dataset.filter;
      for (const other of buttons)
        other.setAttribute("aria-pressed", String(other === button));
      let count = 0;
      for (const section of root.querySelectorAll("section")) {
        let matches = 0;
        for (const row of section.querySelectorAll("li")) {
          row.hidden =
            area !== "All" && !row.dataset.areas.split(" ").includes(area);
          if (!row.hidden) matches++;
        }
        section.hidden = matches === 0;
        count += matches;
      }
      root.querySelector('[role="status"]').textContent =
        count + (count === 1 ? " change shown" : " changes shown");
    });
  }
})();
