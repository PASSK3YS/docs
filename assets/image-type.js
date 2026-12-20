// Read container signatures instead of trusting extensions or file picker filters.
function identifyStillImage(buffer) {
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
