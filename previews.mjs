import { createCanvas, GlobalFonts, Path2D } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const origin = "https://docs.colfer.net";
const summaries = {
  "": "Browse Kieran’s privacy guides, browser tools and software recommendations for Standard Notes, Proton Mail, Discord and Obsidian.",
  changelog: "Follow recent additions and improvements to the guides, tools and recommendations on docs.colfer.net.",
  docs: "Find step-by-step guides, templates and filters for Standard Notes, Proton Mail, Discord and Obsidian.",
  tools:
    "Search tools for privacy, images, Standard Notes and Proton Mail, or browse everyday utilities.",
  "docs/standard-notes":
    "Learn how to use the Authenticator editor, add images to Listed posts, share a subscription and customise Standard Notes.",
  "docs/proton-mail":
    "Set up Sieve filters for gaming mail, GitHub notifications, newsletters and receipts in Proton Mail.",
  "docs/obsidian": "Sync your Obsidian vault for free with GitHub or GitLab and reconnect it on another device.",
  "docs/discord":
    "Build a Discord bot on Cloudflare Workers and explore moderation patterns for spotting spam, fake support messages and suspicious links.",
  recommendations:
    "Compare the apps and services I use, with pros and cons for each and no affiliate links.",
  "tools/standard-notes-themes":
    "Preview custom Standard Notes themes and copy the installation link for your favourite.",
  "tools/standard-notes-theme-builder":
    "Build a Standard Notes theme with custom colours and typography, check contrast, save your project and export CSS.",
  "tools/proton-mail-sieve-builder":
    "Build Proton Mail filters, test sample messages and copy the generated Sieve script.",
  "tools/qr-code-inspector":
    "See what a QR code contains without opening its links.",
  "tools/image-redactor": "Cover, blur or pixelate parts of an image.",
  "tools/metadata-remover":
    "Inspect and remove hidden metadata from your images.",
  "tools/username-generator":
    "Generate 12 random username ideas at a time with optional keywords, numbers and symbols. Everything runs in your browser.",
  "tools/snowflake":
    "Learn how to volunteer as a Tor Snowflake proxy and help people reach the open internet from your browser.",
};
const icons = {
  book: "M0 -37 Q-28 -55 -64 -45 V40 Q-28 30 0 48 Q28 30 64 40 V-45 Q28 -55 0 -37 V48",
  mail: "M-64 -43 H64 V43 H-64 Z M-64 -40 L0 8 L64 -40",
  notes: "M-43 -57 H43 V57 H-43 Z M-22 -25 H22 M-22 0 H22 M-22 25 H6",
  chat: "M-60 -48 H60 V32 H-15 L-45 55 V32 H-60 Z M-24 -13 V-3 M24 -13 V-3",
  star: "M0 -62 L19 -22 L63 -15 L31 16 L39 60 L0 39 L-39 60 L-31 16 L-63 -15 L-19 -22 Z",
  code: "M-32 -30 L-64 0 L-32 30 M32 -30 L64 0 L32 30 M13 -52 L-13 52",
  snow: "M0 -64 V64 M-55 -32 L55 32 M55 -32 L-55 32 M-18 -53 L0 -36 L18 -53 M-18 53 L0 36 L18 53 M-55 -10 L-32 -18 L-36 -42 M55 10 L32 18 L36 42 M55 -10 L32 -18 L36 -42 M-55 10 L-32 18 L-36 42",
};
const styles = {
  "Proton Mail": ["mail", "#a98bff"],
  "Standard Notes": ["notes", "#66c9ff"],
  Discord: ["chat", "#949aff"],
  changelog: ["notes", "#bca4ff"],
  recommendations: ["star", "#6be1c2"],
  tools: ["code", "#ffa88b"],
  "tools/snowflake": ["snow", "#94adff"],
  "tools/standard-notes-themes": ["notes", "#66c9ff"],
};
if (
  !GlobalFonts.registerFromPath(
    "assets/fonts/AtkinsonHyperlegibleNext[wght].ttf",
    "Atkinson",
  )
) {
  throw Error("Preview font unavailable");
}

