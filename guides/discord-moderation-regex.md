---
title: Server moderation regex patterns
description: A list of useful Discord regex patterns to fight against Discord scammers and spammers.
category: Discord
type: Resource
---

Choose the patterns that fit your server. Test them against genuine support conversations as well as scam reports. Broad terms such as `support team` can flag members asking for help.

## Links Split Across Blockquotes

Run this pattern on the original message with line breaks intact. It looks for an HTTP or HTTPS prefix split from the colon and slashes by a quoted line. A regular link inside a quote does not match on that basis alone.

```
(?i)h[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*t[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*t[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*ps?[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*\n[ \t]*>[\s>*_~|\x60\p{Z}\p{Mn}\p{Cf}]*:[/\\]{2}[a-z0-9]
```

## Disguised Invites & Phishing Domains

On a copy of the text, replace every match of this expression with an empty string. Keep the original text for the phrase filters below.

```
[\s\p{Z}\p{Cf}\p{Mn}<>*~|\x60_]+
```

Search the resulting text for these invite codes, domain variants and campaign names. The domain patterns require a separator so that “Discord community” doesn't turn into a match when spaces disappear.

```
(?i)q5MamteXdG|uaVVcFsVF|BsKprHNFcn|2kq5EXxv4d|hub-sandy-psi|invite[/\\]+complain(ts?|s)|discord:[/\\]*[@#]*d[iі1l]sc[oо0]rd|d[iі1l]sc[oо0]rd(app)?[.。．｡/\\／＼]+(com|gg)|dsc[.。．｡/\\／＼]+gg|g[iі1l]thub[.。．｡/\\／＼]+io|ver[sc]el[.。．｡/\\／＼]+app|da\.gd|RealTime-S|stackhubs
```

GitHub Pages, Vercel and Discord also host legitimate links. Review matches on shared domains before taking action.

## Short Links & File Sharing

Use this list on ordinary message text if your server restricts shorteners, file sharing or temporary hosting. A match identifies the service, without establishing whether the link is harmful.

```
(?i)\b(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|is\.gd|v\.gd|ow\.ly|linktr\.ee|mega\.nz|ngrok\.io|ngrok-free\.app|netlify\.app|glitch\.me|pages\.dev|wa\.me)\b
```

## Fake Support & "Open a Ticket" Scams
This regex pattern blocks scammers trying to mimic official Discord system messages, fake "open a ticket" prompts, and malicious "Contact Support" bots.

```
(?i)CR£W|OƤEN|SUPP-TlCKET|𝗥𝗘𝗟𝗔𝗬 𝗤𝗨𝗘𝗥𝗜𝗘𝗦|0p£n-a-tlck£t|official discord support|x\.com/(?:Support|CreateCase2|ticket)|twitter\.com/(?:Support|ticket)|/CreateCase2|☎️ TALK WITH SUPPORT|SUPP0RT TICK£T|T£AM|TlCK£T|open-a?-t!cket|O𝐏ΕΝ ΤlCΚΕΤ|CREATE A TICKETT|CRE\*T T!CKE\.T|Raise-A-Ticket|PROMPT ASS!STANCE|hit up the team|Talk to the Mod|Share your questions|Submit your questions ?/ ?Issues below|ASK here Please|Get InTouch|REQUEST HELP|For quick resolution|admin/mod will guide you|Connect with the Admin|Consult the team|Post Questions to the Team|relay query to the crew|Relay your quer(?:y|ies)|Direct Your Issue/Question|For any issues and inquiries use|KINDLY RELATE YOUR ISSUES HERE|(?:live )?(?:help|support) desk|support team|𝐑𝐞𝐥𝐚𝐲 𝐲𝐨𝐮𝐫 𝐪𝐮𝐞𝐫𝐲|accidentally reported you
```

## Financial, Crypto & "Get Rich Quick" Scams
These phrases appear in crypto scams, fake recruitment offers and promises of passive income.

```
(?i)earn \$[0-9]+k|\$[0-9]+k or more within 72hours|10% of your profit|Crypto Market|partnered with OpenSea|collaborated with OPENSEA|We are an Metaverse brand|(?:pay|reimburse) me 10% of your profit|𝗽𝗮𝘆 𝗺𝗲 𝟭𝟬% 𝗼𝗳 𝘆𝗼𝘂𝗿 𝗽𝗿𝗼𝗳𝗶𝘁|\b(?:\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s+(?:daily|weekly|monthly|guaranteed)\b|\b(?:serious\s+inquiries|serious\s+people\s+only|guaranteed\s+earnings|instant\s+profit)\b.*?\b(?:earn|make|invest|profit)\b|\b(?:make|earn)\s+(?:\$?\d+k|\$\d{1,3}(?:,\d{3})*)\b|\b(?:retire\s+(?:your\s+)?parents|passive\s+income|investment\s+opportunity)\b|\b(?:made|earned)\s+\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?\s+(?:from|in)\s+(?:\d+\s+(?:days?|hours?|weeks?))\b.*?\b(?:first\s+\d+\s+persons?|people)\b.*?\b(?:\d+%|percent)\s+(?:profit|commission|earnings)\b.*?\b(?:dm|message|contact)\s+(?:me|us|now)\b|\b(?:teach|earn|help|learn|made)\b.*?\b(?:(?:\d+k|\$\d+(?:,\d{3})*(?:\.\d{2})?)|crypto|bitcoin|eth|(?:crypto)?currency|market|within\s+\d+\s+(?:hours?|days?)|first\s+\d+\s+people)\b.*?\b(?:dm|[mp][ae]ssage|contact|telegram|t\.me)\b|\b(?:help|learn|earn|profit|invest|wealth|mentor)\b.*?\b(?:\d+k|\$\d+(?:,\d{3})*(?:\.\d{2})?|crypto|bitcoin|eth|(?:crypto)?currency|market)\b.*?\b(?:dm|[mp][ae]ssage|contact|telegram|t\.me|ask\s+how)\b|As a blockchain developer|help (?:the first )?20 people|teach 10 people to earn|interested people should send a friend request|𝗡𝗼𝘁𝗲 𝗼𝗻𝗹𝘆 𝗶𝗻𝘁𝗲𝗿𝗲𝘀𝘁𝗲𝗱|My basic skills are as follows|enthusiastic people for a paid internship program
```

