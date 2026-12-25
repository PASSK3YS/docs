function hostingZipFilename(name) {
  // Preserve the display name while avoiding unsafe paths and reserved filenames.
  const base = name
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, "-")
    .trim()
    .replace(/[. ]+$/, "");
  if (!base || /^-+$/.test(base)) return "My theme.zip";
  const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(base);
  return (reserved ? "_" : "") + base + ".zip";
}

function validThemeVersion(value) {
  return typeof value === "string" &&
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value) &&
    value.split(".").every((part) => Number.isSafeInteger(Number(part)));
}

function nextThemeVersion(value) {
  if (!validThemeVersion(value)) return;
  const [major, minor, patch] = value.split(".");
  const next = Number(patch) + 1;
  if (Number.isSafeInteger(next)) return [major, minor, next].join(".");
}

function createThemeBundle(css, name, id, url, version, dockIcon) {
  if (!validThemeVersion(version)) throw Error("Invalid theme version");
  const { zipSync, strToU8 } = fflate;
  const manifest = {
    identifier: "custom.theme." + id,
    name,
    version,
    description: name + " theme for Standard Notes",
    content_type: "SN|Theme",
    area: "themes",
    main: "theme.css",
    dock_icon: dockIcon,
    url: new URL("theme.css", url).href,
    latest_url: new URL("ext.json", url).href,
    download_url: new URL("theme.zip", url).href,
  };
  const files = {
    "theme.css": strToU8(css),
    "ext.json": strToU8(JSON.stringify(manifest, null, 2)),
  };
  // Desktop reads sn.main from the extracted package and otherwise opens index.html.
  const desktop = {
    name: manifest.identifier,
    version: manifest.version,
    sn: { main: manifest.main },
  };
  return zipSync({
    ...files,
    "theme.zip": zipSync({
      ...files,
      "package.json": strToU8(JSON.stringify(desktop, null, 2)),
    }),
  });
}

function setupEditorPicker(app, demo) {
  // Swap editors so selectors such as :has(#note-text-editor) only match
  // when the plain text editor is actually in the preview.
  const picker = demo.querySelector(".editor-picker");
  app.querySelector(".editor-name").replaceWith(picker);
  const trigger = picker.querySelector("button");
  const options = demo.getElementById("editor-options");
  const [plainOption, richOption] = options.querySelectorAll("button");
  const plain = demo.getElementById("plain-editor");
  const rich = demo.createElement("div");
  rich.id = "blocks-editor";
  rich.setAttribute("aria-label", "Read-only rich text sample");
  function showMenu(open) {
    options.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  }
  trigger.onclick = () => showMenu(options.hidden);
  demo.addEventListener("click", event => {
    if (!picker.contains(event.target)) showMenu(false);
  });
  picker.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      showMenu(false);
      trigger.focus();
    }
  });
  function renderBlocks() {
    const text = plain.querySelector("textarea").value;
    rich.replaceChildren();
    for (const [i, part] of text.split(/\n{2,}/).entries()) {
      const [first, ...lines] = part.split("\n");
      const heading = demo.createElement(i && lines.length ? "h2" : "p");
      heading.textContent = first;
      rich.append(heading);
      if (lines.length) {
        const list = demo.createElement("ul");
        for (const line of lines) {
          const item = demo.createElement("li");
          item.textContent = line.replace(/^[☑☐]\s*/, "");
          list.append(item);
        }
        rich.append(list);
      }
    }
  }
  function chooseEditor(useRich) {
    if (useRich) renderBlocks();
    demo.getElementById("editor-content").replaceChildren(useRich ? rich : plain);
    trigger.textContent = useRich ? "Rich text" : "Plain Text";
    plainOption.setAttribute("aria-pressed", String(!useRich));
    richOption.setAttribute("aria-pressed", String(useRich));
    showMenu(false);
    trigger.focus();
  }
  plainOption.onclick = () => chooseEditor(false);
  richOption.onclick = () => chooseEditor(true);
  app.addEventListener("preview-note-opened", () => {
    if (rich.isConnected) renderBlocks();
  });
}

// Parse in a detached sheet. Never attach imported styles to the builder UI.
function hasThemeRules(css) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  function hasDeclarations(rules) {
    return Array.from(rules).some(rule =>
      rule.style?.length || (rule.cssRules && hasDeclarations(rule.cssRules))
    );
  }
  return hasDeclarations(sheet.cssRules);
}

