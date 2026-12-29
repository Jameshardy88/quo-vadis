# Putting Quo Vadis on the NAS

About 10 minutes, once.

## 1. Make the folders

In the NAS Files app, open the `docker` folder and make a folder called `quo-vadis`. Inside it make two more: `data` and `backups`.

## 2. Start the app

1. Open the NAS's **Docker** app and choose **Project**, then **Create**.
2. Name it `quo-vadis`.
3. Tap **Import** and choose [docker-compose.nas.yml](../docker-compose.nas.yml), saved to your phone or computer first. Pasting on a phone can spoil the spacing.
4. If your folders aren't in `/volume1/docker`, change that part to match.
5. Create and start it.

If the download is refused, the image is still private. Either make it public on GitHub (your profile, **Packages**, quo-vadis, **Package settings**, **Change visibility**), or sign the Docker app in to `ghcr.io`.

If it downloads but won't start, something else may be using number 3010. Delete the project (keep its files), delete the `docker-compose.yaml` left in the `quo-vadis` folder, change `"3010:3010"` to `"3017:3010"` in your file, and create it again. Then use 3017 wherever this page says 3010.

## 3. Open it

On your home Wi-Fi, go to `http://YOUR-NAS-ADDRESS:3010`.

1. Tap **Family**. If you have a starter file, tap **Load a file** first.
2. Add the children, your postcode and the school holidays, then **Save**.

## 4. Put it on your phone

Open the address in your phone's browser. iPhone: **Share**, then **Add to Home Screen**. Android: the menu, then **Add to Home screen**.

## Turn on the weekly search

1. Make a free account at [openrouter.ai](https://openrouter.ai) and create a key. Don't add any money: it only uses free models.
2. In the app, tap **Family** and scroll to **Weekly search**.
3. Paste in links to a few "what's on" pages near you, then the key.
4. Tap **Search now** to try it. After that it runs by itself once a week, overnight.

Free models are often busy, so a search can take a while or need another go. If it says your privacy settings block the free models, allow them at [openrouter.ai/settings/privacy](https://openrouter.ai/settings/privacy). They may keep what they are sent, which is only words from public web pages.

## Using it away from home

If the NAS is on Tailscale, a phone with Tailscale on can open the same app at the NAS's Tailscale address, with `:3010` on the end. To link it to Corkboard, open **Settings**, then **Connections** in Corkboard and fill in the Quo Vadis box. Do it from the address you normally open Corkboard with, because that is the one Quo Vadis will link back to.

Don't open the port on your router: there is no login.

To install it as a proper app on Android, and to get notifications, it needs a secure address. In the Docker app, open the Tailscale container's **Terminal** and run `tailscale serve status` to see which numbers are taken. Then pick a free one, such as 7451:

```
tailscale serve --bg --https=7451 http://127.0.0.1:3010
```

Use your own number in place of 3010 if you changed it. Open the address it shows in Chrome, then choose **Install app** from the menu.

## Updating

In the Docker app, open the project, pull the newest image and restart. Your data stays in the `data` folder.

## Backups

A copy is made every day in `backups`, and the newest 14 are kept. To go back to one: stop the app, copy it over `data/quo-vadis.db`, delete `data/quo-vadis.db-wal` and `data/quo-vadis.db-shm` if they are there, then start it again. Added photos live in `data/photos`, so use **Family**, **Save a copy** now and then to keep everything in one file. Your OpenRouter key isn't in that file, but it is in the `data` and `backups` folders, so keep those private.
