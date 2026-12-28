// A made-up family, for trying the app and for the tests: add #demo to the address. Nothing is saved.
// It runs the real store script (server/Code.js) in the page, so the same access rules apply.
const DEMO = (() => {
  const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const DAILY = [[6, 'E', 'Make bed, brush teeth', 10], [6, 'M', 'Make bed, brush teeth', 10], [6, 'EM', 'Clear the dishwasher', 10], [6, 'T', 'Exercise, plan the day', 20, 'life'], [6, 'G', 'Cook breakfast', 20],
    [7, 'TGEM', 'Breakfast and news', 25, 'life'], [16, 'E', 'Study', 45, 'life'], [16, 'M', 'Study', 45, 'life'], [17, 'E', 'Exercise', 30, 'life'], [17, 'M', 'Exercise', 30, 'life'], [18, 'E', 'Shower, take out the trash', 20], [18, 'M', 'Shower, wipe the bathroom', 20],
    [18, 'G', 'Cook dinner', 40], [19, 'TGEM', 'Dinner together', 30, 'life'], [20, 'T', 'Wash up', 20], [20, 'G', 'Pack lunchboxes', 15], [20, 'E', 'Tidy desk, read, lights off', 20, 'life'], [20, 'M', 'Tidy desk, read, lights off', 20, 'life']];
  const SCHOOL = [[7, 'E', 'Dress, pack bag, fill bottle', 10], [7, 'M', 'Dress, pack bag, fill bottle', 10], [8, 'T', 'School drop-off', 20], [9, 'EM', 'School', 60, 'rest'], [9, 'T', 'Work', 60, 'rest'], [9, 'G', 'Work', 60, 'rest']];
  const WEEKEND = [[9, 'TG', 'Grocery order', 20], [10, 'E', 'Vacuum bedroom', 15], [10, 'M', 'Vacuum lounge', 15], [11, 'TGEM', 'Change the bed sheets', 20, 'job', 2], [14, 'EM', 'Free time', 60, 'rest']];
  const DINNER = ['Chicken rice', 'Pasta and salad', 'Fish curry', 'Wraps', 'Homemade pizza', 'Barbecue', 'Roast vegetables'];
  const days = {};
  DAYS.forEach((d, n) => {
    const cards = [...DAILY, ...(n < 5 ? SCHOOL : WEEKEND)].map(([h, w, t, m, k = 'job', f = 1], i) => ({ i: `${d}${i}`, h, w, t, m, k, o: i, a: null, p: null, f }));
    days[d] = { cards, menu: { b: n < 5 ? 'Porridge' : 'Pancakes', l: '', s: 'Fruit', d: DINNER[n], box_E: 'Wrap, apple, yoghurt', box_M: 'Pasta, grapes, crackers', pack_E: 'Library book', pack_M: 'Sports uniform' } };
  });
  const item = (p, k, n, g, need, have, pic, size = '') => ({ id: `${p}.${k}`, p, n, g, need, have, pic, size, shop: '', note: '', w: 0, price: 0, o: false, x: false, t: 1 });
  const wardrobe = { people: [['p1', 'Tom', 'man', 'M'], ['p2', 'Grace', 'woman', '10'], ['p3', 'Ella', 'girl', '12'], ['p4', 'Max', 'boy', '14'], ['home', 'Home', 'home', '']].map(([id, name, kind, s]) => ({ id, name, kind, z: s ? [['Clothing', s]] : [], t: 1 })),
    items: [item('p1', 'worktop', 'Work shirts', 'Work', 3, 3, 'shirtstack', 'M'), item('p2', 'worktop', 'Work tops', 'Work', 3, 2, 'navytop', '10'), item('p3', 'schooltop', 'School shirts', 'School', 3, 2, 'blueblouse', '12'), item('p3', 'casualtop', 'Casual tops', 'Casual', 4, 4, 'pinktee', '12'), item('p3', 'underwear', 'Underwear', 'Basics', 7, 5, 'singlet', '12'),
      item('p4', 'schooltop', 'School shirts', 'School', 3, 3, 'blueshirt', '14'), item('p4', 'casualtop', 'Casual tops', 'Casual', 3, 1, 'greytee', '14'), item('p4', 'underwear', 'Underwear', 'Basics', 7, 6, 'briefs', '14'), item('home', 'bed1', 'Sheet sets', 'Bedding', 2, 2, 'bedding')] };
  // Made-up measurements, on the 1st of each month.
  const grow = (sex, years, h0, h1, w0, w1) => {
    const now = new Date(), rows = [], n = 84;
    for (let i = n; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1, 12), f = 1 - i / n; rows.push({ date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`, h: +(h0 + (h1 - h0) * f).toFixed(1), w: +(w0 + (w1 - w0) * f ** 1.3 + (i % 3) * .2).toFixed(1) }); }
    return { dob: `${now.getFullYear() - years}-01-15`, sex, rows };
  };
  const shop = [['Milk', 'Groceries'], ['Bananas', 'Groceries'], ['Exercise books', 'School', 'E'], ['Light bulbs', 'Home']].map(([n, g, f = ''], i) => ({ id: 's' + i, n, g, f, by: 'G', at: 1, d: 0 }));
 const learnt = l => ({ items: l.map(([n, s, t], i) => ({ id: 'l' + i, day: day(n), s, t })) }), ideas = l => ({ items: l.map(([n, k], i) => ({ id: 'i' + i, n, k, at: i, d: 0 })) });
  const FAMILY = {
    people: [{ id: 'T', name: 'Tom', owner: true, wear: 'p1' }, { id: 'G', name: 'Grace', wear: 'p2' }, { id: 'E', name: 'Ella', kid: true, wear: 'p3' }, { id: 'M', name: 'Max', kid: true, wear: 'p4' }],
    docs: { ...Object.fromEntries(DAYS.flatMap(d => [['days/' + d, days[d]], ['start/' + d, days[d]]])), shop: { items: shop }, wardrobe,
      info: { sections: [{ id: 'call', title: 'Who to call', text: 'Emergency: 000\nTom: 0491 570 006\nGrace: 0491 570 156' }, { id: 'bus', title: 'School bus', text: 'Morning: 7:52 from the corner stop\nAfternoon: 3:20 from the school gate' }, { id: 'rules', title: 'House rules', text: 'Screens stop at 6 pm.\nPhones charge in the kitchen.' }] },
      'learnt/E': learnt([[-1, 'Maths', 'Adding fractions with different denominators'], [-1, 'Science', 'How a food web works'], [-3, 'English', 'Using commas in lists']]), 'learnt/M': learnt([[-1, 'Maths', 'Long division with remainders']]), 'practice/E': { l2: Date.now() },
      'ideas/E': ideas([['Build a bird feeder', 'Make or build'], ['See the snow', 'Place to go']]), 'ideas/T': ideas([['Fix the old bike', 'Make or build']]), 'diary/M': { days: { [day(-1)]: 'Private to Max.' } },
      later: { items: [{ id: 'w0', n: 'Skateboard', g: 'Home', f: 'M', by: 'M', at: 1, price: 60 }, { id: 'w1', n: 'New dining table', g: 'Home', f: '', by: 'G', at: 2, price: 0 }] },
      'growth/T': grow('m', 45, 176, 176, 80, 77.5), 'growth/G': grow('f', 43, 163, 163, 61, 60.8), 'growth/E': grow('f', 12, 110, 151, 18.5, 40), 'growth/M': grow('m', 12, 109, 148, 18.8, 38) },
  };
  function store() {
    const docs = {}; let n = 0;
    return { docs, names: () => Object.keys(docs), get: k => docs[k] ? JSON.parse(JSON.stringify(docs[k])) : null, put: (k, data) => { docs[k] = { v: (docs[k]?.v || 0) + 1, data: JSON.parse(JSON.stringify(data)) }; return docs[k].v; },
      calendar: () => ({ events: [{ d: day(), t: '17:00', n: 'Swimming' }, { d: day(3), t: '', n: 'Public holiday' }, { d: day(5), t: '10:00', n: 'Dentist' }] }), now: () => Date.now(), newKey: () => 'demo' + ++n + Math.random().toString(36).slice(2), hash: s => 'h' + s.split('').reverse().join('').padEnd(14, '0') };
  }
  return { FAMILY, store };
})();
if (typeof module !== 'undefined') module.exports = DEMO;
