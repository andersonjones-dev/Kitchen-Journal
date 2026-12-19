// Licence gate (AppKey). Off until config.js says licenceRequired:true, so nothing changes before go-live.
// Order: licence lock screen (once per device) -> sign in -> app. The demo is always free.
const LKEY=!!(window.KJ_CONFIG&&KJ_CONFIG.licenceRequired);
let LIC=null,LK=null,LPLANS=null,lkBusy=false;
const LAPI='https://vdzkmswmbacdrpfjiwot.supabase.co/functions/v1/checkout',LPEND='pinchOfHome.pendingOrder';
function lkStore(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function lkLoad(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function lkPost(body){return fetch(LAPI,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json().catch(()=>({})).then(j=>{if(!r.ok)throw new Error(j.error||'Something went wrong. Please try again.');return j}))}
const lkPrice=p=>'₹'+Math.round(p.amount/100)+(p.period==='lifetime'?' once':p.period==='annual'?' a year':' a month');
function lkColors(){const g=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();return{bg:g('--card'),ink:g('--ink'),muted:g('--mute'),line:g('--line'),field:g('--bg'),accent:g('--btn'),onAccent:'#ffffff',danger:g('--bad')}}
function lkEl(){let e=document.getElementById('lock');if(!e){e=document.createElement('div');e.id='lock';e.className='lock';document.body.appendChild(e);
 e.addEventListener('click',ev=>{const b=ev.target.closest('[data-lk]');if(b)lkAct(b.dataset.lk,b)})}return e}
function lkShow(html){const e=lkEl();e.hidden=false;e.innerHTML=`<div class="lockin"><div class="lkmark">${ic('book')}</div><h1>Pinch of Home</h1><p class="mute" style="margin:2px 0 18px">Recipes worth remembering</p>${html}<p class="tiny mute" style="margin-top:18px">© 2026 Anderson Jones</p></div>`}
function lkVisible(){const e=document.getElementById('lock');return !!e&&!e.hidden}
function lkHide(){const e=document.getElementById('lock');if(e)e.hidden=true}
let lkAt='',lkMsg='';
function lkHome(msg){
 lkAt='home';lkMsg=msg||lkMsg;msg=lkMsg;
 lkShow(`<p style="margin:0 0 14px">${esc(msg||'Enter your licence key to open the app. One payment, yours for good.')}</p>
 <button class="btn full" data-lk="key">Enter licence key</button>
 ${LPLANS&&LPLANS.length?`<button class="btn full sec2" style="margin-top:10px" data-lk="buy">Buy for ${esc(lkPrice(LPLANS[0]).replace(' once',''))}</button>`:''}
 <button class="btn full ghost" style="margin-top:10px" data-lk="demo">Try the demo</button>`)}
function lkAct(a,b){
 if(a==='key')return LK.openKeyScreen({container:document.getElementById('lock'),colors:lkColors(),onClose:()=>lkCheck()});
 if(a==='demo'){lkHide();return A_cloud.startdemo()}
 if(a==='buy')return lkForm(LPLANS[0]);
 if(a==='home')return lkHome();
 if(a==='copy'){try{navigator.clipboard.writeText(b.dataset.key).then(()=>{b.textContent='Copied'})}catch(e){}return}
 if(a==='start'){b.disabled=true;b.textContent='Unlocking…';return LK.activate(b.dataset.key).then(r=>{if(r.ok)lkCheck();else{document.getElementById('lkerr').textContent=r.message;b.disabled=false;b.textContent='Open the app'}})}
 if(a==='pay'){
  const n=document.getElementById('lk-n').value,m=document.getElementById('lk-e').value,err=document.getElementById('lkerr');
  err.textContent='';b.disabled=true;b.textContent='Starting…';
  lkPost({action:'guest_order',product:'pinch-of-home',tier:b.dataset.tier,period:b.dataset.period,name:n,email:m}).then(o=>{lkStore(LPEND,{id:o.orderId,at:Date.now()});return lkRazor(o).then(lkFinish)})
  .catch(x=>{err.textContent=x.message||'Payment did not go through.';b.disabled=false;b.textContent='Pay'})}}
function lkForm(p){
 lkAt='form';lkShow(`<p style="margin:0 0 12px"><b>${esc(p.name)}</b> · ${esc(lkPrice(p))}</p>
 <input class="inp" id="lk-n" placeholder="Your name" autocomplete="name" aria-label="Your name"><input class="inp" id="lk-e" placeholder="Email (for your receipt)" type="email" inputmode="email" autocomplete="email" aria-label="Email" style="margin-top:8px">
 <div id="lkerr" class="small" style="color:var(--bad);min-height:20px;margin:8px 0"></div>
 <button class="btn full" data-lk="pay" data-tier="${esc(p.tier)}" data-period="${esc(p.period)}">Pay ₹${Math.round(p.amount/100)}</button><button class="btn full ghost" style="margin-top:10px" data-lk="home">Back</button>`)}
function lkRazor(o){return new Promise((ok,no)=>{
 const open=()=>{new Razorpay({key:o.keyId,order_id:o.orderId,name:'Pinch of Home',description:o.planName,prefill:{name:o.name,email:o.email},theme:{color:'#2F6B2A'},handler:r=>ok(r),modal:{ondismiss:()=>no(new Error('Payment was not completed. You have not been charged.'))}}).open()};
 if(window.Razorpay)return open();
 const sc=document.createElement('script');sc.src='https://checkout.razorpay.com/v1/checkout.js';sc.onload=open;sc.onerror=()=>no(new Error('Could not open the payment screen. Check your internet and try again.'));document.head.appendChild(sc)})}
function lkFinish(r){return lkPost({action:'guest_verify',orderId:r.razorpay_order_id,paymentId:r.razorpay_payment_id,signature:r.razorpay_signature}).then(j=>lkDone(j.key))}
function lkDone(key){lkStore(LPEND,null);lkAt='done';
 lkShow(`<p style="margin:0 0 8px"><b>Payment received. Thank you!</b></p><p class="small mute" style="margin:0 0 8px">Your licence key. Keep it safe: you can use it again if you reinstall.</p>
 <div class="card" style="font-family:ui-monospace,Menlo,monospace;font-size:19px;letter-spacing:.04em;text-align:center">${esc(key)}</div>
 <p class="tiny mute" style="margin:10px 0">You enter this key once per phone. Updates never ask again. You will need it again if you reinstall the app or move to a new phone, and each key works on up to 5 devices. It is also in your receipt email.</p>
 <div id="lkerr" class="small" style="color:var(--bad);min-height:20px"></div>
 <button class="btn full ghost" data-lk="copy" data-key="${esc(key)}">Copy key</button><button class="btn full" style="margin-top:10px" data-lk="start" data-key="${esc(key)}">Open the app</button>`)}
function lkRecover(){const p=lkLoad(LPEND);if(!p)return;if(Date.now()-p.at>864e5)return lkStore(LPEND,null);
 lkPost({action:'guest_result',orderId:p.id}).then(j=>{if(j.paid)lkDone(j.key)}).catch(()=>{})}
// Resolves true when this device may open the app.
function lkCheck(){
 if(lkBusy)return;lkBusy=true;
 return LK.status().then(s=>{if(LK.allows(s,'basic')){LIC=s;lkHide();const f=lkNext;lkNext=null;if(f)f();return}lkHome(s&&s.message)})
 .catch(()=>lkHome('Connect to the internet once to confirm your licence.')).then(()=>{lkBusy=false})}
let lkNext=null;
function gateThen(fn){
 if(!LKEY||new URLSearchParams(location.search).get('demo'))return fn();
 LK=LK||AppKeyLicence.create({product:'pinch-of-home',trialDays:0});lkNext=fn;
 fetch(LAPI+'?plans=pinch-of-home').then(r=>r.json()).then(j=>{LPLANS=j.configured?j.plans:[];if(lkAt==='home'&&lkVisible())lkHome()}).catch(()=>{});
 lkCheck().then(()=>{if(lkVisible())lkRecover()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&lkNext)lkCheck()})}
function licenceCard(){
 if(!LKEY||!LIC)return '';
 return `<div class="card" style="margin-top:12px"><div class="lbl" style="margin-bottom:6px">Licence</div><b>${LIC.complimentary?'Free access':'Active'}</b><br><span class="small mute">${LIC.complimentary?'Granted by the app owner.':'One-time purchase. Yours for good.'}</span></div>`}
