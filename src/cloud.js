// Cloud layer: email-code sign-in, loading, saving (diff sync), photos, offline. Active only when config.js defines KJ_CONFIG.
const SESS_KEY='kj-sess';
let sess=null;try{sess=JSON.parse(localStorage.getItem(SESS_KEY)||'null')}catch(e){}
let base=null,syncing=false,again=false,syncT=null,polling=false;
const J=JSON.stringify;
const BODYK=['desc','cuisine','cat','tags','prep','cook','diff','serv','ings','steps','tips','family','variants','links','voice','voices','photoPath'];
const offErr=()=>Object.assign(new Error('You are offline'),{offline:true});
async function api(path,o={}){
 const auth=o.auth!==false;if(auth)await ensureToken();
 let r;
 try{r=await fetch(KJ_CONFIG.url+path,{method:o.method||'GET',headers:Object.assign({apikey:KJ_CONFIG.key,'Content-Type':'application/json'},auth&&sess?{Authorization:'Bearer '+sess.access_token}:{},o.headers||{}),body:o.body===undefined?undefined:J(o.body)})}
 catch(e){throw offErr()}
 if(!r.ok){let m='';try{const j=await r.json();m=j.message||j.msg||j.error_description||''}catch(e){}throw Object.assign(new Error(m||('Error '+r.status)),{status:r.status})}
 const t=await r.text();return t?JSON.parse(t):null}
const rpc=(fn,args)=>api('/rest/v1/rpc/'+fn,{method:'POST',body:args});
function setSess(j){sess={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600),user:j.user||(sess&&sess.user)};try{localStorage.setItem(SESS_KEY,J(sess))}catch(e){}}
async function ensureToken(){
 if(!sess)throw Object.assign(new Error('Signed out'),{status:401});
 if(sess.expires_at-60>Date.now()/1000)return;
 let r;try{r=await fetch(KJ_CONFIG.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KJ_CONFIG.key,'Content-Type':'application/json'},body:J({refresh_token:sess.refresh_token})})}catch(e){throw offErr()}
 if(!r.ok){if(r.status>=400&&r.status<500)throw Object.assign(new Error('Signed out'),{status:401});throw Object.assign(new Error('Try again'),{status:r.status})}
 setSess(await r.json())}
const sendCode=email=>api('/auth/v1/otp',{method:'POST',body:{email,create_user:true},auth:false});
const verifyCode=async(email,token)=>setSess(await api('/auth/v1/verify',{method:'POST',body:{type:'email',email,token},auth:false}));

// ---- rows <-> app state
const rRow=r=>{const body={};BODYK.forEach(k=>body[k]=r[k]===undefined?null:r[k]);body.steps=(r.steps||[]).map(x=>{const o=Object.assign({},x);delete o.photo;return o});body.voices=(r.voices||[]).map(x=>{const o=Object.assign({},x);delete o.url;return o});return{name:r.name,group_id:r.group||null,is_private:!!r.priv,is_draft:!!r.draft,by_name:uname(r.by),entered_name:uname(r.entered),body}};
function snap(){
 const s={kj_cookbooks:{},kj_members:{},kj_recipes:{},kj_recipe_cookbooks:{},kj_favourites:{},kj_cooked:{},kj_plan:{},kj_stock:{},kj_shop:{},kj_menus:{},kj_menu_items:{},kj_terms:{}};
 st.cookbooks.forEach(c=>{s.kj_cookbooks[c.id]={name:c.name,contrib_own_only:!!c.contribOwnOnly};c.members.forEach(m=>{s.kj_members[c.id+'|'+m.u]={role:m.role}})});
 st.recipes.forEach(r=>{s.kj_recipes[r.id]=rRow(r);r.cbs.forEach(c=>{s.kj_recipe_cookbooks[r.id+'|'+c]={recipe_id:r.id,cookbook_id:c}});if(r.fav)s.kj_favourites[r.id]={recipe_id:r.id}});
 st.history.forEach(h=>{if(h.id)s.kj_cooked[h.id]={id:h.id,recipe_id:h.rid,cooked_on:h.date,note:h.note||''}});
 st.plan.forEach(p=>{if(p.cb)s.kj_plan[p.id]={id:p.id,cookbook_id:p.cb,plan_date:p.date,meal:p.meal,recipe_id:p.rid}});
 st.stock.forEach(x=>{if(x.cb)s.kj_stock[x.id]={id:x.id,cookbook_id:x.cb,name:x.n,qty:String(x.q),unit:x.u,status:x.st,note:x.note||''}});
 st.shop.forEach(x=>{if(x.cb)s.kj_shop[x.id]={id:x.id,cookbook_id:x.cb,name:x.n,done:!!x.done}});
 (st.menus||[]).forEach(m=>{if(!m.cb)return;s.kj_menus[m.id]={id:m.id,cookbook_id:m.cb,name:m.name,event_date:m.date||null,guests:m.guests};m.items.forEach((r,i)=>{s.kj_menu_items[m.id+'|'+r]={menu_id:m.id,recipe_id:r,position:i}})});
 (st.terms||[]).forEach(t=>{if(t.cb)s.kj_terms[t.id]={id:t.id,cookbook_id:t.cb,kind:t.kind,name:t.n,value:String(t.v)}});
 return s}
