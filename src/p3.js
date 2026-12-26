const darkNow=t=>t==='dark'||(t!=='light'&&!!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches));
let _tc='';
const LOOKC={leaf:['#F1F5DF','#162015'],picnic:['#FBF6EC','#231B18']};
const getLook=()=>{try{return localStorage.getItem('kj-look')==='picnic'?'picnic':'leaf'}catch(e){return 'leaf'}};
function applyTheme(t){const h=document.documentElement;if(t==='light'||t==='dark')h.setAttribute('data-theme',t);else h.removeAttribute('data-theme');
 const L=getLook();if(L==='picnic')h.setAttribute('data-look','picnic');else h.removeAttribute('data-look');
 const c=LOOKC[L][darkNow(t)?1:0];if(c!==_tc){_tc=c;let m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',c)}}
const getTheme=()=>{try{return localStorage.getItem('kj-theme')||'system'}catch(e){return 'system'}};
const setTheme=t=>{try{if(t==='system')localStorage.removeItem('kj-theme');else localStorage.setItem('kj-theme',t)}catch(e){}applyTheme(t)};
const setLook=l=>{try{localStorage.setItem('kj-look',l)}catch(e){}applyTheme(getTheme())};
applyTheme(getTheme());
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(getTheme()==='system')applyTheme('system')})}catch(e){}
const emptySt=()=>({v:1,me:null,cur:null,users:[],cookbooks:[],cats:CATS.slice(),recipes:[],plan:[],stock:[],shop:[],history:[],menus:[],terms:[],views:{},install:true,myName:''});
let st;
if(CLOUD)st=emptySt();else{try{st=JSON.parse(localStorage.getItem('mkj')||'null')}catch(e){}if(!st||st.v!==1)st=seed()}st.menus=st.menus||[];st.terms=st.terms||[];
const STANDALONE=(()=>{try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches}catch(e){return false}})();
const persist=()=>{try{if(CLOUD){if(st.me){localStorage.setItem('kj-cache-'+st.me,JSON.stringify(st));if(typeof base!=='undefined'&&base)localStorage.setItem('kj-base-'+st.me,JSON.stringify(base))}}else localStorage.setItem('mkj',JSON.stringify(st))}catch(e){}};
const save=()=>{persist();if(CLOUD&&typeof queueSync==='function')queueSync()};
const U={boot:CLOUD?'auth':'ready',sync:'ok',tab:'home',stack:[],sheet:null,toast:'',q:'',f:{cat:'',cui:'',fav:false,recent:false,cb:'cur'},ps:'week',pd:today(),as:null,plan:'plan'};
const cb=()=>st.cookbooks.find(c=>c.id===st.cur)||st.cookbooks[0];
const uname=id=>(st.users.find(u=>u.id===id)||{name:'Someone'}).name;
const SK=()=>st.stock.filter(s=>!s.cb||s.cb===st.cur);
const role=(c=cb())=>((c.members.find(m=>m.u===st.me))||{}).role||'viewer';
const canAdd=()=>['owner','editor','contributor'].includes(role());
const canEdit=r=>{const ro=role();return ro==='owner'||ro==='editor'||(ro==='contributor'&&(!cb().contribOwnOnly||r.by===st.me||r.entered===st.me))};
const rec=id=>st.recipes.find(r=>r.id===id);
const inCb=r=>r.cbs.includes(st.cur);
const visible=()=>st.recipes.filter(r=>inCb(r)&&(!r.priv||r.by===st.me));
const total=r=>(r.prep||0)+(r.cook||0);
const mins=m=>m?(m>=60?Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':''):m+' min'):'';
const fq=q=>q===''||q==null?'':(Math.round(q*100)/100).toString().replace(/\.5$/,'½').replace(/\.25$/,'¼').replace(/\.75$/,'¾').replace(/^0([½¼¾])$/,'$1');
const saveR=(r)=>{r.updated=today();save()};
function toast(m){U.toast=m;draw();clearTimeout(toast.t);toast.t=setTimeout(()=>{U.toast='';draw()},2200)}
const open=(s)=>{U.stack.push(s);draw()};
const back=()=>{U.stack.pop();draw()};
const sheet=(s)=>{U.sheet=s;draw()};
const closeSheet=()=>{U.sheet=null;draw()};
function setStock(name){return SK().find(s=>s.n.toLowerCase()===name.toLowerCase())||SK().find(s=>ingMatch(s.n,name))}
function avail(r){const out={have:[],low:[],miss:[]};r.ings.forEach(i=>{const s=setStock(i.n);if(!s||s.st==='Out of stock')out.miss.push(i);else if(s.st==='Low')out.low.push(i);else out.have.push(i)});return out}
const pctHave=r=>{const a=avail(r);return r.ings.length?Math.round((a.have.length+a.low.length*.5)/r.ings.length*100):0};
function suggestions(){const v=visible().filter(r=>!r.draft);
 const fam=v.filter(r=>{const d=daysAgo(r.lastCooked);return d==null||d>=14}).sort((a,b)=>(daysAgo(b.lastCooked)??999)-(daysAgo(a.lastCooked)??999)).slice(0,6).map(r=>({r,why:r.lastCooked?`Not cooked for ${daysAgo(r.lastCooked)} days`:'Saved but never cooked'}));
 const have=v.map(r=>({r,p:pctHave(r)})).filter(x=>x.p>=60).sort((a,b)=>b.p-a.p).slice(0,6).map(x=>({r:x.r,why:`You have ${x.p}% of the ingredients`}));
 const cnt=r=>st.history.filter(h=>h.rid===r.id).length;
 const diff=v.slice().sort((a,b)=>cnt(a)-cnt(b)).slice(0,6).map(r=>({r,why:cnt(r)?`Cooked only ${cnt(r)} time${cnt(r)>1?'s':''}`:'Never cooked yet'}));
 return{fam,have,diff}}
function cardH(r,why){return `<button class="hcard" data-open="${r.id}"><div class="cov">${cv(r)}</div><div class="t">${esc(r.name)}</div><div class="m">${why?esc(why):mins(total(r))}</div></button>`}
function rowR(r,extra){const o=avail(r);return `<button class="rrow" data-open="${r.id}"><div class="cov">${cv(r)}</div><div class="tx"><div class="tt">${esc(r.name)}${r.fav?' <span style="color:#C8553D">♥</span>':''}</div><div class="small mute">${esc(r.cat||'Uncategorised')}${total(r)?' · '+mins(total(r)):''}</div><div style="margin-top:4px">${r.draft?'<span class="pill warn">Draft</span>':''}${r.priv?'<span class="pill">Private</span>':''}${extra||''}</div></div></button>`}
function viewHome(){
 const g=new Date().getHours(),greet=g<12?'Good morning':g<17?'Good afternoon':'Good evening';
 const v=visible(),sg=suggestions();
 const recent=v.slice().sort((a,b)=>(b.viewed||'').localeCompare(a.viewed||'')).slice(0,6);
 const favs=v.filter(r=>r.fav);
 const cooked=v.filter(r=>r.lastCooked).sort((a,b)=>b.lastCooked.localeCompare(a.lastCooked)).slice(0,6);
 const up=st.plan.filter(p=>p.date>=today()&&rec(p.rid)&&(!p.cb||p.cb===st.cur)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
 const stale=sg.fam.slice(0,6);
 return `<div class="hd"><div><div class="mute small">${greet}, ${esc(uname(st.me))}</div><h1 class="h1">Pinch of Home</h1></div><button class="ib" data-a="menu" aria-label="Menu">${ic('menu')}</button></div>
 <button class="card row sp" style="width:100%;padding:12px 16px" data-a="cbsheet"><span class="row"><span class="ib plain" style="background:var(--tint);color:var(--moss)">${ic('book')}</span><span><span class="lbl">Active cookbook</span><br><b>${esc(cb().name)}</b></span></span>${ic('swap')}</button>
 <div class="srch" style="margin-top:12px">${ic('search')}<input id="hq" placeholder="Find a recipe or ingredient" aria-label="Find a recipe or ingredient" value=""></div>
 <button class="btn full" style="margin-top:12px" data-a="add">${ic('plus')} Add a recipe</button>
 ${window.mlHas&&window.mlHas()?`<div class="sec"><div class="top"><h2 class="h2">Most loved</h2></div><div id="ml-slot" class="ml-slot"></div></div>`:''}
 ${up.length?`<div class="sec"><div class="top"><h2 class="h2">Coming up</h2><button class="link" data-tab="plan">Meal plan</button></div><div class="list">${up.map(p=>{const r=rec(p.rid);return `<button class="li" data-open="${r.id}"><span class="grow"><b>${esc(r.name)}</b><br><span class="small mute">${fmtDate(p.date)} · ${p.meal}</span></span>${ic('back').replace('M15 5l-7 7 7 7','M9 5l7 7-7 7')}</button>`}).join('')}</div></div>`:''}
 ${recent.length?`<div class="sec"><div class="top"><h2 class="h2">Recently viewed</h2></div><div class="hs">${recent.map(r=>cardH(r)).join('')}</div></div>`:''}
 ${favs.length?`<div class="sec"><div class="top"><h2 class="h2">Favourites</h2><button class="link" data-a="favs">See all</button></div><div class="hs">${favs.map(r=>cardH(r)).join('')}</div></div>`:''}
 ${cooked.length?`<div class="sec"><div class="top"><h2 class="h2">Recently cooked</h2></div><div class="hs">${cooked.map(r=>cardH(r,'Cooked '+(daysAgo(r.lastCooked)===0?'today':daysAgo(r.lastCooked)+' days ago'))).join('')}</div></div>`:''}
 ${sg.have.length?`<div class="sec"><div class="top"><h2 class="h2">Suggested for you</h2></div><div class="hs">${sg.have.slice(0,5).map(x=>cardH(x.r,x.why)).join('')}</div></div>`:''}
 ${stale.length?`<div class="sec"><div class="top"><h2 class="h2">Not cooked in a while</h2></div><div class="hs">${stale.map(x=>cardH(x.r,x.why)).join('')}</div></div>`:''}
 ${v.length===0?`<div class="empty"><svg viewBox="0 0 200 170" style="width:190px;height:160px" aria-hidden="true"><ellipse cx="100" cy="152" rx="70" ry="9" fill="var(--tint)"/><rect x="46" y="70" width="108" height="76" rx="10" fill="var(--sage)"/><rect x="54" y="78" width="92" height="60" rx="6" fill="var(--card)"/><rect x="98" y="72" width="4" height="74" fill="var(--moss)"/><rect x="64" y="92" width="26" height="4" rx="2" fill="var(--tint)"/><rect x="64" y="104" width="20" height="4" rx="2" fill="var(--tint)"/><rect x="110" y="92" width="26" height="4" rx="2" fill="var(--tint)"/><rect x="110" y="104" width="18" height="4" rx="2" fill="var(--tint)"/><g class="sway"><path d="M100 72C100 56 100 46 100 34" stroke="var(--moss)" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M100 50C88 48 80 40 80 30C92 30 100 38 100 50z" fill="var(--sage)"/><path d="M100 44C112 42 120 34 120 24C108 24 100 32 100 44z" fill="var(--moss)"/></g></svg><p><b style="font-family:var(--fs,inherit);font-size:18px;color:var(--ink)">Your recipe book is ready</b><br>Add the first dish your family asks for again and again.</p></div>`:''}`}
function viewRecipes(){
 const f=U.f,q=U.q.trim().toLowerCase();
 let list=f.cb==='all'?st.recipes.filter(r=>(!r.priv||r.by===st.me)&&r.cbs.some(id=>st.cookbooks.some(c=>c.id===id))):visible();
 if(f.cat)list=list.filter(r=>r.cat===f.cat);
 if(f.cui)list=list.filter(r=>r.cuisine===f.cui);
 if(f.fav)list=list.filter(r=>r.fav);
 if(f.recent)list=list.filter(r=>r.lastCooked&&daysAgo(r.lastCooked)<=14);
 let hits={};
 const qs=expandQ(q);if(q)list=list.filter(r=>{const n=qs.some(w=>r.name.toLowerCase().includes(w)),i=r.ings.find(x=>qs.some(w=>x.n.toLowerCase().includes(w))),t=(r.tags||[]).some(x=>x.toLowerCase().includes(q));if(!n&&i)hits[r.id]=i.n;return n||i||t});
 const cuis=[...new Set(st.recipes.map(r=>r.cuisine).filter(Boolean))];
 return `<div class="hd"><h1 class="h1">Recipes</h1><button class="ib" data-a="menu" aria-label="Menu">${ic('menu')}</button></div>
 <div class="srch">${ic('search')}<input id="rq" placeholder="Search by name or ingredient" aria-label="Search recipes" value="${esc(U.q)}"></div>
 <div class="chips" style="margin-top:10px"><button class="chip ${f.fav?'on':''}" data-f="fav">♥ Favourites</button><button class="chip ${f.recent?'on':''}" data-f="recent">Cooked lately</button><button class="chip ${f.cb==='all'?'on':''}" data-f="cb">All cookbooks</button></div>
 <div class="chips"><button class="chip ${!f.cat?'on':''}" data-cat="">All categories</button>${st.cats.map(c=>`<button class="chip ${f.cat===c?'on':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <div class="chips"><button class="chip ${!f.cui?'on':''}" data-cui="">Any cuisine</button>${cuis.map(c=>`<button class="chip ${f.cui===c?'on':''}" data-cui="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <div class="small mute" style="margin:4px 0 10px">${list.length} recipe${list.length===1?'':'s'}${f.cb==='all'?' across all cookbooks':' in '+esc(cb().name)}</div>
 ${list.length?list.map(r=>rowR(r,hits[r.id]?`<span class="pill ok">Has ${esc(hits[r.id])}</span>`:'')).join(''):`<div class="empty">${ic('search')}<p>No recipes match. Try fewer filters${canAdd()?' or add a new recipe':''}.</p></div>`}`}
