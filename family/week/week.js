// The week planner: one-hour rows, seven days, every task a card. Parents move cards; children look.
{
const $=i=>document.getElementById(i),F=parent.Family,P=F.people.map(p=>p.id).join(''),NM=Object.fromEntries(F.people.map(p=>[p.id,p.name])),KIDS=F.people.filter(p=>p.kid).map(p=>p.id),PAIR=KIDS.length===2?KIDS.join(''):'',CAN=F.can('days/mon'),OWN=F.all?'':F.me.id,SHOW=OWN||P,D=['mon','tue','wed','thu','fri','sat','sun'],DN=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const H=[...Array(17)].map((_,i)=>i+5),MENU={7:['b','Breakfast'],12:['l','Lunch'],15:['s','Snacks'],19:['d','Dinner']},FQ={2:'2nd week',4:'monthly'};
const hn=h=>(h%12||12)+(h<12?' am':' pm'),tm=c=>c.a==null?'':(c.h%12||12)+':'+String(c.a).padStart(2,'0');
let day={},start={},ready=false,sel=null,undo=[],redo=[],cur=(new Date().getDay()+6)%7,only=OWN,dirty=new Set(),editing=null;
const all=()=>D.flatMap(d=>day[d]?.cards.map(c=>({d,c}))||[]),find=i=>all().find(x=>x.c.i===i);
const inCell=(d,h)=>F.order(day[d].cards.filter(c=>c.h===h));
const say=t=>$('state').textContent=t,nid=()=>'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
// A task that starts later stays in the plan, with its first day beside it.
const now=new Date(),TODAY=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'),later=c=>(F.waits(c,TODAY)?' (from '+new Date(c.from+'T12:00').toLocaleDateString('en-AU',{day:'numeric',month:'short'})+')':'')+(c.swap?' (every 2nd day '+clock(c.h*60+(c.a||0)+c.swap[1])+')':'');
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const sortW=w=>[...P].filter(p=>w.includes(p)).join('');

function card(c){const e=el('button','card '+(c.w.length>1?'team':'n'+c.w)+' '+c.k);e.dataset.i=c.i;e.type='button';
 if(c.w.length>1){const s=el('span','dots');for(const p of c.w){const u=el('u');u.style.background=['#6f8cff','#ff5c9e','#b56bff','#3fbf68'][P.indexOf(p)%4];s.append(u)}e.append(s);e.title=[...c.w].map(p=>NM[p]).join(', ')+' together'}
 if(c.a!=null)e.append(el('i','',tm(c)+' '));e.append(c.t);if(c.f>1)e.append(el('small','',' ('+FQ[c.f]+')'));if(later(c))e.append(el('small','',later(c)));
 e.setAttribute('aria-label',[...c.w].map(p=>NM[p]).join(' and ')+': '+(tm(c)+' '+c.t).trim()+later(c));
 if(only&&!c.w.includes(only)||$('hide')?.checked&&c.k==='rest')e.classList.add('off');if(c.i===sel)e.classList.add('sel');return e}
function cell(d,h){const e=$('k'+d+h);if(!e)return;const put=e.lastElementChild;e.replaceChildren(...inCell(d,h).map(card),put);put.textContent=sel?'Place here':'+ Add';put.setAttribute('aria-label',(sel?'Place here, ':'Add task, ')+DN[D.indexOf(d)]+' '+hn(h))}
function build(){const g=$('grid');g.replaceChildren(el('div','dh'));D.forEach((d,i)=>g.append(el('div','dh'+(i>4?' we':''),DN[i])));
 for(const h of H){g.append(el('div','hr',hn(h)));D.forEach((d,i)=>{const c=el('div','cell'+(i>4?' we':''));c.id='k'+d+h;c.dataset.d=d;c.dataset.h=h;const b=el('button','put');b.type='button';c.append(b);g.append(c)});
  if(MENU[h]){g.append(el('div','hr mn','Menu'));D.forEach(d=>{const w=el('div','mc');w.dataset.md=d;const i=el('input','menu');i.id='m'+d+MENU[h][0];i.placeholder=MENU[h][1];i.setAttribute('aria-label',MENU[h][1]+' menu, '+DN[D.indexOf(d)]);i.readOnly=true;i.title='Change this in Meals';w.append(i);g.append(w)})}}
 g.hidden=false;$('load').hidden=true;showDay();D.forEach(paint)}
function paint(d){calSoon();H.forEach(h=>cell(d,h));for(const k in MENU){const i=$('m'+d+MENU[k][0]);if(i)i.value=F.dish(day[d].menu,MENU[k][0])}}
function showDay(){document.querySelectorAll('.cell,.mc').forEach(e=>e.classList.toggle('show',(e.dataset.d||e.dataset.md)===D[cur]));$('days').replaceChildren(...D.map((d,i)=>{const b=el('button',i>4?'we':'',DN[i].slice(0,3));b.dataset.tab=i;b.setAttribute('aria-pressed',i===cur);b.onclick=()=>{cur=i;showDay();calSoon()};return b}))}
const dur=m=>{m=Math.round(m);return (m>=60?Math.floor(m/60)+' h ':'')+(m%60?m%60+' min':'')||'0 min'};
function totals(){const s={};for(const p of P){const j=all().filter(x=>x.c.k==='job'&&x.c.w.includes(p));s[p]={n:j.length,m:j.reduce((a,x)=>a+x.c.m/(x.c.f||1),0)}}
 const hid=$('hide')?.checked,t=$('tot');t.replaceChildren(...[...SHOW].map(p=>{const b=el('button','n'+p);b.type='button';b.append(el('b','',NM[p]),s[p].n+' jobs, '+dur(s[p].m));if(OWN){b.disabled=true;return b}b.title='Show only '+NM[p];b.setAttribute('aria-pressed',only===p);b.onclick=()=>{only=only===p?'':p;D.forEach(paint);totals()};return b}));
 const [x,y]=KIDS,nx=NM[x],ny=NM[y],g=PAIR?Math.round(s[x].m-s[y].m):0,n=PAIR?s[x].n-s[y].n:0,e=el('span','',!PAIR?'':!g&&!n?nx+' and '+ny+' are even':g?(g>0?nx:ny)+' has '+dur(Math.abs(g))+' more':'Same minutes, '+(n>0?nx:ny)+' has '+Math.abs(n)+' more job'+(Math.abs(n)>1?'s':''));e.id='even';
 const l=el('label'),c=el('input');c.type='checkbox';c.id='hide';c.checked=!!hid;c.onchange=()=>D.forEach(paint);l.append(c,'Hide work, school and rest');t.append(...OWN?[l]:[e,l])}
function dock(){const k=$('dock'),x=sel&&find(sel),r=$('tot').getBoundingClientRect();k.style.top=innerWidth>760?r.top+'px':'';k.style.minHeight=innerWidth>760?r.height+'px':'';k.replaceChildren(el('p','',x?x.c.t+': press “Place here” in any hour, or give it to':'Drop on an hour below, or on a person:'));
 for(const w of [...P,...(PAIR?[PAIR]:[])]){const b=el('button',w.length>1?'':'n'+w,w.length>1?[...w].map(p=>NM[p]).join(' + '):NM[w]);if(w.length<2)b.dataset.w=w;b.dataset.give=w;b.onclick=()=>give(sel,w);k.append(b)}
 for(const [t,a,f] of [['Edit','',()=>edit(sel)],['Copy','copy',()=>copy(sel)],['Delete','del',()=>del(sel)],['Done','',()=>pick(null)]]){const b=el('button',a?'':'tapo'+(t==='Done'?' fin':''),t);if(a)b.dataset.act=a;b.onclick=f;k.append(b)}}
function pick(i){sel=i;document.body.classList.toggle('pick',!!i);D.forEach(paint);if(i){dock();if(innerWidth<=760)document.querySelector('.card.sel')?.scrollIntoView({block:'center'})}}

// Every change is a list of {i, b:[day,card]|null, a:[day,card]|null}, so undo touches only what changed.
function put(ch,side){hush();const ds=new Set();for(const x of ch){
  for(const d of D){const n=day[d].cards.findIndex(c=>c.i===x.i);if(n>=0){day[d].cards.splice(n,1);ds.add(d)}}
  const v=x[side];if(v){day[v[0]].cards.push({...v[1]});ds.add(v[0])}}
 for(const d of ds){dirty.add(d);paint(d)}totals();if(sel&&!find(sel))pick(null);save()}
function run(ch){if(!ready||!ch.length)return;undo.push(ch);if(undo.length>100)undo.shift();redo=[];put(ch,'a');btn()}
function btn(){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
$('undo').onclick=()=>{on=null;const c=undo.pop();if(c){redo.push(c);put([...c].reverse(),'b');btn()}};$('redo').onclick=()=>{const c=redo.pop();if(c){undo.push(c);put(c,'a');btn()}};
const chg=(x,d,n)=>({i:x.c.i,b:[x.d,{...x.c}],a:[d,{...x.c,...n}]});
const end=(d,h)=>Math.max(0,...day[d].cards.filter(c=>c.h===h).map(c=>c.o))+1;
function move(i,d,h,before){const x=find(i);if(!x)return;if(x.d===d&&x.c.h===h){if(before===i)return;const l=inCell(d,h),from=l.findIndex(c=>c.i===i),to=before?l.findIndex(c=>c.i===before):l.length-1;if(to<0||to===from)return;const [m]=l.splice(from,1);l.splice(to,0,m);run(l.map((c,k)=>({c,k})).filter(({c,k})=>c.p!==k).map(({c,k})=>chg({d,c},d,{p:k})));if(x.c.a!=null&&inCell(d,h).findIndex(c=>c.i===i)!==to)say('Tasks with a time stay in time order. Change its time to move it');return}
 let o=end(d,h);if(before&&before!==i){const y=find(before)?.c;if(y&&y.w===x.c.w){const l=inCell(d,h).filter(c=>c.w===y.w&&c.i!==i),n=l.findIndex(c=>c.i===before);o=n?(l[n-1].o+y.o)/2:y.o-1}}
 const n={h,o,p:null};if(h!==x.c.h)n.a=null;const y={d:x.d,c:{...x.c}};run([chg(x,d,n)]);if(d===y.d&&h!==y.c.h)follow(y,{h,a:null,p:null})}
function give(i,w){const x=find(i);if(sel)pick(null);if(x&&x.c.w!==w){const y={d:x.d,c:{...x.c}};run([chg(x,x.d,{w})]);follow(y,{w})}}
function copy(i){const x=find(i);if(!x)return;const c={...x.c,i:nid(),o:x.c.o+.01};run([{i:c.i,b:null,a:[x.d,c]}]);pick(c.i);say('Copied. Now place the copy')}
function del(i){const x=find(i);if(x){const y={d:x.d,c:{...x.c}};run([{i,b:[x.d,{...x.c}],a:null}]);follow(y,null)}}

// The host page saves to the family store, keeps a copy on the device and tries again when offline.
function save(){for(const d of dirty)F.set('days/'+d,{...F.get('days/'+d),cards:day[d].cards},changed);dirty.clear();say('')}

// Mouse and pen drag at once. Touch drags after a short press, so a quick swipe still scrolls the page.
let g=null,skip=false;const phone=()=>innerWidth<=760;
function begin(x,y){g.gh=g.c.cloneNode(true);g.gh.id='ghost';g.gh.classList.remove('sel');document.body.append(g.gh);if(sel)pick(null);hush();document.querySelector('.card[data-i="'+g.i+'"]')?.classList.add('drag');document.body.classList.add('dragging');dock();document.querySelectorAll('.tapo').forEach(b=>b.remove());drag(x,y);g.raf=requestAnimationFrame(scroll)}
function drag(x,y){g.gh.style.left=(g.touch?Math.max(4,Math.min(innerWidth-184,x-90)):x+10)+'px';g.gh.style.top=(g.touch?y-58:y+8)+'px';g.px=x;g.py=y;hover()}
$('grid').addEventListener('pointerdown',e=>{const c=e.target.closest('.card');if(!c||!CAN||e.button||e.pointerType==='touch'||!ready)return;g={i:c.dataset.i,x:e.clientX,y:e.clientY,c}});
addEventListener('pointermove',e=>{if(!g||g.touch)return;if(!g.gh){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<6)return;begin(e.clientX,e.clientY)}else drag(e.clientX,e.clientY)});
$('grid').addEventListener('touchstart',e=>{const c=e.target.closest('.card');if(g?.touch){drop(false);return}if(!c||!CAN||!ready||e.touches.length>1)return;const t=e.touches[0],el=e.target;
 const me=g={i:c.dataset.i,x:t.clientX,y:t.clientY,c,touch:true};me.hold=setTimeout(()=>{if(g===me){begin(me.x,me.y);navigator.vibrate?.(12)}},320);
 // The listeners sit on the touched element, which keeps receiving the touch even if its card is redrawn.
 const mv=e=>{const t=e.touches[0];if(g!==me)return;if(!me.gh){if(Math.hypot(t.clientX-me.x,t.clientY-me.y)>9)end(e,false);return}e.preventDefault();if(Math.hypot(t.clientX-me.x,t.clientY-me.y)>8)me.moved=true;drag(t.clientX,t.clientY)};
 const end=(e,ok)=>{clearTimeout(me.hold);el.removeEventListener('touchmove',mv);el.removeEventListener('touchend',up);el.removeEventListener('touchcancel',no);if(g!==me)return;if(!me.gh){g=null;return}if(e.cancelable)e.preventDefault();drop(ok&&me.moved);if(ok&&!me.moved)pick(me.i)};
 const up=e=>end(e,true),no=e=>end(e,false);el.addEventListener('touchmove',mv,{passive:false});el.addEventListener('touchend',up,{passive:false});el.addEventListener('touchcancel',no)},{passive:true});
$('grid').addEventListener('contextmenu',e=>{if(g?.touch||e.pointerType==='touch')e.preventDefault()});
function hover(){document.querySelectorAll('.over').forEach(o=>o.classList.remove('over'));const t=document.elementFromPoint(g.px,g.py),tab=t?.closest('#days button');g.t=tab||t?.closest('#dock button')||(t?.closest('#dock')?null:t?.closest('.cell'));g.on=t?.closest('.card')?.dataset.i;g.t?.classList.add('over');document.querySelectorAll('.at').forEach(o=>o.classList.remove('at','below'));const hc=g.t?.dataset.d&&t.closest('.card');if(hc&&hc.dataset.i!==g.i){const me=g.t.querySelector('.card.drag');if(me)hc.classList.add('at',...(me.compareDocumentPosition(hc)&4?['below']:[]))}
 const k=tab?.dataset.tab;if(k!==g.tab){g.tab=k;clearTimeout(g.dwell);if(k!=null)g.dwell=setTimeout(()=>{if(g){cur=+k;showDay();hover()}},350)}}
function scroll(){if(!g?.gh)return;const m=$('main'),r=m.getBoundingClientRect(),z=50,f=(p,a,b)=>p<a+z?-12:p>b-z?12:0,low=phone()?$('dock').getBoundingClientRect().top:r.bottom;if(g.py>r.top-8&&g.py<low){const dx=phone()?0:f(g.px,r.left,r.right),dy=f(g.py,r.top+(phone()?0:30),low);if(dx||dy){m.scrollBy(dx,dy);hover()}}g.raf=requestAnimationFrame(scroll)}
function drop(ok){if(!g)return;const s=g;g=null;clearTimeout(s.hold);clearTimeout(s.dwell);if(!s.gh)return;cancelAnimationFrame(s.raf);s.gh.remove();document.body.classList.remove('dragging');document.querySelectorAll('.over').forEach(o=>o.classList.remove('over'));document.querySelectorAll('.at').forEach(o=>o.classList.remove('at','below'));document.querySelectorAll('.drag').forEach(o=>o.classList.remove('drag'));skip=true;setTimeout(()=>skip=false);
 if(!ok||!s.t)return;const v=s.t.dataset;if(v.give)give(s.i,v.give);else if(v.act==='copy')copy(s.i);else if(v.act==='del')del(s.i);else if(v.tab!=null){const x=find(s.i);cur=+v.tab;showDay();if(x)move(s.i,D[cur],x.c.h)}else if(v.d)move(s.i,v.d,+v.h,s.on)}
addEventListener('pointerup',()=>{if(!g?.touch)drop(true)});addEventListener('pointercancel',()=>{if(!g?.touch)drop(false)});
// After a change to one day, offer the same change on the other days that have the same task at the same hour.
let hushT;function hush(){clearTimeout(hushT);$('more').hidden=true}
function follow(x,n,each){const same=all().filter(y=>y.d!==x.d&&y.c.i!==x.c.i&&y.c.t===x.c.t&&y.c.w===x.c.w&&y.c.h===x.c.h);hush();if(!same.length)return;const ds=same.map(y=>DN[D.indexOf(y.d)].slice(0,3)).join(', ');
 $('moret').textContent=(n?'Changed on ':'Deleted on ')+DN[D.indexOf(x.d)]+' only.';$('morey').textContent='Do the same on '+ds;$('more').hidden=false;hushT=setTimeout(hush,15000);
 $('morey').onclick=()=>{hush();const now=same.map(y=>find(y.c.i)).filter(Boolean);run(each?now.flatMap(each):now.map(y=>n?chg(y,y.d,n.h!=null&&n.h!==y.c.h?{...n,p:null,o:end(y.d,n.h)}:n):{i:y.c.i,b:[y.d,{...y.c}],a:null}))}}
$('moren').onclick=hush;
$('grid').addEventListener('click',e=>{if(skip||!CAN||!ready)return;const c=e.target.closest('.card'),p=e.target.closest('.put');if(c&&e.detail===2)edit(c.dataset.i);else if(c)pick(sel===c.dataset.i?null:c.dataset.i);else if(p||sel&&e.target.closest('.cell')){const k=e.target.closest('.cell');if(sel){move(sel,k.dataset.d,+k.dataset.h);pick(null)}else edit(null,k.dataset.d,+k.dataset.h)}});
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.target.matches('input,select'))return;if(e.key==='Escape'){if(g)drop(false);else pick(null)}else if((e.key==='Delete'||e.key==='Backspace')&&sel){e.preventDefault();del(sel)}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}else if(e.ctrlKey&&e.key==='y'){e.preventDefault();$('redo').click()}});

