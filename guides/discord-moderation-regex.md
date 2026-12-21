---
title: Server moderation regex patterns
description: A guide to Discord scam filters, with examples of what each pattern catches and when it can flag genuine messages.
category: Discord
type: Resource
---

Each pattern searches Discord messages for specific text. Your moderation bot decides what happens when it finds a match. Start by logging matches so you can see which rules also catch genuine conversations.

Use the original message for each check unless a section asks you to make a copy. If a pattern starts with `(?i)`, it ignores capitalisation.

## Links Split Across Blockquotes

This catches links broken across quoted lines. For example, one line ends with `https` and the next starts with `> ://example.org`. Keep the line breaks when checking the message.

A complete link on one quoted line, such as `> https://example.org`, won’t trigger this pattern.

```
(?i)h[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*t[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*t[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*ps?[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*\n[ \t]*>[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*:[/\\]{2}[a-z0-9]
```

## Disguised Invites & Phishing Domains

**Step 1. Join the pieces of the link.** Make a copy of the message and replace every match below with an empty string. This removes spaces, line breaks, quote markers, some Markdown symbols and invisible characters. For example, `dis cord.gg` becomes `discord.gg`.

**Don’t use this first pattern as a block rule.** An ordinary space is enough to match it.

```
[\s\p{Z}\p{Cf}\p{Mn}<>*~|\x60_]+
```

**Step 2. Check the cleaned copy.** This pattern looks for specific invite codes, disguised Discord addresses and domains such as `github.io` and `vercel.app`. It also catches some lookalike letters and backslashes used in place of dots or slashes.

A genuine Discord invite or a project hosted on GitHub Pages can match too. Review the destination before restricting a member.

```
(?i)q5MamteXdG|uaVVcFsVF|BsKprHNFcn|2kq5EXxv4d|hub-sandy-psi|invite[/\\]+complain(ts?|s)|discord:[/\\]*[@#]*d[iі1l]sc[oо0]rd|d[iі1l]sc[oо0]rd(app)?[.。．｡/\\／＼]+(com|gg)|dsc[.。．｡/\\／＼]+gg|g[iі1l]thub[.。．｡/\\／＼]+io|ver[sc]el[.。．｡/\\／＼]+app|da\.gd|RealTime-S|stackhubs
```

## Short Links & File Sharing

This flags mentions of services such as `bit.ly`, `tinyurl.com`, `mega.nz` and `pages.dev`, even without a full link. Use it if your server limits short links, file sharing or hosting services. It can’t tell you where a short link leads.

```
(?i)\b(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|is\.gd|v\.gd|ow\.ly|linktr\.ee|mega\.nz|ngrok\.io|ngrok-free\.app|netlify\.app|glitch\.me|pages\.dev|wa\.me)\b
```

## Fake Support & "Open a Ticket" Scams

This looks for messages that impersonate support staff, ask members to open a ticket or claim someone “accidentally reported you”. It also catches some deliberately misspelt prompts.

The phrase `support team` is enough to trigger it. In a help channel, a genuine question like “How do I reach the support team?” will match.

```
(?i)CR£W|OƤEN|SUPP-TlCKET|𝗥𝗘𝗟𝗔𝗬 𝗤𝗨𝗘𝗥𝗜𝗘𝗦|0p£n-a-tlck£t|official discord support|x\.com/(?:Support|CreateCase2|ticket)|twitter\.com/(?:Support|ticket)|/CreateCase2|☎️ TALK WITH SUPPORT|SUPP0RT TICK£T|T£AM|TlCK£T|open-a?-t!cket|O𝐏ΕΝ ΤlCΚΕΤ|CREATE A TICKETT|CRE\*T T!CKE\.T|Raise-A-Ticket|PROMPT ASS!STANCE|hit up the team|Talk to the Mod|Share your questions|Submit your questions ?/ ?Issues below|ASK here Please|Get InTouch|REQUEST HELP|For quick resolution|admin/mod will guide you|Connect with the Admin|Consult the team|Post Questions to the Team|relay query to the crew|Relay your quer(?:y|ies)|Direct Your Issue/Question|For any issues and inquiries use|KINDLY RELATE YOUR ISSUES HERE|(?:live )?(?:help|support) desk|support team|𝐑𝐞𝐥𝐚𝐲 𝐲𝐨𝐮𝐫 𝐪𝐮𝐞𝐫𝐲|accidentally reported you
```

