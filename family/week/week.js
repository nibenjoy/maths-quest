// The week planner: one-hour rows, seven days, every task a card. Parents move cards; children look.
{
const $=i=>document.getElementById(i),F=parent.Family,P=F.people.map(p=>p.id).join(''),NM=Object.fromEntries(F.people.map(p=>[p.id,p.name])),KIDS=F.people.filter(p=>p.kid).map(p=>p.id),PAIR=KIDS.length===2?KIDS.join(''):'',CAN=F.can('days/mon'),D=['mon','tue','wed','thu','fri','sat','sun'],DN=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const H=[...Array(17)].map((_,i)=>i+5),MENU={7:['b','Breakfast'],12:['l','Lunch'],15:['s','Snack'],19:['d','Dinner']},FQ={2:'2nd week',4:'monthly'};
const hn=h=>(h%12||12)+(h<12?' am':' pm'),tm=c=>c.a==null?'':(c.h%12||12)+':'+String(c.a).padStart(2,'0');
let day={},start={},ready=false,sel=null,undo=[],redo=[],cur=(new Date().getDay()+6)%7,only='',dirty=new Set(),editing=null;
const all=()=>D.flatMap(d=>day[d]?.cards.map(c=>({d,c}))||[]),find=i=>all().find(x=>x.c.i===i);
const rank=c=>c.w.length>1?10+P.indexOf(c.w[0]):P.indexOf(c.w),inCell=(d,h)=>{const l=day[d].cards.filter(c=>c.h===h).sort((a,b)=>rank(a)-rank(b)||a.o-b.o),out=l.filter(c=>c.p!=null).sort((a,b)=>a.p-b.p);
 // Default order is by person. Cards placed by hand (p) keep their place, and any other card joins its person's group.
 if(!out.length)return l;for(const c of l)if(c.p==null){let k=out.length;while(k&&rank(out[k-1])>rank(c))k--;out.splice(k,0,c)}return out};
const say=t=>$('state').textContent=t,nid=()=>'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const sortW=w=>[...P].filter(p=>w.includes(p)).join('');

function card(c){const e=el('button','card '+(c.w.length>1?'team':'n'+c.w)+' '+c.k);e.dataset.i=c.i;e.type='button';
 if(c.w.length>1){const s=el('span','dots');for(const p of c.w){const u=el('u');u.style.background=['#6f8cff','#ff5c9e','#b56bff','#3fbf68'][P.indexOf(p)%4];s.append(u)}e.append(s);e.title=[...c.w].map(p=>NM[p]).join(', ')+' together'}
 if(c.a!=null)e.append(el('i','',tm(c)+' '));e.append(c.t);if(c.f>1)e.append(el('small','',' ('+FQ[c.f]+')'));
 e.setAttribute('aria-label',[...c.w].map(p=>NM[p]).join(' and ')+': '+(tm(c)+' '+c.t).trim());
 if(only&&!c.w.includes(only)||$('hide')?.checked&&c.k==='rest')e.classList.add('off');if(c.i===sel)e.classList.add('sel');return e}
function cell(d,h){const e=$('k'+d+h);if(!e)return;const put=e.lastElementChild;e.replaceChildren(...inCell(d,h).map(card),put);put.textContent=sel?'Place here':'+ Add';put.setAttribute('aria-label',(sel?'Place here, ':'Add task, ')+DN[D.indexOf(d)]+' '+hn(h))}
function build(){const g=$('grid');g.replaceChildren(el('div','dh'));D.forEach((d,i)=>g.append(el('div','dh'+(i>4?' we':''),DN[i])));
 for(const h of H){g.append(el('div','hr',hn(h)));D.forEach((d,i)=>{const c=el('div','cell'+(i>4?' we':''));c.id='k'+d+h;c.dataset.d=d;c.dataset.h=h;const b=el('button','put');b.type='button';c.append(b);g.append(c)});
  if(MENU[h]){g.append(el('div','hr mn','Menu'));D.forEach(d=>{const w=el('div','mc');w.dataset.md=d;const i=el('input','menu');i.id='m'+d+MENU[h][0];i.placeholder=MENU[h][1];i.setAttribute('aria-label',MENU[h][1]+' menu, '+DN[D.indexOf(d)]);i.maxLength=100;i.readOnly=!CAN;i.onchange=()=>setMenu(d,MENU[h][0],i.value.trim());w.append(i);g.append(w)})}}
 g.hidden=false;$('load').hidden=true;showDay();D.forEach(paint)}
function paint(d){H.forEach(h=>cell(d,h));for(const k in MENU){const i=$('m'+d+MENU[k][0]);if(i&&document.activeElement!==i)i.value=day[d].menu?.[MENU[k][0]]||''}}
function showDay(){document.querySelectorAll('.cell,.mc').forEach(e=>e.classList.toggle('show',(e.dataset.d||e.dataset.md)===D[cur]));$('days').replaceChildren(...D.map((d,i)=>{const b=el('button',i>4?'we':'',DN[i].slice(0,3));b.dataset.tab=i;b.setAttribute('aria-pressed',i===cur);b.onclick=()=>{cur=i;showDay()};return b}))}
const dur=m=>{m=Math.round(m);return (m>=60?Math.floor(m/60)+' h ':'')+(m%60?m%60+' min':'')||'0 min'};
function totals(){const s={};for(const p of P){const j=all().filter(x=>x.c.k==='job'&&x.c.w.includes(p));s[p]={n:j.length,m:j.reduce((a,x)=>a+x.c.m/(x.c.f||1),0)}}
 const hid=$('hide')?.checked,t=$('tot');t.replaceChildren(...[...P].map(p=>{const b=el('button','n'+p);b.type='button';b.append(el('b','',NM[p]),s[p].n+' jobs, '+dur(s[p].m));b.title='Show only '+NM[p];b.setAttribute('aria-pressed',only===p);b.onclick=()=>{only=only===p?'':p;D.forEach(paint);totals()};return b}));
 const [x,y]=KIDS,nx=NM[x],ny=NM[y],g=PAIR?Math.round(s[x].m-s[y].m):0,n=PAIR?s[x].n-s[y].n:0,e=el('span','',!PAIR?'':!g&&!n?nx+' and '+ny+' are even':g?(g>0?nx:ny)+' has '+dur(Math.abs(g))+' more':'Same minutes, '+(n>0?nx:ny)+' has '+Math.abs(n)+' more job'+(Math.abs(n)>1?'s':''));e.id='even';
 const l=el('label'),c=el('input');c.type='checkbox';c.id='hide';c.checked=!!hid;c.onchange=()=>D.forEach(paint);l.append(c,'Hide work, school and rest');t.append(e,l)}
function dock(){const k=$('dock'),x=sel&&find(sel),r=$('tot').getBoundingClientRect();k.style.top=innerWidth>760?r.top+'px':'';k.style.minHeight=innerWidth>760?r.height+'px':'';k.replaceChildren(el('p','',x?x.c.t+': press “Place here” in any hour, or give it to':'Drop on an hour below, or on a person:'));
 for(const w of [...P,...(PAIR?[PAIR]:[])]){const b=el('button',w.length>1?'':'n'+w,w.length>1?[...w].map(p=>NM[p]).join(' + '):NM[w]);if(w.length<2)b.dataset.w=w;b.dataset.give=w;b.onclick=()=>give(sel,w);k.append(b)}
 for(const [t,a,f] of [['Edit','',()=>edit(sel)],['Copy','copy',()=>copy(sel)],['Delete','del',()=>del(sel)],['Done','',()=>pick(null)]]){const b=el('button',a?'':'tapo'+(t==='Done'?' fin':''),t);if(a)b.dataset.act=a;b.onclick=f;k.append(b)}}
function pick(i){sel=i;document.body.classList.toggle('pick',!!i);D.forEach(paint);if(i){dock();if(innerWidth<=760)document.querySelector('.card.sel')?.scrollIntoView({block:'center'})}}

// Every change is a list of {i, b:[day,card]|null, a:[day,card]|null}, or a menu change, so undo touches only what changed.
function put(ch,side){hush();const ds=new Set();for(const x of ch){if(x.menu){day[x.d].menu={...day[x.d].menu,[x.menu]:x[side]};ds.add(x.d);continue}
  for(const d of D){const n=day[d].cards.findIndex(c=>c.i===x.i);if(n>=0){day[d].cards.splice(n,1);ds.add(d)}}
  const v=x[side];if(v){day[v[0]].cards.push({...v[1]});ds.add(v[0])}}
 for(const d of ds){dirty.add(d);paint(d)}totals();if(sel&&!find(sel))pick(null);save()}
function run(ch){if(!ready||!ch.length)return;undo.push(ch);if(undo.length>100)undo.shift();redo=[];put(ch,'a');btn()}
function btn(){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
$('undo').onclick=()=>{const c=undo.pop();if(c){redo.push(c);put([...c].reverse(),'b');btn()}};$('redo').onclick=()=>{const c=redo.pop();if(c){undo.push(c);put(c,'a');btn()}};
const chg=(x,d,n)=>({i:x.c.i,b:[x.d,{...x.c}],a:[d,{...x.c,...n}]});
const end=(d,h)=>Math.max(0,...day[d].cards.filter(c=>c.h===h).map(c=>c.o))+1;
function move(i,d,h,before){const x=find(i);if(!x)return;if(x.d===d&&x.c.h===h){if(before===i)return;const l=inCell(d,h),from=l.findIndex(c=>c.i===i),to=before?l.findIndex(c=>c.i===before):l.length-1;if(to<0||to===from)return;const [m]=l.splice(from,1);l.splice(to,0,m);run(l.map((c,k)=>({c,k})).filter(({c,k})=>c.p!==k).map(({c,k})=>chg({d,c},d,{p:k})));return}
 let o=end(d,h);if(before&&before!==i){const y=find(before)?.c;if(y&&y.w===x.c.w){const l=inCell(d,h).filter(c=>c.w===y.w&&c.i!==i),n=l.findIndex(c=>c.i===before);o=n?(l[n-1].o+y.o)/2:y.o-1}}
 const n={h,o,p:null};if(h!==x.c.h)n.a=null;const y={d:x.d,c:{...x.c}};run([chg(x,d,n)]);if(d===y.d&&h!==y.c.h)follow(y,{h,a:null,p:null})}
function give(i,w){const x=find(i);if(sel)pick(null);if(x&&x.c.w!==w){const y={d:x.d,c:{...x.c}};run([chg(x,x.d,{w})]);follow(y,{w})}}
function copy(i){const x=find(i);if(!x)return;const c={...x.c,i:nid(),o:x.c.o+.01};run([{i:c.i,b:null,a:[x.d,c]}]);pick(c.i);say('Copied. Now place the copy')}
function del(i){const x=find(i);if(x){const y={d:x.d,c:{...x.c}};run([{i,b:[x.d,{...x.c}],a:null}]);follow(y,null)}}
function setMenu(d,k,v){const b=day[d].menu?.[k]||'';if(b!==v)run([{menu:k,d,b,a:v}])}

// The host page saves to the family store, keeps a copy on the device and tries again when offline.
function save(){for(const d of dirty)F.set('days/'+d,{...F.get('days/'+d),cards:day[d].cards,menu:day[d].menu||{}},changed);dirty.clear();say('')}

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
function follow(x,n){const same=all().filter(y=>y.d!==x.d&&y.c.i!==x.c.i&&y.c.t===x.c.t&&y.c.w===x.c.w&&y.c.h===x.c.h);hush();if(!same.length)return;const ds=same.map(y=>DN[D.indexOf(y.d)].slice(0,3)).join(', ');
 $('moret').textContent=(n?'Changed on ':'Deleted on ')+DN[D.indexOf(x.d)]+' only.';$('morey').textContent='Do the same on '+ds;$('more').hidden=false;hushT=setTimeout(hush,15000);
 $('morey').onclick=()=>{hush();run(same.map(y=>find(y.c.i)).filter(Boolean).map(y=>n?chg(y,y.d,n.h!=null&&n.h!==y.c.h?{...n,p:null,o:end(y.d,n.h)}:n):{i:y.c.i,b:[y.d,{...y.c}],a:null}))}}
$('moren').onclick=hush;
$('grid').addEventListener('click',e=>{if(skip||!CAN||!ready)return;const c=e.target.closest('.card'),p=e.target.closest('.put');if(c&&e.detail===2)edit(c.dataset.i);else if(c)pick(sel===c.dataset.i?null:c.dataset.i);else if(p||sel&&e.target.closest('.cell')){const k=e.target.closest('.cell');if(sel){move(sel,k.dataset.d,+k.dataset.h);pick(null)}else edit(null,k.dataset.d,+k.dataset.h)}});
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.target.matches('input,select'))return;if(e.key==='Escape'){if(g)drop(false);else pick(null)}else if((e.key==='Delete'||e.key==='Backspace')&&sel){e.preventDefault();del(sel)}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}else if(e.ctrlKey&&e.key==='y'){e.preventDefault();$('redo').click()}});