function setupThemeImport(el, maxLength, parseProject, apply) {
  const dialog = el("theme-import");
  const code = el("import-code");
  const error = el("import-error");
  const label = el("choose-css").querySelector("span");
  const submit = el("apply-css");
  let request = 0;
  let fromFile = false;

  function reading(busy) {
    code.readOnly = busy;
    submit.disabled = el("choose-project").disabled = el("choose-css").disabled = busy;
  }
  function open() {
    request++;
    reading(false);
    code.value = "";
    fromFile = false;
    label.textContent = "Choose CSS file";
    error.textContent = "";
    dialog.showModal();
  }
  el("quick-import").onclick = el("load-project").onclick = open;
  el("close-import").onclick = () => dialog.close();
  el("choose-css").onclick = () => el("css-file").click();
  el("choose-project").onclick = () => el("project-file").click();
  code.oninput = () => {
    error.textContent = "";
    fromFile = false;
    label.textContent = "Choose CSS file";
  };

  function validateLength(text) {
    if (text.length > maxLength)
      throw new Error("CSS must be " + maxLength.toLocaleString() + " characters or fewer.");
  }
  function finish(patch, isCSS) {
    dialog.close();
    apply(patch, isCSS);
  }
  async function read(input, isCSS) {
    const file = input.files[0];
    if (!file) return;
    input.value = "";
    const id = ++request;
    // An unsuccessful replacement must not submit the previously chosen file.
    if (isCSS && fromFile) {
      fromFile = false;
      code.value = "";
      label.textContent = "Choose CSS file";
    }
    error.textContent = "";
    reading(true);
    try {
      if (isCSS && !/\.css$/i.test(file.name)) throw new Error("Choose a .css file.");
      if (file.size > (isCSS ? 4 * maxLength : 512 * 1024))
        throw new Error(isCSS ? "This CSS file is too large." : "Choose a project under 512 KB.");
      const text = await file.text();
      if (!dialog.open || request !== id) return;
      if (isCSS) {
        validateLength(text);
        code.value = text;
        fromFile = true;
        label.textContent = file.name;
        code.scrollTop = 0;
      } else {
        finish(parseProject(text), false);
      }
    } catch (err) {
      if (dialog.open && request === id)
        error.textContent = isCSS ? err.message : "Choose a valid JSON project exported by this builder.";
    } finally {
      if (request === id) reading(false);
    }
  }
  el("css-file").onchange = e => read(e.target, true);
  el("project-file").onchange = e => read(e.target, false);
  submit.onclick = () => {
    const css = code.value;
    try {
      validateLength(css);
      if (!css.trim() || !hasThemeRules(css))
        throw new Error("Choose a CSS file or paste a complete rule, including the selector and braces.");
    } catch (err) {
      error.textContent = err.message;
      code.focus();
      return;
    }
    finish({ customCSS: css }, true);
  };
}

