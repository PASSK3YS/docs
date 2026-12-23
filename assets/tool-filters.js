(() => {
  const controls = document.getElementById("tool-filters");
  const reset = document.getElementById("tool-reset");
  const status = document.getElementById("tool-count");
  const group = controls.querySelector(".tool-categories");
  const cards = Array.from(
    document.querySelectorAll("#tool-list .entry"),
    (element) => {
      const categories = (element.dataset.categories || "Utilities")
        .split(",")
        .map((s) => s.trim());
      return { element, categories };
    },
  );
  const categories = [
    ...new Set(cards.flatMap((card) => card.categories)),
  ].sort();
  let selected = "All";
  const filters = ["All", ...categories].map((name) => {
    const button = document.createElement("button");
    const count = document.createElement("span");
    button.type = "button";
    button.setAttribute("aria-controls", "tool-list");
    count.setAttribute("aria-hidden", "true");
    button.append(name, count);
    group.append(button);
    button.onclick = () => {
      selected = name;
      filter();
    };
    return { name, button, count };
  });
  function filter() {
    for (const { name, button, count } of filters) {
      button.setAttribute("aria-pressed", String(name === selected));
      count.textContent = cards.filter(
        (card) => name === "All" || card.categories.includes(name),
      ).length;
    }
    let visible = 0;
    for (const card of cards) {
      card.element.hidden =
        selected !== "All" && !card.categories.includes(selected);
      if (!card.element.hidden) visible++;
    }
    status.textContent = visible === 1 ? "1 tool" : visible + " tools";
    reset.hidden = selected === "All";
  }
  reset.onclick = () => {
    selected = "All";
    filter();
    filters[0].button.focus();
  };
  window.addEventListener("pageshow", filter);
  filter();
  controls.hidden = false;
})();
