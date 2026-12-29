# Plan

## Done: the app

Swipe, shortlist, plan a day, family settings, editing, photos, save and load a file, daily backups.

## Done: our favourites

- **Do again** makes any idea a favourite. **We did it today** remembers the date.
- Favourites are listed with the longest since last time first. In Plan they sit with the shortlist, but drop to the bottom for three weeks after a visit.
- **Simple ideas** (`public/simple.js`) is a ready-made list of everyday things to add, plus a quick way to add your own.

## Done: free weekly search

Settings are on the Family page. The code is in `lib/search.mjs` (the run), `lib/web.mjs` (reading pages) and `lib/check.mjs` (checking facts).

- Runs overnight once a week. If the free models are all busy it tries again the next night, up to three times.
- **Find more ideas** on the Swipe page starts one straight away. The phone that asked gets a notification when it ends (`lib/push.mjs`, standard Web Push, needs the https address). Overnight runs stay quiet.
- Reads up to 20 pages the family chose. Two kinds of request: one per page to list ideas, then one for every three new ideas to fill in details from each idea's own page.
- Stops at 30 requests a run and 40 a day, because the free allowance is about 50 and failed requests count.
- A price, date, age, postcode or number that isn't in the page's own words is left blank. If a date can't be confirmed, the idea is left out.
- It only ever adds. Anything already saved or rejected is skipped, so saved ideas are never changed.
- Only public page text is sent. The key stays in the `data` folder and is left out of saved copies.
- Pages on the home network are refused.

Some sites block apps or build their pages with code, so they can't be read. The Family page says which.

## Next: Corkboard link

Follow the way Corkboard links to Forkcast (`src/lib/server/connect/forkcast.ts` there): Quo Vadis stays a separate app and answers `GET /api/household` with `{"app":"quo-vadis", ...}`.

- Corkboard gets a Days Out page: shortlist, ending soon, and a button to open Quo Vadis.
- "Let's do this": choose an idea and a date, and it goes on the family calendar with the time, address and link.
- A small note on the home screen and wall tablet.
- Offer to copy the children's birthdays from Corkboard.

## Maybe later

Booking reminders, phone alerts, a kids' mode that picks from three approved ideas, and sharing a link to the app.

## Decided against

Logins, partner matching, weather forecasts, memberships, putting the whole app inside Corkboard.