function hasPending(){if(!base)return false;const c=snap();return Object.keys(c).some(t=>{const a=c[t],b=base[t]||{},ka=Object.keys(a),kb=Object.keys(b);return ka.length!==kb.length||ka.some(k=>!b[k]||J(b[k])!==J(a[k]))})}
const sig=()=>J([snap(),st.users]);
async function signPhotos(rs){
 const ps=[];rs.forEach(r=>{if(r.photoPath)ps.push(r.photoPath);(r.steps||[]).forEach(x=>{if(x.photoPath)ps.push(x.photoPath)});(r.voices||[]).forEach(v=>{if(v.path)ps.push(v.path)})});
 if(!ps.length)return;
 try{const out=await api('/storage/v1/object/sign/kj-media',{method:'POST',body:{expiresIn:604800,paths:ps}});const m={};(out||[]).forEach(o=>{if(o.signedURL)m[o.path]=KJ_CONFIG.url+'/storage/v1'+o.signedURL});
  rs.forEach(r=>{if(r.photoPath)r.photo=m[r.photoPath]||'';(r.steps||[]).forEach(x=>{if(x.photoPath)x.photo=m[x.photoPath]||''});(r.voices||[]).forEach(v=>{if(v.path)v.url=m[v.path]||''})})}catch(e){}}
