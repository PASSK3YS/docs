(() => {
  const byId = (id) => document.getElementById(id);
  const root = byId("ask"),
    panel = byId("ask-panel"),
    toggle = byId("ask-toggle");
  const question = byId("ask-question"),
    status = byId("ask-status"),
    manual = byId("ask-manual"),
    open = byId("ask-open");
  const defaultNotice = byId("ask-notice").textContent;
  const tasks = root.querySelectorAll("[data-task]");
  const instructions = {
    summary:
      "Summarise the main points and any prerequisites in plain language.",
    steps:
      "Walk me through this guide step by step, explaining how to check each step.",
    trouble:
      "Help me troubleshoot this guide. Ask which step failed and what I expected to happen. Do not request secrets or personal information.",
  };
  const providers = {
    lumo: { home: "https://lumo.proton.me/" },
    openai: { home: "https://chatgpt.com/", query: "https://chatgpt.com/?q=" },
    claude: {
      home: "https://claude.ai/new",
      query: "https://claude.ai/new?q=",
    },
    gemini: { home: "https://gemini.google.com/app" },
    perplexity: {
      home: "https://www.perplexity.ai/",
      query: "https://www.perplexity.ai/search?q=",
    },
  };
  const promptLabel = root.querySelector("#copy-prompt span");
  const guideLabel = root.querySelector("#copy-guide span");
  function resetLabels() {
    clearTimeout(timer);
    promptLabel.textContent = "Copy prompt";
    guideLabel.textContent = "Copy markdown text";
  }
  let timer;
  let task = "summary",
    revision = 0;
  function reset() {
    revision++;
    resetLabels();
    status.textContent = "";
    manual.hidden = open.hidden = true;
    manual.value = "";
    open.removeAttribute("href");
  }
  function expand(on) {
    reset();
    panel.hidden = !on;
    toggle.setAttribute("aria-expanded", String(on));
    if (!on) toggle.focus();
  }
  toggle.onclick = () => expand(panel.hidden);
  byId("ask-close").onclick = () => expand(false);
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) expand(false);
  });
  for (const button of tasks)
    button.onclick = () => {
      reset();
      task = button.dataset.task;
      for (const other of tasks)
        other.setAttribute("aria-pressed", String(button === other));
      byId("ask-custom").hidden = task !== "custom";
      byId("ask-notice").textContent =
        task === "custom"
          ? "Choosing an assistant copies your question and the guide link. Paste them into the chat when you’re ready."
          : defaultNotice;
      byId("ask-paste").hidden = task === "custom";
      if (task === "custom") question.focus();
    };
  question.oninput = reset;
  function promptText() {
    const request =
      task === "custom" ? question.value.trim() : instructions[task];
    if (!request) {
      status.textContent = "Enter your question first.";
      question.focus();
      return;
    }
    const url = document.querySelector('link[rel="canonical"]').href;
    return (
      "Use this guide as your primary source: " +
      document.querySelector(".reading h1").textContent +
      "\n" +
      url +
      "\nIf you cannot access the guide, ask me to paste the guide text.\n\n" +
      request
    );
  }
  async function copy(text, provider, label = promptLabel) {
    if (!text) return;
    const current = ++revision;
    if (!provider || open.href !== providers[provider.dataset.provider].home)
      open.hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      if (current !== revision) return;
      status.textContent = "";
      manual.hidden = true;
      resetLabels();
      label.textContent = "Copied!";
      timer = setTimeout(resetLabels, 2500);
    } catch {
      if (current !== revision) return;
      resetLabels();
      status.textContent =
        "Copy the selected text manually." +
        (provider ? " Then open the assistant and paste it." : "");
      const first = manual.hidden || manual.value !== text;
      manual.hidden = false;
      manual.value = text;
      if (first) {
        manual.focus({ preventScroll: true });
        manual.select();
      }
    }
    if (provider) {
      open.href = providers[provider.dataset.provider].home;
      open.textContent =
        "Open " + provider.textContent.trim().replace("Proton ", "") + " ↗";
      open.hidden = false;
    }
  }
  byId("copy-guide").onclick = () =>
    copy(byId("guide-markdown").value, null, guideLabel);
  byId("copy-prompt").onclick = () => {
    copy(promptText());
  };
  for (const button of root.querySelectorAll("[data-provider]"))
    button.onclick = () => {
      const prompt = promptText();
      if (!prompt) return;
      const { query } = providers[button.dataset.provider];
      // Keep free-form user input out of URLs, browser history and referrers.
      if (!query || task === "custom") return copy(prompt, button);
      reset();
      window.open(
        query + encodeURIComponent(prompt),
        "_blank",
        "noopener,noreferrer",
      );
    };
  root.hidden = false;
})();