const opt=(v,t)=>{const o=el('option','',t);o.value=v;return o};
$('ed2').append(...D.map((d,i)=>opt(d,DN[i])));$('eh').append(...H.map(h=>opt(h,hn(h))));
$('ew').append(...[...P].map(p=>{const l=el('label','n'+p),c=el('input');c.type='checkbox';c.id='w'+p;l.append(c,NM[p]);return l}));
function fill(v){$('et').value=v.t;for(const p of P)$('w'+p).checked=v.w.includes(p);$('ed2').value=v.d;$('eh').value=v.h;$('ea').value=v.a??'';$('em').value=v.m;$('ek').value=v.k;$('ef').value=v.f||1}
function read(){const w=[...P].filter(p=>$('w'+p).checked).join('');if(!w){say('Choose at least one person');$('w'+P[0]).focus();return}if(!$('edf').reportValidity())return;const t=$('et').value.trim();if(!t)return;return{d:$('ed2').value,n:{t,w,h:+$('eh').value,a:$('ea').value===''?null:+$('ea').value,m:+$('em').value,k:$('ek').value,f:+$('ef').value}}}
function edit(i,d,h,a=null,w=only){if(!ready)return;const x=i&&find(i);editing=x?i:null;if(sel)pick(null);$('edh').textContent=x?'Edit task':'Add a task';fill(x?{...x.c,d:x.d}:{t:'',w,d,h,a,m:a==null?10:30,k:'job'});for(const b of ['esp','eall','edel'])$(b).hidden=!x;$('ed').showModal();if(!x)$('et').focus()}
const done=()=>{$('ed').close();editing=null};
const change=(r)=>{const x=editing&&find(editing);if(x)return chg(x,r.d,{...r.n,p:x.d===r.d&&x.c.h===r.n.h?x.c.p??null:null,o:x.d===r.d&&x.c.h===r.n.h?x.c.o:end(r.d,r.n.h)});const i=nid();return{i,b:null,a:[r.d,{i,...r.n,o:end(r.d,r.n.h)}]}};
$('edf').onsubmit=e=>{e.preventDefault();const r=read();if(r){const x=editing&&find(editing),y=x&&{d:x.d,c:{...x.c}};run([change(r)]);done();if(y&&y.d===r.d){const n={};for(const k in r.n)if((r.n[k]??null)!==(y.c[k]??(k==='f'?1:null)))n[k]=r.n[k];if(Object.keys(n).length)follow(y,n)}}};$('ex').onclick=done;$('edel').onclick=()=>{del(editing);done()};
$('esp').onclick=()=>{const r=read();if(!r)return;const q=r.n.t.split(',').map(s=>s.trim()).filter(Boolean);if(q.length<2){say('Add commas between the parts first');return}const c=change(r),m=Math.max(1,Math.floor(r.n.m/q.length)),cap=s=>s[0].toUpperCase()+s.slice(1);
 const first=c.a[1],out=q.map((t,k)=>{const n={...first,t:cap(t),m:k?m:Math.max(1,r.n.m-m*(q.length-1)),o:first.o+k*.01};if(k){n.i=nid()+k;n.a=null}return k?{i:n.i,b:null,a:[r.d,n]}:{...c,a:[r.d,n]}});run(out);done()};
