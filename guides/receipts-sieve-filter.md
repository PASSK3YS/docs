---
title: Receipts Sieve filter for Proton Mail
description: Labels likely receipts, invoices and order confirmations.
category: Proton Mail
type: Resource
---

Create a **Receipts** label. The filter applies it without moving the message or marking it as read.

[Customise this filter in the Sieve Builder](/tools/proton-mail-sieve-builder/#receipts)

## How to apply

1. In Proton Mail on the web, open **Settings → All settings → Proton Mail → Filters**.
2. Select **Add sieve filter**.
3. Name the filter **Receipts**, paste the script below and select **Save**.

```plaintext
# Create a Receipts label (not a folder) to keep mail visible.
require "fileinto";

if header :contains "Subject" [
    "your receipt", "payment received", "payment confirmation",
    "order confirmation", "invoice for", "invoice #", "tax invoice"
] {
    fileinto "Receipts";
}
```

## How it works

For example, “Your receipt from the bookshop” matches, but “Your parcel has shipped” doesn’t. Add phrases from your own receipts to the subject list if you shop in other languages. A matching subject doesn’t verify a payment or the sender.

[More Proton Mail resources](/docs/proton-mail/) · [Proton’s Sieve guide](https://proton.me/support/sieve-advanced-custom-filters)
