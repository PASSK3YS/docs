---
title: Sync Obsidian notes for free with GitHub or GitLab
description: Set up Git on Windows, macOS or Linux, reconnect an existing vault and check that notes sync both ways.
category: Obsidian
---

An Obsidian vault is a folder of files. You can use Git to send a copy of those files to a private repository on GitHub or GitLab, then pick up where you left off on another computer. Both services offer free accounts. You only need one.

**Already have your notes on GitHub or GitLab?** After [setting up your computer](#set-up-your-computer), [reconnect your existing vault](#reconnect-a-vault-or-add-another-computer). You can skip the first upload.

Git saves snapshots of your work. A **commit** saves a snapshot locally, **push** uploads it and **pull** brings down changes. There’s no live editing, so finish syncing on one device before moving to another.

## Before you start

- Make a separate copy of your vault first. Keep the working folder outside OneDrive, Dropbox and iCloud Drive, and avoid running another sync service on the same vault.
- **Check what you’re comfortable uploading.** A private repository limits access, but your files aren’t end-to-end encrypted. The host can read them. Deleted notes and attachments can remain in Git history. Keep passwords, access tokens and anything you don’t want stored there outside the vault.

## Set up your computer

Install [Obsidian](https://obsidian.md/download) on each computer. Choose [Windows](#windows), [macOS](#macos) or [Linux](#linux) below. Once Git is installed, the same commands work on all three.

### Windows

1. Install [Git for Windows](https://git-scm.com/install/windows). Keep **Git Credential Manager** enabled and allow Git to run from the command line and other applications.
2. Open **Git Bash** from the Start menu and run `git --version`. You should see a version number. Restart Obsidian if it was open during installation.
3. When a step asks you to open a terminal in a folder, open that folder in File Explorer, right-click empty space and choose **Open Git Bash here**. On Windows 11 you may need **Show more options** first.

For GitHub, follow the browser sign-in prompt on your first HTTPS clone, pull or push. [Git Credential Manager](https://docs.github.com/en/get-started/git-basics/caching-your-github-credentials-in-git) can remember the sign-in for Obsidian.

### macOS

1. Press **Cmd + Space**, type **Terminal** and press Return. Run `git --version`. If you see a version number, Git is ready.
2. If macOS offers to install the Command Line Tools, accept the prompt. You can also run `xcode-select --install` to [start the installation](https://git-scm.com/install/mac). Once it finishes, run `git --version` again.
3. To work in a folder, type `cd` followed by a space, [drag the folder from Finder into Terminal](https://support.apple.com/guide/terminal/drag-items-into-a-terminal-window-trml106/mac) and press Return. Run `pwd` to check the path.

If Git keeps asking for your credentials and you haven’t set up another credential helper, run `git config --global credential.helper osxkeychain`. This enables [macOS Keychain](https://publish.obsidian.md/git-doc/Authentication) for your user account. Complete the first authenticated Git operation in Terminal so Keychain can save the credentials.

### Linux

Install [Git](https://git-scm.com/install/linux) using your distribution’s package manager. On Fedora, run `sudo dnf install git` in Konsole. Check with `git --version`. On KDE, open the folder in Dolphin and press **F4** to show the terminal panel.

The [Git plugin’s installation notes](https://publish.obsidian.md/git-doc/Installation) recommend the AppImage. Flatpak can access Git, but limits which files Obsidian can reach. Snap can prevent Obsidian from accessing Git itself.

## 1. Create a private repository

Pick one of the following. I’ll use `obsidian-vault` as the name. Leave the repository empty so your notes can be the first commit.

### GitHub

1. Open [New repository](https://github.com/new) and enter a name.
2. Select **Private**. Leave the README, .gitignore and licence options off.
3. Select **Create repository**. Under **Quick setup**, choose **HTTPS** and copy the URL.

### GitLab

1. Open [New project](https://gitlab.com/projects/new) and choose **Create blank project**.
2. Enter a name, select your personal namespace and set visibility to **Private**.
3. Untick **Initialize repository with a README** and select **Create project**. Copy the HTTPS clone URL from the project page.

### Signing in

**GitHub browser sign-in on any desktop.** If you already have working credentials, skip this. Otherwise, you can install [GitHub CLI](https://cli.github.com/) and run `gh auth login`. Choose **GitHub.com**, **HTTPS** and browser sign-in. Agree to authenticate Git if asked. Once signed in, run `gh auth setup-git --hostname github.com` and check `gh auth status`. GitLab users can skip GitHub CLI.

**GitHub or GitLab over HTTPS.** When Git asks you to sign in, use the browser prompt if offered. If Git asks for a username and password in the terminal, enter your username and use a personal access token as the password.

- **GitHub** offers [fine-grained tokens](https://github.com/settings/personal-access-tokens/new). Choose **Only select repositories**, select your vault and give **Contents** read and write access.
- **GitLab** supports [personal access tokens](https://docs.gitlab.com/user/profile/personal_access_tokens/) with the `write_repository` scope. This can cover other repositories your account can write to.

Set an expiry date and save the token in a password manager. Never put it in the clone URL. For repeated prompts, see the plugin’s [credential setup for your operating system](https://publish.obsidian.md/git-doc/Authentication).

## 2. Upload your vault

Open the vault folder in your file manager. You should see your notes here. Create a plain text file named `.gitignore` alongside them, without a `.txt` extension. If it already exists, append these lines.

```plaintext
.obsidian/
.trash/
.DS_Store
Thumbs.db
```

This keeps settings, plugins and the local bin separate on each device. Notes, canvases and attachments inside the vault will still sync. Ignore rules don’t remove files that Git already tracks.

Open a terminal **in the vault folder**. If you’re starting with an empty vault, create a note first. Run these commands one at a time.

```sh
git init -b main
```

If Git says it reinitialised an existing repository, stop here and check [where it points](#reconnect-a-vault-or-add-another-computer). For a new repository, prepare the files for the first snapshot.

```sh
git add .
git status
```

**Check the file list before you continue.** You should see your notes and `.gitignore`. If you see unrelated folders or private files, stop and check the folder and its Git setup before committing.

If this is your first time using Git, set the name and email recorded in this repository’s history. Replace both examples. You can use the private commit email from your account settings.

```sh
git config user.name "Alex"
git config user.email "alex@example.com"
```

Replace `YOUR_HTTPS_URL` with the URL you copied in step 1, for example `https://gitlab.com/your-name/obsidian-vault.git`.

```sh
git commit -m "Add Obsidian vault"
git remote add origin YOUR_HTTPS_URL
git push -u origin main
```

Refresh the repository in your browser. Check that it’s **Private**, open a note and confirm the text matches. You can now [set up the plugin](#3-sync-from-obsidian) on this computer.

## Reconnect a vault or add another computer

### If the folder is still on your computer

Back up your vault. Open [Git Bash](#windows), [Terminal](#macos) or your [Linux terminal](#linux) in the vault folder and run these checks.

```sh
git rev-parse --show-toplevel
git remote -v
git status
```

Check that the first command shows your vault folder and that `origin` points to your repository. If either is wrong, stop and check which folder you opened. If you see local changes, review and commit them before pulling.

For a clean vault with a tracking branch, run `git pull --ff-only`. This uses your existing branch, whether it’s called `main`, `master` or something else. If Git asks you to [sign in](#signing-in), finish that step in the terminal. If the pull succeeds, choose **Open folder as vault** in Obsidian and [continue to step 3](#3-sync-from-obsidian). If the branches have diverged, see [how to merge changes](#a-push-was-rejected).

### If you need a fresh copy

Follow the [setup steps for your computer](#set-up-your-computer) first.

1. On GitHub choose **Code → HTTPS**. On GitLab choose **Code → Clone with HTTPS**. Copy the URL ending in `.git`.
2. Open a terminal in the folder where you want to keep the vault, outside any synced Documents folder. Choose a location where `ObsidianVault` doesn’t already exist.
3. Replace `YOUR_HTTPS_URL` below and run the commands. Follow the [sign-in steps](#signing-in) if prompted.

```sh
git clone YOUR_HTTPS_URL ObsidianVault
cd ObsidianVault
git status
```

Look for **working tree clean**. If Git has no name or email configured on this computer, repeat the two `git config` commands from step 2 here.

In Obsidian’s vault switcher, choose **Open folder as vault** and select **ObsidianVault**. Your notes should appear straight away. If you had an older local copy, compare it with this one before copying across any missing edits.

## 3. Sync from Obsidian

On each computer, open **Settings → Community plugins**, turn on community plugins and select **Browse**. Search for [Git by Vinzent](https://github.com/Vinzent03/obsidian-git), select **Install**, then **Enable**.

Open the command palette with **Ctrl + P** on Windows or Linux, or **Cmd + P** on macOS.

1. **Before editing**, run **Git: Pull** and wait for it to finish.
2. **After editing**, search for `commit-and-sync` and choose the Git command that commits all changes and syncs. This saves your edits, pulls remote changes and pushes your commit. Wait for it to finish before closing Obsidian.
3. **On the other computer**, pull before opening the same note.

Once manual sync works, open **Settings → Git**. Enable pulling on startup and set the automatic commit-and-sync interval to **10 minutes** if you’d like. Obsidian must be running for the timer to work. Run a manual sync if you switch devices before the next interval.

### Check both directions

Create a note called **Sync test** on the first computer and type “Written on my laptop”. Commit and sync, then pull on the second computer. Add “Received on my desktop” there, commit and sync, then pull on the first computer. If both lines appear on both devices, you’re set.

## Android and iPhone

The plugin author [warns that mobile support is unstable](https://publish.obsidian.md/git-doc/Getting%20Started). Large vaults can run out of memory. I’d try a small test vault first and keep a separate backup.

1. Finish syncing on your computer. Create an empty local vault on your phone. On iPhone, leave **Store in iCloud** off.
2. Install and enable the same Git plugin. Under **Settings → Git → Identity**, enter your username and save a [personal access token](#signing-in) as a secret. Mobile requires HTTPS.
3. Open the command palette and run **Git: Clone an existing remote repo**. Paste the HTTPS clone URL. Choose the vault root as the destination. If asked whether the remote contains `.obsidian`, choose **No** for a repository created with this guide.
4. Keep Obsidian open until prompted to restart. Reopen the vault and go to **Settings → Git → Identity**.
5. Fill in **Repository author name** and **Repository author email**. These identify your commits and are separate from your sign-in details. Mobile Git needs both fields because it can’t use your computer’s Git settings. You can use your account’s private commit email.
6. Repeat the [two-way test](#check-both-directions) before editing important notes.

## If something goes wrong

### A push was rejected

If Git says **fetch first** or **non-fast-forward**, another device may have uploaded changes. Pause automatic sync on both devices and back up your vault. On the computer where the push failed, run `git status` in the vault. Save any uncommitted edits in a commit before continuing. If a merge or rebase is already in progress, follow the instructions in `git status` instead of starting another pull.

If both devices have made commits, a plain pull can stop because the branches have diverged. Check the branch with `git branch --show-current`. If your branch has a different name, such as `master`, replace `main` with that name in the pull and push commands below. For the `main` branch and `origin` remote used in this guide, run this on your computer to merge the two histories.

```sh
git pull --no-rebase origin main
```

If an editor opens, save the suggested merge message and close the editor. If Git reports conflicts, [resolve them](#two-devices-changed-the-same-note) before pushing. Otherwise, once the pull succeeds, check your notes and run `git push -u origin main`. Pull on the other device before resuming automatic sync.

If you accidentally created a README online and Git reports unrelated histories, clone the repository into a new folder and copy your notes and `.gitignore` into it. Leave the old `.git` folder behind. Review the files before committing. Avoid force pushing.

### Two devices changed the same note

Pause automatic sync on both devices and copy both versions somewhere safe. On the computer reporting the conflict, run `git status` in the vault. Open the listed note in a text editor. Keep the text you want from both versions and remove the marker lines beginning with `<<<<<<<`, `=======` and `>>>>>>>`.

For a normal merge, run `git add "Note name.md"` for each resolved file, using its actual path. Run `git status` again. Once all conflicts are resolved, run `git commit -m "Resolve note conflict"`, then `git push -u origin main` for the setup in this guide. Pull on the other device and check the note before turning automatic sync back on.

### Notes are missing

Check the online copy first. If the note is there, check that you opened the cloned folder and run **Git: Pull**. If it’s missing online, run `git status` on the device where you wrote it and check your ignore rules. For an accidental deletion, open an earlier commit on GitHub or GitLab and copy the note’s contents into a new local note.