async function pull(){
 const me=sess.user.id,g=q=>api('/rest/v1/'+q);
 const [mem,cbs,recs,rc,fav,ck,plan,stock,shop,mnu,mit,trm]=await Promise.all([g('kj_members?select=*'),g('kj_cookbooks?select=*&order=created_at'),g('kj_recipes?select=*&order=created_at.desc'),g('kj_recipe_cookbooks?select=recipe_id,cookbook_id'),g('kj_favourites?select=recipe_id'),g('kj_cooked?select=id,recipe_id,cooked_on,user_id,note'),g('kj_plan?select=*'),g('kj_stock?select=*&order=name'),g('kj_shop?select=*&order=created_at'),g('kj_menus?select=*&order=created_at'),g('kj_menu_items?select=*&order=position'),g('kj_terms?select=*&order=created_at')]);
 const users={};mem.forEach(m=>{users[m.user_id]={id:m.user_id,name:m.display_name}});
 const favs=new Set(fav.map(f=>f.recipe_id)),last={},links={};
 ck.forEach(c=>{if(!last[c.recipe_id]||c.cooked_on>last[c.recipe_id])last[c.recipe_id]=c.cooked_on});
 rc.forEach(x=>(links[x.recipe_id]=links[x.recipe_id]||[]).push(x.cookbook_id));
 const views=st.views||{};
 const n={v:1,me,cur:st.cur,users:[],cats:st.cats||CATS.slice(),views,install:st.install!==false,
  cookbooks:cbs.map(c=>({id:c.id,name:c.name,shared:c.shared,contribOwnOnly:c.contrib_own_only,members:mem.filter(m=>m.cookbook_id===c.id).map(m=>({u:m.user_id,role:m.role}))})),
  recipes:recs.map(r=>{const b=r.body||{},by=r.by_user||('gone:'+r.id),en=r.entered_by||('gone2:'+r.id);
   if(!users[by])users[by]={id:by,name:r.by_name||'A former member'};if(!users[en])users[en]={id:en,name:r.entered_name||'A former member'};
   return Object.assign({},b,{id:r.id,name:r.name,group:r.group_id||'',priv:r.is_private,draft:r.is_draft,by,entered:en,created:r.created_at.slice(0,10),updated:r.updated_at.slice(0,10),version:r.version,cbs:links[r.id]||[],fav:favs.has(r.id),lastCooked:last[r.id]||null,viewed:views[r.id]||null,tags:b.tags||[],voices:b.voices||[],ings:b.ings||[],steps:b.steps||[],links:b.links||[],photo:''})}),
  plan:plan.map(p=>({id:p.id,cb:p.cookbook_id,date:p.plan_date,meal:p.meal,rid:p.recipe_id})),
  stock:stock.map(x=>({id:x.id,cb:x.cookbook_id,n:x.name,q:x.qty,u:x.unit,st:x.status,note:x.note})),
  shop:shop.map(x=>({id:x.id,cb:x.cookbook_id,n:x.name,done:x.done})),
  history:ck.map(c=>({id:c.id,rid:c.recipe_id,date:c.cooked_on,user:c.user_id,note:c.note||''})),
  menus:mnu.map(m=>({id:m.id,cb:m.cookbook_id,name:m.name,date:m.event_date||'',guests:m.guests,items:mit.filter(i=>i.menu_id===m.id).map(i=>i.recipe_id)})),
  terms:trm.map(t=>({id:t.id,cb:t.cookbook_id,kind:t.kind,n:t.name,v:t.value})),
  myName:(users[me]||{}).name||''};
 n.users=Object.values(users);
 if(!n.cookbooks.find(c=>c.id===n.cur))n.cur=(n.cookbooks[0]||{}).id||null;
 await signPhotos(n.recipes);
 st=n;base=snap();persist()}

// ---- saving
async function sign1(path){try{const o=await api('/storage/v1/object/sign/kj-media/'+path,{method:'POST',body:{expiresIn:604800}});return KJ_CONFIG.url+'/storage/v1'+o.signedURL}catch(e){return ''}}
async function upload(path,blob){
 await ensureToken();let r;
 try{r=await fetch(KJ_CONFIG.url+'/storage/v1/object/kj-media/'+path,{method:'POST',headers:{apikey:KJ_CONFIG.key,Authorization:'Bearer '+sess.access_token,'Content-Type':blob.type||'image/jpeg'},body:blob})}catch(e){throw offErr()}
 if(!r.ok)throw Object.assign(new Error('Upload failed'),{status:r.status})}
const EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','audio/webm':'webm','audio/mp4':'m4a','audio/mpeg':'mp3','audio/wav':'wav'};
async function putData(r,dataUrl,kind,id){
 const cbid=r.cbs[0];if(!cbid)return null;
 const blob=await (await fetch(dataUrl)).blob(),mime=(blob.type||'image/jpeg').split(';')[0];
 const path=cbid+'/'+r.id+'/'+kind+'-'+id+'-'+Date.now().toString(36)+'.'+(EXT[mime]||'bin');
 await upload(path,new Blob([blob],{type:mime}));return{path,url:await sign1(path)}}
