import {
  readFileSync,
  writeFileSync,
  readdirSync,
  cpSync,
  mkdirSync,
  existsSync,
  rmSync,
} from "node:fs";
import { marked } from "marked";
const read = (path) => readFileSync(path, "utf8").replaceAll("\r", "");
const layout = read("layout.html");
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const slug = (text) => text.toLowerCase().replaceAll(" ", "-");
const back = (url, label) =>
  '<a class="back" href="' + url + '">← ' + label + "</a>";
const links = new Set();
rmSync("dist", { recursive: true, force: true });
cpSync("assets", "dist/assets", { recursive: true });

function page(path, title, content) {
  const base = path ? "../".repeat(path.split("/").length) : "./";
  const html = layout
    .replace(
      "{{title}}",
      title ? escape(title) + " · docs.colfer.net" : "docs.colfer.net",
    )
    .replace("{{main}}", () => content)
    .replace(/(href|src)="\/([^"]*)"/g, (_, attr, url) => {
      links.add(url.split("#")[0]);
      return attr + '="' + base + url + '"';
    });
  mkdirSync("dist/" + path, { recursive: true });
  writeFileSync("dist/" + path + "/index.html", html);
}
const docs = read("docs.html"),
  tools = read("tools.html");
page("", "", "" + read("home.html") + docs + tools);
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
  page(
    path,
    title,
    '<article class="reading">' +
      back("/docs/" + slug(name) + "/", name) +
      "<h1>" +
      escape(title) +
      "</h1>" +
      marked.parse(body) +
      "</article>",
  );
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
  );
}
for (const [path, title] of Object.entries({
  recommendations: "Recommendations",
  "tools/username-generator": "Username Generator",
  "tools/standard-notes-themes": "Standard Notes Themes",
  "tools/snowflake": "Tor Snowflake Proxy",
})) {
  const link =
    path === "recommendations"
      ? back("/", "Overview")
      : back("/tools/", "Tools");
  page(
    path,
    title,
    '<div class="block resource">' +
      link +
      "<h1>" +
      title +
      "</h1>" +
      read(path + ".html") +
      "</div>",
  );
}
for (const url of links)
  if (
    !existsSync("dist/" + url + (url.endsWith("/") || !url ? "index.html" : ""))
  )
    throw Error("Missing link: " + url);
