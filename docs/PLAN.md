# Plan

## Done: the app

Swipe, shortlist, plan a day, family settings, editing, photos, save and load a file, daily backups.

## Done: our favourites

- **Do again** makes any idea a favourite. **We did it today** remembers the date.
- Favourites are listed with the longest since last time first. In Plan they sit with the shortlist, but drop to the bottom for three weeks after a visit.
- **Simple ideas** (`public/simple.js`) is a ready-made list of everyday things to add, plus a quick way to add your own.

## Done: types of day out

- Eight types (`TYPES` in `public/logic.js`). **Plan** asks what you're in the mood for, and **Our list** can be narrowed to one type.
- An idea can have up to three. What someone picks under **Edit these details** always wins. Then comes the ready-made list or the weekly search's answer. Otherwise `typesOf` guesses from the idea's words each time, so older ideas are sorted without changing them.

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

## Done: Corkboard link

Quo Vadis stays a separate app. Corkboard reads `GET /api/household` (`lib/household.mjs` here, `src/lib/server/connect/quovadis.ts` there).

- Corkboard has a Days Out page: ending soon, shortlist, favourites, and a button to open Quo Vadis.
- "Let's do this" there, or **Put it on the calendar** on any idea here, opens a filled-in calendar entry. It is saved in Corkboard, by someone signed in there, so Quo Vadis never needs a password for it. Corkboard warns if the place looks shut that day.
- Ideas ending within two weeks show on Corkboard's home screen and wall tablet.
- Corkboard offers to copy over the children's birthdays. It only adds children, never changes them.
- When Corkboard connects, it tells Quo Vadis its own address, which is how the calendar button knows where to go.

## Maybe later

Booking reminders, phone alerts, a kids' mode that picks from three approved ideas, and sharing a link to the app.

## Decided against

Logins, partner matching, weather forecasts, memberships, putting the whole app inside Corkboard.