const opt=(v,t)=>{const o=el('option','',t);o.value=v;return o};
$('ed2').append(...D.map((d,i)=>opt(d,DN[i])));$('eh').append(...H.map(h=>opt(h,hn(h))));$('ea').append(opt('','None'),...[...Array(12)].map((_,i)=>opt(i*5,i*5+' past')));
$('ew').append(...[...P].map(p=>{const l=el('label','n'+p),c=el('input');c.type='checkbox';c.id='w'+p;l.append(c,NM[p]);return l}));
function fill(v){$('et').value=v.t;for(const p of P)$('w'+p).checked=v.w.includes(p);$('ed2').value=v.d;$('eh').value=v.h;$('ea').value=v.a??'';$('em').value=v.m;$('ek').value=v.k;$('ef').value=v.f||1}
function read(){const w=[...P].filter(p=>$('w'+p).checked).join('');if(!w){say('Choose at least one person');$('w'+P[0]).focus();return}if(!$('edf').reportValidity())return;const t=$('et').value.trim();if(!t)return;return{d:$('ed2').value,n:{t,w,h:+$('eh').value,a:$('ea').value===''?null:+$('ea').value,m:+$('em').value,k:$('ek').value,f:+$('ef').value}}}
function edit(i,d,h){if(!ready)return;const x=i&&find(i);editing=x?i:null;if(sel)pick(null);$('edh').textContent=x?'Edit task':'Add a task';fill(x?{...x.c,d:x.d}:{t:'',w:only||'',d,h,m:10,k:'job'});for(const b of ['esp','eall','edel'])$(b).hidden=!x;$('ed').showModal();if(!x)$('et').focus()}
const done=()=>{$('ed').close();editing=null};
const change=(r)=>{const x=editing&&find(editing);if(x)return chg(x,r.d,{...r.n,p:x.d===r.d&&x.c.h===r.n.h?x.c.p??null:null,o:x.d===r.d&&x.c.h===r.n.h?x.c.o:end(r.d,r.n.h)});const i=nid();return{i,b:null,a:[r.d,{i,...r.n,o:end(r.d,r.n.h)}]}};
$('edf').onsubmit=e=>{e.preventDefault();const r=read();if(r){const x=editing&&find(editing),y=x&&{d:x.d,c:{...x.c}};run([change(r)]);done();if(y&&y.d===r.d){const n={};for(const k in r.n)if((r.n[k]??null)!==(y.c[k]??(k==='f'?1:null)))n[k]=r.n[k];if(Object.keys(n).length)follow(y,n)}}};$('ex').onclick=done;$('edel').onclick=()=>{del(editing);done()};
$('esp').onclick=()=>{const r=read();if(!r)return;const q=r.n.t.split(',').map(s=>s.trim()).filter(Boolean);if(q.length<2){say('Add commas between the parts first');return}const c=change(r),m=Math.max(1,Math.floor(r.n.m/q.length)),cap=s=>s[0].toUpperCase()+s.slice(1);
 const first=c.a[1],out=q.map((t,k)=>{const n={...first,t:cap(t),m:k?m:Math.max(1,r.n.m-m*(q.length-1)),o:first.o+k*.01};if(k){n.i=nid()+k;n.a=null}return k?{i:n.i,b:null,a:[r.d,n]}:{...c,a:[r.d,n]}});run(out);done()};
