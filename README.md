# docs.colfer.net

Kieran Colfer’s documentation, recommendations and tools.

Use Node.js 24 and run `npm ci`, then `npm run build`. Serve the generated `dist/` directory with a static web server. The build recreates that directory and checks local links. GitHub Actions publishes it to Pages on changes to main.

- Edit the shared header and footer in `layout.html`, and the homepage sections in `home.html`, `docs.html` and `tools.html`.
- Add Markdown files in `guides/` with title, description and category fields. The filename determines the URL.
- Contributor cards use each guide’s Git history. The Pages build also resolves GitHub profiles for commits made without GitHub noreply addresses. Local builds work offline after dependency installation.
- Edit `recommendations.html` and the individual tools in `tools/` directly.

The site code is MIT licensed. Atkinson Hyperlegible Next is distributed under the [SIL Open Font License](assets/fonts/OFL.txt). Product logos belong to their respective owners.
