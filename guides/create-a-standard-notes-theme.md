---
title: Create and share a custom Standard Notes theme
description: Create a Standard Notes theme with SN Themes, host it on GitHub Pages and submit it to Theme Spotlight.
category: Standard Notes
---

Let’s make a dark theme called **Sea Glass**. We’ll give it a mint accent, try it in Standard Notes and share it with a friend. You can follow along with your own colours. You won’t need to write any CSS.

[SN Themes](https://snthemes.colfer.net/) is a community project. On **Theme Spotlight**, filter by **Light** or **Dark** and select **Preview** to see a theme with sample notes. The preview is read-only. To make your own theme, select **Builder**.

You can design and export a theme without an account. You’ll need a GitHub account for the public hosting and submission steps, and Standard Notes on the web or desktop to try the install link. If you only want a Spotlight preview, follow steps 1 and 2, then skip to [Submit to Theme Spotlight](#7-submit-to-theme-spotlight).

## 1. Pick your colours

Open the [Theme Builder on SN Themes](https://snthemes.colfer.net/builder/) and choose **Dusk** under **Starting palette** for this example.

To design your own theme from scratch, choose **Blank** under **Starting palette**. It starts with the Standard Notes light colours. Switching palettes keeps your typography and custom CSS.

1. In **Colours**, select **Accent** and enter `#83E6C3` in the colour code box. The **Info** badge below the preview should change from peach to mint.
2. Set **Editor** to `#122323` and **Sidebar** to `#0C191A`. The slightly darker sidebar helps separate the note list from the editor.
3. Select **Show original** to compare your changes with Dusk. Select **Show custom** to switch back. On a larger screen, select the phone icon beside **Show original** to try the phone preview. On a small screen, tap **Expand** to see the full preview. Can you still tell which note is selected?

Open **Contrast** and check the results. Pay particular attention to the smaller text, such as dates and note previews. If you see a button offering to improve the text colours, try it and check the preview again.

If you already know CSS, you can add your own rules under **CSS**. The builder adds them at the end of the stylesheet. The full preview applies your CSS to the sample interface as you type. On a phone, select **Expand** for more space. Try selecting another note or hovering over a tag. Select **Plain Text** in the preview to see the editor menu and switch to a read-only rich text sample. The preview blocks remote fonts, images and imports, but keeps them in the exported CSS. Check other screens and plugins in Standard Notes. Contrast checks use the palette colours.

## 2. Save an editable copy

Select **Export**, enter **Sea Glass** under **Theme name** and leave **Theme version** at `1.0.0` for your first release. Choose **Export project** and keep the downloaded file. To carry on later, choose **Import → Open project (.json)** and select that file.

The project file and the install file both end in `.json`. The project file is for the builder. We’ll create the install file, `ext.json`, once we know where the theme will live.

## 3. Set up GitHub Pages

We’ll use [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) to host the theme. A public repository works on GitHub Free.

1. [Create a repository](https://github.com/new) called `sea-glass`. Choose **Public**, turn on **Add README** and create the repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**. Choose the branch containing your README (usually **main**) and **/(root)**, then click **Save**.
4. Once the site is published, open **Settings → Pages** again and select **Visit site**. Copy the address from your browser.

For a GitHub username of `user`, the address would usually be `https://user.github.io/sea-glass/`. Use the actual address GitHub gives you, especially if you have a custom domain.

## 4. Publish the theme files

Back in the builder, open **Export** and paste your site address into **Hosting folder URL**. Use the full address starting with `https://`, including the final slash. The builder uses this address to tell Standard Notes where to find the files.

Select **Download hosting ZIP**. Unzip the download once and open the extracted folder.

**Upload only the three files inside. Leave the folder itself on your computer.**

- `theme.css` contains your colours and styles.
- `ext.json` tells Standard Notes the name of your theme and where to download it.
- `theme.zip` is the packaged theme. Leave this ZIP intact.

1. Open your GitHub repository where you see `README.md` and select **Add file → Upload files**.
2. Select all three files inside the extracted folder and drag them onto GitHub.
3. **Check the filenames before committing.** If you see `Sea Glass/ext.json` instead of `ext.json`, cancel the upload and select the individual files again.
4. Commit the changes to the branch you chose in step 3. Check that all three files appear alongside `README.md`.

## 5. Install it in Standard Notes

Once GitHub Pages has published the changes, select **Copy install link** in the builder. For Sea Glass, the example link is `https://user.github.io/sea-glass/ext.json`.

Open your link in a private browser window. If your browser downloads `ext.json`, open it in a text editor. Check that the name is **Sea Glass** and both links point to your site. Open the `theme.css` link to check that you can read the styles and the `theme.zip` link to check that the ZIP downloads without signing in.

1. In Standard Notes on the web or desktop, open **Preferences → Plugins → Install Custom Plugin**.
2. Paste your link into **Enter Plugin URL** and select **Install**.
3. Under **Confirm Extension**, check the theme name and the hosted and download URLs. If they match your files, select **Install** again.
4. Close Preferences and open **Quick settings**. Under **Appearance**, select **Sea Glass**.

Try writing a note, selecting a few lines of text and opening the settings menu. These are good places to spot colours that looked fine in the preview but are hard to read in the app.

## 6. Share the install link

Send people the same **ext.json** link you just tested. You can also put it in your repository’s README with a screenshot and the installation steps above. Use a sample note for the screenshot and check the sidebar for private note titles.

For example, you could write “Sea Glass is a dark theme for Standard Notes with mint accents. To try it, paste `https://user.github.io/sea-glass/ext.json` into **Install Custom Plugin**, then select Sea Glass under **Quick settings → Appearance**.” Remember to swap in your own link.

Keep the files online after you share the link. If you move the theme, enter the new folder address in the builder, download a fresh hosting ZIP and publish all three files at the new address. Share the new install link too.

## 7. Submit to Theme Spotlight

Sharing your install link is enough for friends to use your theme. If you’d also like people to find it on [Theme Spotlight](https://snthemes.colfer.net/), you can submit it for review.

If you followed the hosting steps, you already have a public repository with `theme.css`. Add a licence file covering your CSS and copy the links to the repository, the CSS file and the licence.

**For a preview-only listing**, [create a public repository](https://github.com/new). In the builder, choose **Publish theme → Export theme** to download `theme.css`. Upload it to the repository with your licence. You can leave the install link blank.

1. In the builder, select **Publish theme**. Check the name and write a short description, such as “Sea Glass pairs a deep green background with mint accents.”
2. Select **Submit to Spotlight**. GitHub opens in a new tab with the theme name and description filled in. You can also [open the form directly](https://github.com/PASSK3YS/standard-notes-theme-builder/issues/new?template=theme.yml) and type `Sea Glass` in **Add a title**.
3. Enter the original creator’s display name and GitHub username. Choose **Dark** under **Appearance** for Sea Glass. Submit light and dark versions separately.
4. Paste the three GitHub links into their matching fields. For **Install link**, use the public `ext.json` address you tested in step 5.
5. Check that you have permission to share the theme and let SN Themes host its CSS. Tick the confirmation and submit the issue. It’s public, so leave out private details.

A maintainer reviews the submission. Once it’s listed, open **Preview** on your theme’s card and copy the page address to share it. Visitors can try the sample notes before deciding whether to install the theme.

## 8. Update a published theme

Choose **Import → Open project (.json)** and make your changes. In **Export**, check **Theme version** against the version in your published `ext.json`. Older projects start at `1.0.2` because they didn’t save a theme version.

Enter the published version and select **Increase version** once. For example, `1.0.2` becomes `1.0.3`. You can also type a higher version yourself. Downloading the ZIP again keeps the same version.

Choose **Export project** again. Use the same **Hosting folder URL**, download the hosting ZIP and replace all three hosted files. Open the original install link to check that it shows the new version. Standard Notes desktop uses the version to check for updates.

Spotlight keeps its own copy of the CSS. If your theme is listed, reply to your submission with a link to the updated stylesheet so a maintainer can refresh the preview.

## If something goes wrong

**The install link gives me a 404.** If you have to open a folder to find `ext.json` in your repository, upload all three files again alongside `README.md`. The theme also looks for `theme.css` and `theme.zip` there, so changing the install link alone won’t fix it. Check the latest deployment in **Actions** and make sure the link includes the repository name when your Pages address does.

**I see a GitHub page with a file list.** Check whether you copied the repository address by mistake. Go back to **Settings → Pages → Visit site** and use that address in the builder. If you used the wrong address when exporting, generate and upload the three files again.

**The theme installed but nothing changed.** Open **Quick settings → Appearance** and select the theme. Installing a theme and switching to it are separate steps.
