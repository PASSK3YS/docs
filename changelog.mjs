import { execFileSync } from "node:child_process";

import { readFileSync } from "node:fs";

// Earlier commits predate the Changelog trailer.
const notes = JSON.parse(
  readFileSync(new URL("./changelog-notes.json", import.meta.url), "utf8"),
);
const repo = "https://github.com/PASSK3YS/docs";
const dates = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});

// Use the exact revision being published. Skip merges and changes confined
// to repository housekeeping, such as the Actions workflow or README.
function history() {
  try {
    const log = execFileSync(
      "git",
      [
        "log",
        "--no-merges",
        "--no-show-signature",
        "-100",
        "--format=%x1e%H%x09%ct%x09%(trailers:key=Changelog,valueonly,separator=%x20)%x09%s",
        "--name-only",
        "HEAD",
        "--",
        "*.html",
        "*.mjs",
        "assets/",
        "tools/",
        "guides/",
        "favicon.ico",
      ],
      { encoding: "utf8" },
    );
    return log
      .split("\x1e")
      .slice(1)
      .map((record) => {
        const [line, ...files] = record.trimEnd().split("\n");
        const [sha, seconds, note, ...subject] = line.split("\t");
        if (!/^[a-f0-9]{40,64}$/.test(sha)) return null;
        const title =
          note?.trim() || notes[sha.slice(0, 7)] || subject.join(" ").trim();
        if (!title || title === "skip") return null;
        const date = new Date(Number(seconds) * 1000)
          .toISOString()
          .slice(0, 10);
        return {
          sha,
          areas: areasFor(files),
          date,
          title,
        };
      })
      .filter(Boolean)
      .slice(0, 20)
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    if (process.env.GITHUB_ACTIONS) throw error;
    console.warn("Git history unavailable. Linking to GitHub instead.");
    return [];
  }
}

const areas = {
  Tools:
    /^(tools[./]|assets\/(builder|sieve|metadata|redactor|image-type|qr|tool-filters)\b)/,
  Docs: /^(docs\.html|ask\.html|assets\/ask\.|guides\/|highlight\.mjs|contributors\.mjs)/,
  Recommendations: /^recommendations\.html$/,
};

function areasFor(files) {
  const matches = Object.keys(areas).filter((area) =>
    files.some((path) => areas[area].test(path)),
  );
  return matches.length ? matches : ["Site"];
}

export function changelog(escape) {
  const changes = history();
  const days = new Map();
  for (const { sha, date, title, areas } of changes) {
    if (!days.has(date)) days.set(date, []);
    const labels = areas
      .map(
        (area) =>
          `<span class="change-label" data-area="${area}">${area}</span>`,
      )
      .join("");
    days.get(date).push(`<li data-areas="${areas.join(" ")}">
      <a href="${repo}/commit/${sha}" target="_blank" rel="noopener noreferrer">
        <span class="change-body"><span class="change-labels">${labels}</span><strong>${escape(title)}</strong></span>
        <span class="change-ref"><code>${sha.slice(0, 7)}</code><span aria-hidden="true">↗</span><span class="change-sr"> on GitHub</span></span>
      </a>
    </li>`);
  }
  const filters = ["All", ...Object.keys(areas), "Site"]
    .map((area) => {
      const count = changes.filter(
        (c) => area === "All" || c.areas.includes(area),
      ).length;
      return count
        ? `<button type="button" data-filter="${area}" aria-pressed="${area === "All"}">${area} <span>${count}</span></button>`
        : "";
    })
    .join("");
  return `<div class="change-head">
    <div><h1>Changelog</h1><p>Here’s what I’ve been working on. Select an update to see the changes on GitHub.</p></div>
    <a href="${repo}/commits/main/" target="_blank" rel="noopener noreferrer">Full history on GitHub ↗</a>
  </div>
  <div class="change-filters" role="group" aria-label="Filter changes by category" hidden>${filters}</div>
  <div class="change-sr" role="status"></div>
  ${Array.from(
    days,
    ([date, rows]) => `<section>
    <div class="change-date"><h2><time datetime="${date}">${dates.format(new Date(date))}</time></h2></div>
    <ul>${rows.join("\n")}</ul>
  </section>`,
  ).join("\n")}
  <script defer src="/assets/changelog.js"></script>`;
}