## Financial, Crypto & "Get Rich Quick" Scams

This looks for promises of quick earnings, requests for a share of someone’s profit and recruitment pitches. Some phrases, such as `earn $5k` or `passive income`, match on their own. Other checks look for a combination of money talk and a request to send a direct message.

```
(?i)earn \$[0-9]+k|\$[0-9]+k or more within 72hours|10% of your profit|Crypto Market|partnered with OpenSea|collaborated with OPENSEA|We are an Metaverse brand|(?:pay|reimburse) me 10% of your profit|𝗽𝗮𝘆 𝗺𝗲 𝟭𝟬% 𝗼𝗳 𝘆𝗼𝘂𝗿 𝗽𝗿𝗼𝗳𝗶𝘁|\b(?:\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+(?:daily|weekly|monthly|guaranteed)\b|\b(?:serious\s+inquiries|serious\s+people\s+only|guaranteed\s+earnings|instant\s+profit)\b.*?\b(?:earn|make|invest|profit)\b|\b(?:make|earn)\s+(?:\$?\d+k|\$\d{1,3}(?:,\d{3})*)\b|\b(?:retire\s+(?:your\s+)?parents|passive\s+income|investment\s+opportunity)\b|\b(?:made|earned)\s+\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?\s+(?:from|in)\s+(?:\d+\s+(?:days?|hours?|weeks?))\b.*?\b(?:first\s+\d+\s+persons?|people)\b.*?\b(?:\d+%|percent)\s+(?:profit|commission|earnings)\b.*?\b(?:dm|message|contact)\s+(?:me|us|now)\b|\b(?:teach|earn|help|learn|made)\b.*?\b(?:(?:\d+k|\$\d+(?:,\d{3})*(?:\.\d{2})?)|crypto|bitcoin|eth|(?:crypto)?currency|market|within\s+\d+\s+(?:hours?|days?)|first\s+\d+\s+people)\b.*?\b(?:dm|[mp][ae]ssage|contact|telegram|t\.me)\b|\b(?:help|learn|earn|profit|invest|wealth|mentor)\b.*?\b(?:\d+k|\$\d+(?:,\d{3})*(?:\.\d{2})?|crypto|bitcoin|eth|(?:crypto)?currency|market)\b.*?\b(?:dm|[mp][ae]ssage|contact|telegram|t\.me|ask\s+how)\b|As a blockchain developer|help (?:the first )?20 people|teach 10 people to earn|interested people should send a friend request|𝗡𝗼𝘁𝗲 𝗼𝗻𝗹𝘆 𝗶𝗻𝘁𝗲𝗿𝗲𝘀𝘁𝗲𝗱|My basic skills are as follows|enthusiastic people for a paid internship program
```

## Malicious Links, Invites & Phishing Domains

Use this on the original message to spot misspellings of Discord, invite links, links asking users to authorise an app, and specific web or IP addresses.

This is a broad filter. Even a link like `https://example.io` matches because the rule includes endings such as `.io`, `.me` and `.xyz`. Review these matches before treating a link as phishing.

