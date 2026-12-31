function refocus(id){const e=$('#'+id);if(e){e.focus();const l=e.value.length;try{e.setSelectionRange(l,l)}catch(x){}}}
const A={
 planshop(){const wk=[...Array(7)].map((_,i)=>addDays(U.pd,i-new Date(U.pd+'T12:00:00').getDay()+1)),days=U.ps==='day'?[U.pd]:wk;
  const ps=st.plan.filter(p=>days.includes(p.date)&&(!p.cb||p.cb===st.cur)&&rec(p.rid));if(!ps.length)return toast('Nothing planned in this period');
  let n=0;ps.forEach(p=>rec(p.rid).ings.forEach(i=>{const s=setStock(i.n);if(s&&s.st==='Available')return;if(!st.shop.find(x=>x.n.toLowerCase()===i.n.toLowerCase()&&(!x.cb||x.cb===st.cur))){st.shop.push({id:uid(),cb:st.cur,n:i.n,done:false});n++}}));
  save();toast(n?n+' items added to your shopping list':'You already have everything')},
 mkinvite(e){return cloudInvite(e)},
 menu(){open({t:'menu'})},add(){if(!canAdd())return toast('Viewers cannot add recipes');U.stack=U.stack.filter(s=>s.t!=='add');open({t:'add'})},
 back(){if(U.stack[U.stack.length-1].t==='r')U.rs=null;back()},closesheet(){vcleanup(U.vs);U.vs=null;U.stv=null;closeSheet()},
 cbsheet(){sheet({t:'cbs'})},favs(){U.tab='recipes';U.f.fav=true;draw()},
 how(){sheet({t:'install'})},hideinstall(){st.install=false;save();draw()},
 fakeplay(){toast('Prototype: no audio is stored yet')},
 short(){const r=rec(U.stack[U.stack.length-1].id),a=avail(r);let n=0;[...a.miss,...a.low].forEach(i=>{if(!st.shop.find(s=>s.n.toLowerCase()===i.n.toLowerCase()&&(!s.cb||s.cb===st.cur))){st.shop.push({id:uid(),cb:st.cur,n:i.n,done:false});n++}});save();toast(n?n+' added to shopping list':'Already on your list')},
 rmore(){sheet({t:'rmore',id:U.stack[U.stack.length-1].id})},
 cookgo(){U.cs.ing=false;draw()},cookings(){U.cs.ing=true;draw()},cookback(){endCook();back()},
 cprev(){stopTimer();U.cs.i--;draw()},cnext(){stopTimer();U.cs.i++;draw()},tstart:startTimer,treset(){stopTimer();draw()},
 newbook(){sheet({t:'newbook',shared:false})},newshared(){sheet({t:'newbook',shared:true})},
 makebook(e){if(CLOUD)return cloudMakeBook(e);const n=$('#nb-name').value.trim();if(!n)return toast('Name the cookbook');const sh=e.dataset.shared==='1',id=uid();st.cookbooks.push({id,name:n,shared:sh,members:[{u:st.me,role:'owner'}],contribOwnOnly:true});st.cur=id;save();U.sheet=null;draw();toast('Cookbook created')},
 doinvite(e){const n=$('#iv-name').value.trim();if(!n)return toast('Enter a name');const id=uid();st.users.push({id,name:n});st.cookbooks.find(c=>c.id===e.dataset.cb).members.push({u:id,role:$('#iv-role').value});save();U.sheet=null;draw();toast(n+' added')},
 addstock(){U.stv=null;sheet({t:'stk'})},
 resetdemo(){confirmThen('Reset sample data','This replaces everything in the demo with the original sample recipes.','Reset',()=>{st=DEMO?demoData():seed();save();U.stack=[];U.tab='home';U.sheet=null;draw();toast('Sample data restored')})},
 confirmok(){const f=U.confirm;U.confirm=null;U.sheet=null;f&&f();draw()},
 iadd(){U.ed.r.ings.push(I('','','','',''));draw();seeNew('[data-i$="|n"]')},sadd(){U.ed.r.steps.push(S('',''));draw();seeNew('[data-s$="|t"]')},
 edcancel(){if(U.ed.dirty)return confirmThen('Discard changes?','Your changes to this recipe will be lost.','Discard',()=>{U.ed=null;U.stack=U.stack.filter(s=>s.t!=='ed')});U.ed=null;U.stack=U.stack.filter(s=>s.t!=='ed');draw()},
 edsave(){saveEd(false)},edsavedraft(){saveEd(true)},
 recvoice(){U.vs=null;sheet({t:'voice',target:'recipe'})},
 async vrec(){const v=U.vs;
  if(v.s==='rec'){clearInterval(v.iv);v.s='pause';try{if(v.mr&&v.mr.state==='recording')v.mr.pause()}catch(e){}stopSR(v);return draw()}
  v.tr=$('#v-tr')?$('#v-tr').checked:v.tr;
  if(REAL_REC&&!v.mr){
   try{v.stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){return toast('The microphone is blocked. Allow it in your browser settings.')}
   const mt=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t));
   v.chunks=[];v.mr=new MediaRecorder(v.stream,mt?{mimeType:mt}:undefined);v.mr.ondataavailable=ev=>{if(ev.data&&ev.data.size)v.chunks.push(ev.data)};v.mr.start(1000)}
  else if(v.mr&&v.mr.state==='paused')v.mr.resume();
  if(v.tr)startSR(v);
  v.s='rec';v.iv=setInterval(()=>{v.t++;const e=$('#vt');if(e)e.textContent=fmtT(v.t);if(v.t>=300)A.vrec()},1000);draw()},
 async vfinish(){const v=U.vs;clearInterval(v.iv);stopSR(v);
  if(v.mr&&v.mr.state!=='inactive'){await new Promise(res=>{v.mr.onstop=res;v.mr.stop()})}
  if(v.stream)v.stream.getTracks().forEach(t=>t.stop());
  if(v.chunks&&v.chunks.length){v.url=await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(new Blob(v.chunks,{type:(v.mr&&v.mr.mimeType)||'audio/webm'}))})}
  v.s='done';draw()},
 vcancel(){vcleanup(U.vs);U.vs=null;closeSheet()},
 vsave(){const v=U.vs,e=U.ed,txt=$('#v-text')?$('#v-text').value.trim():'';
  if(e){(e.r.voices=e.r.voices||[]).push({id:uid(),step:v.target==='step'?e.r.steps[v.i].id:null,dur:v.t,url:v.url||'',path:'',by:st.me,at:today(),text:txt});e.dirty=true}
  U.vs=null;U.sheet=null;draw();toast('Voice note attached')},
 addlink(){sheet({t:'link'})},
 coversheet(){sheet({t:'cover'})},coverremove(){U.ed.r.photo='';U.ed.dirty=true;U.sheet=null;draw();toast('Cover photo removed')},
 savelink(){const u=$('#l-url').value.trim();if(!u)return toast('Paste a web address');U.ed.r.links.push({id:uid(),url:u,title:$('#l-title').value.trim()||u,desc:$('#l-desc').value.trim()});U.ed.dirty=true;U.sheet=null;draw();toast('Link saved as a bookmark')},
 copyexp(){const t=$('#expout');t.select();try{navigator.clipboard.writeText(t.value).then(()=>toast('Copied'),()=>toast('Press and hold to copy'))}catch(e){toast('Press and hold to copy')}}
};
Object.assign(A,A_feat,A_meas,A_paste);
if(CLOUD)Object.assign(A,A_cloud);
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-theme-set],[data-look-set],[data-vdel],[data-sphdel],[data-a],[data-meas],[data-tab],[data-open],[data-openr],[data-f],[data-cat],[data-cui],[data-fav],[data-mode],[data-sv],[data-cook],[data-ck],[data-markcooked],[data-mnu],[data-mrm],[data-mpick],[data-termdel],[data-edit],[data-cap],[data-sec],[data-edtog],[data-imv],[data-idel],[data-smv],[data-sdel],[data-svoice],[data-ldel],[data-pl],[data-ps],[data-pdn],[data-padd],[data-pchg],[data-prm],[data-as],[data-pick],[data-cbopen],[data-usebook],[data-invite],[data-role],[data-setrole],[data-rmmember],[data-own],[data-as-user],[data-delbook],[data-export],[data-stk],[data-stv],[data-stksave],[data-stkdel],[data-shop],[data-shopdel],[data-menu],[data-plantomorrow],[data-addto],[data-addtocb],[data-newver],[data-export1],[data-del],[data-exp]');
 if(!el)return;const d=el.dataset,t=U.stack[U.stack.length-1];
 if(d.a)return A[d.a]&&A[d.a](el);
 if(d.meas)return A.measopen(el);
 if(d.tab){U.stack=[];endCook();U.tab=d.tab;return draw()}
 if(d.open)return go(d.open);if(d.openr){U.stack.pop();return go(d.openr)}
 if(d.f&&el.classList.contains('chip')){const k=d.f;if(k==='cb')U.f.cb=U.f.cb==='all'?'cur':'all';else U.f[k]=!U.f[k];return draw()}
 if(d.cat!==undefined){U.f.cat=d.cat;return draw()}if(d.cui!==undefined){U.f.cui=d.cui;return draw()}
 if(d.fav){const r=rec(d.fav);r.fav=!r.fav;save();return draw()}
 if(d.mode){U.mode=d.mode;U.rs=$('#sc-r .body').scrollTop;return draw()}
 if(d.sv){const r=rec(t.id);U.serv=Math.max(1,(U.serv||r.serv)+(+d.sv));U.rs=$('#sc-r .body').scrollTop;return draw()}
 if(d.cook){const r=rec(d.cook);if(!r.steps.length)return toast('Add steps to cook this recipe');U.cs={id:r.id,i:0,ck:{},ing:true,t:null,run:false,hf:false};holdAwake();beepInit();return open({t:'cook',id:r.id})}
 if(d.ck){U.cs.ck[d.ck]=!U.cs.ck[d.ck];return draw()}
 if(d.markcooked)return sheet({t:'cooked',rid:d.markcooked});
 if(d.mnu)return open({t:'mnu',id:d.mnu});
 if(d.mrm){const[m,r]=d.mrm.split('|'),x=menuOf(m);x.items=x.items.filter(i=>i!==r);save();return draw()}
 if(d.mpick){const x=menuOf(U.sheet.id);x.items.push(d.mpick);save();U.sheet=null;draw();return toast('Added to the menu')}
 if(d.termdel){st.terms=st.terms.filter(t=>t.id!==d.termdel);save();return draw()}
 if(d.edit){const r=JSON.parse(JSON.stringify(rec(d.edit)));U.ed={r,isNew:false,open:{d:true},note:''};return open({t:'ed'})}
 if(d.cap){if(d.cap==='paste')return sheet({t:'paste'});if(d.cap==='manual'||d.cap==='photo'||d.cap==='voice'||d.cap==='link')return newEd(d.cap)}
 if(d.sec){const was=U.ed.open[d.sec];Object.keys(U.ed.open).forEach(k=>U.ed.open[k]=false);U.ed.open[d.sec]=!was;draw();const h=document.querySelector('[data-sec="'+d.sec+'"]');if(h&&!was)h.scrollIntoView({block:'nearest'});return}
 if(d.edtog){U.ed.r[d.edtog]=!U.ed.r[d.edtog];U.ed.dirty=true;return draw()}
 const mv=(arr,s)=>{const[i,n]=s.split('|').map(Number),j=i+n;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];U.ed.dirty=true;draw()};
 if(d.imv)return mv(U.ed.r.ings,d.imv);if(d.smv)return mv(U.ed.r.steps,d.smv);
 if(d.idel!==undefined){U.ed.r.ings.splice(+d.idel,1);return draw()}
 if(d.sdel!==undefined){U.ed.r.steps.splice(+d.sdel,1);return draw()}
 if(d.ldel!==undefined){U.ed.r.links.splice(+d.ldel,1);return draw()}
 if(d.svoice!==undefined){U.vs={s:'idle',t:0,target:'step',i:+d.svoice};return sheet({t:'voice'})}
 if(d.themeSet){setTheme(d.themeSet);return draw()}
 if(d.lookSet){setLook(d.lookSet);return draw()}
 if(d.vdel){U.ed.r.voices=U.ed.r.voices.filter(v=>v.id!==d.vdel);U.ed.dirty=true;return draw()}
 if(d.sphdel!==undefined){const x=U.ed.r.steps[+d.sphdel];x.photo='';x.photoPath='';U.ed.dirty=true;return draw()}
 if(d.pl){U.plan=d.pl;return draw()}if(d.ps){U.ps=d.ps;return draw()}
 if(d.pdn){U.pd=addDays(U.pd,(+d.pdn)*(U.ps==='week'?7:1));return draw()}
 if(d.padd){const[dt,m,rid]=d.padd.split('|');if(rid){st.plan.push({id:uid(),cb:st.cur,date:dt,meal:m,rid});save();draw();return toast('Planned for tomorrow dinner')}U.pq='';return sheet({t:'padd',date:dt,meal:m})}
 if(d.pchg){const p=st.plan.find(x=>x.id===d.pchg);U.pq='';return sheet({t:'padd',date:p.date,meal:p.meal,id:p.id})}
 if(d.prm){st.plan=st.plan.filter(x=>x.id!==d.prm);save();return draw()}
 if(d.as){U.as=d.as;return draw()}
 if(d.pick){const s=U.sheet;if(s.id){st.plan.find(x=>x.id===s.id).rid=d.pick}else st.plan.push({id:uid(),cb:st.cur,date:s.date,meal:s.meal,rid:d.pick});save();U.sheet=null;draw();return toast('Meal planned')}
 if(d.cbopen)return open({t:'book',id:d.cbopen});
 if(d.usebook){st.cur=d.usebook;save();U.sheet=null;draw();return toast('Switched to '+cb().name)}
 if(d.invite)return sheet({t:'invite',cb:d.invite});
 if(d.role){const[c,u]=d.role.split('|');return sheet({t:'role',cb:c,u})}
 if(d.setrole){const[c,u,r]=d.setrole.split('|');st.cookbooks.find(x=>x.id===c).members.find(m=>m.u===u).role=r;save();U.sheet=null;return draw()}
 if(d.rmmember){const[c,u]=d.rmmember.split('|'),b=st.cookbooks.find(x=>x.id===c);b.members=b.members.filter(m=>m.u!==u);save();U.sheet=null;return draw()}
 if(d.own){const b=st.cookbooks.find(x=>x.id===d.own);b.contribOwnOnly=!b.contribOwnOnly;save();return draw()}
 if(d.asUser){st.me=d.asUser;save();return draw()}
 if(d.delbook){const b=st.cookbooks.find(x=>x.id===d.delbook),n=st.recipes.filter(r=>r.cbs.length===1&&r.cbs[0]===b.id).length;return confirmThen('Delete "'+b.name+'"?',n?n+' recipe'+(n>1?'s':'')+' only in this cookbook will move to your other cookbook, not be deleted. Recipes also in other cookbooks stay as they are.':'No recipes will be deleted.','Delete cookbook',()=>{const other=st.cookbooks.find(c=>c.id!==b.id);st.recipes.forEach(r=>{r.cbs=r.cbs.filter(c=>c!==b.id);if(!r.cbs.length)r.cbs=[other.id]});st.cookbooks=st.cookbooks.filter(c=>c.id!==b.id);ensureCb();save();U.stack=[]})}
 if(d.export)return sheet({t:'export',cb:d.export});
 if(d.exp){if(d.exp==='pdf'){const c0=st.cookbooks.find(x=>x.id===(U.sheet.cb||st.cur));const ids0=U.sheet.rid?[U.sheet.rid]:st.recipes.filter(r=>r.cbs.includes(c0.id)&&(!r.priv||r.by===st.me)&&!r.draft).map(r=>r.id);return printBook(ids0,U.sheet.rid?(rec(U.sheet.rid)||{}).name:c0.name)}const c=st.cookbooks.find(x=>x.id===(U.sheet.cb||st.cur));const ids=U.sheet.rid?[U.sheet.rid]:st.recipes.filter(r=>r.cbs.includes(c.id)&&(!r.priv||r.by===st.me)).map(r=>r.id);return exportData(ids,d.exp==='backup'?'Full backup':d.exp==='json'?'Structured data':'Readable cookbook',d.exp)}
 if(d.export1)return sheet({t:'export',rid:d.export1});
 if(d.stk){U.stv=null;return sheet({t:'stk',id:d.stk})}
 if(d.stv){U.stv=d.stv;const q=$('#st-q')?.value,n=$('#st-n')?.value,nt=$('#st-note')?.value,u=$('#st-u')?.value;draw();if($('#st-q'))$('#st-q').value=q;if($('#st-n'))$('#st-n').value=n||'';if($('#st-note'))$('#st-note').value=nt;if($('#st-u'))$('#st-u').value=u;stkBtnSync();return}
 if(d.stksave!==undefined){const nameEl=$('#st-n');const o=d.stksave?st.stock.find(x=>x.id===d.stksave):{id:uid(),cb:st.cur,n:(nameEl?nameEl.value.trim():'')};if(!o.n)return toast('Enter an ingredient');if(!d.stksave)st.stock.push(o);o.q=$('#st-q').value.trim();o.u=$('#st-u').value;o.note=$('#st-note').value.trim();o.st=U.stv||o.st||'Available';U.stv=null;U.sheet=null;save();return draw()}
 if(d.stkdel){st.stock=st.stock.filter(x=>x.id!==d.stkdel);U.sheet=null;save();return draw()}
 if(d.shop){const x=st.shop.find(s=>s.id===d.shop);x.done=!x.done;save();return draw()}
 if(d.shopdel){st.shop=st.shop.filter(s=>s.id!==d.shopdel);save();return draw()}
 if(d.menu){U.stack.pop();return d.menu==='family'?(U.tab='books',draw(),open({t:'book',id:st.cur})):d.menu==='export'?(draw(),sheet({t:'export',cb:st.cur})):open({t:d.menu})}
 if(d.plantomorrow){st.plan.push({id:uid(),cb:st.cur,date:addDays(today(),1),meal:'Dinner',rid:d.plantomorrow});save();U.sheet=null;draw();return toast('Added to tomorrow’s dinner')}
 if(d.addto)return sheet({t:'addto',id:d.addto});
 if(d.addtocb){const[r,c]=d.addtocb.split('|'),x=rec(r);if(x.cbs.includes(c))x.cbs=x.cbs.filter(i=>i!==c);else x.cbs.push(c);if(!x.cbs.length)x.cbs=[st.cur];save();return draw()}
 if(d.newver){if(!canAdd()){U.sheet=null;draw();return toast('Viewers cannot add recipes')}const o=rec(d.newver),n=JSON.parse(JSON.stringify(o));n.id=uid();n.group=o.group||uid();o.group=n.group;n.name=o.name+' (my version)';n.by=st.me;n.entered=st.me;n.created=today();n.lastCooked=null;n.fav=false;n.cbs=[st.cur];U.sheet=null;U.ed={r:n,isNew:true,open:{d:true},note:'Your own version. The original recipe stays untouched.'};return open({t:'ed'})}
 if(d.del){const r=rec(d.del);return confirmThen('Delete "'+r.name+'"?','This removes the recipe from every cookbook. This cannot be undone.','Delete recipe',()=>{st.recipes=st.recipes.filter(x=>x.id!==r.id);st.plan=st.plan.filter(p=>p.rid!==r.id);save();U.stack=[];toast('Recipe deleted')})}
});
document.addEventListener('input',ev=>{const e=ev.target,d=e.dataset;
 if(e.id==='rq'){U.q=e.value;draw();return refocus('rq')}
 if(e.id==='hq'){U.q=e.value;U.tab='recipes';U.stack=[];draw();return refocus('rq')}
 if(e.id==='pq'){U.pq=e.value;draw();return refocus('pq')}
 if(!U.ed)return;const r=U.ed.r;
 if(d.f){const k=d.f.replace(/^f-/,'');U.ed.dirty=true;
  if(k==='tags')r.tags=e.value.split(',').map(x=>x.trim()).filter(Boolean);else if(['prep','cook','serv'].includes(k))r[k]=e.value===''?'':+e.value;else r[k]=e.value;
  if(e.id==='f-name')r.name=e.value;if(e.id==='f-cuisine')r.cuisine=e.value;return}
 if(d.i){const[i,k]=d.i.split('|');r.ings[+i][k]=k==='q'?(e.value===''?'':parseFloat(e.value)||''):e.value;U.ed.dirty=true}
 if(d.s){const[i,k]=d.s.split('|'),s=r.steps[+i];if(k==='m')s.timer=Math.round((parseFloat(e.value)||0)*60);else s[k]=e.value;U.ed.dirty=true}});
