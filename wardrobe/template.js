// The standard starting list. Names, sizes and shops are never kept here: people add them on their own phone.
const GROUPS = ['Work', 'School', 'Casual', 'Exercise', 'Sleep', 'Going out', 'Basics', 'Shoes', 'Winter', 'Swim and sun', 'Accessories', 'Bedding'];
const WHEN = ['Now', 'Before school starts', 'Before winter'];
// id, name, group, need, then the drawing for each kind of person ("top+bottom" shows two)
const STANDARD = [
  ['worktop', 'Work shirts or tops', 'Work', 3, { man: 'shirtstack', woman: 'navytop' }],
  ['workbottom', 'Work trousers', 'Work', 2, { man: 'greytrousers', woman: 'blacktrousers' }],
  ['schooltop', 'School shirts', 'School', 3, { girl: 'blueblouse', boy: 'blueshirt' }],
  ['schoolbottom', 'School bottoms', 'School', 2, { girl: 'pleatskirt', boy: 'greyshorts' }],
  ['schoolsport', 'Sports uniform sets', 'School', 2, { girl: 'sportpolo+navyshorts', boy: 'sportpolo+navyshorts' }],
  ['casualtop', 'Casual tops', 'Casual', 3, { man: 'bluepolo', woman: 'kurti', girl: 'pinktee', boy: 'greytee' }],
  ['casualbottom', 'Casual bottoms', 'Casual', 2, { man: 'bluejeans', woman: 'greyjeans', girl: 'starskirt', boy: 'redshorts' }],
  ['exercise', 'Exercise sets', 'Exercise', 3, { man: 'striptank+gymshorts', woman: 'runjacket+leggings', girl: 'limetop+leggings', boy: 'limetop+blueshorts' }],
  ['nightwear', 'Nightwear sets', 'Sleep', 3, { man: 'pjbed', woman: 'pjnavy', girl: 'pjpink', boy: 'pjair' }],
  ['outing', 'Outing outfits', 'Going out', 2, { man: 'checkshirt+bluejeans', woman: 'stripedress', girl: 'floraldress', boy: 'navyprint+bluejeans' }],
  ['church', 'Church outfits', 'Going out', 2, { man: 'shirttie+greytrousers', woman: 'pinkdress', girl: 'plaiddress', boy: 'foldtie+greytrousers' }],
  ['underwear', 'Underwear', 'Basics', 7, { man: 'briefs', woman: 'singlet', girl: 'singlet', boy: 'briefs' }],
  ['socks', 'Everyday or school socks (pairs)', 'Basics', 5, { man: 'dresssocks', woman: 'dresssocks', girl: 'whitesocks', boy: 'dresssocks' }],
  ['exsocks', 'Exercise socks (pairs)', 'Basics', 3, { man: 'sportsock', woman: 'sportsock', girl: 'sportsock', boy: 'sportsock' }],
  ['towel', 'Bath towels', 'Basics', 2, { man: 'towels', woman: 'towels', girl: 'towels', boy: 'towels' }],
];
// Drawings for items saved without one
const SPARE = { rash: 'rashvest', swim: 'swimsuit', waistcoat: 'waistcoat' };
// What each type is and when to wear it: title, what it is, when, drawings, and the items it explains
const GUIDE = [
  ['Work clothes', 'A shirt or smart top with trousers.', 'At work.', ['shirtstack', 'greytrousers', 'navytop', 'blacktrousers'], ['worktop', 'workbottom']],
  ['School uniform', 'The uniform shirt with school shorts or skirt.', 'Normal school days.', ['blueshirt', 'greyshorts', 'blueblouse', 'pleatskirt'], ['schooltop', 'schoolbottom']],
  ['Sports uniform', 'The school polo with school sports shorts.', 'School sport days only.', ['sportpolo', 'navyshorts'], ['schoolsport']],
  ['Casual clothes', 'An easy top with shorts, jeans or a skirt.', 'At home, at the shops, playing.', ['greytee', 'redshorts', 'kurti', 'bluejeans'], ['casualtop', 'casualbottom']],
  ['Exercise clothes', 'A light, stretchy set that dries fast.', 'For exercise, then into the wash.', ['striptank', 'gymshorts', 'runjacket', 'leggings'], ['exercise']],
  ['Nightwear', 'A soft, loose top and pants.', 'After the evening shower until morning.', ['pjbed', 'pjpink'], ['nightwear']],
  ['Outing clothes', 'A smarter shirt with jeans, or a nice dress.', 'Day trips, meals out, visits.', ['checkshirt', 'bluejeans', 'stripedress', 'floraldress'], ['outing']],
  ['Church clothes', 'Your neatest shirt and trousers, or a modest dress.', 'Church and special days.', ['shirttie', 'greytrousers', 'pinkdress', 'plaiddress'], ['church']],
  ['Underwear', 'A singlet and underpants, worn under your clothes.', 'A fresh set after every shower.', ['singlet', 'briefs'], ['underwear']],
  ['Everyday socks', 'Thinner and longer.', 'School, work and church.', ['dresssocks', 'whitesocks'], ['socks']],
  ['Exercise socks', 'Thick, short and cushioned.', 'With sports shoes.', ['sportsock'], ['exsocks']],
  ['Bath towels', 'A large, soft towel each.', 'One in use, one in the wash.', ['towels'], ['towel']],
];
const KINDS = { man: 'Man', woman: 'Woman', girl: 'Girl', boy: 'Boy', home: 'Household' };
function standardItems(pid, kind) {
  return STANDARD.flatMap(([id, n, g, need, pic]) => pic[kind] ? [{ id: `${pid}.${id}`, p: pid, n, g, need, have: null, pic: pic[kind], w: g === 'School' ? 1 : 0, t: 0 }] : []);
}
function standardList() {
  const people = [['p1', 'Adult 1', 'man'], ['p2', 'Adult 2', 'woman'], ['p3', 'Child 1', 'girl'], ['p4', 'Child 2', 'boy'], ['home', 'Home', 'home']].map(([id, name, kind]) => ({ id, name, kind, z: [], t: 0 }));
  const items = people.flatMap(p => standardItems(p.id, p.kind));
  ['Main bed', 'Child 1 bed', 'Child 2 bed'].forEach((b, i) => items.push({ id: `home.bed${i + 1}`, p: 'home', n: `Sheet sets: ${b}`, g: 'Bedding', need: 2, have: null, pic: 'bedding', w: 0, t: 0 }));
  return { people, items };
}
