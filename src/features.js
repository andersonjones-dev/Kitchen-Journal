// Extras: ingredient nicknames, household measures, occasion menus, cooked-it notes, hands-free cooking.
// Starter list of common names. The family can add more in Kitchen stock.
const SYN0=[['cumin','jeera','jeerige'],['turmeric','haldi','arishina'],['coriander','dhania','cilantro','kothimbir','kottambari'],['chilli','chili','mirch','menasinakayi'],['wheat flour','atta'],['gram flour','besan','chickpea flour'],['yogurt','yoghurt','curd','dahi','mosaru'],['fenugreek','methi','menthya'],['mustard','rai','sarson','sasive'],['asafoetida','hing','hingu'],['cardamom','elaichi','elakki'],['clove','laung','lavang','lavanga'],['cinnamon','dalchini','chakke'],['black pepper','kali mirch','kari menasu'],['tamarind','imli','hunase'],['lemon','lime','nimbu','nimbe'],['onion','pyaz','pyaaz','eerulli'],['potato','aloo','alugadde'],['cauliflower','gobi','gobhi'],['tomato','tamatar'],['ginger','adrak','shunti'],['garlic','lehsun','lasun','bellulli'],['coconut','nariyal','thengai','tenginakayi'],['salt','namak','uppu'],['sugar','cheeni','shakkar','sakkare'],['jaggery','gur','gud','bella'],['curry leaves','curry leaf','kadi patta','kari bevu'],['sesame','til','ellu'],['toor dal','arhar','tur dal','togari bele'],['chickpeas','chana','kadle','kadale'],['peanuts','groundnut','moongphali','kadlekai'],['ghee','tuppa'],['oil','tel','enne'],['rice','chawal','akki'],['milk','doodh','haalu'],['water','paani','neeru']];
const termsOf=k=>(st.terms||[]).filter(t=>t.kind===k&&(!t.cb||t.cb===st.cur));
let _sg=null,_sk='';const _re={};
function synGroups(){
 const nk=st.cur+'|'+termsOf('nick').map(t=>t.n+'='+t.v).join(',');
 if(_sg&&_sk===nk)return _sg;
 const g=SYN0.map(a=>a.slice());
 termsOf('nick').forEach(t=>{const w=(t.n||'').toLowerCase().trim(),m=(t.v||'').toLowerCase().trim();if(!w||!m)return;const x=g.find(a=>a.includes(m)||a.includes(w));if(x){if(!x.includes(w))x.push(w);if(!x.includes(m))x.push(m)}else g.push([m,w])});
 _sg=g;_sk=nk;return g}
function wordIn(text,w){const re=_re[w]||(_re[w]=new RegExp('(^|[^a-z0-9])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^a-z0-9])','i'));return re.test(text)}
function expandQ(q){q=(q||'').toLowerCase().trim();if(!q)return[];const out=new Set([q]);synGroups().forEach(g=>{if(g.includes(q))g.forEach(w=>out.add(w))});return[...out]}
function ingMatch(a,b){a=a.toLowerCase();b=b.toLowerCase();if(a.includes(b)||b.includes(a))return true;return synGroups().some(g=>g.some(w=>wordIn(a,w))&&g.some(w=>wordIn(b,w)))}
function canon(n){n=(n||'').toLowerCase().trim();const g=synGroups().find(g=>g.some(w=>wordIn(n,w)));return g?g[0]:n}
// measures
function measureFor(u){if(!u)return null;const m=termsOf('measure').find(t=>t.n.toLowerCase()===u.toLowerCase());return m?{name:m.n,ml:parseFloat(m.v)||0}:null}
function unitSel(cur){const l=[...UNITS,...termsOf('measure').map(t=>t.n)];if(cur&&!l.includes(cur))l.push(cur);return l}
function termsHtml(){
 const ms=termsOf('measure'),ns=termsOf('nick'),can=canAdd();
 const row=t=>`<div class="li"><span class="grow"><b>${esc(t.n)}</b> <span class="mute">${t.kind==='measure'?'= '+esc(t.v)+' ml':'means '+esc(t.v)}</span></span>${can?`<button class="mini" data-termdel="${t.id}" aria-label="Remove">${ic('x').replace('class="i"','class="i" style="width:16px;height:16px"')}</button>`:''}</div>`;
 return `<div class="sec"><div class="top"><h2 class="h2">Household measures</h2>${can?'<button class="link" data-a="addmeasure">Add</button>':''}</div>${ms.length?`<div class="list">${ms.map(row).join('')}</div>`:''}<p class="tiny mute">Teach the app your own measures, like "Mum's katori = 150 ml". Use them as the unit in any recipe and the recipe shows the millilitres too.</p></div>
 <div class="sec"><div class="top"><h2 class="h2">Ingredient nicknames</h2>${can?'<button class="link" data-a="addnick">Add</button>':''}</div>${ns.length?`<div class="list">${ns.map(row).join('')}</div>`:''}<p class="tiny mute">Words your family uses for ingredients. Common names like jeera, haldi and jeerige already work. Search and kitchen stock match any of them.</p></div>`}