## Malicious Links, Invites & Phishing Domains
This regex pattern blocks known URL shorteners frequently abused by bots, dynamic GitHub Pages clones, and hidden Discord invite links.

```
(?i)createcasse?\.github\.io|discord\.gift|dlscord\.|d1scord\.|cliscord\.|discrod\.|discordnitro\.|free-nitro\.|stackhubs|technicalinquiry\.vercel\.app|technical.*\.github\.io/core|140\.99\.164\.68|84\.200\.91\.213|easyurl\.cc|share\.google/|t\.me/|tr\.ee/|dsc\.gg|(?:discordapp|discord)\.com/(?:invite|oauth2/authorize)|\bdiscord(?:app)?\.com\/invite\/\S+\b|%64%69%73%63%6f%72%64%2e%67%67|%64%73%63%2e%67%67|(?:discord|mailto|sms):/+(?:#@)?(?:discord\.gg|discord\.com|AmupQpGY8d)|\b(?:https?://[^\s<>\x60"]+?|www\.[^\s<>\x60"]+?)\s*(?:earn|help|teach|learn|crypto|bitcoin|eth|(?:crypto)?currency|market|giveaway)\s*(?:dm|[mp][ae]ssage|contact|telegram|t\.me)\b|https?://[^\s<>\x60"]+?\.(?:info|biz|io|me|ru|pw|gy|xyz|tk|ga|to|cf|ml|gq|stream|club|online|site|review|click|work)\b
```

## Fake Gift Cards & Steam Scams
This regex pattern blocks automated "Free Nitro," "Steam Community Event," and fake gift card drop links, including those using Cyrillic homoglyphs to bypass standard filters (e.g., `s7e@m`).

```
(?i)[\$€£¥₹]?\d+[\$€£¥₹]?\s*gift.*(steam[a-z]*\.(com|net|org|gift|site|shop|store|online|link|click|xyz|io|to|ru|cn|de|uk|us|info|biz|co|live|top|vip|pro|fun|cloud|app|tech|world|today|center|games|download|digital|key|promo|event|redeem|claim))|\b(?:[\$€£¥₹]\s*\d+(?:,\d{3})*(?:\.\d+)?(?:[kK])?\s*(?:gift(?:s?|card))|(?:\d+(?:,\d{3})*(?:\.\d+)?(?:[kK])?\s*(?:[\$€£¥₹])\s*(?:gift(?:s?|card))))\b|(s[t7][e3][a@][mrn][cс][o0][mrn][m]{0,2}[uµv][nµv][i1l!][t7y][y]?\.(com|io|net)\b)
```

## Formatting Hacks, Obfuscation & Mass Pings
This pattern flags fake system notices, encoded links, Markdown links and mass mentions. It also matches ordinary Markdown links.

```
(?i)─ ◆ ─|ᵐᵉˢˢᵃᵍᵉ ʷⁱˡˡ ᵃᵘᵗᵒ-ᵈᵉˡᵉᵗᵉ|><>|go here for 👉|🔗👇|📨👉|📥👇|📥👉|ht, tp, s:/|message will auto-?delete|ᵀʰᶦˢ ᵐᵉˢˢᵃᵍᵉ ʷᶦˡˡ ᵃᵘᵗᵒ⁻ᵈᵉˡᵉᵗᵉ|@(?:here|everyone)\b|<https?:\/\/(?:[^\s<>]*%[0-9A-Fa-f]{2}[^\s<>]*)+>|<https?:\/\/[^\s<>]*[A-Za-z0-9+/=]{20,}[^\s<>]*>|(\[.+\]\(.+\))
```

## NSFW, "Link in Bio", & Known Actors
This regex pattern blocks specific known scam accounts, fake phone numbers, explicit links, and the classic "check my bio" pivot used to evade chat filters.

```
(?i)pornhub\.com|\b(?:onlyfans|uwu|channn)\b|:peach:|\b(?:telegram|t\.me|link\s*in\s*bio\s*(?:bio|profile))\b|\(HOW\).*telegram|telegram link on my bio|asking \(HOW\)|scan this qr|\+1\s*\(424\)\s*424[‑-]6672|Jack_Cortez01|Albertnguyen23|Jonathanman123|andrealgoodwin|Nicholas_Wallace2|Tradewith_Hugo1|Robinsonmanae_0
```