document.addEventListener('change',ev=>{const e=ev.target,d=e.dataset;
 if(e.id==='pdate'&&e.value){U.pd=e.value;return draw()}
 if(U.ed&&(d.f||d.i)&&e.tagName==='SELECT')return document.dispatchEvent(new Event('input')),(()=>{if(d.f){U.ed.r[d.f.replace(/^f-/,'')]=e.value}else{const[i,k]=d.i.split('|');U.ed.r.ings[+i][k]=e.value}U.ed.dirty=true})();
 if(d.cover!==undefined&&e.files[0])return compress(e.files[0],u=>{const had=!!U.ed.r.photo;U.ed.r.photo=u;U.ed.dirty=true;U.sheet=null;draw();toast(had?'Cover photo changed':'Cover photo added')});
 if(d.sph!==undefined&&e.files[0])return compress(e.files[0],u=>{const x=U.ed.r.steps[+d.sph];x.photo=u;delete x.photos;U.ed.dirty=true;draw();toast('Step photo added')})});
document.addEventListener('change',ev=>{const e=ev.target;if(e.dataset&&e.dataset.mguests){const m=menuOf(e.dataset.mguests);if(m){m.guests=Math.max(1,Math.min(1000,parseInt(e.value)||m.guests));save();draw()}}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){if(U.sheet)return A.closesheet();if(U.stack.length&&U.stack[U.stack.length-1].t!=='ed'&&U.stack[U.stack.length-1].t!=='cook')A.back()}});
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)){navigator.serviceWorker.register('sw.js').then(reg=>{const watch=w=>w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller){U.update=reg;if(U.boot==='ready'&&!U.ed)draw()}});if(reg.waiting&&navigator.serviceWorker.controller)U.update=reg;reg.addEventListener('updatefound',()=>watch(reg.installing))}).catch(()=>{});let rl=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rl)return;rl=true;location.reload()})}
if(CLOUD)gateThen(bootCloud);else draw();
