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

## Who sees what

| | Everyone | Notes |
|---|---|---|
| Plan, ticks | Own only, with shared tasks | The owner receives everyone's, has the Week section, and in the app is the only one to change the plan. The script itself refuses children's changes to the plan and menu but would accept a parent's. When a parent who receives only their own tasks saves, the store keeps everyone else's. This needs `STORE` 3: with an older script the app shows only a person's own tasks, but the device still holds the rest. |
| Menu | Reads | One week that repeats, the same for everyone: a main and a side for each meal. In the app only the owner changes it, on the Meals page. |
| Rules | Reads | Kept as the `rules` section of `info`. Only the owner changes them. |
| Info: devices and notes | Owner only | This needs `STORE` 4: an older script still sends the notes to every device, though the app does not show them, and accepts a parent's change. |
| Shopping list | Reads and changes | |
| Clothes | Reads | Parents change it. Children do not receive others' sizes or underwear counts. |
| Words and quiz | Own only | |
| What I learnt | Reads | Each child writes their own. Parents tick what has been practised. |
| My day | Own only | Not even parents receive a child's in the app. The Google Sheet's owner could read it in the sheet, and the page says so. |
| Ideas | Reads | Each person writes their own. |
| Later list | Reads and adds | The app offers "Buy now" and "Delete" to parents and to whoever added the item. |
| Health (`growth/`) | Own only | Children receive height only. Parents also see the children's, not each other's. |

`week/` includes jsPDF 2.5.1 (MIT) and the Fredoka font (SIL Open Font License), used for the A3 PDF.
