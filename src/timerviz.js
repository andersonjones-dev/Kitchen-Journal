/* Cooking timer: big mm:ss, a fan of tick marks that fade as time passes, and a pot whose soup level drops with the countdown. */
function tvFmt(s){s=Math.max(0,Math.round(s));return String(Math.floor(s/60)).padStart(2,'0')+' : '+String(s%60).padStart(2,'0')}
function tvTicks(f){let o='';for(let i=0;i<9;i++){const a=(20+i*17.5)*Math.PI/180,cx=130,cy=14,R=74,c=Math.cos(a),s=Math.sin(a),on=(i+1)/9<=f+0.001;
  o+=`<line class="tk${on?'':' off'}" data-k="${i}" x1="${(cx+(R-7)*c).toFixed(1)}" y1="${(cy+(R-7)*s).toFixed(1)}" x2="${(cx+(R+7)*c).toFixed(1)}" y2="${(cy+(R+7)*s).toFixed(1)}"/>`}return o}
function tvLevel(f){return 30+(1-Math.max(.06,Math.min(1,f)))*58}
function timerHtml(r,s,t){const total=s.timer,cur=t==null?total:t,f=total?cur/total:0;
 const bub=[[30,1.6,2.6,0,48,2],[38,2.8,3.1,.7,56,-3],[46,1.3,2.2,1.4,50,3],[54,3.2,3.4,.2,58,-2],[62,1.8,2.5,1.9,52,2],[70,2.6,3.0,.9,56,-3],[78,1.4,2.3,2.3,48,3],[86,2.2,2.9,1.2,54,-2],[34,2.2,2.8,2.0,52,3],[50,1.2,2.1,.5,46,-3],[66,3.4,3.5,1.6,58,2],[74,1.7,2.4,.1,50,-2],[42,1.9,2.7,2.6,54,3],[58,2.4,3.2,1.1,56,-3],[82,1.5,2.2,.3,48,2],[26+4,3,3.3,2.8,58,-2]].map(b=>`<circle class="bub" cx="${b[0]}" cy="64" r="${b[1]}" style="--d:${b[2]}s;--rise:${b[4]}px;--sx:${b[5]}px;animation-delay:-${b[3]}s"/>`).join('');
 return `<div class="ctimer${U.cs.run?' run':''}${cur<=0?' fin':''}" id="ct" data-total="${total}">
 <div class="clbl">COOKING ${esc(r.name.toUpperCase())}</div>
 <div class="ctm" id="tm" aria-live="off">${tvFmt(cur)}</div>
 <svg class="cdial" viewBox="0 0 260 100" aria-hidden="true"><circle class="cdot" cx="130" cy="14" r="4.5"/><g id="ctk">${tvTicks(f)}</g></svg>
 <svg class="cpot" viewBox="0 0 120 110" aria-hidden="true"><defs><clipPath id="cpc"><rect x="25" y="26" width="70" height="68" rx="5"/></clipPath><linearGradient id="cpg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--liq1)"/><stop offset="1" stop-color="var(--liq2)"/></linearGradient></defs>
  <g clip-path="url(#cpc)"><g id="cliq" style="transform:translateY(${tvLevel(f).toFixed(1)}px)"><g class="bob"><path class="cwave2" d="M-60 1q15 6 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V80H-60z" fill="var(--liq1)" opacity=".55"/><path class="cwave" d="M-60 0q15-7 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V80H-60z" fill="url(#cpg)"/>${bub}</g></g></g>
  <path class="pot" d="M24 26V90a6 6 0 0 0 6 6H90a6 6 0 0 0 6-6V26"/><g class="lid"><path class="pot" d="M13 24H107M54 24a6 6 0 0 1 12 0"/></g><path class="burn" d="M32 104H88"/></svg>
 <div class="row" style="justify-content:center;gap:10px"><button class="btn sm" data-a="tstart">${U.cs.run?ic('pause')+' Pause':ic('play')+' Start'}</button><button class="btn sm ghost" data-a="treset">Reset</button></div></div>`}
function paintTimer(){const c=document.getElementById('ct');if(!c||!U.cs)return;const total=+c.dataset.total,t=U.cs.t==null?total:U.cs.t,f=total?Math.max(0,t)/total:0;
 const tm=document.getElementById('tm');if(tm)tm.textContent=tvFmt(t);const l=document.getElementById('cliq');if(l)l.style.transform='translateY('+tvLevel(f).toFixed(1)+'px)';
 c.querySelectorAll('.tk').forEach(k=>k.classList.toggle('off',!((+k.dataset.k+1)/9<=f+0.001)))}
