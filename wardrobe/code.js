// The family code: WR2:<length>:<checksum>:<text>, where the text is the list as JSON, deflated, in base64.
// Unpacking is done here rather than with the browser's DecompressionStream, so it works the same on every phone.
class CodeError extends Error {}
function checksum(s) {
  let c = -1;
  for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i); for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); }
  return (~c >>> 0).toString(16).padStart(8, '0');
}
// Raw deflate (RFC 1951).
function inflate(src) {
  const out = [];
  let pos = 0, hold = 0, held = 0;
  const bits = n => {
    while (held < n) { if (pos >= src.length) throw new CodeError('short'); hold |= src[pos++] << held; held += 8; }
    const v = hold & (1 << n) - 1; hold >>>= n; held -= n; return v;
  };
  const table = lengths => {
    const counts = new Uint16Array(16), starts = new Uint16Array(16), symbols = [];
    lengths.forEach(l => { counts[l]++; }); counts[0] = 0;
    for (let i = 1; i < 16; i++) starts[i] = starts[i - 1] + counts[i - 1];
    lengths.forEach((l, s) => { if (l) symbols[starts[l]++] = s; });
    return { counts, symbols };
  };
  const read = ({ counts, symbols }) => {
    let code = 0, first = 0, index = 0;
    for (let l = 1; l < 16; l++) {
      code |= bits(1);
      if (code - counts[l] < first) return symbols[index + code - first];
      index += counts[l]; first = first + counts[l] << 1; code <<= 1;
    }
    throw new CodeError('damaged');
  };
  const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LEN_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DIST = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  let last = 0;
  while (!last) {
    last = bits(1);
    const type = bits(2);
    if (type === 3) throw new CodeError('damaged');
    if (type === 0) {
      hold = held = 0;
      const n = src[pos] | src[pos + 1] << 8; pos += 4;
      if (!(pos + n <= src.length)) throw new CodeError('short');
      for (let i = 0; i < n; i++) out.push(src[pos++]);
      continue;
    }
    let lit, dist;
    if (type === 1) {
      lit = table(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); dist = table(Array(30).fill(5));
    } else {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = Array(19).fill(0), all = [];
      for (let i = 0; i < nc; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
      const lengths = table(cl);
      while (all.length < nl + nd) {
        const s = read(lengths);
        if (s < 16) all.push(s);
        else { const v = s === 16 ? all.at(-1) ?? 0 : 0; let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (n--) all.push(v); }
      }
      lit = table(all.slice(0, nl)); dist = table(all.slice(nl, nl + nd));
    }
    for (let s; (s = read(lit)) !== 256;) {
      if (s < 256) { out.push(s); continue; }
      let n = LEN[s - 257] + bits(LEN_BITS[s - 257]);
      const d = read(dist), back = DIST[d] + bits(d < 4 ? 0 : (d >> 1) - 1);
      if (!(back <= out.length)) throw new CodeError('damaged');
      while (n--) out.push(out[out.length - back]);
    }
  }
  return Uint8Array.from(out);
}
async function deflate(bytes) {
  try {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  } catch { // An older phone: store it without compressing. The code is longer but reads the same.
    const parts = [];
    for (let i = 0; i < bytes.length; i += 65535) {
      const b = bytes.subarray(i, i + 65535), n = b.length;
      parts.push(i + 65535 >= bytes.length ? 1 : 0, n & 255, n >> 8, ~n & 255, ~n >> 8 & 255, ...b);
    }
    return Uint8Array.from(parts);
  }
}
async function packCode(data) {
  let s = '';
  for (const b of await deflate(new TextEncoder().encode(JSON.stringify(data)))) s += String.fromCharCode(b);
  s = btoa(s);
  return `WR2:${s.length}:${checksum(s)}:${s}`;
}
// Returns the data, or throws a CodeError whose message says what to do. WR1 is the first version, with no checks.
function unpackCode(pasted) {
  // iPhone can change the capitals at the start, and copying can add spaces, line breaks or invisible characters, so keep only what a code can hold.
  const t = String(pasted).replace(/[^A-Za-z0-9+/=:]/g, '');
  if (!t) throw new CodeError('Nothing is pasted yet. Copy the family code, then tap Paste.');
  const v2 = t.match(/WR2:(\d+):([0-9a-f]{8}):(.*)/i), v1 = v2 ? null : t.match(/WR1:(.*)/i);
  if (!v2 && !v1) throw new CodeError(t.length > 200 ? 'The start of the code is missing. It should begin with WR and a number. Choose the code file instead, or copy it again with Select All.' : 'That is not a family code. It should begin with WR and a number.');
  let body = (v2 ? v2[3] : v1[1]).match(/^[A-Za-z0-9+/]*={0,2}/)[0];
  if (v2) {
    const n = Number(v2[1]);
    if (body.length < n) throw new CodeError(`The code is cut short: ${body.length} of ${n} characters arrived. Choose the code file instead, or copy it again with Select All.`);
    body = body.slice(0, n);
    if (checksum(body) !== v2[2].toLowerCase()) throw new CodeError('Some characters in the code changed when it was copied. Choose the code file instead.');
  }
  try {
    return JSON.parse(new TextDecoder().decode(inflate(Uint8Array.from(atob(body), c => c.charCodeAt(0)))));
  } catch {
    throw new CodeError('The code is damaged or cut short, so it cannot be read. Choose the code file instead.');
  }
}
