// The magpie and its nest. Each finished part of the day adds one shiny thing to the nest.
function magpieSVG(got) {
  const shiny = [
    // a blue glass marble, a brass button, a silver key
    '<g transform="translate(262 196)"><circle r="17" fill="#1586b8"/><path d="M-13 -6 Q0 6 13 -8 Q6 -18 -4 -16Z" fill="#7fd6ef"/><circle cx="-6" cy="-7" r="4" fill="#fff"/></g>',
    '<g transform="translate(304 190)"><circle r="19" fill="#d99a1c"/><circle r="14" fill="#f6c445"/><g fill="#8a5a08"><circle cx="-4" cy="-4" r="2.4"/><circle cx="4" cy="-4" r="2.4"/><circle cx="-4" cy="4" r="2.4"/><circle cx="4" cy="4" r="2.4"/></g></g>',
    '<g transform="translate(342 186) rotate(18)"><circle cy="-14" r="12" fill="none" stroke="#dfe7ee" stroke-width="6"/><path d="M0 -2V30M0 18h10M0 27h8" stroke="#dfe7ee" stroke-width="6" fill="none"/><path d="M-9 -20a11 11 0 0 1 9 -6" stroke="#fff" stroke-width="2.5" fill="none"/></g>',
  ];
  return `<svg viewBox="0 0 420 300" preserveAspectRatio="xMaxYMax meet">
  <circle cx="300" cy="92" r="74" fill="#ffe0a8"/>
  <path d="M0 262 Q150 232 420 250" stroke="#5a2b3c" stroke-width="15" fill="none" stroke-linecap="round"/>
  <path d="M0 257 Q150 227 420 245" stroke="#8a4a58" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g fill="#1f6f63"><path d="M34 256q-34 22 -30 56q28 -18 30 -56z"/><path d="M62 252q-6 34 18 54q12 -30 -18 -54z"/><path d="M392 248q20 24 14 52q-24 -16 -14 -52z"/></g>
  <g fill="#2f9280"><path d="M34 256q-28 22 -30 56q8 -30 30 -56z"/><path d="M62 252q4 30 18 54q0 -30 -18 -54z"/></g>
  ${shiny.map((s, i) => got[i] ? s : '').join('')}
  <path d="M234 202 Q302 232 372 200 Q374 250 304 254 Q236 252 234 202Z" fill="#7a4532"/>
  <g stroke="#b9764f" stroke-width="4" fill="none" stroke-linecap="round"><path d="M228 208q70 30 150 -4"/><path d="M238 222q62 26 130 0"/><path d="M250 238q56 16 104 -2"/><path d="M262 210l34 34M318 214l-24 32M346 208l-18 34"/></g>
  <path d="M84 180 L22 262 L44 268 L112 214Z" fill="#17141f"/><path d="M84 180 L40 236 L58 240 L108 208Z" fill="#fff"/>
  <path d="M78 190 Q84 118 138 100 Q190 96 196 142 Q196 214 138 226 Q92 228 78 190Z" fill="#1d1927"/>
  <path d="M82 176 Q92 122 134 112 Q160 118 146 146 Q122 184 82 176Z" fill="#fff"/>
  <path d="M88 190 Q124 196 156 160 Q162 196 128 212 Q100 214 88 190Z" fill="#322c42"/>
  <path d="M142 116 Q132 60 178 54 Q218 54 218 90 Q216 128 188 142Z" fill="#1d1927"/>
  <path d="M140 118 Q134 78 154 64 Q166 82 158 112 Q152 124 140 118Z" fill="#fff"/>
  <path d="M214 78 L262 92 L214 100Z" fill="#cfd9e3"/><path d="M214 90 L262 92 L214 100Z" fill="#8fa0b3"/><path d="M248 88 L262 92 L248 95Z" fill="#1d1927"/>
  <circle cx="196" cy="82" r="8" fill="#c4502e"/><circle cx="197" cy="82" r="4.4" fill="#17141f"/><circle cx="199" cy="80" r="1.6" fill="#fff"/>
  <path d="M128 224v22m-10 4l10 -6l12 5M152 222v22m-10 4l10 -6l12 5" stroke="#17141f" stroke-width="5" fill="none" stroke-linecap="round"/>
  </svg>`;
}
