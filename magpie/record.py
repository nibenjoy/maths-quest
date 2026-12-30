"""Record in a warm voice. The newest edition's stories: python3 magpie/record.py
The word list, after a change to words.js: python3 magpie/record.py words
Uses the free Kokoro voice (Apache 2.0) on this computer; the stories are not sent anywhere.
Needs once: pip install kokoro-onnx==0.7.0 soundfile, and ffmpeg.
Run it again after any change to a story: only changed stories are recorded."""
import hashlib, json, pathlib, subprocess, sys, tempfile, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
CACHE = pathlib.Path.home() / '.cache' / 'magpie-voice'
FROM = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
FILES = {'kokoro-v1.0.int8.onnx': '6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb',
         'voices-v1.0.bin': 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d'}
VOICE, SPEED, PAUSE = 'bf_emma', 0.95, 0.45  # the sample that was approved


def model(name):
    f = CACHE / name
    if not f.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        part = f.with_suffix('.part')
        urllib.request.urlretrieve(FROM + name, part)
        part.rename(f)
    if hashlib.sha256(f.read_bytes()).hexdigest() != FILES[name]:
        f.unlink()
        sys.exit(f'{name} is not the expected file, so nothing was recorded.')
    return str(f)


def save(parts, rate, out):
    import numpy as np, soundfile as sf
    with tempfile.TemporaryDirectory() as t:
        sf.write(f'{t}/a.wav', np.concatenate(parts), rate)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{t}/a.wav', '-ac', '1', '-b:a', '48k', f'{t}/a.mp3'], check=True)
        out.write_bytes(pathlib.Path(f'{t}/a.mp3').read_bytes())


# Words the voice says differently from words.js: how it says them, how they should sound.
SAY = {'dilemma': ('daɪlˈɛmə', 'dɪlˈɛmə'), 'estimate': ('ˈɛstɪmət', 'ˈɛstɪmˌeɪt'), 'elaborate': ('ɪlˈabəɹˌeɪt', 'ɪlˈabəɹət'),
       'etiquette': ('ˈɛtɪkˌɛt', 'ˈɛtɪkət'), 'tenacious': ('tɛnˈeɪʃəs', 'tənˈeɪʃəs'), 'exaggerate': ('ɛɡzˈadʒəɹˌeɪt', 'ɪɡzˈadʒəɹˌeɪt'),
       'phenomenon': ('fɪnˈɒmɪnən', 'fənˈɒmɪnən'), 'surpass': ('səpˈas', 'səpˈɑːs')}


def words():
    """Three recordings for each word: the word, the word slowly, and its example sentence."""
    import numpy as np
    from kokoro_onnx import Kokoro
    list_ = json.loads(subprocess.run(['node', '-e', f'console.log(JSON.stringify(require({json.dumps(str(HERE / "words.js"))}).WORDS))'], capture_output=True, text=True, check=True).stdout)
    folder = HERE / 'audio' / 'words'
    folder.mkdir(parents=True, exist_ok=True)
    index, voice = folder / 'index.json', None
    was = json.loads(index.read_text('utf8')) if index.exists() else {}
    now = {}
    for w in list_:
        word, text = w['w'], w['ex']
        now[word] = hashlib.sha256(text.encode()).hexdigest()[:8]  # check.js works out the same code
        files = [folder / f'{word}{end}.mp3' for end in ('', '-slow', '-ex')]
        if was.get(word) == now[word] and all(f.exists() for f in files):
            continue
        voice = voice or Kokoro(*map(model, FILES))
        for f, said, speed in zip(files, (word, word, text), (0.85, 0.6, 0.9)):
            sounds = voice.tokenizer.phonemize(said, 'en-gb')
            if word in SAY:
                sounds = sounds.replace(*SAY[word])
            sound, rate = voice.create(sounds, voice=VOICE, speed=speed, is_phonemes=True)
            save([np.zeros(int(rate * 0.1), dtype=np.float32), sound, np.zeros(int(rate * 0.2), dtype=np.float32)], rate, f)
        print(word, flush=True)
    for f in folder.glob('*.mp3'):
        if f.stem.split('-')[0] not in now:
            f.unlink()
    index.write_text(json.dumps(now, indent=0) + '\n', 'utf8')


def main():
    import numpy as np
    from kokoro_onnx import Kokoro
    path, folder = HERE / 'news.json', HERE / 'audio'
    news = json.loads(path.read_text('utf8'))
    folder.mkdir(exist_ok=True)
    voice, edition = None, news['editions'][0]
    for i, s in enumerate(edition['stories']):
        # check.js works out the same code, so a recording can never differ from its story.
        code = hashlib.sha256('\n'.join([s['title'], *s['body'], s['why']]).encode()).hexdigest()[:8]
        s['audio'] = f"audio/{edition['date']}-{i}-{code}.mp3"
        out = HERE / s['audio']
        if out.exists():
            continue
        voice = voice or Kokoro(*map(model, FILES))
        parts = []
        for p in [s['title'], *s['body'], 'Why it matters: ' + s['why']]:
            sound, rate = voice.create(p, voice=VOICE, speed=SPEED, lang='en-gb')
            parts += [sound, np.zeros(int(rate * PAUSE), dtype=np.float32)]
        save(parts, rate, out)
        print(f"{s['audio']}  {sum(map(len, parts)) / rate:.0f} seconds")
    keep = {s.get('audio') for e in news['editions'] for s in e['stories']}
    for f in folder.glob('*.mp3'):
        if f'audio/{f.name}' not in keep:
            f.unlink()
    path.write_text(json.dumps(news, ensure_ascii=False, indent=1) + '\n', 'utf8')


words() if sys.argv[1:] == ['words'] else main()