// Copy to other days: a day that already has this task gets only what was changed, at its own time. A day without it gets a copy.
$('eall').onclick=()=>{const r=read();if(!r)return;const x=editing&&find(editing),was=x?{...x.c}:r.n,ch={},out=[change(r)],mins=c=>c.h*60+(c.a||0);let same=0,add=0;
 for(const k in r.n)if((r.n[k]??null)!==(was[k]??(k==='f'?1:null)))ch[k]=r.n[k];
 for(const d of D){if(d===r.d)continue;const near=(t,w)=>day[d].cards.filter(c=>c.i!==editing&&c.t===t&&c.w===w&&Math.abs(mins(c)-mins(was))<=180).sort((a,b)=>Math.abs(mins(a)-mins(was))-Math.abs(mins(b)-mins(was)))[0],c=near(r.n.t,r.n.w)||near(was.t,was.w);
  if(c){const n={...ch};if('h' in n&&n.h!==c.h){n.p=null;n.o=end(d,n.h)}if(Object.keys(n).some(k=>(n[k]??null)!==(c[k]??null))){out.push(chg({d,c},d,n));same++}}
  else{const i=nid()+d;out.push({i,b:null,a:[d,{i,...r.n,o:end(d,r.n.h)}]});add++}}
 const dn=n=>n+(n>1?' days':' day');run(out);done();say(same||add?[same&&'Changed on '+dn(same),add&&(same?'added on ':'Added on ')+dn(add)].filter(Boolean).join(', '):'The other days already have this task')};