async function uploadPending(){
 for(const r of st.recipes){
  try{
   if(r.photo&&r.photo.startsWith('data:')){const o=await putData(r,r.photo,'cover','c');if(o){r.photoPath=o.path;r.photo=o.url||r.photo}}
   for(const x of r.steps||[])if(x.photo&&x.photo.startsWith('data:')){const o=await putData(r,x.photo,'step',x.id);if(o){x.photoPath=o.path;x.photo=o.url||x.photo}}
   for(const v of r.voices||[])if(v.url&&v.url.startsWith('data:')){const o=await putData(r,v.url,'voice',v.id);if(o){v.path=o.path;v.url=o.url||v.url}}
   persist()}catch(e){if(e.offline)throw e}}}
async function pushDiff(){
 await uploadPending();
 const cur=snap(),me=sess.user.id,Pm={Prefer:'return=minimal'},Pi={Prefer:'return=minimal,resolution=ignore-duplicates'};
 const B=t=>(base[t]=base[t]||{});
 const newK=t=>Object.keys(cur[t]).filter(k=>!B(t)[k]);
 const chgK=t=>Object.keys(cur[t]).filter(k=>B(t)[k]&&J(B(t)[k])!==J(cur[t][k]));
 const goneK=t=>Object.keys(B(t)).filter(k=>!cur[t][k]);
 const ins=async(t,k,body)=>{await api('/rest/v1/'+t,{method:'POST',body,headers:Pi});B(t)[k]=cur[t][k]};
 const upd=async(t,k,f,body)=>{await api('/rest/v1/'+t+'?'+f,{method:'PATCH',body,headers:Pm});B(t)[k]=cur[t][k]};
 const del=async(t,k,f)=>{await api('/rest/v1/'+t+'?'+f,{method:'DELETE',headers:Pm});delete B(t)[k]};
 let deleted=false;
 for(const k of chgK('kj_cookbooks'))await upd('kj_cookbooks',k,'id=eq.'+k,cur.kj_cookbooks[k]);
 for(const k of chgK('kj_members')){const[c,u]=k.split('|');await upd('kj_members',k,'cookbook_id=eq.'+c+'&user_id=eq.'+u,cur.kj_members[k])}
 for(const k of newK('kj_recipes'))await ins('kj_recipes',k,Object.assign({id:k,owner_id:me,by_user:me,entered_by:me},cur.kj_recipes[k]));
 const conflicts=[];
 for(const k of chgK('kj_recipes')){const r=rec(k);
  const rows=await api('/rest/v1/kj_recipes?id=eq.'+k+'&version=eq.'+r.version+'&select=version',{method:'PATCH',body:cur.kj_recipes[k],headers:{Prefer:'return=representation'}});
  if(rows&&rows.length){r.version=rows[0].version;B('kj_recipes')[k]=cur.kj_recipes[k]}else conflicts.push(k)}
 for(const k of newK('kj_recipe_cookbooks'))await ins('kj_recipe_cookbooks',k,Object.assign({added_by:me},cur.kj_recipe_cookbooks[k]));
 for(const k of newK('kj_favourites'))await ins('kj_favourites',k,{user_id:me,recipe_id:k});
 for(const k of newK('kj_cooked'))await ins('kj_cooked',k,Object.assign({user_id:me},cur.kj_cooked[k]));
 for(const t of ['kj_plan','kj_stock','kj_shop','kj_menus','kj_terms']){
  for(const k of newK(t))await ins(t,k,Object.assign({},cur[t][k],t==='kj_plan'||t==='kj_menus'||t==='kj_terms'?{created_by:me}:{}));
  for(const k of chgK(t))await upd(t,k,'id=eq.'+k,cur[t][k])}
 for(const k of newK('kj_menu_items'))await ins('kj_menu_items',k,cur.kj_menu_items[k]);
 for(const k of chgK('kj_menu_items')){const[m,r]=k.split('|');await upd('kj_menu_items',k,'menu_id=eq.'+m+'&recipe_id=eq.'+r,cur.kj_menu_items[k])}
 for(const k of goneK('kj_menu_items')){const[m,r]=k.split('|');await del('kj_menu_items',k,'menu_id=eq.'+m+'&recipe_id=eq.'+r);deleted=true}
 for(const t of ['kj_plan','kj_shop','kj_stock','kj_menus','kj_terms']){for(const k of goneK(t)){await del(t,k,'id=eq.'+k);deleted=true}}
 for(const k of goneK('kj_favourites')){await del('kj_favourites',k,'user_id=eq.'+me+'&recipe_id=eq.'+k);deleted=true}
 for(const k of goneK('kj_recipe_cookbooks')){const[r,c]=k.split('|');await del('kj_recipe_cookbooks',k,'recipe_id=eq.'+r+'&cookbook_id=eq.'+c);deleted=true}
 for(const k of goneK('kj_recipes')){await del('kj_recipes',k,'id=eq.'+k);deleted=true}
 for(const k of goneK('kj_members')){const[c,u]=k.split('|');await del('kj_members',k,'cookbook_id=eq.'+c+'&user_id=eq.'+u);deleted=true}
 for(const k of goneK('kj_cookbooks')){await del('kj_cookbooks',k,'id=eq.'+k);deleted=true}
 if(conflicts.length){
  // Someone else changed these recipes first. Keep their version and save your edit as a separate copy.
  for(const k of conflicts){const r=rec(k),c=JSON.parse(J(r));c.id=uid();c.name=r.name+' (my edit)';c.by=me;c.entered=me;c.fav=false;c.lastCooked=null;
   const row=rRow(c);await api('/rest/v1/kj_recipes',{method:'POST',body:Object.assign({id:c.id,owner_id:me,by_user:me,entered_by:me},row),headers:Pi});
   for(const cbid of r.cbs)await api('/rest/v1/kj_recipe_cookbooks',{method:'POST',body:{recipe_id:c.id,cookbook_id:cbid,added_by:me},headers:Pi})}
  U.conflict=true}
 if(deleted||conflicts.length)await pull();
 persist()}