// cooked-it notes
const cookedLog=r=>st.history.filter(h=>h.rid===r.id&&h.note).sort((a,b)=>b.date.localeCompare(a.date));
function cookedNotes(r){const L=cookedLog(r).slice(0,3);if(!L.length)return '';return `<div class="sec"><h2 class="h2" style="margin-bottom:8px">Notes from cooking</h2>${L.map(h=>`<div class="note" style="margin-bottom:8px">${esc(h.note)}<br><span class="small mute">${esc(uname(h.user))} · ${fmtDate(h.date)}</span></div>`).join('')}</div>`}
// menus
const menuOf=id=>(st.menus||[]).find(m=>m.id===id);
function menuTotals(m){
 const g=m.guests||1,agg={};
 m.items.map(rec).filter(Boolean).forEach(r=>{const k=g/(r.serv||g);r.ings.forEach(i=>{const key=canon(i.n),a=agg[key]=agg[key]||{n:i.n,u:{},any:false};if(i.q===''||i.q==null)a.any=true;else a.u[i.u||'']=(a.u[i.u||'']||0)+i.q*k})});
 return Object.values(agg).map(a=>{const q=Object.entries(a.u).map(([u,v])=>fq(Math.round(v*100)/100)+(u?' '+u:'')).join(' + ');const s=setStock(a.n);return{n:a.n,q,st:!s||s.st==='Out of stock'?'need':s.st==='Low'?'low':'have'}})}
function viewMenusTab(){
 const L=(st.menus||[]).filter(m=>!m.cb||m.cb===st.cur);
 return `<div style="margin-top:14px">${L.map(m=>`<button class="opt" data-mnu="${m.id}"><span class="ic">${ic('cal')}</span><span class="grow"><b style="font-size:17px">${esc(m.name)}</b><br><span class="small mute">${m.guests} guests · ${m.items.filter(rec).length} dishes${m.date?' · '+fmtDate(m.date):''}</span></span></button>`).join('')||`<div class="empty">${ic('cal')}<p>Plan a Christmas lunch, a fellowship meal or a birthday. Add dishes, set the number of guests and get one combined shopping list.</p></div>`}${canAdd()?`<button class="btn full" data-a="newmenu">${ic('plus')} New menu</button>`:''}</div>`}
