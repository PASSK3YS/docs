---
title: GitHub priority Sieve filter for Proton Mail
description: Stars GitHub mentions, assignments, review requests and security alerts.
category: Proton Mail
type: Resource
---

No folder or label is needed. This filter adds a star without moving the message or marking it as read.

[Customise this filter in the Sieve Builder](/tools/proton-mail-sieve-builder/#github)

## How to apply

1. In Proton Mail on the web, open **Settings → All settings → Proton Mail → Filters**.
2. Select **Add sieve filter**.
3. Name the filter **GitHub priority**, paste the script below and select **Save**.

```plaintext
# Star requests for your attention. Leave other notifications alone.
require "imap4flags";

if allof (
    address :is "From" "notifications@github.com",
    address :is "Cc" [
        "review_requested@noreply.github.com",
        "mention@noreply.github.com",
        "team_mention@noreply.github.com",
        "assign@noreply.github.com",
        "security_alert@noreply.github.com"
    ]
) {
    addflag "\\Flagged";
}
```

## How it works

GitHub includes the [notification reason](https://docs.github.com/en/subscriptions-and-notifications/reference/email-notification-headers) in the Cc field. For example, a request for your review includes `review_requested@noreply.github.com`. Remove the `team_mention` line if you only want direct mentions alongside the other alerts.

[More Proton Mail resources](/docs/proton-mail/) · [Proton’s Sieve guide](https://proton.me/support/sieve-advanced-custom-filters)