function setSync(s){if(U.sync!==s){U.sync=s;if(U.boot==='ready'&&!U.ed&&!U.cs&&!U.sheet)draw()}}
async function syncUp(){
 if(DEMO||!sess||!base)return;
 if(syncing){again=true;return}
 syncing=true;
 try{do{again=false;await pushDiff()}while(again);setSync('ok');if(U.conflict){U.conflict=false;draw();toast('Someone changed a recipe first. Your edits were saved as a copy.')}}
 catch(e){if(e.offline)setSync('offline');else if(e.status===401)signOutLocal();else{setSync('error');try{await pull();draw();toast('Some changes were not allowed, so they were undone')}catch(x){}}}
 finally{syncing=false}}
function queueSync(){if(DEMO||!sess||!base)return;setSync(navigator.onLine?'pending':'offline');clearTimeout(syncT);syncT=setTimeout(syncUp,500)}
async function pullIdle(){
 if(DEMO||U.boot!=='ready'||!sess||syncing||U.ed||U.cs||U.sheet)return;
 try{if(hasPending()){await syncUp();return}const before=sig();await pull();if(sig()!==before)draw();setSync('ok')}catch(e){if(e.offline)setSync('offline')}}
function startPolling(){if(polling)return;polling=true;
 addEventListener('online',()=>{syncUp().then(pullIdle)});addEventListener('offline',()=>setSync('offline'));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pullIdle()});
 setInterval(()=>{if(!document.hidden)pullIdle()},30000)}

// ---- sign-in and start-up
function signOutLocal(){
 const me=sess&&sess.user&&sess.user.id;sess=null;
 try{localStorage.removeItem(SESS_KEY);if(me){localStorage.removeItem('kj-cache-'+me);localStorage.removeItem('kj-base-'+me)}}catch(e){}
 st=emptySt();base=null;U.stack=[];U.sheet=null;U.ed=null;U.cs=null;U.tab='home';U.boot='auth';U.auth={step:'email'};draw()}
