# docs.colfer.net

Kieran Colfer’s documentation, recommendations and tools.

Use Node.js 24 and run `npm ci`, then `npm run build`. Serve the generated `dist/` directory with a static web server. The build recreates that directory and checks local links. GitHub Actions publishes it to Pages on changes to main.

- Edit the shared header and footer in `layout.html`, and the homepage sections in `home.html`, `docs.html` and `tools.html`.
- Add Markdown files in `guides/` with title, description and category fields. The filename determines the URL.
- Contributor cards use each guide’s Git history. The Pages build also resolves GitHub profiles for commits made without GitHub noreply addresses. Local builds work offline after dependency installation.
- Edit `recommendations.html` and the individual tools in `tools/` directly.
- The theme gallery and CSS builder share their sample notes, palettes and preview in `notes/`. The builder exports a stylesheet for a theme project.
- The advanced controls live in `assets/builder.js` and `assets/builder.css`. Save project writes versioned JSON locally. Open project validates settings before applying them. Sample notes are never exported.
- Guide navigation follows the category list order. The homepage lists the three newest guide edits by Git commit date. Use full Git history to reproduce these dates locally.
- Use fenced code blocks with language names such as `sieve`, `regex`, `markdown`, `css` and `javascript`. Highlighting runs during the build.

## Link previews

Every build creates a 1200 × 630 PNG for each page and writes Open Graph and X card metadata into the HTML. Guide titles, descriptions and categories come from their Markdown headers. Edit the other summaries and artwork in `previews.mjs`. The generated PNGs live in `dist/assets/share/` and use content-based filenames so a changed image gets a new URL.

The site code is MIT licensed. Atkinson Hyperlegible Next is distributed under the [SIL Open Font License](assets/fonts/OFL.txt). Product logos belong to their respective owners.

## Changelog

Write a short note for readers in the final paragraph of the commit message. Say what someone can now do or which problem you fixed. Use everyday language, British spelling and no em dashes. For example, a commit could end with this line.

```text
Changelog: You can now test a mail filter on sample messages before saving it.
```

Use `Changelog: skip` for edits that belong to an update already listed. Without a note, the site uses the commit subject. The build shows the latest 20 eligible changes and links each one to GitHub. Notes for older commits live in `changelog-notes.json`.
