# Magpie

Three new words, a few short news stories and a quiz each day, for readers of about 12. Progress stays on the device.

- `words.js`: the word list, three a day from the start date. Add new words at the end only.
- `news.json`: up to seven editions, newest first. The app shows the newest one with its date, so a missed day does no harm.
- `check.js`: run `node magpie/check.js YYYY-MM-DD` before publishing. Do not publish if it fails.

## Writing a day's news

1. Pick the day's most important news: two stories about Australia and two about the world, plus one good news story. The aim is that a reader knows what is happening in the country and the world.
2. Include elections, conflict, disasters and disease when they matter that day. Tell them calmly and factually: no graphic detail, no pictures of suffering, and mention what is being done to help when a source reports it. Leave out crime reports, sexual content, celebrity gossip and gambling. In politics and conflict, say what each side says and take no side. If a side's view is missing from the sources, say so.
3. Open and read each article before writing. Use only facts that are in it. Confirm every Australia and World story in a second reliable source and link it as `also`. Leave out any figure the two disagree on.
4. Write it fresh in plain Australian English, in two to four short paragraphs. Do not copy sentences, and do not use photos. Say when a fact was true if it may change, such as "At 7am today".
5. Say where it happened (`place`) and why it matters (`why`, one or two sentences). Explain one to three words from the story, and end with a question to talk about.
6. Name the source and link to it. Say nothing about who uses the app: this site is public.
7. Put the new edition first and delete the eighth.
8. When fewer than 10 days of new words are left, add 30 more to `words.js`, ordered adjective, verb, noun. Raise `v` in `index.html` and the cache name and `v` in `sw.js`.

Fonts are Gabarito and Atkinson Hyperlegible; licences are in `fonts/`.