function ask(h,p,y,f){$('askh').textContent=h;$('askp').textContent=p;$('asky').textContent=y;$('asky').onclick=()=>{$('ask').close();f()};$('askn').hidden=!f.length&&y==='OK';$('askn').onclick=()=>$('ask').close();$('ask').showModal()}
$('reset').onclick=()=>{if(!ready)return;if(D.some(d=>!start[d]))return say('The starting plan has not loaded yet');ask('Go back to the starting plan?','Every task returns to where it began. Your menus stay. You can still press Undo.','Reset tasks',()=>{const now=all(),st=D.flatMap(d=>start[d].cards.map(c=>({d,c}))),ch=[];const m=new Map(st.map(x=>[x.c.i,x]));for(const x of now){const s=m.get(x.c.i);if(!s)ch.push({i:x.c.i,b:[x.d,{...x.c}],a:null});else{m.delete(x.c.i);if(s.d!==x.d||JSON.stringify(Object.entries(s.c).sort())!==JSON.stringify(Object.entries(x.c).sort()))ch.push({i:x.c.i,b:[x.d,{...x.c}],a:[s.d,{...s.c}]})}}for(const s of m.values())ch.push({i:s.c.i,b:null,a:[s.d,{...s.c}]});run(ch)})};

/* ---------- Calendar view: a task sits at its time, and its height is its length ---------- */
const FROM=H[0]*60,TO=(H[H.length-1]+1)*60,PX=2,STEP=5,VIEW='family.week.view',cal=$('cal');
let view='cal',on=null,cg=null,calT=0,cskip=false,ptype='',placed=false;try{view=localStorage.getItem(VIEW)||'cal'}catch{}
const clock=m=>(Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0'),span=(s,e)=>clock(s)+' to '+clock(e),snap=m=>Math.round(m/STEP)*STEP;
// Where each task of a day goes. A task without a time follows the one before it for the same people, and can run past its hour when the hour is full.
function times(cards){const out=new Map(),free={};for(const h of H){const l=F.order(cards.filter(c=>c.h===h));l.forEach((c,k)=>{let s=h*60+(c.a??0);
  if(c.a==null){for(const p of c.w)s=Math.max(s,free[p]||0);for(const n of l.slice(k+1))if(n.a!=null&&[...n.w].some(p=>c.w.includes(p)))s=Math.min(s,h*60+n.a);s=Math.min(s,TO-STEP)}
  // Untimed work, school and rest only fill up their hour, so they do not push the next hour back.
  const e=c.a==null&&c.k==='rest'?Math.min(s+c.m,h*60+60):s+c.m;out.set(c.i,{s,e});for(const p of c.w)free[p]=Math.max(free[p]||0,e)})}return out}
// The changes that put a task at a time. The other tasks of that hour keep the order seen on screen, so Today and the list agree.
function at(x,{d=x.d,s,m=x.c.m,w=x.c.w}){const T=times(day[d].cards),h=Math.floor(s/60),e=s+m,same=d===x.d&&h===x.c.h;
 // A longer work, school or rest block takes in the copies of itself that it now covers.
 const eat=x.c.k==='rest'&&m>x.c.m?day[d].cards.filter(c=>c.i!==x.c.i&&c.k==='rest'&&c.t===x.c.t&&c.w===w&&T.get(c.i)?.s>=s&&T.get(c.i).e<=e):[];
 const l=F.order(day[d].cards.filter(c=>c.h===h)).filter(c=>c.i!==x.c.i&&!eat.includes(c)).sort((a,b)=>T.get(a.i).s-T.get(b.i).s);let k=l.findIndex(c=>T.get(c.i).s>=s);if(k<0)k=l.length;l.splice(k,0,x.c);
 return[...l.map((c,p)=>c===x.c?chg(x,d,{h,a:s%60,m,w,p,o:same?c.o:end(d,h)}):c.p!==p?chg({d,c},d,{p}):null).filter(Boolean),...eat.map(c=>({i:c.i,b:[d,{...c}],a:null}))]}
function setTime(i,to){const x=find(i);if(!x)return;const y={d:x.d,c:{...x.c}},moved=to.d&&to.d!==x.d,ch=at(x,to),n=ch.filter(c=>!c.a).length;run(ch);if(n)say('Joined with the later “'+y.c.t+'”');if(!moved)follow(y,{},z=>at(z,{...to,d:z.d}))}
const lanes=()=>!only,calCols=()=>lanes()?[...P].map(p=>({d:D[cur],p,t:NM[p]})):(phone()?[cur]:D.map((_,i)=>i)).map(i=>({d:D[i],p:only,t:DN[i],we:i>4}));
function calSoon(){if(!calT)calT=requestAnimationFrame(()=>{calT=0;if(!cg)drawCal()})}
function face(e,c,s,m){const h=Math.max(18,m*PX-2),t=c.a!=null||e.classList.contains('go');e.style.top=(s-FROM)*PX+'px';e.style.height=Math.min(h,(TO-s)*PX)+'px';e.classList.toggle('short',h<34);
 e.querySelector('.tx').textContent=(t&&h<36?clock(s)+' ':'')+c.t+(c.f>1?' ('+FQ[c.f]+')':'')+later(c);e.querySelector('.tm').textContent=t&&h>=36?span(s,s+m):''}
function drawCal(){const isCal=view==='cal';document.body.classList.toggle('calv',isCal);document.body.classList.toggle('lanes',isCal&&lanes());for(const v of ['cal','list'])$('v'+v).setAttribute('aria-pressed',view===v);if(!isCal||!ready)return;
 const focus=document.activeElement?.closest?.('.ev')?.dataset.i,cols=calCols(),head=el('div','ch'),body=el('div','cb'),hrs=el('div','chr'),now=new Date(),nowM=now.getHours()*60+now.getMinutes(),T={},hide=$('hide')?.checked;let loose=0;
 cal.style.setProperty('--n',cols.length);head.append(el('div'));for(const h of H){const e=el('div','',hn(h));e.style.top=(h*60-FROM)*PX+'px';hrs.append(e)}body.append(hrs);
 for(const o of cols){head.append(el('div',lanes()?'n'+o.p:o.we?'we':'',o.t));const col=el('div','col'+(o.we?' we':''));col.dataset.d=o.d;col.dataset.p=o.p;T[o.d]||=times(day[o.d].cards);
  const l=day[o.d].cards.filter(c=>c.w.includes(o.p)&&!(hide&&c.k==='rest')&&T[o.d].has(c.i)).map(c=>({c,...T[o.d].get(c.i)})).sort((a,b)=>a.s-b.s||b.e-a.e);
  // Tasks at the same time share the width. A short task counts as long enough to read.
  let group=[],till=0;const flush=()=>{const n=Math.max(0,...group.map(x=>x.k))+1;for(const x of group){x.el.style.left=x.k/n*100+'%';x.el.style.width=`calc(${100/n}% - 3px)`}group=[]};
  for(const x of l){const z=Math.max(x.e,x.s+9.5);if(group.length&&x.s>=till)flush();if(!group.length)till=0;const used=group.filter(y=>y.z>x.s).map(y=>y.k);let k=0;while(used.includes(k))k++;
   const c=x.c,e=el('button','ev '+(c.w.length>1?'team':'n'+c.w)+' '+c.k+(c.a==null?' loose':'')+(c.i===on?' on':''));e.type='button';e.dataset.i=c.i;if(c.a==null)loose++;
   const tx=el('span','tx');e.append(tx,el('span','tm'));if(c.w.length>1){const q=el('span','dots');for(const p of c.w){const u=el('u');u.style.background=['#6f8cff','#ff5c9e','#b56bff','#3fbf68'][P.indexOf(p)%4];q.append(u)}e.prepend(q)}if(CAN)e.append(el('span','grip'));
   e.title=[...c.w].map(p=>NM[p]).join(', ')+': '+c.t+later(c)+', '+span(x.s,x.e)+(c.a==null?' (time not set)':'');e.setAttribute('aria-label',e.title);face(e,c,x.s,x.e-x.s);col.append(e);group.push({z,k,el:e});till=Math.max(till,z)}
  flush();if(o.d===D[(now.getDay()+6)%7]&&nowM>FROM&&nowM<TO){const n=el('div','nowl');n.style.top=(nowM-FROM)*PX+'px';col.append(n)}body.append(col)}
 cal.replaceChildren(head,body);$('keep').hidden=!CAN||!loose;$('hint').textContent=!CAN?'':matchMedia('(pointer:coarse)').matches?'Tap a task to select it. Then drag it to a time, or drag its round handle to change how long it takes. Tap it again to edit.':'Drag a task to a time. Drag its lower edge to change how long it takes. Click it to edit, or click a space to add one.';
 if(focus)cal.querySelector('.ev[data-i="'+focus+'"]')?.focus({preventScroll:true});
 if(!placed){placed=true;const h=Math.max(6,Math.min(20,now.getHours()));$('main').scrollTop=cal.offsetTop+(h*60-FROM)*PX-20}}
function calMove(){const o=cg,m=$('main'),dy=(o.y-o.y0+m.scrollTop-o.sc)/PX;
 if(o.size){o.m=Math.max(STEP,Math.min(TO-o.s0,snap(o.s0+o.m0+dy)-o.s0))}else{o.s=Math.max(FROM,Math.min(Math.max(FROM,TO-o.len),snap(o.s0+dy)));
  const c=[...cal.querySelectorAll('.col')].find(c=>{const r=c.getBoundingClientRect();return o.x>=r.left&&o.x<r.right});if(c&&(!lanes()||o.c.w.length===1))o.col=c}
 for(const e of cal.querySelectorAll('.ev[data-i="'+o.i+'"]')){e.classList.add('go');face(e,o.c,o.size?o.s0:o.s,o.size?o.m:o.len);if(o.col&&o.col!==o.from){e.style.transform=`translateX(${o.col.getBoundingClientRect().left-o.from.getBoundingClientRect().left}px)`}else e.style.transform=''}}
function calScroll(){if(!cg?.live)return;const r=$('main').getBoundingClientRect(),up=r.top+70-cg.y,dn=cg.y-r.bottom+36,v=up>0&&cg.y<cg.y0?-Math.min(9,1+up/6):dn>0&&cg.y>cg.y0?Math.min(9,1+dn/6):0;if(v){$('main').scrollTop+=v;calMove()}requestAnimationFrame(calScroll)}
function calEnd(ok){const o=cg;if(!o)return;cg=null;document.body.classList.remove('dragging2');if(o.live){cskip=true;setTimeout(()=>cskip=false);
  if(ok){if(o.size){if(o.m!==o.m0)setTime(o.i,{s:o.s0,m:o.m})}else{const to={s:o.s},c=o.col!==o.from&&o.col;if(c)lanes()?to.w=c.dataset.p:to.d=c.dataset.d;if(c||o.s!==o.s0)setTime(o.i,to)}}}drawCal()}
cal.addEventListener('pointerdown',e=>{ptype=e.pointerType;const v=e.target.closest('.ev');if(!v||!CAN||!ready||e.button||cg)return;const i=v.dataset.i;if(ptype==='touch'&&i!==on)return;
 const x=find(i);if(!x)return;const t=times(day[x.d].cards).get(i),from=v.closest('.col');cg={i,c:x.c,id:e.pointerId,size:!!e.target.closest('.grip'),x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,sc:$('main').scrollTop,s0:t.s,s:t.s,m0:t.e-t.s,m:t.e-t.s,len:t.e-t.s,from,col:from};cal.setPointerCapture(e.pointerId)});
cal.addEventListener('pointermove',e=>{if(!cg||e.pointerId!==cg.id)return;cg.x=e.clientX;cg.y=e.clientY;if(!cg.live){if(Math.hypot(cg.x-cg.x0,cg.y-cg.y0)<5)return;cg.live=true;hush();document.body.classList.add('dragging2');requestAnimationFrame(calScroll)}calMove()});
cal.addEventListener('pointerup',e=>{if(cg?.id!==e.pointerId)return;const o=cg;calEnd(true);if(!o.live){cskip=true;setTimeout(()=>cskip=false);edit(o.i)}});cal.addEventListener('pointercancel',()=>calEnd(false));
cal.addEventListener('click',e=>{if(cskip||!CAN||!ready)return;const v=e.target.closest('.ev'),c=e.target.closest('.col');if(v){if(ptype==='touch'&&e.detail&&on!==v.dataset.i){on=v.dataset.i;drawCal()}else edit(v.dataset.i);return}
 if(on){on=null;drawCal();return}if(c){const s=Math.min(TO-15,Math.floor((FROM+(e.clientY-c.getBoundingClientRect().top)/PX)/15)*15);edit(null,c.dataset.d,Math.floor(s/60),s%60,c.dataset.p)}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&cg)calEnd(false)});
