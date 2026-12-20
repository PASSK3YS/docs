(() => {
  const controls = document.getElementById("tool-filters");
  const search = document.getElementById("tool-query");
  const reset = document.getElementById("tool-reset");
  const status = document.getElementById("tool-count");
  const group = controls.querySelector(".tool-categories");
  const empty = document.querySelector(".tool-empty");
  const normalize = (value) =>
    value
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const cards = Array.from(
    document.querySelectorAll("#tool-list .entry"),
    (element) => {
      const categories = (element.dataset.categories || "Utilities")
        .split(",")
        .map((s) => s.trim());
      const text = [
        element.querySelector("h3").textContent,
        element.querySelector("p").textContent,
        element.dataset.keywords,
        ...categories,
      ].join(" ");
      return { element, categories, text: normalize(text) };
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
    const query = normalize(search.value);
    const terms = query.split(" ");
    const matching = cards.filter((card) =>
      terms.every((term) => card.text.includes(term)),
    );
    for (const { name, button, count } of filters) {
      button.setAttribute("aria-pressed", String(name === selected));
      count.textContent = matching.filter(
        (card) => name === "All" || card.categories.includes(name),
      ).length;
    }
    let visible = 0;
    for (const card of cards) {
      card.element.hidden =
        !matching.includes(card) ||
        (selected !== "All" && !card.categories.includes(selected));
      if (!card.element.hidden) visible++;
    }
    status.textContent =
      visible === 0
        ? "No matching tools"
        : visible === 1
          ? "1 tool"
          : visible + " tools";
    reset.hidden = !search.value && selected === "All";
    empty.hidden = visible !== 0;
  }
  search.addEventListener("input", filter);
  reset.onclick = () => {
    selected = "All";
    search.value = "";
    filter();
    search.focus();
  };
  window.addEventListener("pageshow", filter);
  filter();
  controls.hidden = false;
})();
