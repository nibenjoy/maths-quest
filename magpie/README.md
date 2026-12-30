# News (the Magpie page)

The day's weather, six short news stories, three new words and a quiz each day, in that order, for readers of about 12. Progress stays on the device.

- `words.js`: the word list, three a day from the start date. Add new words at the end only.
- `news.json`: up to seven editions, newest first. The app shows the newest one with its date, so a missed day does no harm.
- `record.py`: records the newest edition in a warm voice, into `audio/`, for "Read it to me". The voice is Kokoro (Apache 2.0), run on the computer that writes the news. A story without a recording simply has no button. `python3 magpie/record.py words` does the same for the word list, into `audio/words/`. If the voice says a word wrongly, add it to `SAY` in that file and delete its recordings first.
- `weather/fetch.js`: run it each morning to write `weather/forecast.json`, today and the next two days for about 60 places all over Australia. Each reader picks a place once. The choice stays in their own progress, so this public folder never shows where they live. Data by Open-Meteo.com (CC BY 4.0, free for non-commercial use); keep the credit on the page.
- `check.js`: run `node magpie/check.js YYYY-MM-DD` before publishing. Do not publish if it fails.

## Writing a day's news

1. Pick six stories: three about Australia, then three about the world. Every one is a full story with a plain one-sentence title, never a headline on its own. The aim is that a reader knows what is happening, and stays hopeful without losing touch with reality.
2. Balance the six: at least three good, one or two interesting (science, sport, culture, how things work) and one or two hard, never more. Start with a good or interesting one and finish on a good one. Good news must be real and worth knowing, up to three weeks old if need be. If a truly major event breaks the mix, cover it and add a one-line `note` telling the reader why today is heavier.
3. Tell hard news (elections, conflict, disasters, disease) calmly and factually: no graphic detail, and mention what people are doing to help when a source reports it. Do not soften it until it misleads. Leave out crime reports, sexual content, celebrity gossip and gambling. In politics and conflict, say what each side says and take no side. If a side's view is missing from the sources, say so.
4. Open and read each article before writing. Use only facts that are in it. Confirm every story in a second source, linked as `also`. Leave out any figure the two disagree on.
5. Write it fresh in plain Australian English, in two or three short paragraphs. Aim for about 100 words a story, and no more than 850 for the day. Do not copy sentences, and do not use photos. Say when a fact was true if it may change, such as "At 7am today".
6. Say where it happened (`place`) and why it matters (`why`, one or two sentences). Explain one to three words from the story, and end with a question to talk about.
7. Name the source and link to it. Say nothing about who uses the app: this site is public.
8. Put the new edition first and delete the oldest if there are more than seven. Then run `python3 magpie/record.py`, which also removes old recordings. Run it again after any change to a story.
9. When fewer than 10 days of new words are left, add 30 more to `words.js`, ordered adjective, verb, noun. Record them with `record.py words`. Raise `v` in `index.html` and the cache name and `v` in `sw.js`.

Fonts are Gabarito and Atkinson Hyperlegible; licences are in `fonts/`.
