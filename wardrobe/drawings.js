// Original clipart, drawn in code on a 100 by 100 grid. The background colour shows the kind of clothing.
const BACK = { work: '#d9e4f7', school: '#ffeeb0', casual: '#d6f2d5', sport: '#ffdcc4', sleep: '#dcd5fa', out: '#ffd6e4', church: '#f0dfb6', basic: '#cdeff0', shoe: '#eadfcf', winter: '#d3e3f0', swim: '#bfeafc', extra: '#f1dcf0', home: '#e0ecd0' };
const INK = '#33203a';
let clips = 0;
const line = (d, w = 2, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flat = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const solid = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
const dot = (x, y, r, fill, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
// A filled shape with a pattern and a soft shadow kept inside its outline.
function shape(d, fill, pattern = '') {
  const id = `c${++clips}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/><g clip-path="url(#${id})">${pattern}<path d="${d}" fill="none" stroke="#000" stroke-opacity=".13" stroke-width="10" transform="translate(3 1)"/></g>${solid(d, 'none')}`;
}
const flip = s => `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
const both = s => s + flip(s);
const place = (s, x, y, k, turn = 0) => `<g transform="translate(${x} ${y}) scale(${k}) rotate(${turn} 50 50)">${s}</g>`;
const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const grid = (sx, sy, draw) => range(4, 100, sy).flatMap((y, r) => range(r % 2 ? 4 + sx / 2 : 4, 100, sx).map(x => draw(x, y))).join('');
const hoops = (c, step = 12, w = 5) => range(6, 100, step).map(y => line(`M0 ${y}H100`, w, c)).join('');
const uprights = (c, step = 8, w = 1.5) => range(2, 100, step).map(x => line(`M${x} 0V100`, w, c)).join('');
const checks = (a, b) => uprights(a, 12, 4) + hoops(a, 12, 4) + uprights(b, 12, 1) + hoops(b, 12, 1);
const spots = (c, r = 2.2) => grid(14, 9, (x, y) => dot(x, y, r, c));
const flowers = (c, mid) => grid(20, 13, (x, y) => [[0, -3.2], [3, -1], [2, 2.6], [-2, 2.6], [-3, -1]].map(([a, b]) => dot(x + a, y + b, 2.3, c)).join('') + dot(x, y, 1.8, mid));
const moons = c => grid(22, 14, (x, y) => flat(`M${x} ${y - 4}a4.500 4.500 0 1 0 4 6a4 4 0 0 1 -4 -6Z`, c));
const star = (x, y, r, c) => flat('M' + range(0, 9, 1).map(i => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join('L') + 'Z', c);
const stars = c => grid(20, 13, (x, y) => star(x, y, 4, c));

// Tops
const SHORT = 'M36 14L12 27L20 46L30 41V88H70V41L80 46L88 27L64 14Q50 27 36 14Z';
const LONG = 'M36 14L20 22L8 76L21 79L30 44V88H70V44L79 79L92 76L80 22L64 14Q50 27 36 14Z';
const backNeck = c => solid('M36 14Q50 27 64 14Q50 18 36 14Z', c);
const buttons = (from = 38, c = '#fff') => line(`M50 26V88`, 1.6) + range(from, 82, 12).map(y => dot(54, y, 1.8, c, 1)).join('');
const collar = c => both(solid('M36 13L50 26L41 37L31 18Z', c));
const cuffs = c => both(solid('M8.500 73L6.500 82L20 85L22 76Z', c));
const pocket = line('M58 44H67V54L62.500 57L58 54Z', 1.6);
const tee = (c, p, neck = '#0003') => shape(SHORT, c, p) + backNeck(neck);
const shirt = (d, c, p, col = c) => shape(d, c, p) + buttons() + collar(col);
const polo = (c, p, col) => shape(SHORT, c, p) + line('M46 26V46H54V26', 1.6) + dot(50, 33, 1.5, '#fff') + dot(50, 40, 1.5, '#fff') + collar(col);
const tie = (c, p = '') => solid('M45 26H55L53 34H47Z', c) + shape('M47 34H53L58 68L50 77L42 68Z', c, p);
const singlet = (c, p = '', trim = c) => shape('M32 12H41Q42 36 50 36Q58 36 59 12H68Q67 38 76 44V88H24V44Q33 38 32 12Z', c, p) + line('M41 13Q42 36 50 36Q58 36 59 13', 3.5, trim) + line('M41 12Q42 36 50 36Q58 36 59 12', 1.4);
const zipTop = (c, p, zip = '#fff', extra = '') => shape(LONG, c, p) + solid('M35 17L38 7H62L65 17Q50 27 35 17Z', c) + line('M50 21V88', 3, zip) + line('M50 21V88', 1) + solid('M48 28H52V34H48Z', zip) + both(line('M36 62L41 75', 2)) + extra;
const knit = (c, rib) => shape(LONG, c, hoops('#ffffff40', 7, 2)) + solid('M34 15Q50 33 66 15L62 11Q50 22 38 11Z', rib) + solid('M30 81H70V89H30Z', rib) + cuffs(rib) + range(35, 65, 6).map(x => line(`M${x} 83V87`, 1.2)).join('');
const lapels = (c, inside) => solid('M37 14L50 54L63 14Q50 20 37 14Z', inside) + both(solid('M37 13L50 56L36 41L40 35L31 29Z', c));

// Bottoms
const TROUSERS = 'M31 10H69L75 92H56L50 38L44 92H25Z', SHORTS = 'M26 24H74L84 74H55L50 50L45 74H16Z';
const band = (c, x1, x2, y) => solid(`M${x1} ${y}H${x2}V${y + 8}H${x1}Z`, c);
const trousers = (c, p = '') => shape(TROUSERS, c, p) + band(c, 30.5, 69.5, 9) + line('M50 17V38', 1.6) + both(line('M33 19L39 31', 1.6) + line('M39 40L34 88', 1, '#0005')) + dot(50, 13, 1.6, '#fff');
const jeans = c => shape(TROUSERS, c, flat('M28 45H45V75H28ZM55 45H72V75H55Z', '#ffffff30')) + band(c, 30.5, 69.5, 9) + line('M50 17V38M50 32Q57 30 57 18', 1.4, '#ffc766') + both(line('M33 25Q41 27 42 18', 1.6, '#ffc766') + line('M26 88H44', 1.4, '#ffc766')) + dot(50, 13, 2, '#ffc766', 1);
const shorts = (c, p = '', top = c, cord = '') => shape(SHORTS, c, p) + band(top, 25.5, 74.5, 21) + line('M50 29V50', 1.6) + (cord ? line('M49 29Q44 40 46 44M51 29Q56 38 54 43', 2, cord) : both(line('M28 32L35 44', 1.6)));
const tights = (c, p = '') => shape('M33 8H67L66 40L61 86H53L50 40L47 86H39L34 40Z', c, p) + band(c, 32.5, 67.5, 7);
const stockings = shape('M33 8H67L64 45L62 80L70 88Q72 93 64 93H53L50 42L47 93H36Q28 93 30 88L38 80L36 45Z', '#3b4366') + band('#5a6595', 32.5, 67.5, 7) + both(line('M42 24V76', 1.4, '#ffffff66'));
const pleats = shape('M32 20H68L84 80H16Z', '#8d95a5', both(flat('M40 26L34 80H44L47 26Z', '#6d7588') + flat('M34 26L18 80H26L38 26Z', '#6d7588'))) + band('#6d7588', 31.5, 68.5, 15) + both(line('M46 24L43 79M39 24L31 79', 1.4));
const flared = (c, p) => shape('M34 22H66Q72 52 88 72Q69 86 50 82Q31 86 12 72Q28 52 34 22Z', c, p) + band('#fff', 33.5, 66.5, 17) + both(line('M42 28Q39 60 32 78', 1.4));

// Dresses and sets
const FROCK = 'M36 12H42Q50 27 58 12H64Q63 26 70 34L64 48L86 88Q50 97 14 88L36 48L30 34Q37 26 36 12Z';
const frock = (c, p, sash, extra = '') => shape(FROCK, c, p) + solid('M36 45H64V52H36Z', sash) + extra;
const sleeved = (c, p, sash, trim) => shape('M37 13L24 20L12 58L23 62L33 40L36 50L16 89Q50 97 84 89L64 50L67 40L77 62L88 58L76 20L63 13Q50 25 37 13Z', c, p) + solid('M35.500 46H64.500V53H35.500Z', sash) + both(solid('M37 12L50 23L43 33Q34 28 33 15Z', trim) + solid('M11 55L9 62L22 67L24 60Z', trim));
const bow = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})">${solid('M0 0L-13 -9Q-17 0 -13 9ZM0 0L13 -9Q17 0 13 9Z', c)}${dot(0, 0, 4, c, 2)}</g>`;
const pyjamas = (c, p, trim) => place(shape(TROUSERS, c, p) + band(trim, 30.5, 69.5, 9) + line('M48 17Q43 28 45 32M52 17Q57 28 55 32', 2), 36, 36, .62)
  + place(shape(LONG, c, p) + buttons(40, trim) + collar(trim) + cuffs(trim), 0, 0, .66);
const folded = (cols, p = '') => cols.map((c, i) => shape(`M20 ${82 - i * 13}Q14 ${75 - i * 13} 20 ${69 - i * 13}H80Q86 ${75 - i * 13} 80 ${82 - i * 13}Z`, c, p) + line(`M24 ${75.5 - i * 13}H74`, 1.2, '#0005')).reverse().join('');

// Underwear and socks
const sock = (c, p, top, toe) => shape('M36 8H60V52L80 70Q88 80 78 88Q68 94 56 86L40 74Q36 70 36 62Z', c, p + flat('M66 58L90 78L80 96L58 88Z', toe) + flat('M34 58H46Q50 68 42 78H32Z', toe)) + solid('M35 7H61V18H35Z', top);
const ankle = (c, p, top, toe) => shape('M32 30H58V52L80 64Q90 74 80 84Q74 88 64 86L38 78Q32 74 32 66Z', c, p + flat('M68 54L94 74L84 92L62 88Z', toe) + flat('M30 56H42Q46 68 38 80H28Z', toe)) + solid('M30 24Q45 18 60 24V37H30Z', top) + range(35, 56, 5).map(x => line(`M${x} 26V35`, 1.4)).join('');
const pair = (s, back = s) => place(back, 14, -2, .82) + place(s, -6, 14, .82);
const bra = c => line('M30 40L34 12M70 40L66 12', 3.5) + line('M30 40L34 12M70 40L66 12', 1.4, c) + shape('M10 56Q18 52 28 38Q42 40 48 54H52Q58 40 72 38Q82 52 90 56V68H70Q60 74 50 66Q40 74 30 68H10Z', c) + bow(50, 56, .25, '#ff7fa5');

// Shoes, drawn side on
const SOLE = 'M8 72H92V80Q92 84 88 84H12Q8 84 8 80Z';
const sneaker = (c, p, sole, trim) => shape('M10 72V36Q20 42 30 32L38 28L62 50Q88 54 92 72Z', c, p) + solid('M66 52Q88 54 92 72H70Q62 62 66 52Z', trim) + solid(SOLE, sole) + [[41, 38], [48, 44], [55, 50]].map(([x, y]) => line(`M${x} ${y}L${x + 7} ${y - 6}`, 3.2, '#fff') + line(`M${x - 1} ${y + 2}L${x + 7} ${y - 5}`, 1)).join('') + line('M20 62Q34 64 46 54', 4, trim);
const lace = (c, hi, heel = '#4a2f22') => shape('M12 70V40Q22 44 32 36L40 34L58 50Q88 52 90 70Z', c, flat('M66 54Q80 55 84 62L70 60Z', hi)) + solid('M10 70H92Q92 77 86 77H34V84H10Z', heel) + line('M62 51Q58 60 64 69', 1.6, '#ffffff88') + [[42, 42], [49, 47]].map(([x, y]) => line(`M${x} ${y}L${x + 7} ${y - 5}`, 2.4, '#ffffffcc')).join('');
const flatShoe = (c, p = '', extra = '') => shape('M12 74V46Q18 50 24 60Q42 68 58 54Q84 52 90 74Z', c, p) + solid('M10 74H92V80H10Z', '#7b4a2e') + extra;
const sandal = (c, sole) => line('M24 70Q18 50 28 40', 9) + line('M24 70Q18 50 28 40', 5, c) + line('M24 56Q42 46 56 70', 9) + line('M24 56Q42 46 56 70', 5, c) + line('M58 70Q68 46 82 70', 11) + line('M58 70Q68 46 82 70', 7, c) + solid('M10 70H92Q94 80 86 81H12Q8 76 10 70Z', sole) + dot(32, 53, 3, '#ffd24d', 1.4);
const slide = (c, p, sole) => solid('M8 68Q50 74 92 66Q96 80 86 82H14Q6 80 8 68Z', sole) + shape('M38 71Q42 40 66 42Q84 46 88 69Q62 74 38 71Z', c, p);
const slipper = (c, p, fluff) => shape('M10 72Q8 48 22 46Q34 58 48 46Q82 40 91 72Z', c, p) + solid('M8 72H92Q92 82 84 82H16Q8 82 8 72Z', '#8b5e3c') + [16, 24, 32, 40, 48].map((x, i) => dot(x, [47, 53, 55, 53, 47][i], 5.5, fluff)).join('');

// Everything else
const belt = (c, buckle) => solid('M50 22A32 27 0 1 0 50.100 22ZM50 33A22 17 0 1 1 49.900 33Z', c).replace('<path', '<path fill-rule="evenodd"') + solid('M38 66H64V84H38Z', buckle) + solid('M45 71H57V79H45Z', c) + line('M46 75H60', 2.4) + [70, 76].map((x, i) => dot(x, [70, 65][i], 1.4, '#fff')).join('');
const hat = (c, ribbon, wide) => solid(wide ? 'M4 66Q50 48 96 66Q86 84 50 84Q14 84 4 66Z' : 'M12 64Q50 52 88 64Q96 80 84 82Q50 74 16 82Q4 80 12 64Z', c) + shape('M26 66Q24 24 42 24Q50 28 58 24Q76 24 74 66Q50 74 26 66Z', c) + solid('M26 56Q50 65 74 56V66Q50 75 26 66Z', ribbon);
const swimsuit = shape('M32 10H39Q41 34 50 34Q59 34 61 10H68Q67 32 72 40Q66 52 73 66Q74 74 70 78Q58 78 55 90H45Q42 78 30 78Q26 74 27 66Q34 52 28 40Q33 32 32 10Z', '#1fa6b8', hoops('#ffe066', 16, 4));
const waistcoat = solid('M34 12L50 52L66 12Q50 20 34 12Z', '#fff') + shape('M34 10L24 16Q32 34 22 44V80L36 90L50 78L64 90L78 80V44Q68 34 76 16L66 10L50 50Z', '#4b5f8f', uprights('#7f93c4', 8, 1.2)) + line('M50 50V78', 1.6) + [56, 64, 72].map(y => dot(54, y, 2, '#ffd24d', 1)).join('') + both(line('M30 64H42', 2.4));
const NAVY = '#2f4374', GREY = '#8a93a6', BLACK = '#3a3a4a', DENIM = '#4576b8', SKY = '#8cc4f2';

// Key: [label, background, drawing]. Saved lists refer to these keys, so do not rename them.
const DRAWINGS = Object.fromEntries(Object.entries({
  shirtstack: ['Work shirt', 'work', () => shirt(LONG, '#a9ccf5', uprights('#fff', 8, 2), '#fff') + pocket + cuffs('#fff')],
  whiteshirt: ['White shirt', 'work', () => shirt(LONG, '#fff', '') + cuffs('#fff')],
  navytop: ['Smart top', 'work', () => shape('M34 14L14 24Q10 40 18 46L31 40L28 86Q50 92 72 86L69 40L82 46Q90 40 86 24L66 14L58 14L50 40L42 14Z', '#7c4fb0') + bow(50, 42, .55, '#c79af0') + both(line('M16 41L30 34', 1.6))],
  greytrousers: ['Grey trousers', 'work', () => trousers(GREY)],
  blacktrousers: ['Black trousers', 'work', () => trousers(BLACK)],
  womanblazer: ['Black jacket', 'work', () => shape(LONG, BLACK) + lapels('#555568', '#ffd9e6') + dot(50, 62, 2.4, '#ffd24d', 1) + both(line('M34 68H43', 2.4, '#fff'))],
  suit: ['Suit', 'work', () => shape(LONG, NAVY) + lapels('#435b96', '#fff') + place(tie('#e0483e'), 21, 7, .58) + dot(50, 64, 2.2, '#fff', 1) + both(line('M33 70H43', 2.4, '#fff')) + solid('M60 38L64 32L68 38Z', '#fff')],
  blueshirt: ['School shirt', 'school', () => shirt(SHORT, SKY, '') + pocket + star(62.5, 50, 3.5, '#a3263c')],
  blueblouse: ['School blouse', 'school', () => shape('M37 14L14 24Q8 38 18 48L31 42L29 88H71L69 42L82 48Q92 38 86 24L63 14Q50 27 37 14Z', SKY) + buttons() + both(solid('M37 12L50 25Q46 36 35 32Q30 24 37 12Z', '#fff') + line('M12 40L24 45', 2.4, '#fff')) + star(62, 50, 3.5, '#a3263c')],
  greyshorts: ['Grey school shorts', 'school', () => shorts(GREY)],
  pleatskirt: ['Pleated school skirt', 'school', () => pleats],
  sportpolo: ['Sports polo', 'school', () => polo('#a3263c', both(flat('M0 0H26V100H0Z', NAVY)) + both(line('M30 0V100', 3, '#ffd24d')), '#ffd24d')],
  navyshorts: ['Navy sports shorts', 'school', () => shorts(NAVY, both(line('M25 28L18 76', 5, '#ffd24d')), NAVY, '#fff')],
  crestblazer: ['School blazer', 'school', () => shape(LONG, '#8c2338') + lapels('#a93149', '#fff') + place(tie(NAVY, hoops('#ffd24d', 12, 3)), 21, 7, .58) + solid('M59 42H68V50L63.500 55L59 50Z', '#ffd24d') + dot(50, 65, 2.2, '#ffd24d', 1)],
  purplejumper: ['School jumper', 'school', () => shape(LONG, NAVY) + solid('M35 14L50 44L65 14L60 11L50 33L40 11Z', '#ffd24d') + solid('M30 81H70V89H30Z', '#40599a') + cuffs('#40599a') + star(62, 52, 4, '#ffd24d')],
  trackjacket: ['Tracksuit top', 'school', () => zipTop(NAVY, both(line('M22 20L10 80', 5, '#ffd24d')), '#ffd24d')],
  trackpants: ['Tracksuit pants', 'school', () => shape(TROUSERS, NAVY, both(line('M32 16L27 94', 5, '#ffd24d'))) + band(NAVY, 30.5, 69.5, 9) + line('M48 17Q43 28 45 32M52 17Q57 28 55 32', 2, '#fff')],
  tights: ['School tights', 'school', () => stockings],
  stripedtie: ['School tie', 'school', () => place(tie('#a3263c', range(20, 110, 12).map(y => line(`M30 ${y}L70 ${y - 20}`, 4, '#ffd24d')).join('')), -26, -29, 1.52)],
  backpack: ['School bag', 'school', () => line('M38 16Q50 2 62 16', 5) + both(solid('M22 40Q12 44 12 74H22Z', '#2458a0')) + shape('M22 34Q22 14 50 14Q78 14 78 34V86Q78 90 72 90H28Q22 90 22 86Z', '#3b82d6') + solid('M30 54H70V82H30Z', '#6cabf0') + line('M30 62H70M28 36H72', 2) + solid('M47 60H53V68H47Z', '#ffd24d')],
  greenhat: ['School hat', 'school', () => hat(NAVY, '#ffd24d', true)],
  rashvest: ['Rash vest', 'swim', () => shape(LONG, '#ffb52e', both(flat('M0 0H30V100H0Z', '#1d7fc4'))) + solid('M37 14Q50 26 63 14L61 8Q50 14 39 8Z', '#1d7fc4') + line('M34 66Q42 58 50 66T66 66', 3.5, '#1d7fc4')],
  bluepolo: ['Polo shirt', 'casual', () => polo('#3aa07f', '', '#d5f5e6')],
  greytee: ['T-shirt', 'casual', () => tee('#ff8a3d', '', '#d9641b') + star(50, 54, 12, '#fff3b0')],
  pinktee: ['Pink T-shirt', 'casual', () => tee('#ff8fb8', '', '#dd5d8e') + flat('M50 66L38 53Q36 43 45 44Q49 45 50 50Q51 45 55 44Q64 43 62 53Z', '#fff')],
  kurti: ['Kurti', 'casual', () => shape('M38 10L22 18L10 54L22 59L32 36L24 90H76L68 36L78 59L90 54L78 18L62 10Q50 20 38 10Z', '#e6397c', flowers('#ffd24d', '#fff')) + solid('M38 10Q50 20 62 10L60 9L53 40H47L40 9Z', '#ffd24d') + [22, 28, 34].map(y => dot(50, y, 1.6, '#e6397c', .8)).join('') + both(line('M12 50L23 54', 3, '#ffd24d') + line('M31 88L33 66', 2.4)) + line('M34 86H66', 3, '#ffd24d')],
  bluejeans: ['Blue jeans', 'casual', () => jeans(DENIM)],
  greyjeans: ['Grey jeans', 'casual', () => jeans('#7d8799')],
  starskirt: ['Casual skirt', 'casual', () => flared('#7b61d1', stars('#ffe066'))],
  redshorts: ['Casual shorts', 'casual', () => shorts('#c9a266', '', '#b58a4b') + both(solid('M20 48H32L30 62H18Z', '#dcb97f'))],
  striptank: ['Sports singlet', 'sport', () => singlet('#e8502f', both(line('M26 40V90', 7, '#ffd24d')), '#ffd24d')],
  limetop: ['Sports top', 'sport', () => tee('#a6d92b', line('M20 72L80 48', 9, '#2f4374') + line('M20 82L80 58', 3, '#fff'), '#6f9a10')],
  runjacket: ['Running top', 'sport', () => zipTop('#ef4f9b', both(flat('M28 40Q42 60 28 90Z', '#7b2f8f')), '#fff')],
  leggings: ['Leggings', 'sport', () => tights('#3c3560', both(line('M36 14Q48 50 38 88', 4, '#ef4f9b')))],
  gymshorts: ['Gym shorts', 'sport', () => shorts('#4b5160', both(line('M25 28L18 76', 6, '#a6d92b')), '#4b5160', '#a6d92b')],
  blueshorts: ['Running shorts', 'sport', () => shorts('#2f8fe0', both(flat('M12 76Q30 66 26 40L10 60Z', '#fff')), '#1c65ab', '#fff')],
  croptop: ['Sports crop', 'sport', () => shape('M30 20H39Q41 46 50 46Q59 46 61 20H70Q69 42 78 50V74H22V50Q31 42 30 20Z', '#23b0a4') + solid('M21.500 68H78.500V78H21.500Z', '#127a72')],
  pjbed: ['Striped pyjamas', 'sleep', () => pyjamas('#a9c6f7', uprights('#5673c4', 11, 3), '#fff')],
  pjnavy: ['Moon pyjamas', 'sleep', () => pyjamas('#5b4db0', moons('#ffe066'), '#b9aef5')],
  pjpink: ['Pink pyjamas', 'sleep', () => pyjamas('#ffb0cf', spots('#fff', 3), '#ff6ea6')],
  pjair: ['Star pyjamas', 'sleep', () => pyjamas('#3f9fd6', stars('#fff6b8'), '#cdeaff')],
  checkshirt: ['Check shirt', 'out', () => shirt(LONG, '#f2645a', checks('#a9253a66', '#fff'), '#f2645a') + cuffs('#f2645a')],
  navyprint: ['Patterned shirt', 'out', () => shirt(SHORT, '#1f8a94', flowers('#ffb347', '#fff'), '#1f8a94')],
  stripedress: ['Striped dress', 'out', () => frock('#fff', hoops('#2f6fc4', 13, 6), '#ffd24d')],
  floraldress: ['Floral dress', 'out', () => frock('#ffe9a8', flowers('#ff5f7e', '#fff'), '#e0364f', bow(50, 48, .7, '#e0364f'))],
  shirttie: ['Shirt and tie', 'church', () => shape(LONG, '#fff') + tie('#8b2fa0', range(20, 110, 12).map(y => line(`M30 ${y}L70 ${y - 20}`, 3, '#e5b3f0')).join('')) + collar('#fff') + cuffs('#fff')],
  foldtie: ['Shirt with tie', 'church', () => shape(LONG, '#bfe0ff') + tie('#1f5fae', spots('#fff', 1.6)) + collar('#fff') + cuffs('#fff')],
  pinkdress: ['Modest dress', 'church', () => sleeved('#c78be0', '', '#8b4fb0', '#f3dcff')],
  plaiddress: ['Long-sleeve dress', 'church', () => sleeved('#3f86c9', checks('#e0364f77', '#fff'), '#e0364f', '#fff') + bow(50, 49, .6, '#e0364f')],
  waistcoat: ['Waistcoat', 'church', () => waistcoat],
  singlet: ['Singlet', 'basic', () => singlet('#fff', '', '#8fb8d8')],
  briefs: ['Underpants', 'basic', () => shape('M18 30H82L86 72H58L50 60L42 72H14Z', '#5b9be0', spots('#fff', 2)) + band('#2458a0', 17.5, 82.5, 25) + line('M45 33Q46 50 50 60Q54 50 55 33', 1.6)],
  bras: ['Bra', 'basic', () => bra('#ffd3c2')],
  dresssocks: ['Thin, long socks', 'basic', () => pair(sock('#59647e', uprights('#ffffff30', 6, 1.5), '#3d465c', '#3d465c'))],
  whitesocks: ['White school socks', 'basic', () => pair(sock('#fff', hoops('#a3263c', 100, 0) + line('M30 25H70M30 32H70', 3.5, '#a3263c'), '#fff', '#e6edf2'))],
  sportsock: ['Thick, short sports socks', 'basic', () => pair(ankle('#fff', line('M30 44H60', 5, '#ff7a2f'), '#ff7a2f', '#7fd0c8'))],
  towels: ['Bath towel', 'basic', () => line('M8 16H92', 6) + line('M8 16H92', 2.5, '#d9a35f') + shape('M22 13H78V88H22Z', '#ff9a76', hoops('#ffffff33', 6, 2)) + solid('M22 66H78V74H22Z', '#fff') + range(26, 76, 7).map(x => line(`M${x} 88V93`, 2)).join('')],
  blackshoes: ['Black school shoes', 'shoe', () => lace('#353544', '#77778c', '#1d1d28')],
  runners: ['Sports shoes', 'shoe', () => sneaker('#38b6e8', '', '#fff', '#ff7a2f')],
  officeshoes: ['Office shoes', 'shoe', () => lace('#9a5a34', '#cf946b')],
  navysneakers: ['Casual sneakers', 'shoe', () => sneaker(NAVY, '', '#fff', '#e8e8f2')],
  floralsneakers: ['Floral sneakers', 'shoe', () => sneaker('#ffb3cf', flowers('#fff', '#ffd24d'), '#fff', '#ff6f9f')],
  espadrille: ['Blue flats', 'shoe', () => flatShoe('#3f7fd0', hoops('#fff', 10, 2))],
  redflats: ['Red flats', 'shoe', () => flatShoe('#dd3548')],
  pinkflats: ['Bow shoes', 'shoe', () => flatShoe('#ff9cc2', '', bow(66, 55, .7, '#e6397c'))],
  mansandals: ['Sandals', 'shoe', () => sandal('#a0642f', '#5f3b20')],
  whitesandals: ['White sandals', 'shoe', () => sandal('#fff', '#d9a35f')],
  slides: ['Slides', 'shoe', () => slide('#7b61d1', line('M46 76L62 40M60 76L76 40', 4, '#ffe066'), '#4b3a94')],
  houseslippers: ['House slippers', 'shoe', () => slipper('#4f78a8', checks('#2d4a7066', '#fff8'), '#e8eef7')],
  feltslippers: ['Warm slippers', 'shoe', () => slipper('#e37f9c', '', '#fff')],
  sweater: ['Knitted jumper', 'winter', () => knit('#d2553f', '#a83a2a')],
  cardigan: ['Cardigan', 'winter', () => shape(LONG, '#f0b13c', hoops('#ffffff40', 7, 2)) + solid('M36 13L50 48L64 13Q50 20 36 13Z', '#fff') + line('M36 13L50 48V88M64 13L50 48', 5) + line('M36 13L50 48V88M64 13L50 48', 2, '#c47f12') + [58, 68, 78].map(y => dot(55, y, 2.2, '#7a4a08', 1)).join('') + cuffs('#c47f12')],
  rainjacket: ['Rain jacket', 'winter', () => shape('M30 20Q30 2 50 2Q70 2 70 20Q60 28 50 28Q40 28 30 20Z', '#e0a800') + zipTop('#ffd024', '', '#fff', line('M14 30l-5 7M88 88l-4 6M10 90l-4 6', 3, '#3b9be0'))],
  bluejacket: ['Padded jacket', 'winter', () => zipTop('#3f86c9', hoops('#1e4f86', 12, 2), '#fff')],
  fleece: ['Fleece jacket', 'winter', () => zipTop('#b78adf', spots('#ffffff66', 3), '#fff', solid('M58 40H68V50H58Z', '#8a55bd'))],
  boardshorts: ['Swim shorts', 'swim', () => shorts('#ff7a4d', range(36, 90, 14).map(y => line(`M4 ${y}Q12 ${y - 8} 20 ${y}T36 ${y}T52 ${y}T68 ${y}T84 ${y}T100 ${y}`, 4, '#fff')).join(''), '#1d7fc4', '#fff')],
  swimsuit: ['Swimsuit', 'swim', () => swimsuit],
  sunhat: ['Sun hat', 'swim', () => hat('#f6d58a', '#e0483e', true)],
  brownbelt: ['Brown belt', 'extra', () => belt('#a0642f', '#ffd24d')],
  blackbelt: ['Black belt', 'extra', () => belt(BLACK, '#d5dae4')],
  bows: ['Hair clips and bands', 'extra', () => line('M20 78Q12 22 50 20Q88 22 80 78', 10) + line('M20 78Q12 22 50 20Q88 22 80 78', 5.5, '#7b61d1') + bow(68, 28, 1, '#ff6f9f') + solid('M36 66H66Q70 71 66 76H36Q31 71 36 66Z', '#ffd24d') + line('M40 71H62', 1.6)],
  bedding: ['Bed sheets', 'home', () => folded(['#8fc7a3', '#fff', '#8fc7a3']) + shape('M26 40Q20 24 28 18Q50 24 72 18Q80 24 74 40Q50 34 26 40Z', '#fff', flowers('#8fc7a3', '#ffd24d'))],
}).map(([k, [n, back, draw]]) => [k, { n, back, art: draw() }]));
// One drawing, or a top and a bottom together ("top+bottom"). The background can be set to match a group.
function drawing(keys, back) {
  const d = String(keys).split('+').filter(k => Object.hasOwn(DRAWINGS, k)).slice(0, 2).map(k => DRAWINGS[k]);
  if (!d.length) return '';
  const art = d.length === 1 ? place(d[0].art, 6, 6, .88) : place(d[1].art, 41, 39, .59) + place(d[0].art, 1, 1, .62);
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0H100V100H0Z" fill="${BACK[back || d[0].back]}"/>${art}</svg>`);
}
