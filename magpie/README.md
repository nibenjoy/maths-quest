# Magpie

Three new words, a few short news stories and a quiz each day, for readers of about 12. Progress stays on the device.

- `words.js`: the word list, three a day from the start date. Add new words at the end only.
- `news.json`: up to seven editions, newest first. The app shows the newest one with its date, so a missed day does no harm.
- `check.js`: run `node magpie/check.js YYYY-MM-DD` before publishing. Do not publish if it fails.

## Writing a day's news

1. Pick eight headlines: four about Australia, then four about the world. Write each as one plain sentence from the facts, not the outlet's own headline. Two in each section open into a short story. The aim is that a reader knows what is happening, and stays hopeful without losing touch with reality.
2. Balance the eight: at least three good, about three interesting (science, sport, culture, how things work) and at most two hard, with no more than one hard full story. Start with a good or interesting one and finish on a full good news story. Good news must be real and worth knowing, up to three weeks old if need be. If a truly major event breaks the mix, cover it and add a one-line `note` telling the reader why today is heavier.
3. Tell hard news (elections, conflict, disasters, disease) calmly and factually: no graphic detail, and mention what people are doing to help when a source reports it. Do not soften it until it misleads. Leave out crime reports, sexual content, celebrity gossip and gambling. In politics and conflict, say what each side says and take no side. If a side's view is missing from the sources, say so.
4. Open and read each article before writing. Use only facts that are in it. Confirm every full story and every hard headline in a second source, linked as `also`. Leave out any figure the two disagree on.
5. Write it fresh in plain Australian English, in two to four short paragraphs. Do not copy sentences, and do not use photos. Say when a fact was true if it may change, such as "At 7am today".
6. Say where it happened (`place`) and why it matters (`why`, one or two sentences). Explain one to three words from the story, and end with a question to talk about.
7. Name the source and link to it. Say nothing about who uses the app: this site is public.
8. Put the new edition first and delete the eighth.
9. When fewer than 10 days of new words are left, add 30 more to `words.js`, ordered adjective, verb, noun. Raise `v` in `index.html` and the cache name and `v` in `sw.js`.

Fonts are Gabarito and Atkinson Hyperlegible; licences are in `fonts/`.
