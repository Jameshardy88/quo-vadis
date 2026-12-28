# Putting Quo Vadis on the NAS

About 10 minutes, once.

## 1. Make the folders

In the NAS Files app, open the `docker` folder and make a folder called `quo-vadis`. Inside it make two more: `data` and `backups`.

## 2. Start the app

1. Open the NAS's **Docker** app and choose **Project**, then **Create**.
2. Name it `quo-vadis`.
3. Paste in everything from [docker-compose.nas.yml](../docker-compose.nas.yml).
4. If your folders aren't in `/volume1/docker`, change that part to match.
5. Create and start it.

If the download is refused, the image is still private. Either make it public on GitHub (your profile, **Packages**, quo-vadis, **Package settings**, **Change visibility**), or sign the Docker app in to `ghcr.io`.

## 3. Open it

On your home Wi-Fi, go to `http://YOUR-NAS-ADDRESS:3010`.

1. Tap **Family**. If you have a starter file, tap **Load a file** first.
2. Add the children, your postcode and the school holidays, then **Save**.

## 4. Put it on your phone

Open the address in your phone's browser. iPhone: **Share**, then **Add to Home Screen**. Android: the menu, then **Add to Home screen**.

## Using it away from home

If the NAS is on Tailscale, a phone with Tailscale on can open the same app at the NAS's Tailscale address, with `:3010` on the end. Don't open the port on your router: there is no login.

## Updating

In the Docker app, open the project, pull the newest image and restart. Your data stays in the `data` folder.

## Backups

A copy is made every day in `backups`, and the newest 14 are kept. To go back to one: stop the app, copy it over `data/quo-vadis.db`, delete `data/quo-vadis.db-wal` and `data/quo-vadis.db-shm` if they are there, then start it again. Added photos live in `data/photos`, so use **Family**, **Save a copy** now and then to keep everything in one file.