function demoData(){
 const s=seed();s.menus=[{id:uid(),cb:s.cur||'cb1',name:'Christmas lunch',date:'',guests:12,items:['r1','r3','r7']}];
 s.terms=[{id:uid(),cb:s.cur||'cb1',kind:'measure',n:"Mum's katori",v:'150'},{id:uid(),cb:s.cur||'cb1',kind:'nick',n:'jeerige',v:'cumin'}];return s}
async function bootCloud(){
 if(new URLSearchParams(location.search).get('demo'))return A_cloud.startdemo();
 const j=new URLSearchParams(location.search).get('join');
 if(j){try{localStorage.setItem('kj-join',j)}catch(e){}try{history.replaceState(null,'',location.pathname)}catch(e){}}
 if(!sess){U.boot='auth';U.auth={step:'email'};return draw()}
 await enter()}
async function enter(){
 U.boot='loading';draw();
 const me=sess.user.id;let cache=null;
 try{cache=JSON.parse(localStorage.getItem('kj-cache-'+me)||'null');base=JSON.parse(localStorage.getItem('kj-base-'+me)||'null')}catch(e){}
 if(cache&&base){st=cache;st.me=me;st.menus=st.menus||[];st.terms=st.terms||[]}else{base=null;st=emptySt();st.me=me}
 try{if(base)await syncUp();await pull()}
 catch(e){
  if(e.status===401)return signOutLocal();
  if(!base){U.boot='auth';U.auth={step:'email',err:e.offline?'You need an internet connection the first time you sign in.':e.message};return draw()}
  setSync('offline')}
 const join=localStorage.getItem('kj-join');
 const hasPersonal=st.cookbooks.some(c=>!c.shared&&c.members.some(m=>m.u===me&&m.role==='owner'));
 if(join||!hasPersonal){
  if(!st.myName&&!localStorage.getItem('kj-name')){U.boot='auth';U.auth={step:'name',join:!!join};return draw()}
  if(!await finishSetup())return}
 U.boot='ready';startPolling();draw()}
async function finishSetup(){
 const me=sess.user.id,nm=st.myName||localStorage.getItem('kj-name')||'Someone',join=localStorage.getItem('kj-join');
 try{
  if(join){try{const id=await rpc('kj_accept_invite',{p_code:join,p_display:nm});st.cur=id;U.joined=true}catch(e){U.joinErr=e.message}try{localStorage.removeItem('kj-join')}catch(e){}await pull()}
  if(!st.cookbooks.some(c=>!c.shared&&c.members.some(m=>m.u===me&&m.role==='owner'))){await rpc('kj_create_cookbook',{p_name:'My Own Recipes',p_shared:false,p_display:nm});await pull()}
  if(U.joined){const j=st.cookbooks.find(c=>c.shared);if(j)st.cur=j.id}
  persist();return true}
 catch(e){U.boot='auth';U.auth={step:e.offline?'email':'name',err:e.offline?'Connect to the internet to finish setting up.':e.message};draw();return false}}
async function cloudMakeBook(e){
 const n=$('#nb-name').value.trim();if(!n)return toast('Name the cookbook');
 try{if(hasPending())await syncUp();const id=await rpc('kj_create_cookbook',{p_name:n,p_shared:e.dataset.shared==='1',p_display:st.myName||'Someone'});await pull();st.cur=id;persist();U.sheet=null;draw();toast('Cookbook created')}
 catch(err){toast(err.offline?'Connect to the internet to create a cookbook':err.message)}}
async function cloudInvite(e){
 try{const code=await rpc('kj_create_invite',{p_cb:e.dataset.cb,p_role:$('#iv-role').value});
  const link=location.origin+location.pathname+'?join='+code;U.sheet={t:'invitelink',link,cb:e.dataset.cb};draw()}
 catch(err){toast(err.offline?'Connect to the internet to invite someone':err.message)}}
