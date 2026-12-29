# Quo Vadis

"Where are you going?" Swipe through family days out and local events, keep a shortlist, and pick something for the day. It runs on your own server.

- **Swipe** yes, no or not now. Limited-time events come first.
- **Real price for your family**, worked out from the ticket prices and everyone's age on the day.
- **Plan a day** by date, drive time, budget, indoors or out, and who's coming. It knows about school days.
- **Parent details:** pushchairs, baby changing, food, parking and booking.
- **Favourites** you can do again, with when you last went, and a list of simple everyday ideas.
- **Free weekly search** of the "what's on" pages you choose, with prices and dates checked against the page.
- **Yours to edit.** Fix any detail, add photos, add your own ideas.

## Private by design

No family details are in this code. Names, dates of birth, postcode, ideas and swipes are saved only in your `data` folder. There is no login, so **don't put it on the open internet**: keep it on your home network or behind something like Tailscale.

It uses [postcodes.io](https://postcodes.io) to turn postcodes into map positions for rough drive times. If you turn on the weekly search, it also reads the web pages you list and sends their words to a free model on [OpenRouter](https://openrouter.ai). No family details are sent. If you ask to be told when a search ends, the notification goes through your browser maker's push service, locked so only your phone can read it.

## Install

See [docs/INSTALL.md](docs/INSTALL.md).

## For developers

Node 22.13 or newer, with nothing to install: `npm start`, then open http://localhost:3010. Run the checks with `npm test`.

Fonts: Grandstander and Figtree, under the SIL Open Font License (copies in `public/fonts`).

## Still to come

A link to Corkboard: shortlist, calendar and home screen