for(const v of ['cal','list'])$('v'+v).onclick=()=>{view=v;on=null;if(sel)pick(null);hush();try{localStorage.setItem(VIEW,v)}catch{}placed=false;drawCal()};
$('keep').onclick=()=>ask('Set every time as shown?','Tasks with a dashed edge have no time yet. This gives each one the time where it sits now, on all seven days. You can still drag them, or press Undo.','Set the times',()=>run(D.flatMap(d=>{const T=times(day[d].cards);return day[d].cards.filter(c=>c.a==null&&T.has(c.i)).map(c=>{const{s,e}=T.get(c.i),h=Math.floor(s/60);return chg({d,c},d,{h,a:s%60,m:e-s,...(h!==c.h&&{p:null})})})})));

// A3 page: one bullet per person per hour, team tasks on their own line.
async function font(doc,f,n){try{const b=new Uint8Array(await(await fetch(f)).arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));doc.addFileToVFS(f,btoa(s));doc.addFont(f,'Fred',n);return true}catch{return false}}
async function makePdf(){const doc=new jspdf.jsPDF({unit:'mm',format:'a3'}),ok=await font(doc,'fredoka-400.ttf','normal')&&await font(doc,'fredoka-600.ttf','bold'),fam=ok?'Fred':'helvetica',tx=s=>ok?s:s.replace(/[‘’]/g,"'");
 const col=Object.fromEntries([...P].map((p,i)=>[p,[[23,48,143],[176,16,82],[109,34,173],[20,105,47]][i%4]])),X=17,W=(297-X-5)/7,top=27.4,bot=415,mh=5.4;let fs=10.5,rows,lh;
 const parts=(d,h)=>{const l=inCell(d,h),o=[];const f=c=>(tm(c)?tm(c)+' ':'')+c.t+(c.f>1?' ('+FQ[c.f]+')':'')+later(c);for(const p of P){const q=l.filter(c=>c.w===p);if(q.length)o.push({w:p,t:q.map(f).join(' · '),q:q.every(c=>c.k==='rest')})}for(const c of l.filter(c=>c.w.length>1))o.push({w:c.w,t:f(c)});return o};
 for(;fs>5;fs-=.05){lh=fs*.3528*1.06;doc.setFont(fam,'normal');doc.setFontSize(fs);rows=H.map(h=>{const c=D.map(d=>parts(d,h).map(p=>({...p,l:doc.splitTextToSize(tx(p.t),W-4.7-(p.w.length-1)*2)})));return{h,c,H:Math.max(...c.map(x=>x.reduce((a,p)=>a+p.l.length,0)),1)*lh+1.1}});if(rows.reduce((a,r)=>a+r.H+.7,0)+4*(mh+.7)<=bot-top)break}
 const extra=Math.max(0,(bot-top-rows.reduce((a,r)=>a+r.H+.7,0)-4*(mh+.7))/rows.length);
 doc.setFillColor(43,47,119);doc.roundedRect(5,5,287,12,3,3,'F');doc.setTextColor(255);doc.setFont(fam,'bold');doc.setFontSize(20);doc.text(OWN?'My week':'Our week',11,13.4);doc.setFillColor(255);doc.roundedRect(184,6.7,103,8.6,2.5,2.5,'F');doc.setFontSize(12);[...P].forEach((p,i)=>{doc.setFillColor(...col[p]);doc.circle(190+i*25,11,1.5,'F');doc.setTextColor(...col[p]);doc.text(NM[p],193+i*25,12.5)});
 D.forEach((d,i)=>{doc.setFillColor(...(i>4?[247,220,174]:[227,230,245]));doc.rect(X+i*W,18.6,W-.8,7.3,'F');doc.setTextColor(34,38,74);doc.setFontSize(12.5);doc.text(DN[i],X+i*W+W/2,23.7,{align:'center'})});
 let y=top;for(const r of rows){const rh=r.H+extra;doc.setFont(fam,'bold');doc.setFontSize(11);doc.setTextColor(34,38,74);doc.text(hn(r.h),5,y+3.9);
  r.c.forEach((ps,i)=>{doc.setFillColor(...(i>4?[255,246,228]:[245,246,251]));doc.rect(X+i*W,y,W-.8,rh,'F');let ty=y+.5+lh*.78;for(const p of ps){[...p.w].forEach((w,k)=>{doc.setFillColor(...col[w]);doc.circle(X+i*W+1.8+k*2,ty-lh*.27,.85,'F')});doc.setFont(fam,'normal');doc.setFontSize(fs);const c=p.w.length>1?[34,38,74]:col[p.w];doc.setTextColor(...(p.q?c.map(v=>Math.round(v+(255-v)*.35)):c));for(const s of p.l){doc.text(s,X+i*W+3.4+(p.w.length-1)*2,ty);ty+=lh}}});y+=rh+.7;
  const m=MENU[r.h];if(m){doc.setFont(fam,'bold');doc.setFontSize(8.5);doc.setTextColor(138,90,0);doc.text('Menu',5,y+3.9);doc.setDrawColor(224,182,92);doc.setLineWidth(.3);D.forEach((d,i)=>{doc.setFillColor(255,253,246);doc.rect(X+i*W,y,W-.8,mh,'FD');const v=F.dish(day[d].menu,m[0]);if(v){let z=9.5;doc.setFont(fam,'normal');doc.setFontSize(z);while(doc.getTextWidth(v)>W-3&&z>5)doc.setFontSize(z-=.3);doc.setTextColor(34,38,74);doc.text(tx(v),X+i*W+1.2,y+3.8)}});y+=mh+.7}}
 return{doc,fs}}
