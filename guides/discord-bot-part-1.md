---
title: Build a Discord bot on Cloudflare (Part 1)
description: Create a Discord bot, host it on Cloudflare Workers for free and test a private /ping reply in your server.
category: Discord
---

You don’t need to leave your computer running to host a Discord bot. In this first part of the series, I’ll show you how to run one for free on Cloudflare Workers.

We’ll start with a single command, `/ping`. If the bot replies with **Pong!**, you’ll know Discord and Cloudflare can talk to each other. That’s worth checking before we start adding moderation commands.

## What you’ll need

- A Discord server where you can install apps. I’d use a test server so you can try things out without disturbing anyone.
- A [Cloudflare account](https://dash.cloudflare.com/sign-up) on the Workers Free plan. You can use a `workers.dev` address without buying a domain.
- A text editor and the current [Node.js LTS release](https://nodejs.org/en/download). You’ll use Node.js to register `/ping` from your computer. You won’t need to install any extra packages.

Cloudflare’s [free plan](https://developers.cloudflare.com/workers/platform/limits/) should be plenty for testing. You get 100,000 requests a day across your account and 10 ms of CPU time per request. If you already run other Workers, they share that daily allowance.

## 1. Create your Discord app

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) and select **New Application**.
2. Give it a name such as **Mod Helper**, accept the terms and select **Create**.
3. Under **General Information**, find the **Application ID** and **Public Key**. You’ll need both later.
4. On the **Bot** page, leave the privileged gateway intents switched off. The bot can answer `/ping` without reading messages or seeing who’s online.

It’s easy to mix up the **public key** and the **bot token**. Cloudflare uses the public key to check that a request came from Discord. Anyone with the token can act as your bot, so treat it like a password. Keep it out of screenshots, shared code and AI prompts.

## 2. Add the bot to your test server

1. Open **Installation** and enable **Guild Install**. Discord calls servers *guilds* in its developer tools. You can leave **User Install** off.
2. Choose **Discord Provided Link** as the install link.
3. Under **Default Install Settings → Guild Install**, add the `applications.commands` and `bot` scopes. Leave the bot permissions empty. `/ping` works without them.
4. Save your changes. Copy the install link, open it in your browser and choose **Add to Server**. Select your test server and authorise the app.
5. In Discord, go to **User Settings → Advanced** and turn on **Developer Mode**. Right-click your server icon and choose **Copy Server ID**. Save this for step 5.

**Why does my bot look offline?** Discord usually shows a bot as online when it keeps a connection open. Ours waits for Discord to send a request to Cloudflare each time someone runs a command. It can still reply while it appears offline.

## 3. Create the Cloudflare Worker

1. Open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) in Cloudflare. Select **Create application** and choose the **Hello World** Worker starter.
2. Choose a name such as `mod-helper`. If prompted, choose a `workers.dev` subdomain for your account. Select **Deploy**.
3. Open the Worker and select **Edit code**. Replace the starter code with the code below.
4. Replace `PASTE_PUBLIC_KEY_HERE` with the **Public Key** from Discord’s **General Information** page. Keep the quotation marks. **Never put your bot token here.**

```javascript
const publicKey = "PASTE_PUBLIC_KEY_HERE";

function fromHex(value) {
  return Uint8Array.from(value.match(/../g), pair => parseInt(pair, 16));
}

async function isFromDiscord(request, body) {
  const time = request.headers.get("X-Signature-Timestamp");
  const signature = request.headers.get("X-Signature-Ed25519");

  if (!/^[0-9a-f]{64}$/i.test(publicKey) ||
      !/^[0-9a-f]{128}$/i.test(signature) ||
      !/^[0-9]{10}$/.test(time) ||
      Math.abs(Date.now() / 1000 - Number(time)) > 300) {
    return false;
  }

  const key = await crypto.subtle.importKey(
    "raw", fromHex(publicKey), "Ed25519", false, ["verify"]
  );
  const data = new TextEncoder().encode(time + body);
  return crypto.subtle.verify("Ed25519", key, fromHex(signature), data);
}

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return new Response("Use /ping in Discord.", {
        status: 405, headers: { Allow: "POST" }
      });
    }

    const body = await request.text();
    if (!await isFromDiscord(request, body)) {
      return new Response("Invalid signature", { status: 401 });
    }

    const interaction = JSON.parse(body);

    // Discord checks the endpoint before saving it.
    if (interaction.type === 1) {
      return Response.json({ type: 1 });
    }

    // A member used the /ping slash command.
    const ping = interaction.type === 2 && interaction.data.name === "ping";
    return Response.json({
      type: 4,
      data: {
        content: ping ? "Pong!" : "Unknown command.",
        flags: 64
      }
    });
  }
};
```

Select **Deploy** again to publish your changes. Copy the live URL from the Worker overview. If you named your Worker `mod-helper`, it’ll look something like `https://mod-helper.your-subdomain.workers.dev`.

Try opening that link in your browser. You should see the message `Use /ping in Discord.` You might also see HTTP 405 in the developer tools. That’s fine. Your browser sent a GET request, and the bot expects a signed POST request from Discord.

## 4. Connect Discord to Cloudflare

1. Return to **General Information** in the Discord Developer Portal.
2. Paste the live Worker URL into **Interactions Endpoint URL**. Use the root URL without adding `/ping`.
3. Select **Save Changes**.

When you save the URL, Discord sends a [PING](https://docs.discord.com/developers/interactions/overview) to check that the Worker answers. That’s what the `type === 1` check in the code is for.

Refresh the page. If the URL is still there, you’re ready to add `/ping`. If it’s gone, check that you deployed your changes and copied the public key from the right Discord app.

## 5. Add /ping to your test server

If you type `/ping` now, you won’t see it under your bot’s name yet. The Worker knows how to answer, but we still need to [register the command with Discord](https://docs.discord.com/developers/interactions/application-commands).

Create a folder on your computer, somewhere outside a Git repository or shared drive. Save the code below as `register.mjs` in that folder.

```javascript
const { APP_ID, SERVER_ID, BOT_TOKEN } = process.env;

if (![APP_ID, SERVER_ID].every(id => /^[0-9]{17,20}$/.test(id)) ||
    !BOT_TOKEN || /\s/.test(BOT_TOKEN)) {
  throw new Error("Check the IDs and the bot token in bot.env.");
}

const url = "https://discord.com/api/v10/applications/" +
  APP_ID + "/guilds/" + SERVER_ID + "/commands";

const result = await fetch(url, {
  method: "POST",
  headers: {
    Authorization: "Bot " + BOT_TOKEN,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    name: "ping",
    description: "Check that the bot is responding",
    type: 1
  })
});

if (!result.ok) {
  throw new Error("Registration failed. HTTP " + result.status);
}
console.log("Registered /ping in your test server.");
```

Next, create a file called `bot.env` in the same folder. Check that your editor hasn’t added `.txt` to either filename. Put each of these on its own line, without the bullet points.

- `APP_ID=your_application_id`
- `SERVER_ID=your_server_id`
- `BOT_TOKEN=your_bot_token`

Use the **Application ID** from **General Information** for `APP_ID` and the **Server ID** you copied earlier for `SERVER_ID`.

For `BOT_TOKEN`, go to **Bot → Reset Token** in the Developer Portal. Double-check you’re in the app you just created, as resetting a token stops the old one from working. Copy the new token and paste it straight after `BOT_TOKEN=`. Save the file.

Open a terminal in that folder and run `node --env-file=bot.env register.mjs`.

The script should print `Registered /ping in your test server.` You can then delete `bot.env`. If you’ve accidentally shared the token, reset it straight away.

## 6. Test the bot

1. Close your terminal. Open a text channel in your test server where you can use application commands.
2. Type `/ping`, select the command under your bot’s name and press Enter.
3. You should see **Pong!** underneath your command. Only you can see the reply because we set `flags` to `64` in the Worker.

Want to try changing the reply? Go back to Cloudflare, replace `"Pong!"` with `"Hello from Cloudflare!"` and select **Deploy**. Run `/ping` again. You can change the reply as often as you like without running the registration script again.

## Troubleshooting

- **Discord can’t verify the endpoint.** Check that you used the live HTTPS URL and the app’s public key. A login page or Cloudflare Access challenge will block Discord’s request. Keep the signature check enabled.
- **Node doesn’t recognise `--env-file`.** Install the current Node.js LTS release, reopen your terminal and check `node --version`.
- **Registration returns 401.** Check the bot token. The script adds the `Bot` prefix for you.
- **Registration returns 403 or 404.** Check the application and server IDs, confirm you installed the same app in that server and verify the install scopes.
- **The command is missing.** Check the registration result, reload Discord and try the correct server. Check **Use Application Commands** for your role and channel.
- **The application did not respond.** Check the Worker’s deployment and errors in Cloudflare. Discord expects an [initial response within three seconds](https://docs.discord.com/developers/interactions/receiving-and-responding). Avoid logging request bodies, which contain interaction tokens.
