# Family app and its private store

The app is public code with no family data in it. Names, plans, sizes and measurements live only in a Google Sheet in the family's own Google account. `Code.js` runs beside that sheet, checks each device's secret link and sends only what that person may see.

- Try it with a made-up family: add `#demo` to the app's address. Nothing is saved.
- Test it: `node family/server/test.js`.

## Set up

1. Make a blank Google Sheet, then open Extensions, Apps Script.
2. Replace everything in `Code.gs` with `Code.js`. Add a second script file named `Family` and paste in your own `var FAMILY = {...}` (the shape is in `demo.js`). Never put that one in this repository.
3. In Project Settings, turn on "Show appsscript.json manifest file in editor". Paste `appsscript.json` over it.
4. Run `setup`, approve the access, and copy the owner code from the log. Then delete the `Family` file.
5. Deploy, New deployment, Web app. Execute as: Me. Who has access: Anyone. Copy the address ending in `/exec`.
6. Open the app, choose "Setting up the family for the first time", and enter the address and the owner code.
7. In Info, make one link for each phone and iPad.

"Anyone" lets the address be reached without a Google sign-in, which the children do not have. Without a valid device link it answers nothing.

## Later

- New version of `Code.js` (its `STORE` number goes up when the app needs it): paste it over `Code.gs`, save, then Deploy, Manage deployments, Edit, New version. The address stays the same.
- Lost device: Info, Remove.
- Every owner device lost: run `newOwnerCode` in the editor.
- App release: raise `?v=` in `index.html`, `app.js` and `week/index.html`, and `CACHE` in `sw.js`.

## Routines in Google Calendar

Optional. The script can keep a calendar named "Routine - (name)" for each person, with their own and shared tasks for today and the next six days, so a phone's calendar widget shows the current and next task. It goes one way: the plan is changed in the app, and anything typed into these calendars is replaced the next day or at the next plan change.

1. Paste the new `Code.js` and `appsscript.json`, and save. The app's own deployment does not need a new version.
2. Run `startMyRoutine` and approve the access. The new permission covers only calendars this script made.
3. In Triggers, add `keepRoutines`: Head, time-driven, every 15 minutes.
4. Check it on the owner's phone, then run `startFamilyRoutines` for the rest.
5. In Google Calendar, share each calendar with that person, "See all event details". They may need to tick it at calendar.google.com/calendar/syncselect before it shows in Apple's Calendar.

To stop: delete the trigger, then the calendars. The calendars' ids are kept in the `routines` row of the sheet, which no device receives.

## Who sees what

| | Everyone | Notes |
|---|---|---|
| Plan, ticks | Own only, with shared tasks | The owner receives everyone's, has the Week section, and in the app is the only one to change the plan. The script itself refuses children's changes to the plan and menu but would accept a parent's. When a parent who receives only their own tasks saves, the store keeps everyone else's. This needs `STORE` 3: with an older script the app shows only a person's own tasks, but the device still holds the rest. Nobody ticks routine tasks in the app. A task with `from: 'YYYY-MM-DD'` stays out of Today until that day, and the Week section shows the date beside it. A task with `swap: ['YYYY-MM-DD', 15]` starts 15 minutes later on every second day after that date, so two people can take turns by date. |
| Menu | Reads | One week that repeats, the same for everyone: a main and a side for each meal. In the app only the owner changes it, on the Meals page. Children's apps have no Meals page and show each day's dinner in Today. |
| Rules | Reads | Kept as the `rules` section of `info`. Only the owner changes them. |
| Bible | Reads | Public domain text in `family/bible/`, made by `build.py` there. A phone downloads each file when it is first opened, then keeps it. The verse, the reading and whose turn it is follow the date, so every phone agrees. |
| Info: devices and notes | Owner only | This needs `STORE` 4: an older script still sends the notes to every device, though the app does not show them, and accepts a parent's change. |
| Shopping: the list | Reads and changes | Buy now. |
| Clothes | Parents | Opens from Shopping. Children's apps have no Clothes page. |
| Laundry | Own only | What each person wears through the day, their jobs and where their things go. The owner receives everyone's. An entry's `c` is a word from the plan's task that its time follows. There is no form for changing it yet: it is the `laundry` row of the sheet. |
| Shopping: targets (`stock`) | Parents | What is kept at home, with a target, a count and how often it is checked (weekly to yearly). Clothes stay in `wardrobe` and are checked half-yearly unless changed. What is short joins Buy now on the parents' devices only, so children never receive it. What the meals need comes from the Meals page. |
| Words and quiz | Own only | |
| Learning log | Own only | Each child writes their own. Parents receive every child's and tick what has been practised. |
| Journal (My day) | Own only | Parents also read each other's and the children's, but only a day that was started with "can read this" on the page (`open` in the document). |
| Ideas | Own only | The owner receives everyone's. |
| Health (`growth/`) | Parents | Their own and the children's, not each other's. Children's apps have no Health page. |

The Laundry and targets rows need `STORE` 6, and the app says so until the script is updated. The Clothes, Health, Learning log, Journal and Ideas rows need `STORE` 5. With an older script the app shows the same pages, but the device still receives what the older script sent.

`week/` includes jsPDF 2.5.1 (MIT) and the Fredoka font (SIL Open Font License), used for the A3 PDF.