$('eall').onclick=()=>{const r=read();if(!r)return;const out=[change(r)];for(const d of D)if(d!==r.d&&!day[d].cards.some(c=>c.h===r.n.h&&c.w===r.n.w&&c.t===r.n.t)){const i=nid()+d;out.push({i,b:null,a:[d,{i,...r.n,o:end(d,r.n.h)}]})}run(out);done()};
function ask(h,p,y,f){$('askh').textContent=h;$('askp').textContent=p;$('asky').textContent=y;$('asky').onclick=()=>{$('ask').close();f()};$('askn').hidden=!f.length&&y==='OK';$('askn').onclick=()=>$('ask').close();$('ask').showModal()}
$('reset').onclick=()=>{if(!ready)return;if(D.some(d=>!start[d]))return say('The starting plan has not loaded yet');ask('Go back to the starting plan?','Every task returns to where it began. Your menus stay. You can still press Undo.','Reset tasks',()=>{const now=all(),st=D.flatMap(d=>start[d].cards.map(c=>({d,c}))),ch=[];const m=new Map(st.map(x=>[x.c.i,x]));for(const x of now){const s=m.get(x.c.i);if(!s)ch.push({i:x.c.i,b:[x.d,{...x.c}],a:null});else{m.delete(x.c.i);if(s.d!==x.d||JSON.stringify(Object.entries(s.c).sort())!==JSON.stringify(Object.entries(x.c).sort()))ch.push({i:x.c.i,b:[x.d,{...x.c}],a:[s.d,{...s.c}]})}}for(const s of m.values())ch.push({i:s.c.i,b:null,a:[s.d,{...s.c}]});run(ch)})};

