# Magpie

Three new words, a few short news stories and a quiz each day, for readers of about 12. Progress stays on the device.

- `words.js`: the word list, three a day from the start date. Add new words at the end only.
- `news.json`: up to seven editions, newest first. The app shows the newest one with its date, so a missed day does no harm.
- `check.js`: run `node magpie/check.js YYYY-MM-DD` before publishing. Do not publish if it fails.

## Writing a day's news

1. Pick four stories from the last few days, at least two of them Australian. Mix the topics: science, nature, sport, arts, inventions, space, good news.
2. Leave out crime, violence, war detail, deaths, disasters with victims, sexual content, celebrity gossip and gambling. For politics, report what was decided and what each side says, and take no side.
3. Open and read each article before writing. Use only facts that are in it. If a fact looks surprising, find it in a second reliable source or leave it out.
4. Write it fresh in plain Australian English, in two to four short paragraphs. Do not copy sentences, and do not use photos. Say when a fact was true if it may change, such as "At 7am today".
5. Explain one to three words from the story, and end with a question to talk about.
6. Name the source and link to it. Say nothing about who uses the app: this site is public.
7. Put the new edition first and delete the eighth.
8. When fewer than 10 days of new words are left, add 30 more to `words.js`, ordered adjective, verb, noun. Raise `v` in `index.html` and the cache name and `v` in `sw.js`.

Fonts are Gabarito and Atkinson Hyperlegible; licences are in `fonts/`.
