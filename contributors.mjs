import { execFileSync } from "node:child_process";

const repo = "PASSK3YS/docs";
const profiles = new Map();
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});

// GitHub noreply addresses identify a login locally. For other addresses
// resolve the commit on GitHub without exposing an email in the output.
async function profile(sha, email) {
  const match = email.match(
    /^(?:\d+\+)?([\w-]+)@users\.noreply\.github\.com$/i,
  );
  if (match) return match[1];
  if (!process.env.GITHUB_TOKEN) return;
  if (profiles.has(email)) return profiles.get(email);
  try {
    const response = await fetch(
      `https://api.github.com/repos/${repo}/commits/${sha}`,
      {
        headers: { Authorization: "Bearer " + process.env.GITHUB_TOKEN },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) throw new Error(String(response.status));
    const login = (await response.json()).author?.login;
    profiles.set(email, login);
    return login;
  } catch (error) {
    console.warn("Profile lookup failed for", sha, error.message);
  }
}

export async function contributorCard(file) {
  const url = `https://github.com/${repo}`;
  const path = "guides/" + encodeURIComponent(file);
  const edit = `<a class="edit-guide" href="${url}/edit/main/${path}" target="_blank" rel="noopener noreferrer">Edit on GitHub <span aria-hidden="true">↗</span></a>`;
  let history = "";
  try {
    history = execFileSync(
      "git",
      ["log", "--follow", "--format=%H%x09%cI%x09%ae", "--", "guides/" + file],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
  } catch {
    console.warn("No Git history for", file);
  }
  const authors = new Map();
  let latest;
  for (const line of history.split("\n")) {
    if (!line) continue;
    const [sha, date, email] = line.split("\t");
    latest ??= date;
    const login = await profile(sha, email);
    if (login && /^[\w-]+(?:\[bot\])?$/.test(login))
      authors.set(login.toLowerCase(), login);
  }
  const people = Array.from(
    authors.values(),
    (login) =>
      `<a href="https://github.com/${login}" target="_blank" rel="noopener noreferrer"><img alt="" width="32" height="32" loading="lazy" referrerpolicy="no-referrer" src="https://github.com/${login}.png?size=64">@${login}</a>`,
  ).join("");
  const edited = latest
    ? `<time datetime="${latest}">Last edited ${dateFormat.format(new Date(latest))}</time>`
    : "";
  const card = `<aside class="credits" aria-label="Guide contributors">
    <div><div class="credit-heading">
    <a href="${url}/commits/main/${path}">${authors.size === 1 ? "Contributor" : "Contributors"}</a>
    ${edited}</div>
    <div class="authors">${people}</div></div>
    ${edit}
  </aside>`;
  return { card, latest };
}
