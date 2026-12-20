---
title: Gaming Sieve filter for Proton Mail
description: Moves gaming mail into a folder while skipping common account alerts.
category: Proton Mail
type: Resource
---

Create a **Gaming** folder. If you already use the previous gaming filter, replace its script instead of running both versions.

## How to apply

1. In Proton Mail on the web, open **Settings → All settings → Proton Mail → Filters**.
2. Edit your existing gaming filter or select **Add sieve filter**.
3. Name the filter **Gaming**, paste the script below and select **Save**.

```plaintext
# Create the Gaming folder first. This rule sorts mail, it does not authenticate senders.
require "fileinto";

# Leave likely account alerts and verification codes for normal processing.
if allof (
    not header :contains "Subject" [
        "Steam Guard", "verification", "verify your", "security",
        "password", "sign-in", "sign in", "login", "log in",
        "one-time", "one time", "access code", "authenticator",
        "two-factor", "2FA", "new device", "new computer",
        "account recovery", "suspicious", "unusual activity"
    ],
    anyof (
        # Match each domain and its subdomains, including e.ea.com.
        address :domain :matches "From" [
            "steampowered.com", "*.steampowered.com",
            "steamcommunity.com", "*.steamcommunity.com",
            "playstation.com", "*.playstation.com",
            "sonyentertainmentnetwork.com", "*.sonyentertainmentnetwork.com",
            "xbox.com", "*.xbox.com",
            "nintendo.net", "*.nintendo.net",
            "nintendo.com", "*.nintendo.com",
            "twitch.tv", "*.twitch.tv",
            "discord.com", "*.discord.com",
            "epicgames.com", "*.epicgames.com",
            "gog.com", "*.gog.com",
            "blizzard.com", "*.blizzard.com",
            "battle.net", "*.battle.net",
            "riotgames.com", "*.riotgames.com",
            "ubisoft.com", "*.ubisoft.com",
            "ea.com", "*.ea.com",
            "itch.io", "*.itch.io",
            "humblebundle.com", "*.humblebundle.com",
            "greenmangaming.com", "*.greenmangaming.com",
            "fanatical.com", "*.fanatical.com",
            "rockstargames.com", "*.rockstargames.com",
            "bungie.net", "*.bungie.net",
            "roblox.com", "*.roblox.com"
        ],
        # Microsoft also sends mail about unrelated products.
        allof (
            address :domain :matches "From" ["microsoft.com", "*.microsoft.com"],
            header :contains "Subject" ["Xbox", "Game Pass", "Minecraft"]
        )
    )
) {
    fileinto "Gaming";
}
```

## How it works

The filter matches the listed domains and their subdomains. For example, it accepts `e.ea.com` and ignores `ikea.com`. Mail from Microsoft also needs Xbox, Game Pass or Minecraft in the subject.

The English subject checks skip many login and verification messages, but they can miss alerts. To preview matches before moving mail, create a **Gaming review** label and change the last line inside the braces to `fileinto "Gaming review";`. Other filters can still run after this one.

[More Proton Mail resources](/docs/proton-mail/) · [Proton’s Sieve guide](https://proton.me/support/sieve-advanced-custom-filters)
