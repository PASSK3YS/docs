(() => {
  const get = (id) => document.getElementById(id);
  const { fields, operators, options, compile } = SieveRules;
  const templates = {
    receipts: {
      rules: [
        [
          "subject",
          "contains",
          "your receipt\npayment received\npayment confirmation\norder confirmation\ninvoice for\ninvoice #\ntax invoice",
        ],
      ],
      target: "Receipts",
      sample: { subject: "Your receipt from the bookshop" },
    },
    news: {
      rules: [
        ["list", "exists"],
        ["unsubscribe", "exists"],
      ],
      exceptions: [["from", "is", "notifications@github.com"]],
      target: "Newsletters",
      sample: {
        "list-id": "News <news.example.org>",
        "list-unsubscribe": "<mailto:unsubscribe@example.org>",
        from: "editor@example.org",
      },
    },
    github: {
      rules: [
        ["from", "is", "notifications@github.com"],
        [
          "cc",
          "is",
          [
            "review_requested",
            "mention",
            "team_mention",
            "assign",
            "security_alert",
          ]
            .map((v) => v + "@noreply.github.com")
            .join("\n"),
        ],
      ],
      star: true,
      action: "none",
      sample: {
        from: "notifications@github.com",
        cc: "mention@noreply.github.com",
      },
    },
    blank: { rules: [["from", "is", ""]] },
  };
  const starts = [...document.querySelectorAll("#sieve [data-start]")];
  let active,
    dirty = false,
    current,
    sample = {};
  function rule(container, [key = "subject", op, value = ""] = []) {
    const row = document.createElement("div");
    row.className = "rule";
    row.innerHTML =
      '<div class="rule-top"><strong></strong><button>Remove</button></div><div class="pair"><label>Field<select class="field"></select></label><label>Comparison<select class="op"></select></label></div><label hidden>Header name<input class="header" placeholder="X-Priority"></label><label>Values · one per line<textarea rows="2" class="values" spellcheck="false"></textarea></label><small></small>';
    const q = (s) => row.querySelector(s),
      field = q(".field"),
      comparison = q(".op"),
      values = q(".values");
    for (const [id, [name]] of Object.entries(fields))
      field.add(new Option(name, id));
    field.value = key;
    values.value = value;
    function resize() {
      values.rows = Math.min(8, Math.max(2, values.value.split("\n").length));
    }
    values.oninput = resize;
    resize();
    function hint() {
      const type = fields[field.value][2];
      const exists = comparison.value === "exists";
      q(".header").parentElement.hidden = field.value !== "custom";
      values.parentElement.hidden = exists;
      values.placeholder =
        type === "domain"
          ? "example.org"
          : type === "text"
            ? "Order confirmation"
            : "name@example.org";
      q("small").textContent = exists
        ? "Only checks that the header exists."
        : type === "domain"
          ? "Use a domain without @ or *. Each line is an alternative."
          : type === "envelope"
            ? "Checks the delivery address even if it differs from To."
            : "Any line can match. Leave out quotation marks.";
    }
    function choices() {
      comparison.replaceChildren();
      for (const id of options[fields[field.value][2]])
        comparison.add(new Option(operators[id], id));
      if (op) comparison.value = op;
      op = null;
      hint();
    }
    choices();
    field.onchange = () => {
      values.value = "";
      resize();
      choices();
    };
    comparison.onchange = () => {
      hint();
    };
    q("button").onclick = () => {
      row.remove();
      edited();
      get(container === "conditions" ? "add" : "exclude").focus();
    };
    get(container).append(row);
    return field;
  }
  function rows(id) {
    const nodes = [...get(id).children];
    return nodes.map((node, index) => {
      const q = (s) => node.querySelector(s);
      const label =
        (id === "conditions" ? "Condition " : "Exception ") + (index + 1);
      q("strong").textContent = label;
      q("button").hidden = id === "conditions" && nodes.length === 1;
      q("button").setAttribute("aria-label", "Remove " + label.toLowerCase());
      return {
        field: q(".field").value,
        op: q(".op").value,
        value: q(".values").value,
        header: q(".header").value,
      };
    });
  }
  function evaluate() {
    get("outcome").textContent = current ? current.evaluate(sample) : "";
  }
  function samples() {
    const box = get("samples");
    box.replaceChildren();
    if (!current) return;
    const shown = new Set();
    for (const item of current.all) {
      if (shown.has(item.sample)) continue;
      shown.add(item.sample);
      const label = document.createElement("label"),
        input = document.createElement("input");
      label.textContent =
        item.title +
        (item.address && item.kind !== "envelope"
          ? " · separate addresses with commas"
          : "");
      input.value = sample[item.sample] || "";
      input.autocomplete = "off";
      input.placeholder = item.address
        ? "name@example.org"
        : "Leave blank if absent";
      input.oninput = () => {
        sample[item.sample] = input.value;
        evaluate();
      };
      label.append(input);
      box.append(label);
    }
    evaluate();
  }
  function refresh() {
    const action = get("action").value,
      target = get("target").value;
    const filing = action !== "none";
    get("destination").hidden = !filing;
    get("destination").querySelector("span").textContent =
      action === "label" ? "Label name" : "Folder name";
    get("filing").textContent = filing
      ? "Use an existing " +
        action +
        " name. " +
        (action === "label"
          ? "Labels leave mail in place."
          : "Messages will leave the inbox.")
      : "Choose at least one flag below.";
    get("setup").textContent =
      filing && target.trim()
        ? "Create the " +
          action +
          " “" +
          target.trim() +
          "” in Proton Mail first, or use an existing " +
          action +
          " with that exact name."
        : "Check your conditions and actions before installing.";
    get("feedback").textContent = "";
    get("error").textContent = "";
    try {
      current = compile({
        logic: get("logic").value,
        rules: rows("conditions"),
        exceptions: rows("exceptions"),
        action,
        target,
        star: get("star").checked,
        seen: get("seen").checked,
      });
    } catch (e) {
      current = null;
      get("error").textContent = e.message;
    }
    get("summary").textContent = current?.summary || "";
    get("script").value = current?.script || "";
    get("copy").disabled = get("download").disabled = !current;
    get("tester").hidden = !current;
    get("review-link").textContent = current
      ? "Review and test ↓"
      : "Check missing details ↓";
    samples();
  }
  function edited() {
    dirty = true;
    for (const button of starts) button.setAttribute("aria-pressed", "false");
    refresh();
  }
  function start(name) {
    if (dirty && !confirm("Replace the current filter and sample email?"))
      return;
    const t = templates[name];
    active = name;
    dirty = false;
    get("conditions").replaceChildren();
    get("exceptions").replaceChildren();
    for (const r of t.rules) rule("conditions", r);
    for (const r of t.exceptions || []) rule("exceptions", r);
    get("logic").value = "allof";
    get("action").value = t.action || "label";
    get("target").value = t.target || "";
    get("star").checked = !!t.star;
    get("seen").checked = false;
    sample = Object.assign(Object.create(null), t.sample);
    for (const button of starts)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.start === active),
      );
    refresh();
  }
  for (const button of starts)
    button.onclick = () => start(button.dataset.start);
  document.querySelector("#sieve .settings").addEventListener("input", (e) => {
    if (!e.target.matches("select")) edited();
  });
  document.querySelector("#sieve .settings").addEventListener("change", (e) => {
    if (e.target.matches("select")) edited();
  });
  for (const [button, id] of [
    ["add", "conditions"],
    ["exclude", "exceptions"],
  ]) {
    get(button).onclick = () => {
      const field = rule(id);
      edited();
      field.focus();
    };
  }
  get("reset-sample").onclick = () => {
    sample = Object.create(null);
    samples();
  };
  get("copy").onclick = async () => {
    const script = current?.script;
    if (!script) return;
    try {
      await navigator.clipboard.writeText(script);
      if (current?.script === script)
        get("feedback").textContent = "Script copied.";
    } catch {
      get("script").select();
      get("feedback").textContent = "Script selected. Copy it manually.";
    }
  };
  get("download").onclick = () => {
    if (!current) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([current.script], { type: "application/sieve" }),
    );
    link.download = (dirty ? "filter" : active) + ".sieve";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };
  start(
    location.hash === "#github"
      ? "github"
      : location.hash === "#news"
        ? "news"
        : "receipts",
  );
})();