// A3 page: one bullet per person per hour, team tasks on their own line.
async function font(doc,f,n){try{const b=new Uint8Array(await(await fetch(f)).arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));doc.addFileToVFS(f,btoa(s));doc.addFont(f,'Fred',n);return true}catch{return false}}
async function makePdf(){const doc=new jspdf.jsPDF({unit:'mm',format:'a3'}),ok=await font(doc,'fredoka-400.ttf','normal')&&await font(doc,'fredoka-600.ttf','bold'),fam=ok?'Fred':'helvetica',tx=s=>ok?s:s.replace(/[‘’]/g,"'");
 const col=Object.fromEntries([...P].map((p,i)=>[p,[[23,48,143],[176,16,82],[109,34,173],[20,105,47]][i%4]])),X=17,W=(297-X-5)/7,top=27.4,bot=415,mh=5.4;let fs=10.5,rows,lh;
 const parts=(d,h)=>{const l=inCell(d,h),o=[];const f=c=>(tm(c)?tm(c)+' ':'')+c.t+(c.f>1?' ('+FQ[c.f]+')':'');for(const p of P){const q=l.filter(c=>c.w===p);if(q.length)o.push({w:p,t:q.map(f).join(' · '),q:q.every(c=>c.k==='rest')})}for(const c of l.filter(c=>c.w.length>1))o.push({w:c.w,t:f(c)});return o};
 for(;fs>5;fs-=.05){lh=fs*.3528*1.06;doc.setFont(fam,'normal');doc.setFontSize(fs);rows=H.map(h=>{const c=D.map(d=>parts(d,h).map(p=>({...p,l:doc.splitTextToSize(tx(p.t),W-4.7-(p.w.length-1)*2)})));return{h,c,H:Math.max(...c.map(x=>x.reduce((a,p)=>a+p.l.length,0)),1)*lh+1.1}});if(rows.reduce((a,r)=>a+r.H+.7,0)+4*(mh+.7)<=bot-top)break}
 const extra=Math.max(0,(bot-top-rows.reduce((a,r)=>a+r.H+.7,0)-4*(mh+.7))/rows.length);
 doc.setFillColor(43,47,119);doc.roundedRect(5,5,287,12,3,3,'F');doc.setTextColor(255);doc.setFont(fam,'bold');doc.setFontSize(20);doc.text('Our week',11,13.4);doc.setFillColor(255);doc.roundedRect(184,6.7,103,8.6,2.5,2.5,'F');doc.setFontSize(12);[...P].forEach((p,i)=>{doc.setFillColor(...col[p]);doc.circle(190+i*25,11,1.5,'F');doc.setTextColor(...col[p]);doc.text(NM[p],193+i*25,12.5)});
 D.forEach((d,i)=>{doc.setFillColor(...(i>4?[247,220,174]:[227,230,245]));doc.rect(X+i*W,18.6,W-.8,7.3,'F');doc.setTextColor(34,38,74);doc.setFontSize(12.5);doc.text(DN[i],X+i*W+W/2,23.7,{align:'center'})});
 let y=top;for(const r of rows){const rh=r.H+extra;doc.setFont(fam,'bold');doc.setFontSize(11);doc.setTextColor(34,38,74);doc.text(hn(r.h),5,y+3.9);
  r.c.forEach((ps,i)=>{doc.setFillColor(...(i>4?[255,246,228]:[245,246,251]));doc.rect(X+i*W,y,W-.8,rh,'F');let ty=y+.5+lh*.78;for(const p of ps){[...p.w].forEach((w,k)=>{doc.setFillColor(...col[w]);doc.circle(X+i*W+1.8+k*2,ty-lh*.27,.85,'F')});doc.setFont(fam,'normal');doc.setFontSize(fs);const c=p.w.length>1?[34,38,74]:col[p.w];doc.setTextColor(...(p.q?c.map(v=>Math.round(v+(255-v)*.35)):c));for(const s of p.l){doc.text(s,X+i*W+3.4+(p.w.length-1)*2,ty);ty+=lh}}});y+=rh+.7;
  const m=MENU[r.h];if(m){doc.setFont(fam,'bold');doc.setFontSize(8.5);doc.setTextColor(138,90,0);doc.text('Menu',5,y+3.9);doc.setDrawColor(224,182,92);doc.setLineWidth(.3);D.forEach((d,i)=>{doc.setFillColor(255,253,246);doc.rect(X+i*W,y,W-.8,mh,'FD');const v=day[d].menu?.[m[0]];if(v){let z=9.5;doc.setFont(fam,'normal');doc.setFontSize(z);while(doc.getTextWidth(v)>W-3&&z>5)doc.setFontSize(z-=.3);doc.setTextColor(34,38,74);doc.text(tx(v),X+i*W+1.2,y+3.8)}});y+=mh+.7}}
 return{doc,fs}}