function initBuilder(app) {
  const themes = [
    {
      // Standard Notes light defaults, mapped to the builder's editable colours.
      name: "Blank",
      bg: "#ffffff",
      side: "#eeeff1",
      fg: "#19191c",
      body: "#454545",
      tone: "#086dd6",
      line: "#dfe1e4",
      sel: "#fdfdfd",
      muted: "#72767e",
      success: "#007662",
      warning: "#ebad00",
      danger: "#cc2128",
    },
    {
      name: "Dusk",
      bg: "#191d2c",
      side: "#111523",
      fg: "#f4efff",
      body: "#d8dff2",
      tone: "#ffac95",
      line: "#3e445c",
    },
    {
      name: "Lagoon",
      bg: "#10252b",
      side: "#0b1b22",
      fg: "#e8fbff",
      body: "#cee5ea",
      tone: "#67def4",
      line: "#33545e",
    },
    {
      name: "Bramble",
      bg: "#291b29",
      side: "#201520",
      fg: "#fff2fb",
      body: "#ead4e4",
      tone: "#ff9bc7",
      line: "#56394e",
    },
    {
      name: "Porcelain",
      bg: "#fafbff",
      side: "#ebeff8",
      fg: "#20253d",
      body: "#363b54",
      tone: "#5037b6",
      line: "#cbd2e4",
    },
    {
      name: "Linen",
      bg: "#fffbef",
      side: "#f4ecd9",
      fg: "#352b22",
      body: "#504636",
      tone: "#963b17",
      line: "#dccfb7",
    },
    {
      name: "Willow",
      bg: "#f5fbf5",
      side: "#e4f1e5",
      fg: "#163c32",
      body: "#284b40",
      tone: "#00664e",
      line: "#c4d9ca",
    },
  ];
  const el = (id) => document.getElementById(id);
  const source = document.querySelector(".theme-export textarea");
  const message = el("studio-message"),
    status = el("export-status");
  const fields = {
    bg: "Editor",
    side: "Sidebar",
    fg: "Headings",
    body: "Body text",
    tone: "Accent",
    line: "Borders",
    sel: "Selected row",
    muted: "Subtle text",
    success: "Success",
    warning: "Warning",
    danger: "Danger",
  };
  const fonts = {
    System: "system-ui, sans-serif",
    Humanist: '"Trebuchet MS", sans-serif',
    Serif: "Georgia, serif",
    Monospace: 'ui-monospace, "Courier New", monospace',
  };
  const defaults = { font: "System", size: 14, leading: 1.65, radius: 5 };
  const units = { size: "px", leading: "", radius: "px" };
  const controls = {};
  let selected = "tone";
  const panels = document.querySelectorAll("#studio [data-panel]");
  const stage = document.querySelector("#studio .stage");
  const settings = document.querySelector("#studio .settings");
  function expandPreview(expand) {
    stage.classList.toggle("expanded", expand);
    el("expand-preview").setAttribute("aria-expanded", String(expand));
    el("expand-preview").textContent = expand ? "Collapse" : "Expand";
  }
  el("expand-preview").onclick = () => {
    expandPreview(!stage.classList.contains("expanded"));
    stage.scrollIntoView({ block: "start" });
  };
  function revealSettings() {
    const mobile = el("expand-preview").getBoundingClientRect().width > 0;
    if (!mobile) return;
    const top = stage.offsetHeight;
    const rect = settings.getBoundingClientRect();
    if (rect.top < top || rect.top + 210 > window.innerHeight) {
      if (window.innerHeight > 590)
        stage.parentElement.scrollIntoView({ block: "start" });
      else settings.scrollIntoView({ block: "start" });
    }
  }
  function panel(name) {
    expandPreview(false);
    stage.classList.toggle("editing-css", name === "custom");
    for (const tab of panels) {
      const active = name === tab.dataset.panel;
      tab.setAttribute("aria-pressed", String(active));
      el(tab.dataset.panel).hidden = !active;
    }
  }
  for (const tab of panels) {
    tab.setAttribute("aria-controls", tab.dataset.panel);
    tab.onclick = () => {
      panel(tab.dataset.panel);
      revealSettings();
    };
  }
  el("export").onclick = () => {
    panel("project");
    revealSettings();
    document
      .querySelector('[data-panel="project"]')
      .focus({ preventScroll: true });
  };
  el("reset-type").onclick = () => change(defaults);
  const undo = [],
    redo = [];
  const channels = (hex) =>
    hex
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16));
  const mix = (a, b, f) =>
    "#" +
    channels(a)
      .map((x, i) =>
        Math.round(x * (1 - f) + channels(b)[i] * f)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  function luminance(hex) {
    const [r, g, b] = channels(hex)
      .map((x) => x / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function ratio(a, b) {
    const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (hi + 0.05) / (lo + 0.05);
  }
  const ink = (bg) => (luminance(bg) > 0.17913 ? "#000000" : "#ffffff");
  function palette(name) {
    const t = themes.find((t) => t.name === name);
    const c = {};
    for (const key of ["bg", "side", "fg", "body", "tone", "line"]) {
      c[key] =
        t[key].length === 4 ? t[key].replace(/[a-f0-9]/gi, "$&$&") : t[key];
    }
    const dark = luminance(c.bg) < 0.18;
    return {
      ...c,
      sel: t.sel ?? mix(c.side, c.tone, 0.15),
      muted: t.muted ?? mix(c.bg, c.body, 0.78),
      success: t.success ?? (dark ? "#73dbab" : "#15754e"),
      warning: t.warning ?? (dark ? "#ffc071" : "#995304"),
      danger: t.danger ?? (dark ? "#ff8787" : "#b3263b"),
    };
  }
  const initial = (preset) => ({
    version: 1,
    themeVersion: "1.0.0",
    name: "My theme",
    customCSS: "",
    preset,
    ...defaults,
    ...palette(preset),
  });
  let state = initial("Dusk"),
    compare = false,
    lastKey = null;
  function slug() {
    return (
      state.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "my-theme"
    );
  }
  function stylesheet(s) {
    const { bg, side, fg, body, tone, line, sel, muted } = s;
    const v = {
      "theme-type": luminance(bg) < 0.18 ? "dark" : "light",
      "theme-name": slug(),
      "background-color": bg,
      "foreground-color": fg,
      "border-color": line,
      "shadow-color": line,
      "secondary-background-color": side,
      "secondary-foreground-color": fg,
      "secondary-border-color": line,
      "contrast-background-color": sel,
      "contrast-foreground-color": fg,
      "contrast-border-color": line,
      "secondary-contrast-background-color": sel,
      "secondary-contrast-foreground-color": fg,
      "secondary-contrast-border-color": line,
      "editor-background-color": bg,
      "editor-foreground-color": body,
      "paragraph-text-color": body,
      "editor-font-family": fonts[s.font],
      "general-border-radius": s.radius + "px",
      "info-backdrop-color": sel,
      "input-border-color": line,
      "input-placeholder-color": muted,
      "scrollbar-thumb-color": muted,
      "passive-color-0": muted,
      "passive-color-1": muted,
      "passive-color-2": tone,
      "passive-color-3": line,
      "passive-color-4": sel,
      "passive-color-5": bg,
    };
    for (const [role, color] of Object.entries({
      neutral: body,
      info: tone,
      success: s.success,
      warning: s.warning,
      danger: s.danger,
    })) {
      v[role + "-color"] = color;
      v[role + "-contrast-color"] = ink(color);
    }
    return [
      ":root {",
      ...Object.entries(v).map(
        ([k, value]) => "  --sn-stylekit-" + k + ": " + value + ";",
      ),
      "  --navigation-item-selected-background-color: " + sel + ";",
      "}",
      "",
      "#blocks-editor, #plain-editor, textarea#note-text-editor {",
      "  font-family: var(--sn-stylekit-editor-font-family);",
      "  font-size: " + s.size + "px;",
      "  line-height: " + s.leading + ";",
      "}",
      "",
    ].join("\n");
  }

  // Export and preview the same CSS. Keep it out of the builder document.
  function fullCSS() {
    const base = stylesheet(state);
    return state.customCSS
      ? base + "\n/* Custom CSS */\n" + state.customCSS + "\n"
      : base;
  }
  const demo = app.ownerDocument;
  const themeSheet = demo.createElement("style");
  demo.head.append(themeSheet);

  setupEditorPicker(app, demo);
  demo.addEventListener("securitypolicyviolation", () => {
    el("blocked-preview").hidden = false;
  });

  // Resolve theme variables in the isolated preview. Only computed colours
  // cross back to the compact palette and status buttons, never raw CSS.
  const colourNames = {
    bg: "editor-background", line: "border", side: "secondary-background", fg: "foreground",
    body: "editor-foreground", tone: "info", sel: "contrast-background",
    muted: "input-placeholder", success: "success", warning: "warning", danger: "danger",
  };
  const probes = demo.createElement("div");
  probes.hidden = true;
  demo.body.append(probes);
  const samples = Object.entries(colourNames).map(([key, name]) => {
    const probe = demo.createElement("span");
    probe.hidden = true;
    probe.style.color = `var(--sn-stylekit-${name}-color)`;
    probes.append(probe);
    return [key, probe];
  });

  function parseProject(text, draft = false) {
    const data = JSON.parse(text);
    if (
      data?.version !== 1 ||
      typeof data.preset !== "string" ||
      (data.customCSS !== undefined &&
        (typeof data.customCSS !== "string" ||
          data.customCSS.length > 65536)) ||
      typeof data.name !== "string" ||
      data.name.length > 64
    )
      throw Error();
    if (typeof data.font !== "string" || !Object.hasOwn(fonts, data.font))
      throw Error();
    // Old projects predate version selection. Start at the last fixed export version.
    const { themeVersion = "1.0.2" } = data;
    // Tab drafts can contain a partially typed version.
    if (typeof themeVersion !== "string" || themeVersion.length > 50 ||
        (!draft && !validThemeVersion(themeVersion))) throw Error();
    const clean = {
      version: 1,
      themeVersion,
      name: data.name,
      preset: data.preset === "Blank (default)" ? "Blank" : data.preset,
      customCSS: data.customCSS ?? "",
      font: data.font,
    };
    for (const key of Object.keys(fields)) {
      if (typeof data[key] !== "string" || !/^#[0-9a-f]{6}$/i.test(data[key]))
        throw Error();
      clean[key] = data[key];
    }
    for (const key of Object.keys(units)) {
      const n = data[key],
        field = el(key).cloneNode();
      field.value = n;
      if (
        !Number.isFinite(n) ||
        field.valueAsNumber !== n ||
        !field.validity.valid
      )
        throw Error();
      clean[key] = n;
    }
    // Older projects used gallery palettes. Preserve every saved colour.
    if (!themes.some((t) => t.name === clean.preset))
      clean.preset = luminance(clean.bg) < 0.18 ? "Dusk" : "Porcelain";
    return clean;
  }

  function change(patch, key = null) {
    const next = { ...state, ...patch };
    if (key === null || key !== lastKey) {
      undo.push(state);
      if (undo.length > 100) undo.shift();
    }
    lastKey = key;
    redo.length = 0;
    state = next;
    compare = false;
    render();
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push(state);
    state = from.pop();
    lastKey = null;
    compare = false;
    render();
  }
  el("undo").onclick = () => travel(undo, redo);
  el("redo").onclick = () => travel(redo, undo);
  el("studio").addEventListener("focusout", () => (lastKey = null));
  el("studio").addEventListener("change", () => (lastKey = null));
  const presets = el("presets");
  for (const { name } of themes) {
    const colours = palette(name);
    const button = document.createElement("button");
    button.dataset.preset = name;
    const strip = document.createElement("span");
    strip.className = "strip";
    strip.setAttribute("aria-hidden", "true");
    for (const key of ["side", "bg", "line", "tone", "fg"]) {
      const sample = document.createElement("i");
      sample.style.backgroundColor = colours[key];
      strip.append(sample);
    }
    button.append(strip, name);
    button.onclick = () => change({ preset: name, ...colours });
    presets.append(button);
  }
  const custom = el("custom-css");
  custom.oninput = () => change({ customCSS: custom.value }, "customCSS");
  el("example-css").onclick = () => {
    const example = ":root {\n  --sn-stylekit-info-color: #d95f86;\n}";
    const value = (custom.value ? custom.value + "\n\n" : "") + example;
    if (value.length > custom.maxLength) {
      el("custom-status").textContent = "Not enough space for an example.";
      return;
    }
    change({ customCSS: value });
    custom.focus();
    custom.setSelectionRange(value.length, value.length);
  };
  el("theme-name").oninput = (e) => change({ name: e.target.value }, "name");
  const versionField = el("theme-version");
  const increaseVersion = el("increase-version");
  versionField.oninput = () => change({ themeVersion: versionField.value }, "themeVersion");
  increaseVersion.onclick = () => {
    const next = nextThemeVersion(state.themeVersion);
    if (!next) return;
    change({ themeVersion: next });
    el("version-feedback").textContent = "Theme version increased to " + next;
  };
  el("reset-palette").onclick = () => change(palette(state.preset));
  el("generate").onclick = () => {
    const { tone } = state,
      dark = luminance(state.bg) < 0.18;
    const base = dark ? "#080912" : "#ffffff",
      text = dark ? "#ffffff" : "#10111b";
    change({
      bg: mix(base, tone, 0.07),
      side: mix(base, tone, 0.14),
      sel: mix(base, tone, 0.26),
      line: mix(base, tone, 0.36),
      fg: mix(text, tone, 0.13),
      body: mix(text, tone, 0.24),
      muted: mix(text, tone, 0.49),
    });
  };
  function selectColour(key) {
    selected = key;
    panel("colours");
    compare = false;
    render();
    revealSettings();
  }
  for (const target of document.querySelectorAll(
    "#studio [data-pick], #samples button",
  )) {
    target.onclick = () =>
      selectColour(target.dataset.pick || target.dataset.sample);
  }
  // Scale the RGB channels towards black or white from the gesture's
  // starting colour so dragging through either endpoint preserves its hue.
  const lightness = (rgb) => (Math.max(...rgb) + Math.min(...rgb)) / 510;
  let shadeBase;
  el("shade").oninput = () => {
    if (lastKey !== "shade") shadeBase = state[selected];
    const start = lightness(channels(shadeBase)),
      end = el("shade").valueAsNumber / 100;
    const value =
      end === start
        ? shadeBase
        : end < start
          ? mix(shadeBase, "#000000", 1 - end / start)
          : mix(shadeBase, "#ffffff", (end - start) / (1 - start));
    change({ [selected]: value }, "shade");
  };
  for (const [key, label] of Object.entries(fields)) {
    const row = document.createElement("div"),
      paint = document.createElement("span");
    row.className = "swatch";
    paint.className = "paint";
    const picker = document.createElement("input"),
      hex = document.createElement("input");
    picker.type = "color";
    picker.setAttribute("aria-label", label + " colour");
    hex.type = "text";
    hex.required = true;
    hex.pattern = "#?[a-fA-F0-9]{6}";
    hex.maxLength = 7;
    hex.setAttribute("aria-label", label + " hex value");
    hex.spellcheck = false;
    hex.title = "Enter six hex digits, for example #123abc";
    picker.oninput = () => change({ [key]: picker.value }, key);
    hex.oninput = () => {
      if (!hex.validity.valid) {
        message.textContent =
          "Enter six hex digits for " + label.toLowerCase() + ".";
        return;
      }
      change({ [key]: "#" + hex.value.replace("#", "").toLowerCase() }, key);
    };
    const chip = document.createElement("button");
    chip.textContent = label;
    chip.onclick = () => selectColour(key);
    el("palette").append(chip);
    controls[key] = { picker, hex, row, chip };
    paint.append(picker, hex);
    row.append(label, paint);
    el("active-colour").append(row);
  }
  for (const name of Object.keys(fonts)) el("font").add(new Option(name, name));
  el("font").onchange = (e) => change({ font: e.target.value });
  for (const key of Object.keys(units))
    el(key).oninput = (e) => change({ [key]: e.target.valueAsNumber }, key);
  const checks = [
    ["Note body", "body", "bg", "Take the early train"],
    ["Note title", "fg", "bg", "Weekend in Cork"],
    ["Sidebar text", "fg", "side", "Notes"],
    ["Selected row", "fg", "sel", "★ Pinned"],
    ["Accent on editor", "tone", "bg", "# Travel"],
    ["Subtle text on editor", "muted", "bg", "Edited yesterday"],
    ["Subtle text on sidebar", "muted", "side", "Archive"],
  ];
  const target = el("target");
  const formatRatio = (r) => (Math.floor(r * 100) / 100).toFixed(2) + ":1";

  // A shared colour must work on every surface where we use it.
  function suggestion(fg, minimum) {
    const surfaces = checks
      .filter(([, key]) => key === fg)
      .map(([, , bg]) => state[bg]);
    for (let step = 1; step <= 100; step++) {
      for (const end of ["#ffffff", "#000000"]) {
        const candidate = mix(state[fg], end, step / 100);
        if (surfaces.every((bg) => ratio(candidate, bg) >= minimum))
          return candidate;
      }
    }
  }
  const audits = checks.map(([label, fg, bg, sample]) => {
    const row = document.createElement("div"),
      example = document.createElement("span"),
      value = document.createElement("strong"),
      fix = document.createElement("button"),
      edit = document.createElement("button");
    row.className = "audit-row";
    example.textContent = sample;
    edit.textContent = "Edit " + fields[bg].toLowerCase();
    edit.onclick = () => selectColour(bg);

    row.append(label, value, example, fix, edit);
    el("audit").append(row);
    return (r, minimum, patch) => {
      const low = r < minimum;
      const colour = patch[fg];
      example.style.color = state[fg];
      example.style.backgroundColor = state[bg];
      value.textContent = (low ? "Low · " : "") + formatRatio(r);
      fix.hidden = !low || !colour;
      edit.hidden = !low;
      if (low && colour) {
        fix.textContent = "Use " + colour;
        fix.setAttribute(
          "aria-label",
          "Use " + colour + " for " + fields[fg].toLowerCase(),
        );
        fix.onclick = () => change({ [fg]: colour });
      }
    };
  });
  function updateContrast() {
    const minimum = Number(target.value);
    const ratios = checks.map(([, fg, bg]) => ratio(state[fg], state[bg]));
    const link = el("pair-link");
    let weakest = -1;
    checks.forEach(([, fg, bg], i) => {
      if (
        (selected === fg || selected === bg) &&
        (weakest < 0 || ratios[i] < ratios[weakest])
      )
        weakest = i;
    });
    link.hidden = weakest < 0;
    if (weakest >= 0) {
      const r = ratios[weakest];
      link.textContent =
        checks[weakest][0] +
        " · " +
        formatRatio(r) +
        (r < minimum ? " · Low contrast" : " · View contrast");
    }
    const low = checks.filter((_, i) => ratios[i] < minimum);
    const patch = {};
    for (const [, fg] of low) {
      if (fg in patch) continue;
      const colour = suggestion(fg, minimum);
      if (colour) patch[fg] = colour;
    }
    audits.forEach((update, i) => update(ratios[i], minimum, patch));
    const count = Object.keys(patch).length;
    el("summary").textContent =
      `${checks.length - low.length} of ${checks.length} contrast checks passed`;
    el("report").classList.toggle("low", low.length > 0);
    const manual = low.some(([, fg]) => !patch[fg]);
    el("score").textContent = low.length
      ? low.length +
        (low.length === 1 ? " text sample falls" : " text samples fall") +
        " below " +
        minimum +
        ":1." +
        (manual
          ? " Where no text colour is suggested, try changing the background."
          : "")
      : "All sample text meets your " + minimum + ":1 target.";
    el("improve").hidden = el("fix-info").hidden = !count;
    el("improve").textContent =
      "Improve " + count + (count === 1 ? " text colour" : " text colours");
    el("improve").onclick = () => change(patch);
  }
  target.onchange = updateContrast;
  el("pair-link").onclick = () => {
    const tab = document.querySelector('[data-panel="access"]');
    tab.click();
    tab.focus({ preventScroll: true });
  };
  function showPreview() {
    el("compare-note").hidden = !compare;
    const s = compare ? initial(state.preset) : state;
    const css = compare ? stylesheet(s) : fullCSS();
    if (themeSheet.textContent !== css) {
      el("blocked-preview").hidden = true;
      themeSheet.textContent = css;
    }
    const mini = el("mini");
    for (const [key, probe] of samples) {
      const color = demo.defaultView.getComputedStyle(probe).color;
      mini.style.setProperty("--" + key, color);
      const badge = el("samples").querySelector(`[data-sample="${key}"]`);
      if (!badge) continue;
      // A computed colour can be rgb(), hsl(), or a wide-gamut colour.
      const rgb = color.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
      const hex = rgb ? "#" + rgb.slice(1).map(n => Number(n).toString(16).padStart(2, "0")).join("") : s[key];
      badge.style.backgroundColor = color;
      badge.style.color = ink(hex);
      badge.style.borderRadius = s.radius + "px";
    }
    mini.style.setProperty("--editor-font", fonts[s.font]);
    for (const key of Object.keys(units))
      mini.style.setProperty("--" + (key === "size" ? "editor-size" : key), s[key] + units[key]);
    el("compare").setAttribute("aria-pressed", String(compare));
    el("compare").textContent = compare ? "Show custom" : "Show original";
    document.querySelector(".stage-bar h2").textContent = compare
      ? "Original"
      : "Live preview";
  }
  el("compare").onclick = () => {
    compare = !compare;
    showPreview();
  };
  function setPhonePreview(phone) {
    el("snKC").classList.toggle("phone", phone);
    el("compact").setAttribute("aria-pressed", String(phone));
    el("desktop").setAttribute("aria-pressed", String(!phone));
  }
  el("compact").onclick = () => setPhonePreview(true);
  el("desktop").onclick = () => setPhonePreview(false);
  el("report").onclick = () => {
    const tab = document.querySelector('[data-panel="access"]');
    tab.click();
    tab.focus();
  };
  function render() {
    for (const [key, { picker, hex, row, chip }] of Object.entries(controls)) {
      row.hidden = key !== selected;
      chip.style.setProperty("--chip", state[key]);
      chip.setAttribute("aria-pressed", String(key === selected));
      picker.value = state[key];
      if (document.activeElement !== hex || lastKey !== key)
        hex.value = state[key];
    }
    const shade = el("shade");
    if (lastKey !== "shade")
      shade.value = Math.round(lightness(channels(state[selected])) * 100);
    el("shade-value").textContent = shade.value + "%";
    shade.style.setProperty("--shade", state[selected]);
    shade.style.setProperty("--position", shade.value + "%");
    shade.setAttribute("aria-label", fields[selected] + " lightness");
    if (el("theme-name").value !== state.name)
      el("theme-name").value = state.name;
    if (versionField.value !== state.themeVersion)
      versionField.value = state.themeVersion;
    const versionOK = validThemeVersion(state.themeVersion);
    versionField.setCustomValidity(versionOK ? "" : "Use three numbers without leading zeros, such as 1.0.3.");
    versionField.setAttribute("aria-invalid", String(!versionOK));
    increaseVersion.disabled = !nextThemeVersion(state.themeVersion);
    el("version-feedback").textContent = versionOK ? "" : versionField.validationMessage;
    for (const button of presets.children) {
      const active = button.dataset.preset === state.preset;
      if (active && button.getAttribute("aria-pressed") !== "true") {
        presets.scrollLeft = button.offsetLeft - (presets.clientWidth - button.offsetWidth) / 2;
      }
      button.setAttribute("aria-pressed", String(active));
    }
    el("font").value = state.font;
    for (const key of Object.keys(units)) {
      el(key).value = state[key];
      document.querySelector('#studio output[for="' + key + '"]').textContent =
        state[key] + units[key];
    }
    el("undo").disabled = !undo.length;
    el("redo").disabled = !redo.length;
    updateContrast();
    showPreview();
    if (custom.value !== state.customCSS) custom.value = state.customCSS;
    el("palette-only").hidden = !state.customCSS.trim();
    source.value = fullCSS();
    const combined = el("combined-css");
    combined.value = source.value;
    if (lastKey === "customCSS") combined.scrollTop = combined.scrollHeight;
    el("custom-status").textContent = el("package-status").textContent = "";
    message.textContent = status.textContent = "";
    try {
      sessionStorage.setItem("sn-builder-v1", JSON.stringify(state));
      el("draft-info").textContent =
        "Draft saved in this tab. Export your project before closing it.";
    } catch {
      el("draft-info").textContent =
        "Tab storage unavailable. Export your project to keep your changes.";
    }
  }
  function valid() {
    const input = document.querySelector("#studio .paint input:invalid");
    if (!input) return true;
    panel("colours");
    input.reportValidity();
    return false;
  }
  function download(filename, data, type) {
    if (!valid()) return;
    const link = document.createElement("a");
    link.download = filename;
    link.href = URL.createObjectURL(new Blob([data], { type }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  setupThemeImport(el, custom.maxLength, parseProject, (patch, isCSS) => {
    change(patch);
    if (isCSS || patch.customCSS) panel("custom");
    message.textContent = (isCSS ? "CSS imported." : "Project opened.") +
      " Undo restores your previous theme.";
    stage.scrollIntoView({ block: "nearest" });
  });
  el("save-project").onclick = () => {
    if (!versionField.reportValidity()) return;
    download(slug() + ".json", JSON.stringify(state, null, 2), "application/json");
  };
  document.querySelector(".theme-export .download").onclick = () =>
    download(slug() + ".css", source.value, "text/css");
  async function copyField(field, feedback, success) {
    const value = field.value;
    try {
      await navigator.clipboard.writeText(value);
      if (field.value === value) feedback.textContent = success;
    } catch {
      const details = field.closest("details");
      if (details) details.open = true;
      field.focus();
      field.select();
      feedback.textContent = "Text selected. Copy it manually.";
    }
  }
  el("copy-css").onclick = () => {
    if (valid()) copyField(source, status, "CSS copied.");
  };
  el("copy-combined").onclick = () =>
    copyField(el("combined-css"), el("custom-status"), "CSS copied.");
  const host = el("host-url"),
    link = el("install-link"),
    feedback = el("package-status");
  function folder() {
    try {
      const url = new URL(host.value);
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        /\.(css|json|zip)$/i.test(url.pathname)
      )
        return;
      if (!url.pathname.endsWith("/")) url.pathname += "/";
      return url;
    } catch {
      return;
    }
  }
  host.oninput = () => {
    const url = folder();
    link.value = url ? new URL("ext.json", url).href : "";
    el("copy-install").disabled = !url;
    feedback.textContent = "";
  };
  el("copy-install").onclick = () =>
    copyField(link, feedback, "Install link copied.");
  el("package").onclick = async () => {
    if (!valid() || !versionField.reportValidity()) return;
    host.oninput();
    const url = folder();
    if (!url) {
      feedback.textContent =
        "Enter an HTTPS folder URL such as https://example.org/theme/.";
      host.focus();
      return;
    }
    const css = source.value,
      name = state.name.trim() || "My theme";
    const latest = link.value, version = state.themeVersion;
    try {
      const { strToU8 } = fflate;
      const bytes = await crypto.subtle.digest("SHA-256", strToU8(latest));
      if (
        latest !== link.value ||
        version !== state.themeVersion ||
        css !== source.value ||
        name !== (state.name.trim() || "My theme")
      )
        return;
      const id = Array.from(new Uint8Array(bytes, 0, 12), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      const bundle = createThemeBundle(css, name, id, url, version, {
        type: "circle",
        background_color: state.tone,
        foreground_color: ink(state.tone),
        border_color: state.line,
      });
      download(hostingZipFilename(name), bundle, "application/zip");
      feedback.textContent =
        "Package ready. Select the three files inside the extracted folder and upload them together. An extra folder will break the install link.";
    } catch {
      feedback.textContent =
        "Could not create the ZIP. Reload the builder over HTTPS and try again.";
    }
  };
  try {
    const saved = sessionStorage.getItem("sn-builder-v1");
    if (saved) state = parseProject(saved, true);
  } catch {
    /* A blocked or outdated draft should not disable the editor. */
  }
  render();
}
