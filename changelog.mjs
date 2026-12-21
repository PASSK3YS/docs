import { execFileSync } from "node:child_process";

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
        "-20",
        "--format=%H%x09%ct%x09%s",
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
      .trimEnd()
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [sha, seconds, ...subject] = line.split("\t");
        const date = new Date(Number(seconds) * 1000)
          .toISOString()
          .slice(0, 10);
        return {
          sha,
          date,
          title: subject.join(" ").trim() || "Untitled change",
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    if (process.env.GITHUB_ACTIONS) throw error;
    console.warn("Git history unavailable. Linking to GitHub instead.");
    return [];
  }
}

export function changelog(escape) {
  const days = new Map();
  for (const { sha, date, title } of history()) {
    if (!days.has(date)) days.set(date, []);
    days
      .get(date)
      .push(
        `<li><a href="${repo}/commit/${sha}" target="_blank" rel="noopener noreferrer"><span>${escape(title)}</span><code>${sha.slice(0, 7)} ↗</code></a></li>`,
      );
  }
  return `<h1>Changelog</h1>
  <p>Recent changes to guides, tools, recommendations and the site. Select a change to see its commit on GitHub.</p>
  ${Array.from(
    days,
    ([date, rows]) => `<section>
    <h2><time datetime="${date}">${dates.format(new Date(date))}</time></h2>
    <ul>${rows.join("\n")}</ul>
  </section>`,
  ).join("\n")}
  <a href="${repo}/commits/main/" target="_blank" rel="noopener noreferrer">View full history on GitHub ↗</a>`;
}
