(() => {
  const byId = (id) => document.getElementById(id);
  const input = byId("images"),
    drop = byId("drop");
  const list = byId("copies"),
    clear = byId("clear-images"),
    status = byId("progress");
  const size = (bytes) =>
    bytes < 1e6
      ? Math.ceil(bytes / 1000) + " KB"
      : (bytes / 1e6).toFixed(1) + " MB";

  const randomNames = byId("random-names");
  function nameCopy(row) {
    const link = row.querySelector("a");
    const stem = randomNames.checked
      ? Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join("")
      : "image-" + link.dataset.number;
    link.download = stem + link.dataset.extension;
    link.setAttribute("aria-label", link.textContent + " as " + link.download);
    row.querySelector(".filename").textContent = link.download;
  }
  randomNames.onchange = () => {
    for (const link of list.querySelectorAll("a")) nameCopy(link.closest("li"));
  };

  const all = byId("clean-all");
  const start = byId("start"),
    batch = byId("batch"),
    choose = byId("choose"),
    sample = byId("sample");
  let items = [];
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  const categories = [
    [
      "Location",
      /gps|latitude|longitude|altitude|location|country|city|address|province|sublocation/i,
      "Coordinates and place names can identify where a photo was taken.",
    ],
    [
      "Device",
      /make$|model|serial|software|firmware|lens|device/i,
      "Camera and software details may identify your device.",
    ],
    [
      "Date and time",
      /date|timestamp|offsettime|subsec/i,
      "Capture and edit times can reveal when you were somewhere.",
    ],
    [
      "Camera settings",
      /exposure|aperture|fnumber|focal|iso|flash|balance|metering|shutter/i,
      "These describe how the camera captured the image.",
    ],
    [
      "Ownership",
      /owner|author|artist|creator|copyright|credit|by.line|rights|contact/i,
      "These fields may include names or contact details.",
    ],
    [
      "Advanced",
      /.*/,
      "Other embedded tags can include descriptions, comments and identifiers.",
    ],
  ];
  // JPEG COM segments are separate from EXIF and IPTC.
  function comments(buffer, add) {
    const b = new Uint8Array(buffer);
    let i = 2,
      n = 0;
    while (i + 3 < b.length && b[i] === 255) {
      while (b[i] === 255) i++;
      const marker = b[i++];
      if (marker === 218 || marker === 217) break;
      const len = b[i] * 256 + b[i + 1];
      if (!len || len < 2 || i + len > b.length) break;
      if (marker === 254)
        add(
          "JPEG",
          "Comment " + ++n,
          new TextDecoder().decode(b.subarray(i + 2, i + len)),
        );
      i += len;
    }
  }
  async function scan(buffer, type) {
    const fields = [];
    let complete = true;
    function add(source, key, value) {
      if (fields.length >= 500) {
        complete = false;
        return;
      }
      const group = categories.find(([name, re]) => re.test(key))[0];
      const text = String(value ?? "").trim();
      fields.push({
        source,
        key: key.slice(0, 180),
        group,
        value:
          text.length > 1024 ? text.slice(0, 1024) + "…" : text || "Present",
      });
    }
    try {
      if (type === "jpeg") comments(buffer, add);
      const tags = await ExifReader.load(buffer, {
        expanded: true,
        async: true,
      });
      for (const source of [
        "gps",
        "exif",
        "iptc",
        "xmp",
        "pngText",
        "photoshop",
        "makerNotes",
      ]) {
        const entries = Object.entries(tags[source] || {}).filter(
          ([key]) => key !== "_raw",
        );
        if (source === "xmp" && tags.xmp?._raw && !entries.length)
          complete = false;
        for (const [key, tag] of entries) {
          if (
            source === "exif" &&
            /^GPS(Latitude|Longitude|Altitude)(Ref)?$/.test(key) &&
            tags.gps?.[key.slice(3).replace(/Ref$/, "")] != null
          )
            continue;
          const v = tag?.description ?? tag?.value ?? tag;
          add(
            source === "pngText" ? "PNG" : source.toUpperCase(),
            key,
            typeof v === "object" ? "Embedded data" : v,
          );
        }
      }
      if (tags.thumbnail) add("EXIF", "Embedded thumbnail", "Present");
    } catch {
      complete = false;
    }
    return { complete, fields };
  }
  function report(item) {
    const data = { original: item.before, copy: item.after };
    const a = el("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.download = "metadata-" + item.n + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function icon(path) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS(svg.namespaceURI, "path");
    shape.setAttribute("d", path);
    svg.append(shape);
    return svg;
  }
  const symbols = {
    "File information": "M5 3h10l4 4v14H5zM9 11h6m-6 5h6",
    Location:
      "M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0zM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    Device: "M3 6h5l2-3h4l2 3h5v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
    "Date and time": "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
    "Camera settings": "M3 7h9m4 0h5M3 17h4m4 0h10M12 5h4v4h-4zM7 15h4v4H7z",
    Ownership: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
    Advanced: "m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16",
  };
  function render(item) {
    const { row, before, after, show } = item;
    const expanded = new Set(
      [...row.querySelectorAll("details[open]")].map((d) => d.dataset.section),
    );
    const header = el("div", null, "file-head"),
      actions = el("div", null, "actions");
    const title = el("div", null, "file-name");
    title.append(el("strong", item.file.name));
    title.append(
      el(
        "small",
        before.format + " · " + before.dimensions + " · " + size(before.bytes),
      ),
    );
    header.append(item.thumb, title);
    const scan = after || before;
    const count = scan.fields.length;
    const state = el("div", null, "result");
    const remaining = count === 1 ? "1 field" : count + " fields";
    const badge = el(
      "strong",
      !scan.complete
        ? "Scan incomplete"
        : count
          ? remaining + (after ? " still detected" : " detected")
          : after
            ? "Copy checked"
            : "Scan complete",
      "badge",
    );
    badge.classList.add(!scan.complete || count ? "review" : "checked");
    state.append(badge);
    if (after)
      state.append(
        el(
          "span",
          before.fields.length + " in original · " + count + " in copy",
        ),
      );
    if (!scan.complete || !before.complete)
      state.append(
        el(
          "span",
          "Scan incomplete. Some metadata may be missing from the results.",
        ),
      );
    else if (!count)
      state.append(
        el(
          "span",
          "No personal metadata detected in " +
            (after ? "the copy." : "this scan."),
        ),
      );
    else if (scan.fields.some((f) => f.group === "Location"))
      state.append(
        el("span", "Location data found. Review it before sharing."),
      );
    else state.append(el("span", "Review the details below before sharing."));
    row.replaceChildren(header, state);
    const panel = el("div", null, "inspection");
    function section(name, hint, total) {
      const d = el("details");
      d.dataset.section = name;
      d.open = expanded.has(name);
      const label = el("summary");
      label.append(icon(symbols[name]), el("span", name));
      if (total) label.append(el("span", total, "total"));
      label.append(icon("M6 9l6 6 6-6"));
      d.append(label);
      if (hint) d.append(el("small", hint));
      panel.append(d);
      return d;
    }
    function line(parent, ...cells) {
      const div = el("div", null, "comparison");
      cells.forEach((c) => div.append(el("div", c)));
      parent.append(div);
    }
    const info = section("File information");
    if (after) line(info, "", "Original", "Copy");
    for (const [label, key] of [
      ["Format", "format"],
      ["Dimensions", "dimensions"],
      ["Size", "bytes"],
    ]) {
      const val = (obj) =>
        key === "bytes" ? obj.bytes.toLocaleString() + " bytes" : obj[key];
      line(info, label, val(before), ...(after ? [val(after)] : []));
    }
    const pairs = new Map();
    for (const [side, result] of [
      ["original", before],
      ["copy", after],
    ]) {
      for (const field of result?.fields || []) {
        const id = field.source + ":" + field.key;
        if (!pairs.has(id)) pairs.set(id, { field });
        pairs.get(id)[side] = field.value;
      }
    }
    for (const [name, , hint] of categories) {
      const rows = [...pairs.values()].filter((r) => r.field.group === name);
      if (!rows.length) continue;
      const d = section(name, hint, rows.length);
      if (after) line(d, "Field", "Original", "Copy");
      for (const { field, original, copy } of rows) {
        const label =
          field.source +
          " · " +
          (show ||
          /^(author|description|title|copyright|comment|creation time|software)$/i.test(
            field.key,
          ) ||
          (field.source !== "PNG" && field.source !== "XMP")
            ? field.key.replace(/([a-z])([A-Z])/g, "$1 $2")
            : "Field");
        const value = (v) => (show ? v : "Hidden");
        line(
          d,
          label,
          original === undefined ? "—" : value(original),
          ...(after
            ? [
                copy === undefined
                  ? after.complete
                    ? "Not detected"
                    : "Unknown"
                  : value(copy),
              ]
            : []),
        );
      }
    }
    if (pairs.size) {
      const reveal = el(
        "button",
        show ? "Hide values" : "Reveal values",
        "reveal",
      );
      reveal.onclick = () => {
        item.show = !show;
        render(item);

        row.querySelector(".reveal").focus({ preventScroll: true });
      };
      reveal.prepend(
        icon(
          show
            ? "M3 3l18 18M9 5q9-1 13 7l-3 4M5 8l-3 4q5 9 14 6"
            : "M2 12Q12-3 22 12 12 27 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
        ),
      );
      actions.append(reveal);
      if (show) {
        const save = el("button", "Save JSON report");
        save.onclick = () => report(item);
        actions.append(save);
        row.append(
          el(
            "small",
            "This report includes revealed values and may contain personal information.",
            "warning",
          ),
        );
      }
    }
    row.append(panel, actions);
    if (after) {
      actions.append(el("small", item.link.download, "filename"), item.link);
    } else {
      const button = el("button", "Remove metadata", "remove primary");
      button.onclick = () => clean([item]);
      actions.append(button);
    }
  }
  async function draw(file, type, preview) {
    const image = new Image();
    const url = URL.createObjectURL(file.slice(0, file.size, "image/" + type));
    try {
      image.src = url;
      await image.decode();
      const { naturalWidth: w, naturalHeight: h } = image;
      if (w * h > 32000000 || Math.max(w, h) > 16384) return;
      const canvas = el("canvas");
      const ratio = preview ? Math.min(1, 160 / Math.max(w, h)) : 1;
      canvas.width = Math.max(1, Math.round(w * ratio));
      canvas.height = Math.max(1, Math.round(h * ratio));
      canvas
        .getContext("2d")
        .drawImage(image, 0, 0, canvas.width, canvas.height);
      return { canvas, dimensions: w + " × " + h };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function inspect(file, n) {
    const row = el("li");
    list.append(row);
    function fail(message) {
      row.classList.add("failed");
      row.append(el("span", file.name), el("small", message));
    }
    if (file.size > 25000000)
      return fail("Over 25 MB. Choose a smaller image.");
    try {
      const bytes = await file.arrayBuffer();
      const type = identifyStillImage(bytes);
      if (!type) return fail("Choose a JPEG, PNG or WebP image.");
      if (type === "animated") return fail("Animated images are unsupported.");
      const preview = await draw(file, type, true);
      if (!preview)
        return fail(
          "Too large. Use up to 32 megapixels and 16,384 pixels per side.",
        );
      const before = {
        format: type.toUpperCase(),
        dimensions: preview.dimensions,
        bytes: file.size,
        ...(await scan(bytes, type)),
      };
      const item = { file, n, row, type, before, thumb: preview.canvas };
      render(item);
      items.push(item);
    } catch {
      fail("Could not read this image. Try another file.");
    }
  }
  async function rebuild(item) {
    const { file, type, row, n } = item;
    const { canvas } = await draw(file, type, false);
    const mime = type === "jpeg" ? "image/jpeg" : "image/png";
    let blob;
    try {
      blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.95));
    } finally {
      canvas.width = canvas.height = 0;
    }
    if (!blob?.size) throw Error();
    const bytes = await blob.arrayBuffer();
    const output = identifyStillImage(bytes);
    if (!["png", "jpeg"].includes(output)) throw Error();
    const preview = await draw(blob, output, true);
    item.after = {
      format: output.toUpperCase(),
      dimensions: preview.dimensions,
      bytes: blob.size,
      ...(await scan(bytes, output)),
    };
    const link = el("a", "Download " + item.after.format);
    link.prepend(icon("M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5"));
    link.dataset.number = n;
    link.dataset.extension = output === "jpeg" ? ".jpg" : ".png";
    link.href = URL.createObjectURL(blob);
    item.link = link;
    render(item);
    nameCopy(row);
  }
  function reset() {
    for (const a of list.querySelectorAll("a")) URL.revokeObjectURL(a.href);
    items = [];
    start.hidden = false;
    batch.hidden = true;
    list.replaceChildren();
    all.hidden = clear.hidden = true;
    status.textContent = "";
  }
  async function run(queue, label, task) {
    if (drop.disabled) return;
    drop.disabled = all.disabled = clear.disabled = true;
    list.inert = true;
    try {
      for (const [index, entry] of queue.entries()) {
        status.textContent =
          label + " " + (index + 1) + " of " + queue.length + "…";
        await task(entry, index + 1);
      }
    } finally {
      list.inert = false;
      clear.hidden = drop.disabled = all.disabled = clear.disabled = false;
      all.hidden = items.filter((i) => !i.after).length < 2;
    }
  }
  async function clean(queue) {
    await run(queue, "Cleaning and checking", async (item) => {
      try {
        await rebuild(item);
      } catch {
        render(item);
        item.row.append(
          el("small", "Could not create a copy. Try a smaller image."),
        );
      }
    });
    status.textContent =
      items.filter((i) => i.after).length +
      " of " +
      list.children.length +
      " ready to download";
  }
  all.onclick = () => clean(items.filter((i) => !i.after));
  async function process(files) {
    if (drop.disabled || !files.length) return;
    if (files.length > 10) {
      status.textContent = "Choose up to 10 images at once.";
      return;
    }
    reset();
    start.hidden = true;
    batch.hidden = false;
    await run(files, "Inspecting", inspect);
    status.textContent =
      items.length +
      " of " +
      files.length +
      (files.length === 1 ? " image opened" : " images opened");
  }
  clear.onclick = () => {
    reset();
    choose.focus();
  };
  drop.onclick = () => {
    if (!drop.disabled) input.click();
  };
  sample.onclick = async (event) => {
    event.stopPropagation();
    if (drop.disabled) return;
    drop.disabled = sample.disabled = choose.disabled = true;
    status.textContent = "Opening sample…";
    let file;
    try {
      const response = await fetch(sample.dataset.src);
      if (!response.ok) throw Error();
      file = new File([await response.blob()], "Sample landscape.jpg", {
        type: "image/jpeg",
      });
    } catch {
      status.textContent = "Couldn’t open the sample. Choose an image instead.";
    } finally {
      drop.disabled = sample.disabled = choose.disabled = false;
    }
    if (file) await process([file]);
  };
  input.onchange = () => {
    const files = Array.from(input.files);
    input.value = "";
    process(files);
  };
  drop.ondragover = (e) => {
    e.preventDefault();
    drop.classList.add("over");
  };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.classList.remove("over");
    process(Array.from(e.dataTransfer.files));
  };
})();