function viewMenuScreen(id){
 const m=menuOf(id);if(!m)return '';
 const can=canAdd(),dishes=m.items.map(rec).filter(Boolean),tot=menuTotals(m);
 const need=tot.filter(x=>x.st!=='have').length;
 return `<div class="screen"><div class="bar"><button class="ib" data-a="back" aria-label="Back">${ic('back')}</button><h2>${esc(m.name)}</h2>${can?`<button class="ib" data-a="menuedit" aria-label="Edit menu">${ic('pen')}</button>`:''}</div><div class="body">
 <div class="card"><div class="row sp"><span><b>Guests</b><br><span class="small mute">${m.date?fmtDate(m.date):'No date set'}</span></span><input class="inp" id="mn-guests" data-mguests="${m.id}" value="${m.guests}" inputmode="numeric" style="width:96px;text-align:center;font-size:20px;font-weight:600" ${can?'':'readonly'} aria-label="Number of guests"></div></div>
 <div class="sec"><div class="top"><h2 class="h2">Dishes</h2>${can?'<button class="link" data-a="mpickopen">Add dish</button>':''}</div>
 ${dishes.length?dishes.map(r=>rowR(r,`<span class="pill">Serves ${r.serv||'?'} → ${m.guests}</span>`)+(can?`<div style="margin:-4px 0 12px"><button class="btn sm ghost" data-mrm="${m.id}|${r.id}">Remove from menu</button></div>`:'')).join(''):'<div class="empty">No dishes yet. Add the recipes for this meal.</div>'}</div>
 ${dishes.length?`<div class="sec"><div class="top"><h2 class="h2">Combined shopping list</h2></div><div class="list">${tot.map(x=>`<div class="li"><span class="dot ${x.st==='low'?'low':x.st==='need'?'out':''}"></span><span class="grow"><b>${esc(x.n)}</b></span><span class="small mute">${esc(x.q||'as needed')}</span></div>`).join('')}</div>
 <p class="tiny mute">Quantities are scaled to ${m.guests} guests and added up across dishes. Different units for the same ingredient are shown side by side.</p>
 ${can&&need?`<button class="btn full" data-a="menushop">${ic('cart')} Add the ${need} I need to my shopping list</button>`:''}</div>`:''}
 </div></div>`}
function featSheet(s){
 if(s.t==='cooked'){const r=rec(s.rid);return `<h3>How did it go?</h3><p class="small mute">A note for next time. It shows up before you cook ${esc(r.name)} again.</p><textarea class="inp" id="ck-note" placeholder="e.g. Less salt next time"></textarea><div class="row" style="margin-top:12px"><button class="btn ghost" data-a="savecooked" data-skip="1" style="flex:1">Skip note</button><button class="btn" data-a="savecooked" style="flex:1">Save</button></div>`}
 if(s.t==='newmenu'||s.t==='menuedit'){const m=s.t==='menuedit'?menuOf(s.id):{name:'',guests:12,date:''};return `<h3>${s.t==='menuedit'?'Edit menu':'New menu'}</h3><div class="fld"><label for="mn-name">Name</label><input class="inp" id="mn-name" value="${esc(m.name)}" placeholder="Christmas lunch"></div><div class="g2" style="margin-top:8px"><div class="fld"><label for="mn-g">Guests</label><input class="inp" id="mn-g" value="${m.guests}" inputmode="numeric"></div><div class="fld"><label for="mn-d">Date (optional)</label><input class="inp" id="mn-d" type="date" value="${m.date||''}"></div></div><div class="row" style="margin-top:12px">${s.t==='menuedit'?`<button class="btn ghost" data-a="menudel" style="color:var(--bad)">Delete</button>`:''}<button class="btn" style="flex:1" data-a="${s.t==='menuedit'?'menusave':'makemenu'}">Save</button></div>`}
 if(s.t==='mpick'){const m=menuOf(s.id),q=(U.pq||'').toLowerCase(),L=visible().filter(r=>!r.draft&&!m.items.includes(r.id)&&r.name.toLowerCase().includes(q));return `<h3>Add a dish</h3><div class="srch" style="margin-bottom:10px">${ic('search')}<input id="pq" placeholder="Search saved recipes" value="${esc(U.pq||'')}" aria-label="Search"></div>${L.map(r=>`<button class="li" data-mpick="${r.id}" style="border-bottom:1px solid var(--line)"><span class="grow"><b>${esc(r.name)}</b></span><span class="small mute">Serves ${r.serv||'?'}</span></button>`).join('')||'<div class="empty">No matches</div>'}`}
 if(s.t==='term'){const me=s.kind==='measure';return `<h3>${me?'Add a household measure':'Add an ingredient nickname'}</h3><div class="fld"><label for="tm-n">${me?'Measure name':'Word your family uses'}</label><input class="inp" id="tm-n" placeholder="${me?"Mum's katori":'jeerige'}" value="${esc((s.draft||{}).n||'')}"></div><div class="fld" style="margin-top:8px"><label for="tm-v">${me?'Millilitres':'It means (ingredient)'}</label>${me?`<input type="hidden" id="tm-v" value="${esc((s.draft||{}).v||'')}">${measBtn('tm-mb',(s.draft||{}).v,'ml','term')}`:'<input class="inp" id="tm-v" placeholder="cumin">'}</div><button class="btn full" style="margin-top:12px" data-a="saveterm" data-kind="${s.kind}">Save</button>`}
 return ''}