const A_cloud={
 startdemo(){CLOUD=false;DEMO=true;st=demoData();U.boot='ready';U.stack=[];U.sheet=null;U.ed=null;U.cs=null;U.tab='home';U.sync='ok';draw()},
 exitdemo(){CLOUD=true;DEMO=false;U.stack=[];U.sheet=null;U.ed=null;U.cs=null;U.tab='home';try{history.replaceState(null,'',location.pathname)}catch(e){}
  gateThen(()=>{if(sess){enter()}else{st=emptySt();U.boot='auth';U.auth={step:'email'};draw()}})},
 async sendcode(){const a=U.auth,em=($('#au-email').value||'').trim().toLowerCase();if(!/^\S+@\S+\.\S+$/.test(em)){a.err='Enter a valid email address';return draw()}
  a.email=em;a.err='';a.busy=true;draw();
  try{await sendCode(em);a.step='code';a.busy=false;a.err=''}catch(e){a.busy=false;a.err=e.offline?'You are offline':e.message}draw()},
 async verify(){const a=U.auth,code=($('#au-code').value||'').replace(/\D/g,'');if(code.length<6){a.err='Enter the full code from your email';return draw()}
  a.busy=true;a.err='';draw();
  try{await verifyCode(a.email,code);a.busy=false;await enter()}catch(e){a.busy=false;a.err=e.offline?'You are offline':'That code did not work. Check it or request a new one.';draw()}},
 async savename(){const a=U.auth,n=($('#au-name').value||'').trim();if(!n){a.err='Enter your name';return draw()}
  try{localStorage.setItem('kj-name',n)}catch(e){}U.boot='loading';draw();if(!await finishSetup())return;U.boot='ready';startPolling();draw()},
 backemail(){U.auth={step:'email'};draw()},
 async rename(){const n=($('#ac-name').value||'').trim();if(!n)return toast('Enter a name');try{await rpc('kj_set_name',{p_name:n});try{localStorage.setItem('kj-name',n)}catch(e){}await pull();draw();toast('Name saved')}catch(e){toast(e.offline?'Connect to the internet to change your name':e.message)}},
 async signout(){await syncUp();if(hasPending())return confirmThen('Sign out anyway?','Some changes have not reached the cloud yet. Signing out will lose them.','Sign out',()=>signOutLocal());signOutLocal()},
 doupdate(){const w=U.update&&U.update.waiting;if(w)w.postMessage('skip');else location.reload()}
};
function viewAuth(){
 const a=U.auth||(U.auth={step:'email'});
 if(U.boot==='loading')return `<div class="main" style="display:flex;align-items:center;justify-content:center"><div class="empty">${ic('pot')}<p>Opening your journal…</p></div></div>`;
 const join=(()=>{try{return localStorage.getItem('kj-join')}catch(e){return null}})();
 const err=a.err?`<div class="note warn" style="margin-top:12px" role="alert">${esc(a.err)}</div>`:'';
 let b='';
 if(a.step==='email')b=`<p class="mute">Sign in with your email. We send an 8-digit code, so there is no password to remember.</p><div class="fld"><label for="au-email">Email</label><input class="inp" id="au-email" type="email" inputmode="email" autocomplete="email" value="${esc(a.email||'')}"></div><button class="btn full" style="margin-top:12px" data-a="sendcode" ${a.busy?'disabled':''}>${a.busy?'Sending…':'Send code'}</button>`;
 else if(a.step==='code')b=`<p class="mute">We sent an 8-digit code to <b>${esc(a.email)}</b>. It can take a minute to arrive. Check spam too.</p><div class="fld"><label for="au-code">Code</label><input class="inp" id="au-code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" style="font-size:22px;letter-spacing:.2em;text-align:center"></div><button class="btn full" style="margin-top:12px" data-a="verify" ${a.busy?'disabled':''}>${a.busy?'Checking…':'Sign in'}</button><button class="btn ghost full" style="margin-top:8px" data-a="backemail">Use a different email</button>`;
 else b=`<p class="mute">What should your family call you? This name shows next to the recipes you add.</p><div class="fld"><label for="au-name">Your name</label><input class="inp" id="au-name" autocomplete="given-name" value="${esc(localStorage.getItem('kj-name')||'')}"></div><button class="btn full" style="margin-top:12px" data-a="savename">Continue</button>`;
 return `<div class="main" style="padding-top:8vh"><h1 class="h1">Pinch of Home</h1><p class="mute" style="margin:4px 0 20px">Recipes worth remembering.</p>${join&&a.step!=='name'?'<div class="note" style="margin-bottom:12px">You have been invited to a shared cookbook. Sign in to join it.</div>':''}<div class="card">${b}${err}</div>${a.step==='email'?`<button class="btn sec2 full" style="margin-top:12px" data-a="startdemo">${ic('play')} Try the demo</button><p class="tiny mute" style="margin:6px 0 0;text-align:center">No sign-in. Sample recipes only.</p>`:''}<p class="tiny mute" style="margin-top:16px">© 2026 Anderson Jones</p></div>`}