// The PDF maker is large, so it loads only when asked for.
const loadPdf=()=>window.jspdf?Promise.resolve():new Promise((ok,no)=>{const s=el('script');s.src='jspdf.js';s.onload=ok;s.onerror=no;document.head.append(s)});
let made=null;$('pdf').onclick=async()=>{if(!ready)return;const b=$('pdf');
 // Safari shares a file only straight from a tap, so the first tap makes it and the second one opens the share sheet.
 if(made){const f=made;made=null;b.textContent='A3 PDF';try{await navigator.share({files:[f]})}catch(e){if(e.name!=='AbortError')say('The PDF could not be shared. Try again')}return}
 say('Making the PDF…');try{await loadPdf();const{doc}=await makePdf(),f=new File([doc.output('blob')],'Our week (A3).pdf',{type:'application/pdf'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){made=f;b.textContent='Save or print';say('Ready')}
  else{const a=el('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);say('PDF saved. Print it at A3')}}catch{say('The PDF could not be made. Check the internet and try again')}};
const clone=o=>JSON.parse(JSON.stringify(o)),load=d=>{const n=F.get('days/'+d)||{};day[d]={...n,cards:n.cards||[],menu:n.menu||{}}};
const loadStart=()=>{for(const d of D){const n=F.get('start/'+d);if(n)start[d]=clone(n)}};
// Someone else changed the plan: show it, without touching a card being dragged.
function changed(names){let any=false;for(const n of names){const [k,d]=n.split('/');if(k==='days'&&D.includes(d)){load(d);paint(d);any=true}if(k==='start')loadStart()}if(any){if(sel&&!find(sel))pick(null);totals()}}
const css=el('style');css.textContent=[...P].map((p,i)=>`.n${p}{--c:var(--p${i%4});--b:var(--b${i%4})}`).join('');document.head.append(css);
document.body.classList.toggle('view',!CAN);if(!CAN)$('state').textContent='Tap a name to see one person';
D.forEach(load);loadStart();ready=true;totals();build();if(CAN)say('');F.on(changed);addEventListener('pagehide',()=>F.off?.(changed));
}
