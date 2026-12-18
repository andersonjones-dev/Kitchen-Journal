const vArr=r=>r.voices||[];
const vFor=(r,s)=>vArr(r).filter(v=>v.step===s.id);
const voiceLabel=(r,v)=>{if(!v.step)return 'Whole recipe';const i=r.steps.findIndex(s=>s.id===v.step);return i<0?'Step':'Step '+(i+1)};
function stepMedia(r,s){
 const ph=s.photo?`<div class="cov" style="margin-top:8px;aspect-ratio:16/10"><img src="${s.photo}" alt="Step photo" loading="lazy"></div>`:s.photos?`<span class="pill">${s.photos} photo</span>`:'';
 const vs=vFor(r,s),vo=vs.length?vs.map(v=>`<audio controls preload="none" src="${v.url}" style="margin-top:8px"></audio>`).join(''):s.voice?'<span class="pill">Voice note</span>':'';
 return ph+vo}
function voiceCards(r){
 const L=vArr(r);if(!L.length)return `<div class="card row sp"><span class="row">${ic('mic')}<span><b>${esc(uname(r.by))} cooking</b><br><span class="small mute">Prototype recording</span></span></span><button class="btn sm sec2" data-a="fakeplay">${ic('play')} Play</button></div>`;
 return L.map(v=>`<div class="card" style="margin-bottom:8px"><div class="small mute" style="margin-bottom:6px">${voiceLabel(r,v)} · ${esc(uname(v.by))} · ${fmtT(v.dur||0)}</div>${v.url?`<audio controls preload="none" src="${v.url}"></audio>`:'<div class="small mute">Audio still uploading</div>'}${v.text?`<p class="small" style="margin:8px 0 0">${esc(v.text)}</p>`:''}</div>`).join('')}