// hands-free cooking
let wl=null,hfRec=null,_ac=null;
async function holdAwake(){try{if(navigator.wakeLock&&!wl){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}}catch(e){}}
function freeAwake(){try{if(wl){wl.release();wl=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&U.cs)holdAwake()});
function hfStop(){const s=hfRec;hfRec=null;try{if(s)s.stop()}catch(e){}}
function hfStart(){
 if(!SR_)return false;hfStop();
 const sr=new SR_();sr.continuous=true;sr.interimResults=false;sr.lang=navigator.language||'en-IN';
 sr.onresult=ev=>{hfCmd(ev.results[ev.results.length-1][0].transcript.toLowerCase())};
 sr.onend=()=>{if(U.cs&&U.cs.hf&&hfRec===sr){try{sr.start()}catch(e){}}};
 sr.onerror=ev=>{if(ev.error==='not-allowed'||ev.error==='service-not-allowed'){if(U.cs)U.cs.hf=false;hfStop();toast('The microphone is blocked');draw()}};
 try{sr.start();hfRec=sr;return true}catch(e){return false}}
function hfCmd(t){
 if(!U.cs||U.cs.ing)return;
 const n=rec(U.cs.id).steps.length;
 if(/\b(next|forward|continue)\b/.test(t)){if(U.cs.i<n)A.cnext()}
 else if(/\b(back|previous|go back)\b/.test(t)){if(U.cs.i>0)A.cprev()}
 else if(/\b(repeat|again|read)\b/.test(t))speakStep();
 else if(/\btimer\b/.test(t)&&U.cs.i<n&&rec(U.cs.id).steps[U.cs.i].timer)A.tstart()}
function speakStep(){
 if(!window.speechSynthesis)return toast('Reading aloud is not supported on this phone');
 const r=rec(U.cs.id),s=r.steps[U.cs.i];if(!s)return;
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance('Step '+(U.cs.i+1)+'. '+s.t);u.lang=navigator.language||'en-IN';
 const was=U.cs.hf;if(was)hfStop();u.onend=()=>{if(was&&U.cs&&U.cs.hf)hfStart()};speechSynthesis.speak(u)}
