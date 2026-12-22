# Handover for docs.colfer.net

## Start here

Kieran Colfer maintains [docs.colfer.net](https://docs.colfer.net/) in [PASSK3YS/docs](https://github.com/PASSK3YS/docs). This is a public, MIT-licensed static site for practical guides, personal recommendations and browser tools. The aim is to help someone follow a task or use a tool without having to understand its implementation. Privacy, readable instructions and good mobile layouts are priorities.

This snapshot describes main through `ef52882`, just before this handover. The last published change added a Firefox recommendation below Vivaldi and explained the Gecko engine. The entry and SVG were verified on the live site. There was no outstanding feature request at migration. Read the latest commit history and the current user request before starting. Commit references here are landmarks. Never reset a newer checkout to them.

- Check `pwd`, `git rev-parse --show-toplevel`, `git remote get-url origin`, `git status -sb` and `git log -5 --oneline`. Check any current repository instructions. Preserve existing local work.
- Read [README.md](README.md), [package.json](package.json), [build.mjs](build.mjs) and [the Pages workflow](.github/workflows/pages.yml). The build and workflow are authoritative if this document drifts.
- A push to **main deploys to production**. A request for a draft, visual or opinion is separate from a request to publish. This document grants no standing deployment permission.

## Two sites, two repositories

| | Documentation | Personal website |
|---|---|---|
| Origin | [PASSK3YS/docs](https://github.com/PASSK3YS/docs) | [PASSK3YS/PASSK3YS.github.io](https://github.com/PASSK3YS/PASSK3YS.github.io) |
| Domain | [docs.colfer.net](https://docs.colfer.net/) | [kieran.colfer.net](https://kieran.colfer.net/) |
| Build | Node.js 24, npm, custom static generator | Ruby 3.4, Bundler, Jekyll, Liquid, Markdown |
| Output | `dist/` | `_site/` |
| Deployment | `.github/workflows/pages.yml` | `.github/workflows/jekyll.yml` |

Both sites use GitHub Pages with separate workflows. Cloudflare manages DNS. Cloudflare Workers in the Discord tutorials are a reader project, independent of docs hosting. The original docs DNS setup used a CNAME from `docs` to `passk3ys.github.io` with DNS only. Check actual settings if troubleshooting. A workstation move requires no DNS edits. The initial GitHub DNS check failure was followed by successful HTTPS deployments.

The personal site has a terminal-style design. Its `_layouts/default.html` opens Docs in a new tab or window. Tools moved to this site. Preserve old inbound links, including the personal site's `tools.md` and `_layouts/tool-redirect.html`. Legacy docs and tool files may still exist there. Make current guide and tool edits here. Personal pages, blog and the policy at [kieran.colfer.net/privacy/](https://kieran.colfer.net/privacy/) belong in the other repo. If needed, clone it separately, inspect its current workflow, run `bundle install`, then `bundle exec jekyll serve` or `bundle exec jekyll build` in that checkout. Keep deployments separate.

## Linux setup

Use a current Git client, Node.js 24 with npm, and optionally Python 3 for a local static server. Install tooling using the Linux distribution or a version manager. Use a full clone so the site can read authors, dates and changelog history. In an existing shallow checkout, fetch the missing history with `git fetch --unshallow` if needed.

```sh
mkdir -p ~/src
cd ~/src
git clone https://github.com/PASSK3YS/docs.git
cd docs
git status -sb
node --version
npm --version
npm ci --ignore-scripts
node --test tests/sieve.test.cjs tests/theme.test.cjs
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://127.0.0.1:8080/). Stop the server with Ctrl+C. Rerun the build after source changes and refresh the page. There is no watch task. Serve the built root over HTTP for relative paths, sample fetches, workers and WebAssembly. Opening files directly can give misleading results. The Python server uses its own error page, so open `/404.html` directly to preview the custom one.

- Old Windows session path was `%USERPROFILE%\.codex\visualizations\<date>\<session>`. Its `site` clone maps to `~/src/docs` and `original` to a separate `~/src/PASSK3YS.github.io` clone. These paths are historical and disposable.
- The old `%USERPROFILE%\Documents\ChatGPT\Website` workspace was an unrelated Git directory containing personal files. Keep those files private and separate. Neither that workspace nor clipboard images, old chat logs or Codex caches are needed to build.
- Replace PowerShell `Set-Location`, `Get-Content`, `Select-String`, `npm.cmd` and `curl.exe` with `cd`, `cat`, `grep` or `rg`, `npm` and `curl`. Match case exactly in filenames and links. Use forward slashes and UTF-8. Prefer Git's normal Linux line endings.
- Install dependencies afresh using the lockfile. Copying Windows `node_modules` breaks platform-specific packages such as the canvas renderer. If canvas fails, check Node version, architecture and optional dependencies before changing the lockfile. The Windows checkout reported Git object format `sha256`. Use a recent Git if an older client rejects the format. Avoid assuming commit IDs are exactly 40 characters.
- Set up Git identity and GitHub authentication locally on Linux. Public checkout, tests and local build require no private credentials. Use the normal GitHub sign-in flow or SSH for pushing. Never put credentials in source, remote URLs, screenshots, commit messages or this file.

## Architecture and editing map

The generator is plain Node ES modules. The browser gets static HTML, CSS and JavaScript. There is no application server or database to migrate. The only npm script is `build`. Use the committed lockfile for dependency versions.

| Files | Responsibilities and editing notes |
|---|---|
| `build.mjs` | Deletes and recreates `dist/`, copies assets and browser dependencies, composes templates, reads guides, renders routes, rewrites local URLs and checks local files. Never store source or personal files in `dist/`. |
| `layout.html`, `assets/site.css`, `assets/theme.js` | Shared shell, navigation, footer, layout, design tokens and persistent light/dark selection with a tab fallback. Local fonts in `assets/fonts/`. |
| `home.html`, `docs.html`, `tools.html` | Homepage lead, documentation categories and tool directory. The build reuses the latter two on the homepage and standalone indexes. `assets/tool-filters.js` handles tool search and categories. |
| `guides/*.md`, `highlight.mjs`, `assets/guide.js` | Marked parses Markdown. Prism highlights code during build, including Sieve. Inline hex swatches are generated in the Markdown renderer and styled with CSS. Guide interactions include section navigation and code copying. |
| `contributors.mjs` | Reads per-guide Git history for credits and dates. Actions can resolve additional GitHub profiles. Local credits may differ, especially for uncommitted guides. |
| `ask.html`, `assets/ask.css`, `assets/ask.js` | Ask AI popup, provider icons, task selection, clipboard fallback and Markdown export. Keep unstructured user questions out of query strings. |
| `recommendations.html`, `assets/icons/` | Recommendation sections, search, disclosure buttons, product links and local logos. Preserve category order, counts and accessible labels. |
| `tools/*.html`, `assets/`, `notes/preview.*` | Tool markup and scripts. Builder and theme gallery inject shared preview HTML, CSS and JS at build time. Several smaller tools have inline code. |
| `previews.mjs` | Generates canonical and sharing metadata plus content-named 1200 × 630 PNGs in `dist/assets/share/` with @napi-rs/canvas. Review summaries when adding routes. |
| `changelog.mjs`, `changelog-notes.json`, `assets/changelog.js` | Build-time Git history, older editorial notes, grouping, links and client-side category filters. |
| `404.html`, `favicon.ico`, `assets/favicon.svg`, `assets/apple-touch-icon.png` | Error page and brand assets. The error page uses root paths so deeply nested missing URLs still load assets. |
| `tests/`, `.github/workflows/pages.yml` | Node test files and the production deployment workflow. Tests must currently be run separately from the build. |

### Adding a guide

Copy the structure of a recent guide. Use a stable lower-case hyphenated filename directly in `guides/`. The parser expects three literal single-line fields between delimiters, rather than a full YAML parser. Avoid extra quoting.

```markdown
---
title: A clear task title
description: One sentence explaining what the reader will achieve.
category: Standard Notes
---

Start with the outcome and what the reader needs.

## 1. First step

Explain the action and what should happen.
```

- The filename sets `/docs/<filename-without-extension>/`. The build also writes `index.md`. Use exact categories `Standard Notes`, `Proton Mail` or `Discord`. For a new category also update `docs.html` and check previews. Category slugs lowercase the name and replace spaces with hyphens.
- H2 and H3 headings populate On this page. Category order drives related links and previous/next navigation. Check the generated order rather than assuming publication order. The three most recently edited guides use Git dates. Rebuild after committing when checking credits or dates.
- Use a language on fenced code blocks. Backtick an inline hex value like `#83E6C3` to display a swatch automatically. The swatch preserves the copyable value. Prefer root-relative links with trailing slashes for internal page routes. Confirm the Markdown copy and the rendered page both read correctly.
- For a tool, register the path and title in the explicit map in `build.mjs`, add the HTML fragment and scripts, list it in `tools.html`, check filters and update `previews.mjs`. A new fragment alone creates no route.
- For a recommendation, copy a neighbouring entry in the correct section, assign unique matching button and panel IDs, update the static count, include a local official icon and check search, keyboard operation and the collapsed and expanded states. Use original, factual pros and cons. Preserve attribution and third-party rights.

## Completed and published before migration

The snapshot has 13 guides, three guide categories, eight tool pages and 44 recommendations. There are 29 generated HTML index pages plus the custom 404. Counts are a baseline, not permanent test requirements.

- The docs and tools moved to their own domain with a design inspired by Proton for Developers. Keep the plain title **docs.colfer.net**, no emoji, Atkinson Hyperlegible Next, responsive layouts and persistent theme choice. Recommendations comes first. GitHub belongs in the footer alongside the changelog, external privacy policy and [MIT licence](https://github.com/PASSK3YS/docs/blob/main/LICENSE). Font licence is in `assets/fonts/OFL.txt`. Product marks remain their owners’ property.
- Guides have breadcrumbs, category navigation, On this page, previous/next, contributor cards, copy buttons, syntax highlighting, recent edits, sharing cards and inline colour previews. The compact Ask AI panel offers Lumo, ChatGPT, Claude, Gemini and Perplexity. Preserve the wording **Copy markdown text** inside the panel. Provider actions may open external services or copy prompts. Keep the disclosure clear.
- Standard Notes covers the theme template, Sea Glass creation and distribution walkthrough, daily journal, authenticator, Listed images and subscription sharing. Proton Mail has gaming, GitHub priority, newsletter and receipt Sieve examples. The plus-address guide was deliberately removed. Discord includes moderation patterns with examples and false positives, plus two bot tutorials.
- Discord Part 1 sets up a bot and Cloudflare Worker, verifies requests and responds to /ping. Part 2 adds /timeout and /untimeout with permission and role checks. The 1 to 60 minute range is a tutorial choice. Keep examples free of real credentials. Historical tests used simulated requests, not a live Discord server.
- Translation recommendations put Proton Translate ahead of DeepL. Browsers start with Vivaldi, Firefox and Helium. Firefox uses the official local `assets/icons/firefox-browser-icon.svg`. Keep Gecko wording scoped to desktop and Android. Mozilla’s [engine documentation](https://source.firefox.dev/docs/overview/gecko.html) and [tracking protection help](https://support.mozilla.org/en-US/kb/enhanced-tracking-protection-firefox-desktop) explain the platform and mode distinctions.
- Useful commits include `45b9880` for the redactor, `21d677a` for metadata, `8394d3a` and `7befe1c` for the theme guide, `a117e3a` for swatches, and `f39c93e` and `ef52882` for Firefox.

### Tools and decisions to preserve

- **Standard Notes Themes and Theme Builder** use shared previews, independent light and dark starting palettes, live colours, typography, contrast guidance, undo/redo, custom CSS and editable project files. See `assets/builder.js` and `assets/builder.css`. Custom CSS follows generated rules. The preview supports only some overrides and the contrast checks use palette values. Keep the editable project separate from install metadata. The hosting ZIP contains `theme.css`, `ext.json` and an intact inner `theme.zip` made with fflate. Host all three together at the public HTTPS folder used for export, with cross-origin access. Share the hosted `ext.json` URL. The builder does not publish it. Verify Preferences → Plugins → Install Custom Plugin, both installation prompts and Quick settings → Appearance against current Standard Notes before revising the guide.
- **Metadata Viewer & Remover** uses ExifReader and browser image processing. Values start hidden. Preserve category summaries, optional reveal, report warnings, batch handling, filename randomisation and a second scan of the cleaned copy. JPEG stays JPEG, PNG stays PNG and WebP becomes PNG. Files are rebuilt from pixels. Scans can miss tags and re-encoding may affect quality. Never claim every detail is gone. Visible content is unchanged by metadata removal. The sample in `assets/metadata-sample.jpg` uses fictional details.
- **Image Redactor** supports solid coverage, pixelation and blur with adjustable settings. Prefer opaque coverage for sensitive text. Blur and pixelation can leave clues. The two image tools share `assets/image-tools.css` and image type handling. Check `assets/redactor.*`, `assets/metadata.js` and `assets/viewer.css`. The QR inspector uses `assets/metadata.css`, so retest it after shared changes.
- **QR Code Inspector** uses `assets/qr.js`, `qr-worker.js` and locally served ZXing WebAssembly. Display decoded text without automatically opening unknown links. **Proton Mail Sieve Builder** separates UI in `assets/sieve.js` from rule compilation in `assets/sieve-rules.js`. Test generated rules before suggesting use in a mailbox.
- **Username Generator** and **Tor Snowflake Proxy** complete the directory. Keep Snowflake opt-in. Privacy claims must be specific to each tool. Local file processing is deliberate. Never upload personal images, reports or QR contents for analysis. Loading a bundled sample is distinct from sending a user file. External AI providers, Snowflake and hosted theme assets involve network access.

## Verification and release process

1. Fetch before editing. From clean, up-to-date main use `git switch -c codex/short-description`. Keep changes scoped. Ask for a design review when Kieran requests a visual before implementation. Use small, reviewable commits and draft PRs when a PR is wanted.
2. Run the Node tests and build above. The seven tracked tests at handover exercise Sieve compilation and theme persistence. There is no npm test script. The build checks local targets, not external availability, fragment accuracy or complete browser behaviour.
3. Serve the output. Inspect both themes, narrow phone layouts (320 and 390 px), tablet and desktop, focus order, keyboard controls, overflow, reload and navigation. Test a changed feature end to end. Check the browser console, missing assets and network activity. Use fictional test data.
4. For guide edits, check category listing, section links, previous/next, clipboard text, Ask AI repeated clicks, authors and sharing metadata. For image edits, compare the sample and a local fixture, use multiple files, inspect downloads and verify no user-file requests. For recommendations, verify filtering, icon loading, ordering and the pros and cons toggle.
5. Review `git diff --check`, `git status -sb` and the staged diff. Stage named paths only. Write a natural commit subject. For a public update, put a short reader-facing note in the final paragraph, for example `Changelog: You can now see a colour sample beside each hex code in a guide.` Use `Changelog: skip` for internal work or duplicates. Without a note the build can use the subject. It shows the latest 20 eligible changes and ignores merges and unrelated housekeeping. Never put private context into commit messages.
6. After publication is authorised, fetch again. If the remote has advanced, inspect new work, integrate it safely on the feature branch and rerun validation. Never force-push main to get around divergence. For a clean fast-forward release after committing, substitute the actual feature branch below.

```sh
git fetch origin
git switch main
git merge --ff-only origin/main
git merge --ff-only codex/short-description
git diff --stat origin/main..HEAD
git push origin main
```

Stop if any command fails or unexpected changes appear. [Publish docs](https://github.com/PASSK3YS/docs/actions/workflows/pages.yml) runs on pushes to main and manual dispatch. Ubuntu checks out full history, sets up Node 24, installs with scripts disabled, builds and deploys only `dist/` to Pages. The workflow supplies its own GitHub access. Monitor the run for the pushed commit and verify the live URL, new assets and links after it succeeds. A successful push alone is insufficient. For stale content check deployment status, browser cache and the generated output before touching DNS. If a rollback is needed, discuss the impact and use a reviewed revert.

## Limitations, backlog and suggested next steps

There is no confirmed open production blocker in the reviewed history. No exhaustive issue tracker audit was performed. These are verification gaps and regression risks.

- The Sea Glass package and manifest were checked locally. A complete install in a real Standard Notes client remains unverified. The Discord examples also need a real test server for live integration coverage.
- Previous Windows-only browser checks used scripts such as `validate.mjs`, `viewer-browser.cjs` and `firefox-check.cjs` outside the repository, with a locally installed browser. They will not exist in a fresh clone. Some checked exact item counts or a single author and go stale. Do not treat them as shipped tests. A useful first improvement would be a portable smoke suite and a CI step for the existing Node tests.
- Earlier theme switching across pages and repeated Lumo/Gemini clicks were trouble spots. Retest both after relevant edits. Check clipboard behaviour under localhost or HTTPS. External product labels and links can change.
- First Linux session should confirm a clean full clone, run the build and tests, then compare [the Sea Glass guide](https://docs.colfer.net/docs/create-a-standard-notes-theme/), [recommendations](https://docs.colfer.net/recommendations/#browser) and [tools](https://docs.colfer.net/tools/) with production. No Linux migration edits to production should be necessary.
- Proposed only, with no implementation commitment: contributing guidelines, issue templates, global search, bookmarks, reading progress, related content, collections, RSS, offline support, print styles, a URL cleaner and email header analyser. Discord bot Part 3 was explicitly deferred. Permissions, protected roles and moderation logs were ideas. Agree the scope before writing it.

## Working with Kieran

Use British spelling, clear everyday language and no em dashes in guides or changelog entries. Keep introductions short and describe what the reader can do. Explain unfamiliar controls, use practical examples and show what success looks like. Avoid unexplained pass/fail badges and inflated privacy claims. Check technical details against current primary sources, especially app menus, supported platforms and plan limits. Distinguish a successful local test from a real service integration. Keep recommendations balanced and factual. Preserve accessible typography, simple mobile controls, local assets and clear privacy notices. When reporting back, give a usable preview or link, tests and limitations, and say whether the change is local, pushed or verified live.