```
(?i)createcasse?\.github\.io|discord\.gift|dlscord\.|d1scord\.|cliscord\.|discrod\.|discordnitro\.|free-nitro\.|stackhubs|technicalinquiry\.vercel\.app|technical.*\.github\.io/core|140\.99\.164\.68|84\.200\.91\.213|easyurl\.cc|share\.google/|t\.me/|tr\.ee/|dsc\.gg|(?:discordapp|discord)\.com/(?:invite|oauth2/authorize)|\bdiscord(?:app)?\.com\/invite\/\S+\b|%64%69%73%63%6f%72%64%2e%67%67|%64%73%63%2e%67%67|(?:discord|mailto|sms):/+(?:#@)?(?:discord\.gg|discord\.com|AmupQpGY8d)|\b(?:https?://[^\s<>\x60"]+?|www\.[^\s<>\x60"]+?)\s*(?:earn|help|teach|learn|crypto|bitcoin|eth|(?:crypto)?currency|market|giveaway)\s*(?:dm|[mp][ae]ssage|contact|telegram|t\.me)\b|https?://[^\s<>\x60"]+?\.(?:info|biz|io|me|ru|pw|gy|xyz|tk|ga|to|cf|ml|gq|stream|club|online|site|review|click|work)\b
```

## Fake Gift Cards & Steam Scams

This looks for gift offers with a cash value, such as `50€ gift card`, and web addresses that resemble Steam Community. It checks for common letter and number substitutions.

The genuine domain `steamcommunity.com` also matches. Check the full address before removing a post.

```
(?i)[\$€£¥₹]?\d+[\$€£¥₹]?\s*gift.*(steam[a-z]*\.(com|net|org|gift|site|shop|store|online|link|click|xyz|io|to|ru|cn|de|uk|us|info|biz|co|live|top|vip|pro|fun|cloud|app|tech|world|today|center|games|download|digital|key|promo|event|redeem|claim))|\b(?:[\$€£¥₹]\s*\d+(?:,\d{3})*(?:\.\d+)?(?:[kK])?\s*(?:gift(?:s?|card))|(?:\d+(?:,\d{3})*(?:\.\d+)?(?:[kK])?\s*(?:[\$€£¥₹])\s*(?:gift(?:s?|card))))\b|(s[t7][e3][a@][mrn][cс][o0][mrn][m]{0,2}[uµv][nµv][i1l!][t7y][y]?\.(com|io|net)\b)
```

## Formatting Hacks, Obfuscation & Mass Pings

This flags text such as `message will auto-delete`, mentions of `@everyone` or `@here`, and some links containing encoded characters or long strings of letters and numbers.

It also catches ordinary Markdown links like `[guide](https://example.org)`. If your server allows these, review matches before deleting messages.

```
(?i)─ ◆ ─|ᵐᵉˢˢᵃᵍᵉ ʷⁱˡˡ ᵃᵘᵗᵒ-ᵈᵉˡᵉᵗᵉ|><>|go here for 👉|🔗👇|📨👉|📥👇|📥👉|ht, tp, s:/|message will auto-?delete|ᵀʰᶦˢ ᵐᵉˢˢᵃᵍᵉ ʷᶦˡˡ ᵃᵘᵗᵒ⁻ᵈᵉˡᵉᵗᵉ|@(?:here|everyone)\b|<https?:\/\/(?:[^\s<>]*%[0-9A-Fa-f]{2}[^\s<>]*)+>|<https?:\/\/[^\s<>]*[A-Za-z0-9+/=]{20,}[^\s<>]*>|(\[.+\]\(.+\))
```

## NSFW, "Link in Bio", & Known Actors

This looks for adult-site names, requests to scan a QR code, prompts to check a profile, and specific usernames or phone numbers written in a message. It checks the message text, so a name appearing in a post doesn’t identify the sender.

Even `Telegram` or `uwu` alone will match. Remove those terms from your copy if members use them in everyday chat.

```
(?i)pornhub\.com|\b(?:onlyfans|uwu|channn)\b|:peach:|\b(?:telegram|t\.me|link\s*in\s*bio\s*(?:bio|profile))\b|\(HOW\).*telegram|telegram link on my bio|asking \(HOW\)|scan this qr|\+1\s*\(424\)\s*424[‑-]6672|Jack_Cortez01|Albertnguyen23|Jonathanman123|andrealgoodwin|Nicholas_Wallace2|Tradewith_Hugo1|Robinsonmanae_0
```
