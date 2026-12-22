---
title: Create and share a custom Standard Notes theme
description: Make a theme in the Standard Notes Theme Builder, host it on GitHub Pages and share a link others can use to install it.
category: Standard Notes
---

Let’s make a dark theme called **Sea Glass**. We’ll give it a mint accent, try it in Standard Notes and share it with a friend. You can follow along with your own colours. You won’t need to write any CSS.

You’ll need a GitHub account and access to Standard Notes on the web or desktop. The theme files will be public, so keep personal details out of them.

## 1. Pick your colours

Open the [Standard Notes Theme Builder](/tools/standard-notes-theme-builder/) and choose **Dusk** under **Starting palette**.

1. In **Colours**, select **Accent** and enter `#83E6C3` in the colour code box. Look at the travel tag in the preview. It should change from peach to mint.
2. Set **Editor** to `#122323` and **Sidebar** to `#0C191A`. The slightly darker sidebar helps separate the note list from the editor.
3. Select **Show original** to compare your changes with Dusk. Switch back to your version and try **Phone view**. Can you still tell which note is selected?

Open **Contrast** and check the results. Pay particular attention to the smaller text, such as dates and note previews. If the builder flags any colours, use the **Improve** button and check the preview again.

If you already know CSS, you can add your own rules under **CSS**. The builder adds them at the end of the stylesheet. The preview only understands some rules and the contrast checks use the palette, so check any custom styles in Standard Notes too.

## 2. Save an editable copy

Select **Export**, enter **Sea Glass** under **Theme name** and choose **Save project**. Keep that file on your computer. You can use **Open project** to pick up where you left off.

The project file and the install file both end in `.json`. The project file is for the builder. We’ll create the install file, `ext.json`, once we know where the theme will live.

## 3. Set up GitHub Pages

We’ll use [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) to host the theme. A public repository works on GitHub Free.

1. [Create a repository](https://github.com/new) called `sea-glass`. Choose **Public**, turn on **Add README** and create the repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**. Select **main** and **/(root)**, then click **Save**.
4. Once the site is published, open **Settings → Pages** again and select **Visit site**. Copy the address from your browser.

For a GitHub username of `alex`, the address would usually be `https://alex.github.io/sea-glass/`. Use the actual address GitHub gives you, especially if you have a custom domain.

## 4. Publish the theme files

Back in the builder, open **Export** and paste your site address into **Hosting folder URL**. Include the final slash. The builder uses this address to tell Standard Notes where to find the files.

Select **Download hosting ZIP**. Unzip the file you downloaded **once**. You should see three files.

- `theme.css` contains your colours and styles.
- `ext.json` tells Standard Notes the name of your theme and where to download it.
- `theme.zip` is the packaged theme. Leave this ZIP intact.

In your GitHub repository, select **Add file → Upload files**. Drag in those three files together and commit the changes to `main`. You should see all three alongside `README.md`. If you upload the folder itself, the links will point to the wrong place.

## 5. Install it in Standard Notes

Once GitHub Pages has published the changes, select **Copy install link** in the builder. For Sea Glass, the example link is `https://alex.github.io/sea-glass/ext.json`.

Open your link in a private browser window. You should see a short text file containing the theme name and links to `theme.css` and `theme.zip`. Check that those links use your own site address.

1. In Standard Notes on the web or desktop, open **Preferences → Plugins → Install Custom Plugin**.
2. Paste your install link and select **Install**. Check the theme name before you confirm.
3. Open **Quick Settings → Themes** and select **Sea Glass**.

Try writing a note, selecting a few lines of text and opening the settings menu. These are good places to spot colours that looked fine in the preview but are hard to read in the app.

## 6. Share the install link

Send people the same **ext.json** link you just tested. You can also put it in your repository’s README with a screenshot and the installation steps above. Use a sample note for the screenshot and check the sidebar for private note titles.

For example, you could write “Sea Glass is a dark theme for Standard Notes with mint accents. To try it, paste `https://alex.github.io/sea-glass/ext.json` into **Install Custom Plugin**, then select Sea Glass under **Quick Settings → Themes**.” Remember to swap in your own link.

Keep the files online after you share the link. If you move the theme, enter the new folder address in the builder, download a fresh hosting ZIP and publish all three files at the new address. Share the new install link too.

## If something goes wrong

**The install link gives me a 404.** Check the latest deployment in the repository’s **Actions** tab. If it succeeded, check that `ext.json` sits next to `README.md` and that the link includes the repository name when your Pages address does.

**I see a GitHub page with a file list.** You copied the repository address. Go back to **Settings → Pages → Visit site** and use that address in the builder. If you used the wrong address when exporting, generate and upload the three files again.

**The theme installed but nothing changed.** Open **Quick Settings → Themes** and select the theme. Installing a theme and switching to it are separate steps.
