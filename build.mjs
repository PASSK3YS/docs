import { createHash } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  cpSync,
  mkdirSync,
  existsSync,
  rmSync,
} from "node:fs";
import { renderGuide } from "./highlight.mjs";
import { contributorCard } from "./contributors.mjs";
import { changelog } from "./changelog.mjs";
import { preview } from "./previews.mjs";
const read = (path) => readFileSync(path, "utf8").replaceAll("\r", "");
const layout = read("layout.html");
const builderPath = "tools/standard-notes-theme-builder";
const toolAssets = new Map(
  ["assets/site.css", "assets/tool-filters.js", "assets/builder.css", "assets/builder.js"].map((file) => [
    file,
    createHash("sha256").update(read(file)).digest("hex").slice(0, 12),
  ]),
);
const ask = read("ask.html");
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const slug = (text) => text.toLowerCase().replaceAll(" ", "-");
const back = (url, label) =>
  '<a class="back" href="' + url + '">← ' + label + "</a>";
const links = new Set();
rmSync("dist", { recursive: true, force: true });
cpSync("assets", "dist/assets", { recursive: true });
cpSync(
  "node_modules/exifreader/dist/exif-reader.js",
  "dist/assets/exif-reader.js",
);
cpSync(
  "node_modules/exifreader/LICENSE",
  "dist/assets/exif-reader-LICENSE.txt",
);
cpSync("node_modules/fflate/umd/index.js", "dist/assets/fflate.js");
cpSync("node_modules/fflate/LICENSE", "dist/assets/fflate-LICENSE.txt");
// Serve the reader and its WebAssembly binary from the same site.
const zxing = "node_modules/zxing-wasm/";
cpSync(zxing + "dist/iife/reader/index.js", "dist/assets/qr-reader.js");
cpSync(zxing + "dist/reader/zxing_reader.wasm", "dist/assets/zxing_reader.wasm");
cpSync(zxing + "LICENSE", "dist/assets/zxing-wasm-LICENSE.txt");
cpSync("favicon.ico", "dist/favicon.ico");
mkdirSync("dist/assets/share", { recursive: true });

const sections = {
  docs: "Docs",
  tools: "Tools",
  recommendations: "Recommendations",
};
function page(path, title, content, metadata) {
  // Pages serves the error document at the missing URL, at any depth.
  const missing = path === "404.html";
  const base = missing
    ? "/"
    : path
      ? "../".repeat(path.split("/").length)
      : "./";
  const section = path.split("/")[0];
  const nested = path.includes("/") && Object.hasOwn(sections, section);
  const navigation = (omit) => Object.entries(sections).map(([key, name]) => {
    if (key === omit) return "";
    const current = path === key ? ' aria-current="page"' : "";
    return `<a href="/${key}/"${current}>${name}</a>`;
  }).join("") + '<a href="https://kieran.colfer.net/" target="_blank" rel="noopener">Main site ↗</a>';
  const html = layout
    .replace("{{section}}", nested
      ? `<span class="site-section"><span aria-hidden="true">/</span><a href="/${section}/">${sections[section]}</a></span>`
      : "")
    .replace("{{desktopLinks}}", navigation(nested ? section : null))
    .replace("{{mobileLinks}}", navigation())
    .replace("{{shortcut}}", "")
    .replace(
      "{{title}}",
      title ? escape(title) + " · docs.colfer.net" : "docs.colfer.net",
    )
    .replace("{{preview}}", () =>
      missing
        ? '<meta name="robots" content="noindex">'
        : preview(path, title, metadata),
    )
    .replace("{{main}}", () => content)
    .replace(/(href|src)="\/([^"]*)"/g, (_, attr, url) => {
      links.add(url.split("#")[0]);
      // Keep the local link check above independent of the cache key.
      if (toolAssets.has(url)) {
        url += "?v=" + toolAssets.get(url);
      }
      return attr + '="' + base + url + '"';
    });
  if (!missing) mkdirSync("dist/" + path, { recursive: true });
  writeFileSync(
    missing ? "dist/404.html" : "dist/" + path + "/index.html",
    html,
  );
}
// Keep old bookmarks working without loading the retired editor.
const builderURL = "https://snthemes.colfer.net/builder/";
mkdirSync(`dist/${builderPath}`, { recursive: true });
writeFileSync(
  `dist/${builderPath}/index.html`,
  `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Theme Builder has moved · SN Themes</title>
  <link rel="canonical" href="${builderURL}">
  <meta http-equiv="refresh" content="0;url=${builderURL}">
</head>
<body>
  <p>The Standard Notes Theme Builder has moved. <a href="${builderURL}">Open the builder on SN Themes</a>.</p>
</body>
</html>
`,
);

page("404.html", "Page not found", read("404.html"));
const docs = read("docs.html"),
  tools = read("tools.html");
for (const [path, section] of [
  ["docs", docs],
  ["tools", tools],
]) {
  const title = path === "docs" ? "Documentation" : "Tools";
  page(
    path,
    title,
    section.replace(
      "<h2>" + title + "</h2>",
      back("/", "Overview") + "<h1>" + title + "</h1>",
    ),
  );
}
const categories = new Map();
const articles = [];
for (const file of readdirSync("guides").filter((f) => f.endsWith(".md"))) {
  const [, meta, body] = read("guides/" + file).match(
    /^---\n([\s\S]*?)\n---\n([\s\S]*)$/,
  );
  const field = (key) =>
    meta
      .split("\n")
      .find((line) => line.startsWith(key + ":"))
      .slice(key.length + 1)
      .trim();
  const name = field("category"),
    title = field("title"),
    path = "docs/" + file.slice(0, -3);
  if (!categories.has(name)) categories.set(name, []);
  categories
    .get(name)
    .push(
      '<li><a href="/' +
        path +
        '/">' +
        escape(title) +
        "</a><p>" +
        escape(field("description")) +
        "</p></li>",
    );
  articles.push({
    ...(await contributorCard(file)),
    path,
    title,
    name,
    body,
    file,
    description: field("description"),
  });
}
const recent = articles
  .filter((a) => a.latest)
  .sort(
    (a, b) =>
      Date.parse(b.latest) - Date.parse(a.latest) ||
      a.title.localeCompare(b.title, "en"),
  )
  .slice(0, 3);
const shortDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const updates = recent.length
  ? `<section class="block updates"><div class="updates-heading"><h2>Recently updated</h2><a href="/changelog/">View changelog →</a></div>
  ${recent.map((a) => `<a href="/${a.path}/"><span>${escape(a.name)}</span><strong>${escape(a.title)}</strong><time datetime="${a.latest}">${shortDate.format(new Date(a.latest))}</time></a>`).join("")}
  </section>`
  : "";
page("changelog", "Changelog", `<div class="block changelog">${back("/", "Overview")}${changelog(escape)}</div>`);
page("", "", read("home.html") + docs + tools + updates);

function sidebar(label, links, kind) {
  return `<details class="rail ${kind}" open>
<summary>${escape(label)}</summary>
<nav aria-label="${escape(label)}">${links.join("")}</nav>
</details>`;
}

function neighbour(article, rel) {
  if (!article) return "";
  return `<a rel="${rel}" href="/${article.path}/"><span>${rel === "prev" ? "← Previous" : "Next →"}</span>${escape(article.title)}</a>`;
}

for (const { path, title, name, body, file, description, card } of articles) {
  const contents = [],
    ids = new Set();
  const html = renderGuide(body, file).replace(
    /<h([23])>([\s\S]*?)<\/h\1>/g,
    (_, level, heading) => {
      const label = heading.replace(/<[^>]*>/g, "");
      const stem =
        label
          .toLowerCase()
          .replace(/&[\w#]+;/g, " ")
          .replace(/[^\p{L}\p{N}]+/gu, "-")
          .replace(/^-|-$/g, "") || "section";
      let id = stem;
      for (let n = 2; ids.has(id); n++) id = stem + "-" + n;
      ids.add(id);
      contents.push(`<a class="level-${level}" href="#${id}">${label}</a>`);
      return `<h${level} id="${id}" tabindex="-1">${heading}</h${level}>`;
    },
  );

  const intro = html.match(/^\s*<p>[\s\S]*?<\/p>/)?.[0] ?? "";
  const markdown = "# " + title + "\n\n" + body.trim()
    .replaceAll('{:target="_blank"}', "")
    .replace(/\]\(\/(?=[^/])/g, "](https://docs.colfer.net/") + "\n";
  const group = articles.filter((a) => a.name === name);
  const index = group.findIndex((a) => a.path === path);
  const pager =
    group.length > 1
      ? `<nav class="pager" aria-label="More guides in ${escape(name)}">
    ${neighbour(group[index - 1], "prev")}${neighbour(group[index + 1], "next")}</nav>`
      : "";
  const related = group.map(
    (a) =>
      `<a href="/${a.path}/"${a.path === path ? ' aria-current="page"' : ""}>${escape(a.title)}</a>`,
  );
  const toc = contents.length
    ? sidebar("On this page", contents, "contents")
    : "";
  page(
    path,
    title,
    `<div class="guide-layout">
 ${sidebar(name + " guides", related, "related")}
 ${toc}
 <article class="reading">
 <div class="crumbs"><a href="/docs/">Docs</a> / <a href="/docs/${slug(name)}/">${escape(name)}</a></div>
 <h1>${escape(title)}</h1>${intro}${ask}<textarea hidden readonly id="guide-markdown">${escape(markdown).replaceAll('"', "&quot;")}</textarea>${html.slice(intro.length)}
 ${pager}
 ${card}
 </article></div>
 <script src="/assets/guide.js" defer></script>`,
    { category: name, description, article: true },
  );
  writeFileSync("dist/" + path + "/index.md", markdown);
}

for (const [name, entries] of categories) {
  page(
    "docs/" + slug(name),
    name,
    '<article class="reading">' +
      back("/docs/", "Documentation") +
      "<h1>" +
      name +
      '</h1><ul class="guides">' +
      entries.join("") +
      "</ul></article>",
    { category: name },
  );
}
for (const [path, title] of Object.entries({
  recommendations: "Recommendations",
  "tools/proton-mail-sieve-builder": "Proton Mail Sieve Builder",
  "tools/qr-code-inspector": "QR Code Inspector",
  "tools/image-redactor": "Image Redactor",
  "tools/metadata-remover": "Metadata Viewer & Remover",
  "tools/username-generator": "Username Generator",
  "tools/standard-notes-themes": "Standard Notes Themes",
  "tools/snowflake": "Tor Snowflake Proxy",
})) {
  const link =
    path === "recommendations"
      ? back("/", "Overview")
      : back("/tools/", "Tools");
  const content = read(path + ".html").replace(
    /\{\{preview-(css|html|js|frame\.css)\}\}/g,
    (_, ext) => read("notes/preview." + ext),
  );
  page(
    path,
    title,
    `<div class="block resource">${link}<h1>${title}</h1>${content}</div>`,
  );
}
for (const url of links)
  if (
    !existsSync("dist/" + url + (url.endsWith("/") || !url ? "index.html" : ""))
  )
    throw Error("Missing link: " + url);
