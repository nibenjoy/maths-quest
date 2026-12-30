"""Makes the Bible tab's files from the World English Bible, Catholic edition, which is in the public domain.
Get https://ebible.org/Scriptures/eng-web-c_usfm.zip, unzip it, then: python3 family/bible/build.py <folder>
The words are never changed: only footnotes, cross references and word numbers are left out,
and in the readings the music note "Selah".
verses.txt and readings.txt hold the choices, one a day: a verse, and a passage of about a minute to read aloud (its title is ours).
In a book file, each chapter is lines of text. {3} starts verse 3, and one or two tabs start a line of poetry."""
import glob, json, os, re, sys
src, here = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
NAMES = dict(GEN='Genesis', EXO='Exodus', NUM='Numbers', DEU='Deuteronomy', JOS='Joshua', RUT='Ruth', NEH='Nehemiah', JOB='Job', PSA='Psalm', PRO='Proverbs', ECC='Ecclesiastes', ISA='Isaiah', JER='Jeremiah', LAM='Lamentations', EZE='Ezekiel', HOS='Hosea', MIC='Micah', NAH='Nahum', HAB='Habakkuk', ZEP='Zephaniah', ZEC='Zechariah')
NAMES.update({'1SA': '1 Samuel', '2SA': '2 Samuel', '1KI': '1 Kings', '1CH': '1 Chronicles', '2CH': '2 Chronicles'})
FILE = dict(EZE='EZK', NAH='NAM')
NT = [x.split(':') for x in 'MAT:Matthew,MRK:Mark,LUK:Luke,JHN:John,ACT:Acts,ROM:Romans,1CO:1 Corinthians,2CO:2 Corinthians,GAL:Galatians,EPH:Ephesians,PHP:Philippians,COL:Colossians,1TH:1 Thessalonians,2TH:2 Thessalonians,1TI:1 Timothy,2TI:2 Timothy,TIT:Titus,PHM:Philemon,HEB:Hebrews,JAS:James,1PE:1 Peter,2PE:2 Peter,1JN:1 John,2JN:2 John,3JN:3 John,JUD:Jude,REV:Revelation'.split(',')]

def read(code):
    t = open(glob.glob(f'{src}/*-{FILE.get(code, code)}eng-web-c.usfm')[0], encoding='utf-8-sig').read()
    t = re.sub(r'\\(f|x) .*?\\\1\*', '', t, flags=re.S)
    t = re.sub(r'\\\+?w ([^|\\]*)(\|[^\\]*)?\\\+?w\*', r'\1', t)
    t = re.sub(r'\\\+?(wj|qs|bk|wh|nd|add)\*', '', t); t = re.sub(r'\\\+?(wj|qs|bk|wh|nd|add) ', '', t)
    chapters, lines = [], None
    for m in re.finditer(r'\\([a-z]+\d?)\s?([^\\]*)', t):
        tag, words = m[1], re.sub(r'\s+', ' ', m[2])
        if tag == 'c': lines = ['']; chapters.append(lines)
        elif lines is None or tag in ('d', 'sp', 's1', 'ms1', 'cl', 'mt1', 'mt2', 'mt3', 'qa'): continue
        elif tag == 'v': n, words = re.match(r'(\S+) ?(.*)', words).groups(); assert n.isdigit(), (code, n); lines[-1] = lines[-1].rstrip(' ') + ('' if not lines[-1].strip() else ' ') + '{' + n + '}' + words
        elif tag in ('p', 'm', 'pi1', 'mi', 'nb', 'pc', 'li1'): lines.append(words)
        elif tag in ('q1', 'q2', 'q3'): lines.append('\t' * min(2, int(tag[1])) + words)
        elif tag == 'b': pass
        else: raise SystemExit(f'{code}: what is \\{tag}?')
    return [[x.rstrip() for x in c if x.strip()] for c in chapters]

def verse(book, c, a, z):
    parts = re.split(r'\{(\d+)\}', ' '.join(x.strip() for x in book[c - 1])); v = {int(n): t.strip() for n, t in zip(parts[1::2], parts[2::2])}
    return ' '.join(v[n] for n in range(a, z + 1))

def passage(book, c, spec):
    """The lines of these verses, without their numbers."""
    want = set()
    for x in spec.split(','): a, *z = map(int, x.split('-')); want |= set(range(a, (z[0] if z else a) + 1))
    out, n, seen = [], 0, set()
    for line in book[c - 1]:
        tabs = line[:len(line) - len(line.lstrip('\t'))]; parts = re.split(r'\{(\d+)\}', line.strip()); keep = [parts[0].strip()] if n in want else []
        for num, t in zip(parts[1::2], parts[2::2]):
            n = int(num); seen.add(n)
            if n in want: keep.append(t.strip())
        if any(keep): out.append(tabs + ' '.join(filter(None, keep)))
    assert want <= seen, (c, spec)
    return '\n'.join(out)

def spread(l):
    """Steps through the list so each day is from a different part of the Bible."""
    n = len(l); step = next(s for s in range(n * 5 // 13, n) if all(s % p or n % p for p in range(2, s + 1)))
    return [l[i * step % n] for i in range(n)]

def save(name, data): open(os.path.join(here, name), 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))

if __name__ == '__main__':
    got = {}
    index = []
    for code, name in NT:
        got[code] = read(code); index.append([code.lower(), name, len(got[code])]); save(code.lower() + '.json', ['\n'.join(c) for c in got[code]])
    out = []
    for line in open(os.path.join(here, 'verses.txt')):
        code, refs = line.strip().split(' ', 1); code = code.upper(); got.setdefault(code, None); got[code] = got[code] or read(code)
        for r in refs.split('; '):
            c, v = r.split(':'); a, *z = map(int, v.split('-')); out.append([code.lower(), dict(NT).get(code) or NAMES[code], int(c), v, verse(got[code], int(c), a, z[0] if z else a)])
    save('verses.json', spread(out)); print(len(out), 'verses;', index)
    out = []
    for line in filter(None, open(os.path.join(here, 'readings.txt')).read().split('\n')):
        code, ref, title = line.split(' ', 2); got[code] = got.get(code) or read(code); c, v = ref.split(':'); text = re.sub(r' ?Selah\.', '', passage(got[code], int(c), v))
        out.append([f'{dict(NT).get(code) or NAMES[code]} {c}:{v.replace(",", ", ")}', title, text])
    save('readings.json', spread(out)); print(len(out), 'readings')
