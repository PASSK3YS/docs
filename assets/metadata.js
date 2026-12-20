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

  // Read container signatures instead of trusting extensions or file picker filters.
  function identify(buffer) {
    const view = new DataView(buffer);
    if (view.byteLength < 12) return;
    if (view.getUint32(0) >>> 8 === 0xffd8ff) return "jpeg";
    const tag = (i) => String.fromCharCode(...new Uint8Array(buffer, i, 4));
    const png =
      view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a;
    if (!png && !(tag(0) === "RIFF" && tag(8) === "WEBP")) return;
    // Avoid silently converting an animation into a single still frame.
    for (let i = png ? 8 : 12; i + 8 <= view.byteLength;) {
      const type = tag(png ? i + 4 : i);
      if (png && type === "acTL") return "animated";
      if (png && type === "IDAT") break;
      if (!png && (type === "ANIM" || type === "ANMF")) return "animated";
      if (png) i += 12 + view.getUint32(i);
      else {
        const bytes = view.getUint32(i + 4, true);
        i += 8 + bytes + (bytes % 2);
      }
    }
    return png ? "png" : "webp";
  }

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

  async function rebuild(file, row, n) {
    const title = document.createElement("span"),
      note = document.createElement("small");
    title.textContent = file.name;
    title.append(note);
    row.append(title);
    const fail = (text) => {
      note.textContent = text;
      return false;
    };
    if (file.size > 25000000)
      return fail("Over 25 MB. Choose a smaller image.");
    let source;
    const canvas = document.createElement("canvas");
    try {
      const type = identify(await file.arrayBuffer());
      if (!type) return fail("Choose a JPEG, PNG or WebP image.");
      if (type === "animated") return fail("Animated images are unsupported.");
      const image = new Image();
      source = URL.createObjectURL(file.slice(0, file.size, "image/" + type));
      image.src = source;
      await image.decode();
      const { naturalWidth: w, naturalHeight: h } = image;
      if (w * h > 32000000 || Math.max(w, h) > 16384)
        return fail(
          "Too large. Use up to 32 megapixels and 16,384 pixels per side.",
        );
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(image, 0, 0);
      const mime = type === "jpeg" ? "image/jpeg" : "image/png";
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, mime, 0.95),
      );
      if (!blob || !blob.size)
        return fail("Could not save a copy. Try a smaller image.");
      const link = document.createElement("a"),
        thumb = document.createElement("img");
      link.dataset.number = n;
      link.dataset.extension = blob.type === "image/jpeg" ? ".jpg" : ".png";
      link.href = URL.createObjectURL(blob);
      link.textContent =
        blob.type === "image/jpeg" ? "Download JPEG" : "Download PNG";

      thumb.src = link.href;
      thumb.alt = "";
      note.textContent =
        w + " × " + h + " · " + size(file.size) + " → " + size(blob.size);
      const filename = document.createElement("small");
      filename.className = "filename";
      title.append(filename);
      row.prepend(thumb);
      row.append(link);
      nameCopy(row);
      return true;
    } catch {
      return fail("Could not read this image. Try another file.");
    } finally {
      if (source) URL.revokeObjectURL(source);
      canvas.width = canvas.height = 0;
    }
  }

  function reset() {
    for (const a of list.querySelectorAll("a")) URL.revokeObjectURL(a.href);
    list.replaceChildren();
    clear.hidden = true;
    status.textContent = "";
  }
  async function process(files) {
    if (drop.disabled || !files.length) return;
    if (files.length > 10) {
      status.textContent = "Choose up to 10 images at once.";
      return;
    }
    reset();
    drop.disabled = true;
    let ready = 0;
    try {
      for (const [index, file] of files.entries()) {
        status.textContent =
          "Processing " + (index + 1) + " of " + files.length + "…";
        const row = document.createElement("li");
        list.append(row);
        if (await rebuild(file, row, index + 1)) ready++;
      }
      status.textContent = ready + " of " + files.length + " ready to download";
    } finally {
      clear.hidden = drop.disabled = false;
    }
  }
  clear.onclick = reset;
  drop.onclick = () => input.click();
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
