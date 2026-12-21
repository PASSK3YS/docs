(() => {
  const get = (id) => document.getElementById(id);
  const canvas = get("picture"),
    viewport = get("viewport"),
    result = get("result");
  const input = get("images"),
    drop = get("drop"),
    zoom = get("zoom");
  const undo = get("undo"),
    redo = get("redo"),
    save = get("save"),
    pan = get("pan");
  const blocks = [],
    future = [];
  let image,
    ctx,
    drag,
    moving = false,
    saving = false;

  function scale() {
    if (!image) return;
    const fit = Math.min(
      viewport.clientWidth,
      (window.innerHeight * 0.56 * canvas.width) / canvas.height,
    );
    canvas.style.width = fit * Number(zoom.value) + "px";
  }

  const effects = [...document.querySelectorAll("#editor [data-effect]")];
  const strength = get("strength");
  const levels = { blur: 6, pixelate: 6 };
  let effect = "solid";
  const scratch = document.createElement("canvas");
  function showEffect() {
    for (const button of effects)
      button.setAttribute(
        "aria-pressed",
        String(effect === button.dataset.effect),
      );
    get("adjust").hidden = effect === "solid";
    get("warning").hidden =
      effect === "solid" && blocks.every((b) => b.effect === "solid");
    if (effect === "solid") return;
    strength.value = levels[effect];
    get("amount").textContent = strength.value + " / 10";
    get("strength-label").textContent =
      effect === "blur" ? "Blur strength" : "Pixel size";
    get("scope").textContent =
      blocks.at(-1)?.effect === effect
        ? "Adjusts the last area and sets the next one."
        : "Applies to the next area you draw.";
  }
  for (const button of effects)
    button.onclick = () => {
      effect = button.dataset.effect;
      mode(false);
      showEffect();
    };
  strength.oninput = () => {
    levels[effect] = strength.valueAsNumber;
    const last = blocks.at(-1);
    if (last?.effect === effect) {
      last.level = levels[effect];
      paint();
    }
    get("amount").textContent = strength.value + " / 10";
  };
  function area(box) {
    return { box, effect, level: levels[effect] };
  }
  // Smooth a reduced copy with a separable [1, 2, 1] kernel. This also
  // works on mobile browsers without support for canvas filter effects.
  function soften(context, w, h) {
    const pixels = context.getImageData(0, 0, w, h);
    const data = pixels.data,
      temp = new Uint8ClampedArray(data.length);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        for (let c = i; c < i + 4; c++)
          temp[c] =
            (data[x ? c - 4 : c] + 2 * data[c] + data[x < w - 1 ? c + 4 : c]) /
            4;
      }
    const stride = w * 4;
    for (let i = 0; i < data.length; i++)
      data[i] =
        (temp[i < stride ? i : i - stride] +
          2 * temp[i] +
          temp[i + stride < data.length ? i + stride : i]) /
        4;
    context.putImageData(pixels, 0, 0);
  }
  function applyEffect({ box, effect, level }) {
    const [x, y, w, h] = box;
    if (!w || !h) return;
    if (effect === "solid") {
      ctx.fillRect(...box);
      return;
    }
    const size = Math.max(
      1 + level,
      Math.ceil((Math.max(w, h) * level * level) / 800),
    );
    const cols = Math.max(1, Math.round(w / size)),
      rows = Math.max(1, Math.round(h / size));
    scratch.width = cols;
    scratch.height = rows;
    const sample = scratch.getContext("2d");
    sample.imageSmoothingQuality = "high";
    sample.drawImage(canvas, x, y, w, h, 0, 0, cols, rows);
    if (effect === "blur") soften(sample, cols, rows);
    ctx.clearRect(x, y, w, h);
    ctx.imageSmoothingEnabled = effect === "blur";
    ctx.drawImage(scratch, x, y, w, h);
    ctx.imageSmoothingEnabled = true;
  }
  function paint(draft) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0);
    ctx.fillStyle = "#000";
    const areas = draft ? [...blocks, area(draft)] : blocks;
    // Mask first so filtered neighbours cannot sample sensitive pixels.
    // Mask again afterwards so an overlap stays fully opaque.
    for (const item of areas) if (item.effect === "solid") applyEffect(item);
    if (areas.every((item) => item.effect === "solid")) return;
    for (const item of areas) if (item.effect !== "solid") applyEffect(item);
    for (const item of areas) if (item.effect === "solid") applyEffect(item);
  }
  function controls() {
    const busy = !!drag || saving;
    for (const button of effects) button.disabled = busy;
    strength.disabled = busy;
    showEffect();
    undo.disabled = busy || !blocks.length;
    redo.disabled = busy || !future.length;
    save.disabled = busy || !blocks.length;
    zoom.disabled = get("clear").disabled = busy;
    pan.disabled = busy || zoom.value === "1";
    pan.title = zoom.value === "1" ? "Zoom in to pan" : "";
    get("count").textContent = saving
      ? "Preparing PNG…"
      : blocks.length +
        " " +
        (blocks.length === 1 ? "area" : "areas") +
        " covered";
  }
  function mode(value) {
    moving = value;
    viewport.classList.toggle("moving", moving);
    pan.setAttribute("aria-pressed", String(moving));
    pan.textContent = moving ? "Draw" : "Pan";
    get("hint").textContent = moving
      ? "Drag to move the image. Select Draw to cover more details."
      : "Drag over each detail you want to hide. Leave a little space around the edges.";
  }
  async function open(files) {
    if (get("choose").disabled || image || !files.length) return;
    if (files.length !== 1) {
      result.textContent = "Choose one image at a time.";
      return;
    }
    const file = files[0];
    if (file.size > 25000000) {
      result.textContent = "Choose an image under 25 MB.";
      return;
    }
    get("choose").disabled = get("sample").disabled = true;
    result.textContent = "Opening image…";
    let url;
    try {
      const type = identifyStillImage(await file.arrayBuffer());
      if (!type || type === "animated") {
        result.textContent = "Choose a still JPEG, PNG or WebP image.";
        return;
      }
      const source = new Image();
      url = URL.createObjectURL(file.slice(0, file.size, "image/" + type));
      source.src = url;
      await source.decode();
      const w = source.naturalWidth,
        h = source.naturalHeight;
      if (w * h > 32000000 || Math.max(w, h) > 16384) {
        result.textContent =
          "Use up to 32 megapixels and 16,384 pixels per side.";
        return;
      }
      canvas.width = w;
      canvas.height = h;
      ctx = canvas.getContext("2d");
      image = source;
      paint();
      get("filename").textContent = file.name;
      get("dimensions").textContent = w + " × " + h + " px";
      result.textContent = "";
      get("start").hidden = true;
      get("editor").hidden = false;
      zoom.value = "1";
      effect = "solid";
      mode(false);
      scale();
      controls();
      effects[0].focus({ preventScroll: true });
      get("editor").scrollIntoView?.({ block: "nearest" });
    } catch {
      clearImage();
      result.textContent = "Could not open this image. Try another file.";
    } finally {
      if (url) URL.revokeObjectURL(url);
      get("choose").disabled = get("sample").disabled = false;
    }
  }
  function clearImage() {
    image = null;
    scratch.width = scratch.height = 0;
    canvas.width = canvas.height = 0;
    blocks.length = future.length = 0;
    get("editor").hidden = true;
    get("start").hidden = false;
    get("filename").textContent = "";
    get("dimensions").textContent = "";
    result.textContent = "";
  }

  // Round outwards so even partially selected edge pixels are replaced.
  function rectangle(e) {
    const r = canvas.getBoundingClientRect();
    const x = (v) =>
      Math.max(
        0,
        Math.min(canvas.width, ((v - r.left) * canvas.width) / r.width),
      );
    const y = (v) =>
      Math.max(
        0,
        Math.min(canvas.height, ((v - r.top) * canvas.height) / r.height),
      );
    const left = Math.floor(x(Math.min(drag.x, e.clientX))),
      top = Math.floor(y(Math.min(drag.y, e.clientY)));
    return [
      left,
      top,
      Math.ceil(x(Math.max(drag.x, e.clientX))) - left,
      Math.ceil(y(Math.max(drag.y, e.clientY))) - top,
    ];
  }
  canvas.onpointerdown = (e) => {
    if (drag || saving || e.button !== 0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: viewport.scrollLeft,
      top: viewport.scrollTop,
    };
    controls();
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    if (moving) {
      viewport.scrollLeft = drag.left + drag.x - e.clientX;
      viewport.scrollTop = drag.top + drag.y - e.clientY;
    } else paint(rectangle(e));
  };
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    if (!moving && e.clientX !== drag.x && e.clientY !== drag.y) {
      const box = rectangle(e);
      if (box[2] && box[3]) {
        blocks.push(area(box));
        future.length = 0;
      }
    }
    finish();
  };
  function finish() {
    drag = null;
    paint();
    controls();
  }
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (drag?.id === e.pointerId) finish();
  };
  function restoreLevel() {
    const last = blocks.at(-1);
    if (last && last.effect !== "solid") levels[last.effect] = last.level;
  }
  undo.onclick = () => {
    future.push(blocks.pop());
    restoreLevel();
    finish();
  };
  redo.onclick = () => {
    blocks.push(future.pop());
    restoreLevel();
    finish();
  };
  pan.onclick = () => mode(!moving);
  zoom.onchange = () => {
    scale();
    mode(false);
    controls();
  };
  window.addEventListener("resize", () => {
    if (drag) finish();
    scale();
  });
  get("clear").onclick = () => {
    clearImage();
    get("choose").focus();
  };
  save.onclick = async () => {
    if (!blocks.length || drag || saving) return;
    result.textContent = "";
    saving = true;
    controls();
    try {
      paint();
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!blob?.size) throw Error();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "redacted.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      saving = false;
      controls();
      result.textContent = "Could not save this image. Try a smaller file.";
      return;
    }
    saving = false;
    controls();
  };

  // Generate a fictional boarding pass locally, then use the same path as an upload.
  get("sample").onclick = (event) => {
    event.stopPropagation();
    const sample = document.createElement("canvas");
    sample.width = 1200;
    sample.height = 720;
    const c = sample.getContext("2d");
    const background = c.createLinearGradient(0, 0, 1200, 720);
    background.addColorStop(0, "#d3caff");
    background.addColorStop(1, "#8581cf");
    c.fillStyle = background;
    c.fillRect(0, 0, 1200, 720);
    c.fillStyle = "#fff";
    c.beginPath();
    c.roundRect(78, 94, 1044, 532, 26);
    c.fill();
    c.clip();
    c.fillStyle = "#332c67";
    c.fillRect(78, 94, 1044, 102);
    function text(value, x, y, size, colour = "#282346", weight = 600) {
      c.font = weight + " " + size + "px Arial, sans-serif";
      c.fillStyle = colour;
      c.fillText(value, x, y);
    }
    text("✈   BOARDING PASS", 125, 159, 34, "white");
    text("SAMPLE", 930, 156, 26, "#dcd5ff");
    text("DUB", 124, 325, 96);
    text("→", 415, 320, 86, "#6852bd");
    text("LHR", 615, 325, 96);
    text("Dublin", 130, 367, 30, "#675f83", 400);
    text("London", 620, 367, 30, "#675f83", 400);
    for (const [label, value, x, y] of [
      ["PASSENGER", "Alex Morgan", 130, 460],
      ["BOOKING REF", "XQ8K2P", 480, 460],
      ["FLIGHT", "AB 123", 130, 565],
      ["GATE", "B12", 480, 565],
      ["SEAT", "14A", 695, 565],
    ]) {
      text(label, x, y - 40, 21, "#675f83");
      text(value, x, y, 34);
    }
    c.strokeStyle = "#ada7c9";
    c.setLineDash([10, 10]);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(884, 196);
    c.lineTo(884, 626);
    c.stroke();
    c.fillStyle = "#292347";
    for (let y = 238; y < 582; y += 10) c.fillRect(936, y, 135, 2 + (y % 7));
    get("sample").disabled = true;
    sample.toBlob((blob) => {
      get("sample").disabled = get("choose").disabled;
      if (blob)
        open([
          new File([blob], "Sample boarding pass.png", { type: "image/png" }),
        ]);
      else
        result.textContent =
          "Could not create the sample. Choose an image instead.";
    }, "image/png");
  };
  drop.onclick = () => {
    if (!get("choose").disabled) input.click();
  };
  input.onchange = () => {
    open([...input.files]);
    input.value = "";
  };
  drop.ondragover = (e) => {
    e.preventDefault();
    drop.classList.add("over");
  };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.classList.remove("over");
    return open(e.dataTransfer.files);
  };
})();
