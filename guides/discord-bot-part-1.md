---
title: Build a Discord bot on Cloudflare (Part 1)
description: Create a Discord bot, host it on Cloudflare Workers for free and test a private /ping reply in your server.
category: Discord
---

By the end of this guide, you’ll be able to type `/ping` in your Discord server and get a **Pong!** reply that only you can see. Close your terminal and try it again. Cloudflare runs the bot, so your computer can stay off.

This is the first part of a series on building a moderation bot. We’ll get the connection working before giving the bot any moderation permissions.

## What you’ll need

- A Discord test server where you can install apps. Use a server you own if you’re unsure.
- A [Cloudflare account](https://dash.cloudflare.com/sign-up) on the Workers Free plan. You can use a `workers.dev` address without buying a domain.
- A text editor and the current [Node.js LTS release](https://nodejs.org/en/download). You’ll use Node.js once to tell Discord about the command. No extra packages are needed.

Discord sends the Worker an HTTPS request when someone uses a command. The Worker verifies that Discord sent it and replies. This setup doesn’t keep a persistent connection to Discord or monitor conversations.

Cloudflare’s [Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/) include 100,000 requests per day across your account and 10 ms of CPU time per request. A small test bot can run within these limits. Other Workers and requests to your public URL count too.

## 1. Create your Discord app

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) and select **New Application**.
2. Give it a name such as **Mod Helper**, accept the terms and select **Create**.
3. Under **General Information**, find the **Application ID** and **Public Key**. Keep this tab open. You’ll use both values later.
4. Open **Bot**. Leave the privileged gateway intents off. This command doesn’t need access to message content, member lists or presence data.

The **public key** lets your Worker check Discord’s signature. The **bot token** lets software act as your bot. Keep the token private and out of screenshots, shared code and AI prompts.

## 2. Add the bot to your test server

1. Under **Installation**, enable **Guild Install**. You can leave **User Install** off.
2. Choose **Discord Provided Link** as the install link.
3. Under **Default Install Settings → Guild Install**, add the `applications.commands` and `bot` scopes. Leave the bot permissions empty. A private reply to a command needs no server moderation permissions.
4. Save your changes. Copy the install link, open it in your browser and choose **Add to Server**. Select your test server and authorise the app.
5. In Discord, open **User Settings → Advanced** and enable **Developer Mode**. Right-click your server icon and choose **Copy Server ID**. Save this alongside the application ID.

The bot may appear offline. This setup answers interactions over HTTP, so the presence indicator won’t tell you whether the Worker is running.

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

Select **Deploy** again to publish the edited code. Copy the live URL from the Worker overview. It should look like `https://mod-helper.your-subdomain.workers.dev`.

Open the URL in your browser. You should see **Use /ping in Discord.** The browser sends a GET request, so the Worker returns HTTP 405. That’s expected. Discord will send a signed POST request.

## 4. Connect Discord to Cloudflare

1. Return to **General Information** in the Discord Developer Portal.
2. Paste the live Worker URL into **Interactions Endpoint URL**. Use the root URL without adding `/ping`.
3. Select **Save Changes**.

Discord sends a signed test request called a [PING](https://docs.discord.com/developers/interactions/overview). The Worker returns `{ "type": 1 }` to confirm the connection. This handshake is separate from the `/ping` command you’ll register next.

**Checkpoint** — The URL should stay saved when you reload the page. If it doesn’t, check that you deployed the edited code and used the public key from the same Discord application.

## 5. Register /ping in one server

The Worker knows how to reply, but Discord still needs to list the command. You’ll run a short script on your computer to register it in your test server.

Create an empty folder outside any Git repository or shared drive. In that folder, create a plain text file called `register.mjs` and paste in the following code.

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

In the same folder, create a second file called `bot.env`. Make sure your editor hasn’t added `.txt` to either filename. Add these three lines and replace the example values.

- `APP_ID=your_application_id`
- `SERVER_ID=your_server_id`
- `BOT_TOKEN=your_bot_token`

For the last line, open **Bot → Reset Token** in your new Discord app and copy the token. Paste just the token after `BOT_TOKEN=`. Resetting a token invalidates the previous one, so use the new app you created for this guide.

Open a terminal in the folder containing both files. Run `node --env-file=bot.env register.mjs`.

You should see **Registered /ping in your test server.** Delete the temporary `bot.env` file after registration. If you accidentally shared the token, reset it immediately in the Developer Portal.

This script [registers one server command](https://docs.discord.com/developers/interactions/application-commands). You don’t need to run it again when you change the reply text in your Worker.

## 6. Test the bot

1. Close your terminal. Open a text channel in your test server where you can use application commands.
2. Type `/ping`, select the command under your bot’s name and press Enter.
3. Look for **Pong!** with Discord’s indication that only you can see the reply. The Worker sets `flags: 64` to make it private.

For a final check, change `"Pong!"` to `"Hello from Cloudflare!"` in the Worker, deploy it and run `/ping` again. The new reply confirms that Discord is using the Worker you edited.

## Troubleshooting

- **Discord can’t verify the endpoint.** Check that you used the live HTTPS URL and the app’s public key. A login page or Cloudflare Access challenge will block Discord’s request. Keep the signature check enabled.
- **Node doesn’t recognise `--env-file`.** Install the current Node.js LTS release, reopen your terminal and check `node --version`.
- **Registration returns 401.** Check the bot token. The script adds the `Bot` prefix for you.
- **Registration returns 403 or 404.** Check the application and server IDs, confirm you installed the same app in that server and verify the install scopes.
- **The command is missing.** Check the registration result, reload Discord and try the correct server. Check **Use Application Commands** for your role and channel.
- **The application did not respond.** Check the Worker’s deployment and errors in Cloudflare. Discord expects an [initial response within three seconds](https://docs.discord.com/developers/interactions/receiving-and-responding). Avoid logging request bodies, which contain interaction tokens.

Your bot now has a working command and a hosted endpoint. You can build moderation features on this foundation in the next part.
