(() => {
  const get = (id) => document.getElementById(id);
  const input = get("images"),
    drop = get("drop"),
    clear = get("clear-scan");
  const status = get("scan-status"),
    results = get("codes");
  const workerURL = new URL(
    "qr-worker.js",
    document.currentScript?.src || document.baseURI,
  );

  function decode(pixels) {
    return new Promise((resolve, reject) => {
      const worker = new Worker(workerURL);
      const timer = setTimeout(() => finish(null), 20000);
      function finish(codes) {
        clearTimeout(timer);
        worker.terminate();
        if (codes) resolve(codes);
        else reject(new Error("Reader unavailable"));
      }
      worker.onerror = () => finish(null);
      worker.onmessage = (event) => finish(event.data);
      worker.postMessage(pixels, [pixels.data.buffer]);
    });
  }

  function describe(text) {
    const value = text.trim();
    if (/^https?:/i.test(value)) {
      try {
        const url = new URL(value);
        const notes = [];
        if (url.username || url.password)
          notes.push(
            "This link contains login information. Check the hostname carefully.",
          );
        if (url.protocol === "http:")
          notes.push("This link uses HTTP without encryption.");
        return { type: "Web link", host: url.hostname, notes };
      } catch {
        return { type: "Invalid web link" };
      }
    }
    const types = [
      [/^WIFI:/i, "Wi-Fi network"],
      [/^mailto:/i, "Email"],
      [/^tel:/i, "Phone number"],
      [/^(sms|smsto):/i, "Text message"],
      [/^BEGIN:VCARD/i, "Contact"],
      [/^geo:/i, "Location"],
      [/^otpauth:/i, "Authenticator setup"],
      [/^[a-z][a-z0-9+.-]*:/i, "Other link or data"],
    ];
    return {
      type: types.find(([pattern]) => pattern.test(value))?.[1] || "Text",
    };
  }

  function display(text, index) {
    const card = document.createElement("article");
    const add = (tag, label, style = "") => {
      const el = document.createElement(tag);
      el.textContent = label;
      el.className = style;
      card.append(el);
      return el;
    };
    const { type, host, notes = [] } = describe(text);
    add("h2", type);
    if (host) {
      add("label", "Hostname");
      add("p", host, "host");
    }
    if (/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/u.test(text))
      notes.push(
        "This code contains invisible or direction-changing characters.",
      );
    if (notes.length) add("p", notes.join(" "), "notice");
    if (!text) {
      add("p", "This code has no readable text.");
      return card;
    }
    // Never interpolate QR content into markup, links or network requests.
    const label = add("label", "Decoded contents");
    const field = add("textarea", "");
    field.id = label.htmlFor = "payload-" + index;
    field.readOnly = true;
    field.spellcheck = false;
    field.dir = "ltr";
    field.value = text;
    const copy = add("button", "Copy contents");
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = "Copied";
        setTimeout(() => (copy.textContent = "Copy contents"), 1800);
      } catch {
        field.focus();
        field.select();
        status.textContent = "Text selected. Use your device’s Copy command.";
      }
    };
    return card;
  }
  function reset() {
    results.replaceChildren();
    clear.hidden = true;
    status.textContent = "";
  }
  async function inspect(files) {
    if (drop.disabled || !files.length) return;
    reset();
    if (files.length !== 1) {
      status.textContent = "Choose one image at a time.";
      return;
    }
    const file = files[0];
    if (file.size > 25000000) {
      status.textContent = "Choose an image up to 25 MB.";
      return;
    }
    drop.disabled = true;
    status.textContent = "Reading image…";
    let url;
    const canvas = document.createElement("canvas");
    try {
      const type = identifyStillImage(await file.arrayBuffer());
      if (!type || type === "animated") {
        status.textContent = "Choose a still JPEG, PNG or WebP image.";
        return;
      }
      const image = new Image();
      url = URL.createObjectURL(file.slice(0, file.size, "image/" + type));
      image.src = url;
      await image.decode();
      const w = image.naturalWidth,
        h = image.naturalHeight;
      if (w * h > 32000000 || Math.max(w, h) > 16384) {
        status.textContent = "Crop the image around the code and try again.";
        return;
      }
      const scale = Math.min(1, 3000 / Math.max(w, h));
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const codes = await decode(data);
      if (!codes.length) {
        status.textContent =
          "No QR code found. Try a sharper image with the full code and its border visible.";
        return;
      }
      results.replaceChildren(...codes.map(display));
      status.textContent =
        codes.length === 1
          ? "1 QR code found"
          : codes.length + " QR codes found";
      clear.hidden = false;
    } catch {
      status.textContent =
        "Could not read this image. Reload the page or try another file.";
    } finally {
      canvas.width = canvas.height = 0;
      if (url) URL.revokeObjectURL(url);
      drop.disabled = false;
    }
  }
  clear.onclick = () => {
    reset();
    drop.focus();
  };
  drop.onclick = () => input.click();
  input.onchange = () => {
    inspect([...input.files]);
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
    return inspect(e.dataTransfer.files);
  };
  document.addEventListener("paste", (e) => {
    const files = e.clipboardData?.files;
    if (files?.length) {
      e.preventDefault();
      inspect(files);
    }
  });
})();
