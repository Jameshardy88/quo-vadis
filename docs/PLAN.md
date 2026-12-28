# Plan

## Done: the app

Swipe, shortlist, plan a day, family settings, editing, photos, save and load a file, daily backups.

## Next: free weekly search

- Runs on the NAS once a week. No paid web search.
- Reads a list of "what's on" pages that the family can edit in the app (councils, tourist boards, museums, farms, zoos, theatres, National Trust, local news).
- A free OpenRouter model turns each page into ideas. Without credit the free allowance is about 50 requests a day, so keep a run well under that. Free models come and go: allow a choice, retry later, and fall back to another.
- Check every price, date and link against the page's own text. If it isn't there, leave it blank so the app says "Check price".
- Send only public page text. Never send names, dates of birth or the postcode.
- Never change a field listed in an idea's `edited`, never touch `choices`, and skip anything already saved or rejected.
- Fetch a picture from the event's own page and save it in `data/photos`.
- The OpenRouter key is typed into the app's settings on the NAS. It never goes in the code or into a chat.
- Show when it last ran and what it found, with a "Search now" button.

## Then: Corkboard link

Follow the way Corkboard links to Forkcast (`src/lib/server/connect/forkcast.ts` there): Quo Vadis stays a separate app and answers `GET /api/household` with `{"app":"quo-vadis", ...}`.

- Corkboard gets a Days Out page: shortlist, ending soon, and a button to open Quo Vadis.
- "Let's do this": choose an idea and a date, and it goes on the family calendar with the time, address and link.
- A small note on the home screen and wall tablet.
- Offer to copy the children's birthdays from Corkboard.

## Maybe later

Booking reminders, phone alerts, a kids' mode that picks from three approved ideas, and sharing a link to the app.

## Decided against

Logins, partner matching, weather forecasts, memberships, putting the whole app inside Corkboard.
