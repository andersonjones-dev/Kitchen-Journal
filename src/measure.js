// Measure sheet: the slider-based amount picker used for every quantity in the app
// (recipe ingredients, kitchen stock, household measures). Needs measure-slider.js.
const MEAS_G={g:1,kg:1000},MEAS_V={ml:1,l:1000,tsp:5,tbsp:15,cup:240};
const MEAS_FRAC={max:8,step:.25,tick:.25,major:1,label:1};
const MEAS_R={
 g:[{max:200,step:5,tick:5,major:25,label:50},{max:1000,step:25,tick:25,major:100,label:200}],
 kg:[{max:5,step:.25,tick:.25,major:1,label:1},{max:25,step:1,tick:1,major:5,label:5}],
 ml:[{max:250,step:5,tick:5,major:25,label:50},{max:1000,step:25,tick:25,major:100,label:200}],
 l:[{max:5,step:.25,tick:.25,major:1,label:1},{max:25,step:1,tick:1,major:5,label:5}],
 tsp:[{max:6,step:.25,tick:.25,major:1,label:1}],
 tbsp:[MEAS_FRAC],cup:[MEAS_FRAC],
 pcs:[{max:12,step:.5,tick:.5,major:1,label:2},{max:60,step:1,tick:1,major:5,label:10}],
 pinch:[{max:6,step:1,tick:1,major:1,label:1}],
 bunch:[{max:6,step:.5,tick:.5,major:1,label:1}]
};
const measRanges=u=>MEAS_R[u]||(measureFor(u)?[MEAS_FRAC]:MEAS_R.pcs);
const measGrid=(v,s)=>Math.abs(v/s-Math.round(v/s))<1e-6;
function measPick(u,v){const rs=measRanges(u);let i=rs.findIndex(r=>v<=r.max&&measGrid(v,r.step));if(i<0)i=rs.findIndex(r=>v<=r.max);return i<0?rs.length-1:i}
function measFactor(u){if(MEAS_G[u])return{f:'w',k:MEAS_G[u]};if(MEAS_V[u])return{f:'v',k:MEAS_V[u]};const m=measureFor(u);return m&&m.ml?{f:'v',k:m.ml}:null}
function measConv(v,from,to){const a=measFactor(from),b=measFactor(to);return a&&b&&a.f===b.f?{v:v*a.k/b.k,conv:true}:{v,conv:false}}
const measNum=v=>String(Math.round(v*1000)/1000);
function measParse(s){s=String(s).trim().replace('¼',' 1/4').replace('½',' 1/2').replace('¾',' 3/4').replace(',','.').trim();if(!s)return NaN;
 const p=s.split(/\s+/);let t=0;for(const x of p){const f=x.match(/^(\d+)\/(\d+)$/);if(f)t+=+f[1]/(+f[2]||NaN);else if(/^\d*\.?\d+$/.test(x))t+=parseFloat(x);else return NaN}return t}
function measLabel(q,u){const t=q===''||q==null?'':fq(+q)||'0';return t?esc(t+(u?' '+u:'')):''}
function measBtn(id,q,u,key,extra){const l=measLabel(q,u);return `<button type="button" class="inp mbtn${l?'':' ph'}" ${id?`id="${id}"`:''} data-meas="${key}" aria-label="Amount: ${l||'not set'}. Opens the measure slider" ${extra||''}><span>${l||'Amount'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5l4 5.5H8zM12 19.5l-4-5.5h8z"/></svg></button>`}
function measOpts(m){const r=measRanges(m.u)[m.ri],fr=r.step<1,fmt=v=>fr?(fq(v)||'0'):String(v),u=m.u||'';
 return{min:0,max:r.max,step:r.step,value:Math.min(m.v||0,r.max),unit:u.length>7?u.slice(0,6)+'…':u,tickInterval:r.tick,majorInterval:r.major,labelInterval:r.label,formatValue:fmt,formatLabel:fmt,ariaLabel:'Amount',
  onChange(v){m.v=v;m.touched=true;m.blank=false;measSync()}}}
function measMlText(m){const h=measureFor(m.u);return h&&h.ml&&!m.blank?'≈ '+Math.round(m.v*h.ml)+' ml':''}
function measSync(){const m=U.m;if(!m)return;const i=$('#meas-v');if(i&&document.activeElement!==i)i.value=m.blank?'':measNum(m.v);const n=$('#meas-ml');if(n)n.textContent=measMlText(m)}
function measSheet(s){const m=U.m;if(!m)return '';const rs=measRanges(m.u),r=rs[m.ri];
 const units=m.lock?'':unitSel(m.u);
 return `<h3>${esc(m.title)}</h3>
 <div class="mrow"><label for="meas-u">Unit</label>${m.lock?`<b>${esc(m.lock)}</b>`:`<select class="inp" id="meas-u" aria-label="Unit">${units.map(u=>`<option value="${esc(u)}" ${u===m.u?'selected':''}>${esc(u)||'No unit'}</option>`).join('')}</select>`}</div>
 <div class="mpanel"><div id="meas-ms"></div></div>
 <div class="mhint small mute" id="meas-ml" aria-live="polite">${measMlText(m)}</div>
 <div class="mctl"><button type="button" class="mstep" data-a="measminus" aria-label="Less">−</button><input class="inp" id="meas-v" inputmode="decimal" autocomplete="off" aria-label="Exact amount" placeholder="Amount" value="${m.blank?'':measNum(m.v)}"><button type="button" class="mstep" data-a="measplus" aria-label="More">+</button></div>
 <div class="row mlinks">${m.ri>0?'<button type="button" class="link small" data-a="measfine">‹ Finer range</button>':''}<span class="grow"></span>${m.ri<rs.length-1?'<button type="button" class="link small" data-a="measwide">Wider range ›</button>':''}</div>
 <div class="row" style="margin-top:8px"><button type="button" class="btn ghost" data-a="meascancel" style="flex:1">Cancel</button>${m.canClear?'<button type="button" class="btn ghost" data-a="measclear" style="flex:1">Clear</button>':''}<button type="button" class="btn" data-a="measdone" style="flex:1.2">Done</button></div>`}
