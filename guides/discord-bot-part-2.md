---
title: Add timeout commands to your Discord bot (Part 2)
description: Add /timeout and /untimeout to your Cloudflare Worker, then try both commands in a Discord test server.
category: Discord
---

If you followed [Part 1](/docs/discord-bot-part-1/), you’ve got a bot that replies to `/ping`. Let’s give it something useful to do.

Say someone’s flooding a channel with the same message. You want a minute to clear up the chat and work out what’s going on. That’s where a timeout comes in. A [timeout](https://support.discord.com/hc/en-us/articles/4413305239191-Time-Out-FAQ) applies across the whole server, even if the problem started in just one channel. The member stays in the server and can still read messages in channels they have access to. They can’t send messages or join voice calls. They can click a reaction that’s already on a message, but they can’t add a new one.

We’ll add two commands. **/timeout** takes a member and a number of minutes. **/untimeout** ends the timeout early. We’ll keep `/ping` so you can still check the bot is responding.

## 1. Give the bot permission to time members out

Stick with your test server for now. These commands make real changes, even if you’re the only person who can see the bot’s reply.

1. In Discord, open **Server Settings → Roles** and select your bot’s role. If you used the name from Part 1, look for **Mod Helper**.
2. Under **Permissions**, enable **Time Out Members** and save your changes. Leave **Administrator** off. If you can’t edit the bot’s role, create a separate role with just that permission and assign it to the bot.
3. Move the bot’s role above the highest role of the member you’ll test with. Keep it below your moderators and admins.
4. If someone else will be testing the commands as a moderator, give their role **Time Out Members** too. Their highest role needs to sit above the other member’s highest role.

If your server requires two-factor authentication for moderation, [Discord also requires the bot owner to have it enabled](https://docs.discord.com/developers/topics/permissions).

I’d ask a friend to help you test this. Use an ordinary member account for the person receiving the timeout. [Discord won’t let you time out the server owner or an administrator](https://docs.discord.com/developers/resources/guild#modify-guild-member), so trying it on yourself as the owner won’t tell you much.

## 2. Add the bot token to Cloudflare

In Part 1, the Worker only had to reply to a command. This time it needs to ask Discord to change a member’s timeout. That’s why it needs the **bot token**.

Open your app in the [Discord Developer Portal](https://discord.com/developers/applications). If you deleted `bot.env` after Part 1 and don’t have the token saved elsewhere, go to **Bot → Reset Token**. This stops the old token from working anywhere else you’ve used it. You’ll need the new one again in step 4.

Open your existing Worker in [Cloudflare](https://dash.cloudflare.com/). Go to **Settings → Variables and Secrets** and select **Add**. Add each of the following, using the names exactly as shown.

- **`BOT_TOKEN`** (Secret) is the token you just copied. Paste it on its own, without adding `Bot` in front.
- **`PUBLIC_KEY`** (Text) is the public key from **General Information** in the Developer Portal. It’s the same one you pasted into the code in Part 1.
- **`SERVER_ID`** (Text) is your test server’s ID. With Developer Mode on, right-click the server icon in Discord and select **Copy Server ID**.

Deploy the changes. The [secret](https://developers.cloudflare.com/workers/configuration/secrets/) lets the Worker use the token without putting it in your code. Keep the token out of screenshots, GitHub and AI prompts.

## 3. Update your Worker

Save a copy of your current Worker first. Open **Edit code**, replace the whole script with the one below and select **Deploy**. Keep the existing Worker URL in Discord.

You won’t see a space to paste your public key this time. The Worker reads it from `env.PUBLIC_KEY`. If you changed the reply to `/ping` in Part 1, you can put your own text back in place of `"Pong!"`.

```javascript
const api = "https://discord.com/api/v10";
const moderate = 1n << 40n;
const admin = 1n << 3n;

function fromHex(text) {
  return Uint8Array.from(text.match(/../g), pair => parseInt(pair, 16));
}

async function verified(request, body, publicKey) {
  const time = request.headers.get("X-Signature-Timestamp");
  const signature = request.headers.get("X-Signature-Ed25519");
  if (!/^[0-9a-f]{64}$/i.test(publicKey) ||
      !/^[0-9a-f]{128}$/i.test(signature) ||
      !/^[0-9]{10}$/.test(time) ||
      Math.abs(Date.now() / 1000 - Number(time)) > 300) return false;

  const key = await crypto.subtle.importKey(
    "raw", fromHex(publicKey), "Ed25519", false, ["verify"]
  );
  const raw = new TextEncoder().encode(time + body);
  return crypto.subtle.verify("Ed25519", key, fromHex(signature), raw);
}

function reply(content) {
  return Response.json({ type: 4, data: { content, flags: 64 } });
}

async function changeTimeout(event, env) {
  const { data, member, guild_id } = event;
  const option = name => data.options?.find(o => o.name === name)?.value;
  const id = option("member");
  const user = data.resolved?.users?.[id];
  if (!user || user.bot || id === member.user.id) {
    return "Choose another member, not yourself or a bot.";
  }

  const remove = data.name === "untimeout";
  const minutes = option("minutes");
  if (!remove && (!Number.isInteger(minutes) || minutes < 1 || minutes > 60)) {
    return "Choose a whole number from 1 to 60.";
  }

  const url = api + "/guilds/" + guild_id;
  const headers = { Authorization: "Bot " + env.BOT_TOKEN };
  const info = await fetch(url, { headers, signal: AbortSignal.timeout(6000) });
  if (!info.ok) return "Couldn’t check server roles. HTTP " + info.status;
  const guild = await info.json();
  const current = await fetch(url + "/members/" + id, {
    headers, signal: AbortSignal.timeout(6000)
  });
  if (!current.ok) return "Couldn’t check the member. HTTP " + current.status;
  const target = await current.json();
  const roles = new Map(guild.roles.map(role => [role.id, role]));
  const highest = ids => Math.max(0, ...ids.map(id => roles.get(id).position));

  if (id === guild.owner_id ||
      target.roles.some(id => BigInt(roles.get(id).permissions) & admin)) {
    return "You can’t time out the server owner or an administrator.";
  }
  if (member.user.id !== guild.owner_id &&
      highest(member.roles) <= highest(target.roles)) {
    return "Your highest role needs to be above theirs.";
  }

  const active = Date.parse(target.communication_disabled_until) > Date.now();
  if (active && !remove) return "They already have a timeout. Check it first.";

  if (!active && remove) return "They don’t have a timeout to clear.";
  const until = remove ? null : new Date(Date.now() + minutes * 60000).toISOString();
  const result = await fetch(url + "/members/" + id, {
    method: "PATCH",
    headers: {
      ...headers,
      "Content-Type": "application/json",
      "X-Audit-Log-Reason": encodeURIComponent("/" + data.name + " by " + member.user.id)
    },
    body: JSON.stringify({ communication_disabled_until: until }),
    signal: AbortSignal.timeout(6000)
  });
  if (!result.ok) return "Discord rejected the change. HTTP " + result.status;
  return remove ? "Timeout cleared for <@" + id + ">."
    : "Timed out <@" + id + "> until <t:" + Math.floor(Date.parse(until) / 1000) + ":T>.";
}

async function finish(event, env) {
  let content;
  try {
    content = await changeTimeout(event, env);
  } catch {
    content = "I couldn’t confirm the result. Check the member before trying again.";
  }
  const url = api + "/webhooks/" + event.application_id + "/" + event.token;
  try {
    const response = await fetch(url + "/messages/@original", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) console.warn("Reply failed", response.status);
  } catch {
    console.warn("Couldn’t update the private reply.");
  }
}

export default {
  async fetch(request, env, ctx) {
    if (request.method !== "POST") return new Response("Use /ping in Discord.", { status: 405 });
    const body = await request.text();
    if (!await verified(request, body, env.PUBLIC_KEY)) {
      return new Response("Invalid signature", { status: 401 });
    }

    const event = JSON.parse(body);
    if (event.type === 1) return Response.json({ type: 1 });
    if (event.type !== 2) return reply("Unknown command.");
    if (event.data.name === "ping") return reply("Pong!");
    if (!["timeout", "untimeout"].includes(event.data.name) ||
        !event.guild_id || event.guild_id !== env.SERVER_ID || !event.member) {
      return reply("This command isn’t available here.");
    }
    if (!(BigInt(event.member.permissions) & (moderate | admin))) {
      return reply("You need the Time Out Members permission.");
    }
    if (!(BigInt(event.app_permissions || 0) & moderate) || !env.BOT_TOKEN) {
      return reply("Check the bot’s Time Out Members permission and token.");
    }
    ctx.waitUntil(finish(event, env));
    return Response.json({ type: 5, data: { flags: 64 } });
  }
};
```

Try `/ping` before going any further. If it’s stopped working, check that `PUBLIC_KEY` belongs to the same Discord app and that you deployed the edited Worker.

### What’s happening in the code?

Two bits are worth pointing out before you try the new commands.

First, Discord sees the **bot** making the change. We also need to check who asked it to do that. The Worker checks the moderator’s [permissions](https://docs.discord.com/developers/topics/permissions). Unless they own the server, it also checks that their highest role is above the other member’s. If the bot finds an active timeout, it leaves it alone. That way, a one-minute test won’t normally cut short a longer timeout.

Second, checking roles and updating a member can take a few seconds. Discord [expects a reply within three seconds](https://docs.discord.com/developers/interactions/receiving-and-responding). The Worker acknowledges the command straight away, then uses [`ctx.waitUntil()`](https://developers.cloudflare.com/workers/runtime-apis/context/#waituntil) to finish the job and update the private reply.

## 4. Add the commands to Discord

Go back to the folder on your computer where you saved `register.mjs`. Leave that file alone. Make a new file called `register-mod.mjs` and paste in the following code.

```javascript
const { APP_ID, SERVER_ID, BOT_TOKEN } = process.env;

if (![APP_ID, SERVER_ID].every(id => /^[0-9]{17,20}$/.test(id)) ||
    !BOT_TOKEN || /\s/.test(BOT_TOKEN)) {
  throw new Error("Check your IDs and bot token in bot.env.");
}

const url = "https://discord.com/api/v10/applications/" +
  APP_ID + "/guilds/" + SERVER_ID + "/commands";

const member = {
  name: "member", description: "Choose a server member",
  type: 6, required: true
};
const minutes = {
  name: "minutes", description: "How long? Choose 1 to 60 minutes",
  type: 4, required: true, min_value: 1, max_value: 60
};

const commands = [
  { name: "timeout", description: "Time out a member", options: [member, minutes] },
  { name: "untimeout", description: "Remove a timeout", options: [member] }
];

for (const command of commands) {
  const result = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bot " + BOT_TOKEN,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      ...command, type: 1,
      default_member_permissions: String(1n << 40n)
    })
  });
  if (!result.ok) {
    throw new Error("Couldn’t register /" + command.name + ". HTTP " + result.status);
  }
  console.log("Registered /" + command.name);
}
```

This script [registers each command separately](https://docs.discord.com/developers/interactions/application-commands), so it leaves `/ping` in place. If this app already has a server command called `/timeout` or `/untimeout` in your test server, the script replaces that command. The `1n << 40n` value is Discord’s permission flag for **Time Out Members**. It tells Discord who should have access to the commands by default.

In the same folder, recreate `bot.env` if you deleted it. Put each setting on its own line and replace the example values.

- `APP_ID=your_application_id`
- `SERVER_ID=your_test_server_id`
- `BOT_TOKEN=your_bot_token`

You’ll find **Application ID** under **General Information** in the Developer Portal. Use the same server ID and bot token you added to Cloudflare.

Open a terminal in that folder and run `node --env-file=bot.env register-mod.mjs`. You should see **Registered /timeout** followed by **Registered /untimeout**. Once both are registered, delete the local `bot.env` file. Leave the secret in Cloudflare.

## 5. Try a one-minute timeout

Ask your friend to send a message in a test channel first. That gives you a quick way to check they could speak there before you started.

1. Type `/timeout` and select the command under your bot’s name. Discord may show more than one if you have other bots installed.
2. Choose your friend in **member**, enter **1** for **minutes** and double-check the name before pressing Enter.
3. You should get a private reply showing when the timeout ends. Ask your friend to try sending a message.
4. Before the minute is up, run `/untimeout` and select the same person. Check they can send messages again.

If you took a little longer and the bot says there’s no timeout to clear, the minute probably ran out. Discord lifts the timeout automatically, even if you close your terminal.

If you have **View Audit Log** permission, open **Server Settings → Audit Log**. Look for the bot’s entry. The code puts the command and the moderator’s Discord ID in the [audit log reason](https://docs.discord.com/developers/resources/audit-log), so you can see who asked the bot to make the change.

## A few things to watch for

- **Only /ping shows up.** Check you ran `register-mod.mjs` in the right folder and used the test server’s ID. Check your own **Time Out Members** permission too.
- **The bot says your role needs to be higher.** Look at the order under **Server Settings → Roles**. If two moderators share the same highest role, neither can time out the other with this bot unless one of them owns the server.
- **HTTP 401.** If registration worked but the Worker gets a 401, check the token in Cloudflare. Resetting it in Discord doesn’t update your Worker.
- **HTTP 403.** Check the bot’s **Time Out Members** permission and role position. Make sure the person you selected isn’t an administrator or the owner.
- **The bot doesn’t confirm the result.** Check the member’s current timeout and the audit log before trying again. The change can succeed even if the private reply fails.
- **You can’t enter more than 60 minutes.** I’ve capped the command at an hour for testing. [Discord allows up to 28 days](https://docs.discord.com/developers/resources/guild#modify-guild-member). If you change the cap, update both the registration script and the Worker, then register the commands again.

One last thing to bear in mind. `/untimeout` can clear a timeout that someone set using Discord’s own menu. If you’re unsure why a member was timed out, check the audit log before you lift it.
