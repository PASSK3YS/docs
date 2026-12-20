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
  function paint(draft) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0);
    ctx.fillStyle = "#000";
    for (const box of blocks) ctx.fillRect(...box);
    if (draft) ctx.fillRect(...draft);
  }
  function controls() {
    const busy = !!drag || saving;
    undo.disabled = busy || !blocks.length;
    redo.disabled = busy || !future.length;
    save.disabled = busy || !blocks.length;
    zoom.disabled = pan.disabled = get("clear").disabled = busy;
    result.textContent = saving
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
    if (drop.disabled || image || !files.length) return;
    if (files.length !== 1) {
      result.textContent = "Choose one image at a time.";
      return;
    }
    const file = files[0];
    if (file.size > 25000000) {
      result.textContent = "Choose an image under 25 MB.";
      return;
    }
    drop.disabled = true;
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
      drop.hidden = true;
      get("editor").hidden = false;
      zoom.value = "1";
      mode(false);
      scale();
      controls();
    } catch {
      clearImage();
      result.textContent = "Could not open this image. Try another file.";
    } finally {
      if (url) URL.revokeObjectURL(url);
      drop.disabled = false;
    }
  }
  function clearImage() {
    image = null;
    canvas.width = canvas.height = 0;
    blocks.length = future.length = 0;
    get("editor").hidden = true;
    drop.hidden = false;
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
        blocks.push(box);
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
  undo.onclick = () => {
    future.push(blocks.pop());
    finish();
  };
  redo.onclick = () => {
    blocks.push(future.pop());
    finish();
  };
  pan.onclick = () => mode(!moving);
  zoom.onchange = () => {
    scale();
    mode(false);
  };
  window.addEventListener("resize", () => {
    if (drag) finish();
    scale();
  });
  get("clear").onclick = () => {
    clearImage();
    drop.focus();
  };
  save.onclick = async () => {
    if (!blocks.length || drag || saving) return;
    saving = true;
    controls();
    try {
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
  drop.onclick = () => input.click();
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