function mountMeas(){const el=document.getElementById('meas-ms');
 if(U.mslider&&(!el||U.mslider.el!==el)){try{U.mslider.destroy()}catch(e){}U.mslider=null}
 if(!el||!U.m||U.mslider||typeof MeasureSlider==='undefined')return;
 U.mslider=new MeasureSlider(el,measOpts(U.m))}
function measFinish(q){const m=U.m;U.m=null;
 if(m.k==='ing'){const g=U.ed.r.ings[m.i];g.q=q===''?'':+measNum(q);g.u=m.u;U.ed.dirty=true;U.sheet=null}
 else if(m.k==='stk')U.sheet={t:'stk',id:m.id,draft:Object.assign({},m.draft,{q:q===''?'':measNum(q),u:m.u})};
 else U.sheet={t:'term',kind:'measure',draft:{n:m.draft.n,v:q===''?'':measNum(q)}};
 draw()}
function stkBtnSync(){const b=$('#st-mb');if(b)b.querySelector('span').textContent=measLabel($('#st-q').value,$('#st-u').value)||'Amount'}
const A_meas={
 measopen(el){const[k,a]=el.dataset.meas.split('|');let m;
  if(k==='ing'){const g=U.ed.r.ings[+a],blank=g.q===''||g.q==null;m={k,i:+a,title:g.n||'Ingredient amount',u:g.u||'',v:blank?0:+g.q,blank,canClear:true}}
  else if(k==='stk'){const it=a?st.stock.find(x=>x.id===a):null,q=$('#st-q').value,blank=q==='';
   m={k,id:a||'',title:($('#st-n')?$('#st-n').value:it&&it.n)||'Amount in stock',u:$('#st-u').value,v:blank?0:parseFloat(q)||0,blank,canClear:true,draft:{n:$('#st-n')?$('#st-n').value:(it?it.n:''),q,u:$('#st-u').value,note:$('#st-note').value}}}
  else{const v=$('#tm-v').value,blank=v==='';m={k:'term',title:'Size of this measure',u:'ml',lock:'Millilitres',v:blank?0:parseFloat(v)||0,blank,canClear:false,draft:{n:$('#tm-n').value,v}}}
  m.ri=measPick(m.u,m.v);U.m=m;sheet({t:'meas'})},
 measminus(){measStep(-1)},measplus(){measStep(1)},
 measwide(){const m=U.m;m.ri=Math.min(measRanges(m.u).length-1,m.ri+1);draw()},
 measfine(){const m=U.m;m.ri=Math.max(0,m.ri-1);m.v=Math.min(m.v,measRanges(m.u)[m.ri].max);draw()},
 measdone(){const m=U.m,i=$('#meas-v');if(i&&i.value.trim()){const x=measParse(i.value);if(!isNaN(x)){m.v=x;m.blank=false;m.touched=true}}measFinish(m.blank&&!m.touched?'':m.v)},
 measclear(){measFinish('')},
 meascancel(){const m=U.m;U.m=null;U.sheet=m.k==='ing'?null:m.k==='stk'?{t:'stk',id:m.id,draft:m.draft}:{t:'term',kind:'measure',draft:m.draft};draw()}
};
function measStep(d){const m=U.m,r=measRanges(m.u)[m.ri];let v=(m.blank?0:m.v)+d*r.step;v=Math.round(v/r.step)*r.step;v=Math.max(0,Math.min(r.max,Math.round(v*1000)/1000));
 m.v=v;m.touched=true;m.blank=false;if(U.mslider)U.mslider.setValue(v,{silent:true});const i=$('#meas-v');if(i){i.value=measNum(v)}measSync()}
document.addEventListener('change',ev=>{const e=ev.target;if(e.id!=='meas-u'||!U.m)return;const m=U.m,old=m.u;m.u=e.value;
 if(!m.blank){const c=measConv(m.v,old,m.u);m.v=c.v;m.ri=measPick(m.u,m.v);if(c.conv){const r=measRanges(m.u)[m.ri];m.v=Math.max(r.step,Math.round(m.v/r.step)*r.step);m.v=Math.min(m.v,r.max)}}else m.ri=0;
 draw()});
document.addEventListener('input',ev=>{const e=ev.target;if(e.id!=='meas-v'||!U.m)return;const m=U.m,x=measParse(e.value);if(isNaN(x)||x<0)return;
 m.v=x;m.touched=true;m.blank=false;const rs=measRanges(m.u);
 if(x>rs[m.ri].max&&m.ri<rs.length-1){m.ri=measPick(m.u,x);const keep=e.value;draw();const n=$('#meas-v');if(n){n.value=keep;n.focus()}return}
 if(U.mslider)U.mslider.setValue(Math.min(x,rs[m.ri].max),{silent:true});const n=$('#meas-ml');if(n)n.textContent=measMlText(m)});