function endCook(){stopTimer();freeAwake();hfStop();try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}U.cs=null}
function beepInit(){try{if(!_ac){const C=window.AudioContext||window.webkitAudioContext;if(C)_ac=new C()}if(_ac&&_ac.state==='suspended')_ac.resume()}catch(e){}}
function beep(){try{beepInit();if(_ac)[0,.35,.7].forEach(t=>{const o=_ac.createOscillator(),g=_ac.createGain();o.frequency.value=880;g.gain.value=.2;o.connect(g);g.connect(_ac.destination);o.start(_ac.currentTime+t);o.stop(_ac.currentTime+t+.2)});if(navigator.vibrate)navigator.vibrate([200,100,200])}catch(e){}}
Object.assign(A_feat={},{
 hftoggle(){U.cs.hf=!U.cs.hf;if(U.cs.hf){if(!hfStart()){U.cs.hf=false;toast('Voice commands are not supported on this phone')}}else hfStop();draw()},
 speak(){speakStep()},
 savecooked(e){const r=rec(U.sheet.rid),note=e.dataset.skip?'':(($('#ck-note')||{}).value||'').trim();
  r.lastCooked=today();st.history.push({id:uid(),rid:r.id,date:today(),user:st.me,note});save();endCook();U.sheet=null;U.stack.pop();draw();toast('Marked as cooked today')},
 newmenu(){sheet({t:'newmenu'})},
 makemenu(){const n=($('#mn-name').value||'').trim();if(!n)return toast('Name the menu');
  const m={id:uid(),cb:st.cur,name:n,guests:Math.max(1,Math.min(1000,parseInt($('#mn-g').value)||12)),date:$('#mn-d').value||'',items:[]};(st.menus=st.menus||[]).push(m);save();U.sheet=null;open({t:'mnu',id:m.id})},
 menuedit(){sheet({t:'menuedit',id:U.stack[U.stack.length-1].id})},
 menusave(){const m=menuOf(U.sheet.id),n=($('#mn-name').value||'').trim();if(!n)return toast('Name the menu');m.name=n;m.guests=Math.max(1,Math.min(1000,parseInt($('#mn-g').value)||m.guests));m.date=$('#mn-d').value||'';save();U.sheet=null;draw()},
 menudel(){const m=menuOf(U.sheet.id);confirmThen('Delete "'+m.name+'"?','The menu is removed. The recipes stay in your cookbook.','Delete menu',()=>{st.menus=st.menus.filter(x=>x.id!==m.id);save();U.stack=U.stack.filter(s=>s.t!=='mnu');toast('Menu deleted')})},
 mpickopen(){U.pq='';sheet({t:'mpick',id:U.stack[U.stack.length-1].id})},
 menushop(){const m=menuOf(U.stack[U.stack.length-1].id);let n=0;
  menuTotals(m).filter(x=>x.st!=='have').forEach(x=>{const label=x.n+(x.q?' ('+x.q+')':'');if(!st.shop.find(s=>canon(s.n)===canon(x.n)&&(!s.cb||s.cb===st.cur))){st.shop.push({id:uid(),cb:st.cur,n:label,done:false});n++}});
  save();toast(n?n+' items added to your shopping list':'Those are already on your list')},
 addmeasure(){sheet({t:'term',kind:'measure'})},addnick(){sheet({t:'term',kind:'nick'})},
 saveterm(e){const n=($('#tm-n').value||'').trim(),v=($('#tm-v').value||'').trim();if(!n||!v)return toast('Fill in both boxes');
  if(e.dataset.kind==='measure'&&!(parseFloat(v)>0))return toast('Enter the millilitres as a number');
  (st.terms=st.terms||[]).push({id:uid(),cb:st.cur,kind:e.dataset.kind,n,v});save();U.sheet=null;draw();toast('Saved')}
});

function cookTools(){return `<button class="ib" data-a="speak" aria-label="Read this step aloud">${ic('mic')}</button>`+(SR_?`<button class="ib" data-a="hftoggle" aria-label="Hands-free voice commands" aria-pressed="${!!U.cs.hf}" style="${U.cs.hf?'background:var(--moss);color:#fff':''}">${ic('play')}</button>`:'')}
function lastNote(r){const h=cookedLog(r)[0];return h?`<div class="note" style="margin-bottom:12px"><b>Last time</b> (${fmtDate(h.date)}, ${esc(uname(h.user))}): ${esc(h.note)}</div>`:''}
function mlNote(i,k){const m=measureFor(i.u);if(!m||i.q===''||i.q==null||!m.ml)return '';return `<br><span class="small mute">≈ ${Math.round(i.q*k*m.ml)} ml</span>`}