function conciseOf(s){return s.c||(s.t.split(/(?<=[.!?])\s/)[0])}
function variants(r){return r.group?st.recipes.filter(x=>x.group===r.group&&x.id!==r.id&&(!x.priv||x.by===st.me)):[]}
function viewRecipe(id){
 const r=rec(id);if(!r)return '';
 const mode=U.mode||'detailed',sv=U.serv||r.serv,k=sv/(r.serv||1),a=avail(r);
 const groups=[...new Set(r.ings.map(i=>i.g||''))];
 const vs=variants(r);
 const edit=canEdit(r);
 return `<div class="screen" id="sc-r"><div class="bar"><button class="ib" data-a="back" aria-label="Back">${ic('back')}</button><h2></h2><button class="ib" data-fav="${r.id}" aria-label="Favourite" style="color:${r.fav?'#C8553D':'inherit'}">${ic('heart').replace('fill="none"','')}</button><button class="ib" data-a="rmore" aria-label="More">${ic('more')}</button></div>
 <div class="body">
 <div class="hero"><div class="cov">${cover(r.name)}</div></div>
 <h1 class="h1" style="margin-top:14px">${esc(r.name)}</h1>
 ${r.desc?`<p class="mute" style="margin:6px 0 0">${esc(r.desc)}</p>`:''}
 <div style="margin-top:10px">${r.draft?'<span class="pill warn">Draft</span>':''}${r.priv?'<span class="pill">Private</span>':''}${r.cat?`<span class="pill">${esc(r.cat)}</span>`:''}${r.cuisine?`<span class="pill">${esc(r.cuisine)}</span>`:''}${(r.tags||[]).map(t=>`<span class="pill">${esc(t)}</span>`).join('')}</div>
 <div class="g3" style="margin-top:14px">${[['Prep',mins(r.prep)||'–'],['Cook',mins(r.cook)||'–'],['Level','']].map(x=>`<div class="card" style="padding:10px;text-align:center"><div class="lbl">${x[0]}</div><b>${x[1]||(r.diff||'–')}</b></div>`).join('')}</div>
 ${vs.length?`<div class="sec"><div class="lbl" style="margin-bottom:6px">Other versions of this dish</div><div class="chips">${vs.map(v=>`<button class="chip" data-openr="${v.id}">${esc(v.name)} · ${esc(uname(v.by))}</button>`).join('')}</div></div>`:''}
 <div class="note" style="margin-top:12px">${ic('users').replace('class="i"','class="i" style="width:16px;height:16px;vertical-align:-3px"')} Contributed by <b>${esc(uname(r.by))}</b>${r.entered!==r.by?`, entered by ${esc(uname(r.entered))}`:''}. Added ${fmtDate(r.created)}, updated ${fmtDate(r.updated)}.<br>${r.lastCooked?`Last cooked ${daysAgo(r.lastCooked)===0?'today':daysAgo(r.lastCooked)+' days ago'} (${fmtDate(r.lastCooked)}).`:'Not cooked yet.'}</div>
 <div class="sec"><div class="top"><h2 class="h2">Ingredients</h2><div class="row"><button class="mini" data-sv="-1" aria-label="Fewer servings">−</button><span class="small"><b>${sv}</b> servings</span><button class="mini" data-sv="1" aria-label="More servings">+</button></div></div>
 <div class="card" style="padding:6px 16px">${groups.map(g=>`${g?`<div class="lbl" style="padding-top:10px">${esc(g)}</div>`:''}${r.ings.filter(i=>(i.g||'')===g).map(i=>{const s=setStock(i.n);const d=!s||s.st==='Out of stock'?'out':s.st==='Low'?'low':'';return `<div class="ing"><span class="q">${i.q===''?'':fq(i.q*k)} ${esc(i.u)}</span><span class="grow">${esc(i.n)}${i.note?`<br><span class="small mute">${esc(i.note)}</span>`:''}${mlNote(i,k)}</span><span class="dot ${d}" title="${d==='out'?'Missing':d==='low'?'Running low':'In your kitchen'}"></span></div>`}).join('')}`).join('')}</div>
 <div class="row sp" style="margin-top:10px"><span class="small mute">${a.have.length} in stock · ${a.low.length} low · ${a.miss.length} missing</span>${a.miss.length+a.low.length?`<button class="btn sm sec2" data-a="short">${ic('cart')} Add to shopping list</button>`:''}</div></div>
 <div class="sec"><div class="top"><h2 class="h2">Method</h2></div><div class="seg" style="margin-bottom:6px"><button class="${mode==='detailed'?'on':''}" data-mode="detailed">Detailed</button><button class="${mode==='concise'?'on':''}" data-mode="concise">Concise</button></div>
 <div class="card" style="padding:6px 16px">${r.steps.map((s,i)=>`<div class="step"><span class="n">${i+1}</span><div class="grow"><div>${esc(mode==='concise'?conciseOf(s):s.t)}</div>${s.timer?`<span class="pill" style="margin-top:6px">${ic('clock').replace('class="i"','class="i" style="width:13px;height:13px;vertical-align:-2px"')} ${mins(s.timer/60)}</span>`:''}${stepMedia(r,s)}</div></div>`).join('')||'<div class="empty">No steps yet.</div>'}</div>
 ${mode==='concise'?'<p class="tiny mute">Concise view is a summary. The detailed instructions are unchanged.</p>':''}</div>
 ${r.tips?`<div class="sec"><h2 class="h2" style="margin-bottom:8px">Cooking tips</h2><div class="note">${esc(r.tips)}</div></div>`:''}
 ${cookedNotes(r)}
 ${r.family?`<div class="sec"><h2 class="h2" style="margin-bottom:8px">Family notes</h2><div class="note">${esc(r.family)}</div></div>`:''}
 ${(vArr(r).length||r.voice)?`<div class="sec"><h2 class="h2" style="margin-bottom:8px">Voice recordings</h2>${voiceCards(r)}</div>`:''}
 ${r.links&&r.links.length?`<div class="sec"><h2 class="h2" style="margin-bottom:8px">Links</h2><div class="list">${r.links.map(l=>`<a class="li" href="${esc(l.url)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">${ic('link')}<span class="grow"><b>${esc(l.title||l.url)}</b><br><span class="small mute">${esc(l.desc||l.url)}</span></span></a>`).join('')}</div><p class="tiny mute">Saved as a bookmark only. Instructions are not copied from the website.</p></div>`:''}
 </div>
 <div class="foot"><button class="btn full" data-cook="${r.id}">${ic('pot')} Start cooking</button>${edit?`<button class="btn ghost" data-edit="${r.id}" aria-label="Edit">${ic('pen')}</button>`:''}</div></div>`}
