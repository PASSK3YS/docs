---
title: Plus address Sieve filter for Proton Mail
description: Sorts mail sent to +shop and +travel addresses using separate labels.
category: Proton Mail
type: Resource
---

Create two labels named **Shopping** and **Travel**. If your address is `alex@proton.me`, give shops `alex+shop@proton.me` and travel providers `alex+travel@proton.me`.

## How to apply

1. In Proton Mail on the web, open **Settings → All settings → Proton Mail → Filters**.
2. Select **Add sieve filter**.
3. Name the filter **Plus address**, paste the script below and select **Save**.

```plaintext
# Create the Shopping and Travel labels. Use your normal address with +shop or +travel.
require ["fileinto", "envelope"];

if envelope :localpart :matches "to" "*+shop" {
    fileinto "Shopping";
} elsif envelope :localpart :matches "to" "*+travel" {
    fileinto "Travel";
}
```

## How it works

You can use [Proton’s plus addresses](https://proton.me/support/addresses-and-aliases) without creating a new mailbox. The filter checks the delivery address, including for messages sent by Bcc. Forwarding services that rewrite that address can prevent a match.

To add your own category, change a suffix such as `+shop` and the matching label name in the script. Keep the leading `*`.

[More Proton Mail resources](/docs/proton-mail/) · [Proton’s Sieve guide](https://proton.me/support/sieve-advanced-custom-filters)