// The PDF maker is large, so it loads only when asked for.
const loadPdf=()=>window.jspdf?Promise.resolve():new Promise((ok,no)=>{const s=el('script');s.src='jspdf.js';s.onload=ok;s.onerror=no;document.head.append(s)});
let made=null;$('pdf').onclick=async()=>{if(!ready)return;const b=$('pdf');
 // Safari shares a file only straight from a tap, so the first tap makes it and the second one opens the share sheet.
 if(made){const f=made;made=null;b.textContent='A3 PDF';try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')say('The PDF could not be shared. Try again')}return}
 say('Making the PDF…');try{await loadPdf();const{doc}=await makePdf(),f=new File([doc.output('blob')],'Our week (A3).pdf',{type:'application/pdf'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){made=f;b.textContent='Save or print';say('Ready')}
  else{const a=el('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);say('PDF saved. Print it at A3')}}catch{say('The PDF could not be made. Check the internet and try again')}};
const clone=o=>JSON.parse(JSON.stringify(o)),load=d=>{const n=F.get('days/'+d)||{};day[d]={...n,cards:(n.cards||[]).filter(c=>CAN||!OWN||c.w.includes(OWN)),menu:n.menu||{}}};
const loadStart=()=>{for(const d of D){const n=F.get('start/'+d);if(n)start[d]=clone(n)}};
// Someone else changed the plan: show it, without touching a card being dragged.
function changed(names){let any=false;for(const n of names){const [k,d]=n.split('/');if(k==='days'&&D.includes(d)){load(d);paint(d);any=true}if(k==='start')loadStart()}if(any){if(sel&&!find(sel))pick(null);totals()}}
const css=el('style');css.textContent=[...P].map((p,i)=>`.n${p}{--c:var(--p${i%4});--b:var(--b${i%4})}`).join('');document.head.append(css);
document.body.classList.toggle('view',!CAN);if(!CAN)$('state').textContent=OWN?'':'Tap a name to see one person';if(OWN){$('reset').hidden=true;document.title='My week';document.querySelector('h1').textContent='My week'}
if(view==='cal'&&phone()&&F.me)only=F.me.id;D.forEach(load);loadStart();ready=true;totals();build();if(CAN)say('');F.on(changed);addEventListener('pagehide',()=>F.off?.(changed));
}