function thumbnail(title, label, [icon, accent]) {
  const image = createCanvas(1200, 630),
    c = image.getContext("2d");
  c.fillStyle = "#16151d";
  c.fillRect(0, 0, 1200, 630);
  const glow = c.createRadialGradient(1000, 315, 0, 1000, 315, 570);
  glow.addColorStop(0, accent + "55");
  glow.addColorStop(1, accent + "00");
  c.fillStyle = glow;
  c.fillRect(0, 0, 1200, 630);
  c.save();
  c.translate(968, 315);
  c.strokeStyle = accent + "33";
  for (let i = 0; i < 15; i++) {
    c.beginPath();
    c.ellipse(
      0,
      0,
      158 + i * 6,
      225 + i * 15,
      0.43 + i * 0.045,
      0,
      Math.PI * 2,
    );
    c.stroke();
  }
  for (const angle of [-0.22, -0.11, 0]) {
    c.save();
    c.rotate(angle);
    c.beginPath();
    c.roundRect(-110, -110, 220, 220, 48);
    c.fillStyle = angle ? "#272432" : "#1d1c29";
    c.fill();
    c.strokeStyle = accent + "99";
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }
  c.strokeStyle = accent;
  c.lineWidth = 10;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke(new Path2D(icons[icon]));
  c.restore();
  c.fillStyle = "#eeeafc";
  c.font = "600 36px Atkinson";
  c.fillText("docs.colfer.net", 76, 102);
  c.fillStyle = accent;
  c.font = "600 29px Atkinson";
  c.fillText(label, 76, 555, 690);
  c.fillStyle = "#fcfbff";
  c.textBaseline = "middle";
  for (let size = 86; size >= 26; size -= 2) {
    c.font = "700 " + size + "px Atkinson";
    const lines = [];
    const words = title.match(/Standard Notes|Proton Mail|Tor Snowflake|\S+/g);
    for (const word of words) {
      const candidate = lines.length ? lines.at(-1) + " " + word : word;
      if (lines.length && c.measureText(candidate).width <= 705)
        lines[lines.length - 1] = candidate;
      else lines.push(word);
    }
    const height = size * 1.12;
    if (
      lines.length * height > 330 ||
      lines.some((l) => c.measureText(l).width > 705)
    )
      continue;
    lines.forEach((line, i) =>
      c.fillText(line, 76, 315 + (i - (lines.length - 1) / 2) * height),
    );
    return image.toBuffer("image/png");
  }
  throw Error("Preview title does not fit: " + title);
}

export function preview(
  path,
  title,
  { description = summaries[path], category, article = false } = {},
) {
  description ??= category && `Browse guides and resources for ${category}.`;
  if (!description) throw Error("Missing description: " + path);
  const section = path.split("/")[0];
  const label =
    category ||
    {
      docs: "Documentation",
      tools: "Tools",
      recommendations: "Recommendations",
    }[section] ||
    "Kieran Colfer";
  const heading = title || "Docs & tools";
  const caption =
    label === heading ? (category ? "Documentation" : "Kieran Colfer") : label;
  const png = thumbnail(
    heading,
    caption,
    styles[category] || styles[path] || styles[section] || ["book", "#bca4ff"],
  );
  const hash = createHash("sha256").update(png).digest("hex").slice(0, 16);
  const file = "assets/share/" + hash + ".png";
  writeFileSync("dist/" + file, png);
  const url = origin + "/" + (path ? path + "/" : "");
  const tags = {
    title: heading,
    description,
    image: origin + "/" + file,
    "image:alt": heading + " · " + caption + " · docs.colfer.net",
  };
  const escape = (value) =>
    value
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const meta = (key, value) =>
    `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escape(value)}">`;
  return [
    `<link rel="canonical" href="${escape(url)}">`,
    meta("description", description),
    meta("og:site_name", "docs.colfer.net"),
    meta("og:url", url),
    meta("og:type", article ? "article" : "website"),
    meta("og:image:type", "image/png"),
    meta("og:image:width", "1200"),
    meta("og:image:height", "630"),
    meta("twitter:card", "summary_large_image"),
    ...Object.entries(tags).flatMap(([key, value]) => [
      meta("og:" + key, value),
      meta("twitter:" + key, value),
    ]),
  ].join("\n    ");
}