function viewCook(id){
 const r=rec(id),i=U.cs.i,n=r.steps.length,s=r.steps[i],done=i>=n;
 const ck=U.cs.ck;
 if(U.cs.ing)return `<div class="screen"><div class="bar"><button class="ib" data-a="cookback" aria-label="Close">${ic('x')}</button><h2>${esc(r.name)}</h2></div><div class="body"><h2 class="h2" style="margin-bottom:6px">Gather your ingredients</h2>${lastNote(r)}<p class="mute small" style="margin:0 0 12px">Tick each one as you collect it. ${Object.keys(ck).filter(k=>ck[k]).length} of ${r.ings.length} ready.</p><div class="card" style="padding:4px 16px">${r.ings.map(g=>`<button class="ing" style="width:100%;align-items:center" data-ck="${g.id}"><span class="cb ${ck[g.id]?'on':''}">${ck[g.id]?ic('chk').replace('class="i"','class="i" style="width:16px;height:16px"'):''}</span><span class="q" style="width:auto;min-width:70px">${g.q===''?'':fq(g.q)} ${esc(g.u)}</span><span class="grow" style="${ck[g.id]?'text-decoration:line-through;color:var(--soft)':''}">${esc(g.n)}</span></button>`).join('')}</div></div><div class="foot"><button class="btn full" data-a="cookgo">Start step 1</button></div></div>`;
 if(done)return `<div class="screen"><div class="bar"><button class="ib" data-a="cookback" aria-label="Close">${ic('x')}</button><h2>All done</h2></div><div class="body" style="text-align:center;padding-top:40px"><div class="cov sq" style="width:180px;margin:0 auto;border-radius:50%">${cover(r.name)}</div><h1 class="h1" style="margin-top:20px">Finished cooking?</h1><p class="mute">Mark it as cooked to update its last cooked date. Just opening a recipe never does this.</p></div><div class="foot" style="flex-direction:column"><button class="btn full" data-markcooked="${r.id}">${ic('chk')} Mark as cooked today</button><button class="btn ghost full" data-a="cookback">Not now</button></div></div>`;
 const t=U.cs.t;
 return `<div class="screen"><div class="bar"><button class="ib" data-a="cookback" aria-label="Close">${ic('x')}</button><h2>${esc(r.name)}</h2><button class="ib" data-a="cookings" aria-label="Ingredients">${ic('shelf')}</button>${cookTools()}</div>
 <div class="row sp small mute" style="margin-bottom:6px"><span>Step ${i+1} of ${n}</span><span>${Math.round(i/n*100)}%</span></div><div class="prog"><i style="width:${(i+1)/n*100}%"></i></div>
 <div class="body" style="padding-top:20px">${U.cs.hf?'<p class="tiny mute" style="margin:0 0 8px">Listening. Say next, back, repeat or timer.</p>':''}<div class="big">${esc(s.t)}</div>
 ${s.photo?`<div class="cov" style="margin-top:16px"><img src="${s.photo}" alt="Step photo"></div><div class="tiny mute" style="margin-top:4px">Step photo</div>`:s.photos?`<div class="cov" style="margin-top:16px">${cover(r.name+i)}</div><div class="tiny mute" style="margin-top:4px">Step photo</div>`:''}
 ${vFor(r,s).length?vFor(r,s).map(v=>`<div class="card" style="margin-top:16px"><div class="lbl" style="margin-bottom:6px">Voice note</div><audio controls src="${v.url}"></audio>${v.text?`<p class="small" style="margin:8px 0 0">${esc(v.text)}</p>`:''}</div>`).join(''):s.voice?`<div class="card row sp" style="margin-top:16px"><span class="row">${ic('mic')} Voice note for this step</span><button class="btn sm sec2" data-a="fakeplay">${ic('play')} Play</button></div>`:''}
 ${s.timer?`<div class="card" style="margin-top:16px;text-align:center"><div class="lbl">Timer</div><div class="tm" id="tm">${fmtT(t==null?s.timer:t)}</div><div class="row" style="justify-content:center;margin-top:8px"><button class="btn sm" data-a="tstart">${U.cs.run?ic('pause')+' Pause':ic('play')+' Start'}</button><button class="btn sm ghost" data-a="treset">Reset</button></div></div>`:''}
 </div>
 <div class="foot"><button class="btn ghost" data-a="cprev" ${i===0?'disabled':''} style="flex:1">Previous</button><button class="btn" data-a="cnext" style="flex:2">${i===n-1?'Finish':'Next step'}</button></div></div>`}
const fmtT=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function startTimer(){const s=rec(U.cs.id).steps[U.cs.i];if(U.cs.run){clearInterval(U.cs.iv);U.cs.run=false;draw();return}
 if(U.cs.t==null)U.cs.t=s.timer;U.cs.run=true;U.cs.iv=setInterval(()=>{U.cs.t--;const e=$('#tm');if(e)e.textContent=fmtT(U.cs.t);if(U.cs.t<=0){clearInterval(U.cs.iv);U.cs.run=false;beep();toast('Timer finished');draw()}},1000);draw()}
function stopTimer(){if(U.cs){clearInterval(U.cs.iv);U.cs.run=false;U.cs.t=null}}