function appearanceCard(){return `<div class="card"><div class="lbl" style="margin-bottom:8px">Look</div><div class="seg">${[['leaf','Banana Leaf'],['picnic','Picnic']].map(x=>`<button class="${getLook()===x[0]?'on':''}" data-look-set="${x[0]}">${x[1]}</button>`).join('')}</div><div class="lbl" style="margin:14px 0 8px">Brightness</div><div class="tsrow"><span>Light</span><button class="tsw ${darkNow(getTheme())?'on':''}" role="switch" aria-checked="${darkNow(getTheme())}" aria-label="Dark mode" data-tsw="${darkNow(getTheme())?'light':'dark'}"><i></i></button><span>Dark</span></div><button class="tsauto ${getTheme()==='system'?'on':''}" data-theme-set="${getTheme()==='system'?(darkNow('system')?'dark':'light'):'system'}">${getTheme()==='system'?'Matching your phone':'Match my phone instead'}</button></div></div>`}
function viewAccount(){
 if(DEMO)return `<div class="screen"><div class="bar"><button class="ib" data-a="back" aria-label="Back">${ic('back')}</button><h2>Appearance</h2></div><div class="body">${appearanceCard()}</div></div>`;
 const ok=U.sync==='ok';
 return `<div class="screen"><div class="bar"><button class="ib" data-a="back" aria-label="Back">${ic('back')}</button><h2>Settings</h2></div><div class="body">
 ${appearanceCard()}
 <div class="card" style="margin-top:12px"><div class="lbl">Signed in as</div><p style="margin:4px 0 0;font-weight:600;word-break:break-all">${esc(sess.user.email||'')}</p></div>
 <div class="card" style="margin-top:12px"><div class="fld"><label for="ac-name">Your name in family cookbooks</label><input class="inp" id="ac-name" value="${esc(st.myName||'')}"></div><button class="btn sec2" style="margin-top:10px" data-a="rename">Save name</button></div>
 <div class="card row sp" style="margin-top:12px"><span><b>Sync</b><br><span class="small mute">${ok?'Everything is saved to the cloud':U.sync==='offline'?'Offline. Changes sync when you reconnect.':'Some changes are not saved yet'}</span></span><span class="dot ${ok?'':'low'}"></span></div>
 ${licenceCard()}
 <div class="card" style="margin-top:12px"><div class="row sp"><span><b>Demo</b><br><span class="small mute">Sample recipes to show others. Your own recipes stay untouched.</span></span><button class="btn sm sec2" data-a="startdemo">Try the demo</button></div></div>
 <button class="btn ghost full" style="margin-top:16px" data-a="signout">Sign out</button></div></div>`}
