---
title: Newsletter Sieve filter for Proton Mail
description: Labels mailing list messages that include unsubscribe information.
category: Proton Mail
type: Resource
---

Create a **Newsletters** label. Using a label lets you find these messages together without moving them out of your inbox.

[Customise this filter in the Sieve Builder](/tools/proton-mail-sieve-builder/#news)

## How to apply

1. In Proton Mail on the web, open **Settings → All settings → Proton Mail → Filters**.
2. Select **Add sieve filter**.
3. Name the filter **Newsletter**, paste the script below and select **Save**.

```plaintext
# Create a Newsletters label. Some discussion lists use both headers too.
require "fileinto";

if allof (
    exists ["List-Id", "List-Unsubscribe"],
    not address :is "From" "notifications@github.com"
) {
    fileinto "Newsletters";
}
```

## How it works

A message needs both a `List-Id` header and a `List-Unsubscribe` header. Newsletters that omit either header won’t match. Some discussion lists will match too. The filter skips notifications from `notifications@github.com`.

[More Proton Mail resources](/docs/proton-mail/) · [Proton’s Sieve guide](https://proton.me/support/sieve-advanced-custom-filters)
