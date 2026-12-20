{
  const compact = window.matchMedia("(max-width: 980px)");
  for (const code of document.querySelectorAll(".reading pre > code")) {
    const pre = code.parentElement;
    const block = document.createElement("div");
    block.className = "code-block";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Copy";
    button.setAttribute("aria-live", "polite");
    pre.before(block);
    block.append(button, pre);

    let reset;
    button.addEventListener("click", async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = "Copied!";
      } catch {
        // Clipboard access can be blocked by browser permissions.
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = "Selected — copy manually";
      }
      reset = setTimeout(() => {
        button.textContent = "Copy";
      }, 2500);
    });
  }
  const rails = document.querySelectorAll(".rail");
  function resizeMenus() {
    for (const rail of rails) rail.open = !compact.matches;
  }
  resizeMenus();
  compact.addEventListener("change", resizeMenus);
  const links = Array.from(document.querySelectorAll(".contents a"));
  const headings = links.map((link) =>
    document.getElementById(link.hash.slice(1)),
  );
  if (links.length) {
    let current = -1;
    function update() {
      const bottom =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 2;
      let index = headings.findLastIndex(
        (h) => h.getBoundingClientRect().top <= 48,
      );
      if (bottom) index = headings.length - 1;
      const target = links.findIndex((link) => link.hash === location.hash);
      if (
        target >= 0 &&
        (bottom ||
          document.documentElement.scrollHeight <= window.innerHeight) &&
        headings[target].getBoundingClientRect().top >= 0
      )
        index = target;
      if (index === current) return;
      links[current]?.removeAttribute("aria-current");
      links[index]?.setAttribute("aria-current", "location");
      current = index;
    }
    for (const link of links)
      link.addEventListener("click", () => {
        if (compact.matches) link.closest("details").open = false;
      });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("hashchange", update);
    window.addEventListener("resize", update);
    window.addEventListener("load", update);
    update();
  }
}
