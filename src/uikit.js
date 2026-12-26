// Shared UI feel: haptics, press ripple, card-to-screen opening, draggable sheet, swipe actions, pull to refresh with a glove hand.
(function(){
 var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 /* ---- haptics: Android vibrates; iPhone gets a tick from a hidden system switch ---- */
 var lab=null;
 function haptic(k){try{if(navigator.vibrate){navigator.vibrate(k==='heavy'?20:k==='medium'?12:6);return}
  if(!lab){lab=document.createElement('label');lab.style.cssText='position:fixed;left:-60px;top:-60px;width:20px;height:20px;opacity:.01;pointer-events:none';var i=document.createElement('input');i.type='checkbox';i.setAttribute('switch','');lab.appendChild(i);document.body.appendChild(lab)}
  lab.click()}catch(e){}}
 window.haptic=haptic;
 var TAP='button,[role=tab],[role=switch],.rrow,.chip,.btn,[data-a],[data-tab]';
 document.addEventListener('click',function(e){if(e.target.closest(TAP)&&!e.target.closest('.dn'))haptic('light')},true);
 /* ---- ripple on buttons ---- */
 document.addEventListener('pointerdown',function(e){if(reduce)return;var t=e.target.closest('.btn');if(!t)return;var r=t.getBoundingClientRect(),s=Math.max(r.width,r.height)*2.2,d=document.createElement('span');d.className='rip';d.style.cssText='width:'+s+'px;height:'+s+'px;left:'+(e.clientX-r.left-s/2)+'px;top:'+(e.clientY-r.top-s/2)+'px';t.appendChild(d);setTimeout(function(){d.remove()},520)},true);
 /* ---- opening a recipe grows out of the tapped row ---- */
 var openRect=null,openAt=0;
 document.addEventListener('click',function(e){var t=e.target.closest('.rrow,[data-open],[data-openr]');if(t&&!t.closest('.ml')){openRect=t.getBoundingClientRect();openAt=Date.now()}},true);
 function sheetOpening(el){if(reduce)return;try{el.animate([{transform:'translateY(100%)'},{transform:'translateY(-1.5%)',offset:.7},{transform:'translateY(0)'}],{duration:480,easing:'cubic-bezier(.25,.9,.35,1)'})}catch(e){}}
 var hadSheet=false;
 function onMut(){var app=document.getElementById('app');if(!app)return;
  var sc=app.querySelector(':scope > .screen, .screen');
  if(sc&&openRect&&Date.now()-openAt<700&&!sc._grown){sc._grown=1;var b=sc.getBoundingClientRect(),r=openRect;openRect=null;if(!reduce&&b.width){
   var from='inset('+Math.max(0,r.top-b.top)+'px '+Math.max(0,b.right-r.right)+'px '+Math.max(0,b.bottom-r.bottom)+'px '+Math.max(0,r.left-b.left)+'px round 16px)';
   try{sc.animate([{clipPath:from,opacity:.6},{clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1}],{duration:440,easing:'cubic-bezier(.2,.9,.3,1)'})}catch(e){}}}
  var sh=app.querySelector('.sheet');if(sh&&!hadSheet)sheetOpening(sh);hadSheet=!!sh}
 new MutationObserver(onMut).observe(document.body,{childList:true,subtree:true});
 /* ---- drag the sheet down to close ---- */
 (function(){var sh=null,sy=0,dy=0,on=false;
  document.addEventListener('pointerdown',function(e){var g=e.target.closest('.grab');if(!g)return;sh=g.closest('.sheet');if(!sh)return;on=true;sy=e.clientY;dy=0;sh.style.transition='none';try{g.setPointerCapture(e.pointerId)}catch(_){}});
  document.addEventListener('pointermove',function(e){if(!on)return;dy=Math.max(-16,e.clientY-sy);sh.style.transform='translateY('+(dy<0?dy*.3:dy)+'px)'});
  function end(){if(!on)return;on=false;var s=sh;if(dy>s.offsetHeight*.4){haptic('medium');s.style.transition='transform .28s ease-in';s.style.transform='translateY(110%)';setTimeout(function(){if(window.A&&A.closesheet)A.closesheet();else closeSheet()},240)}else{s.style.transition='transform .45s cubic-bezier(.25,1.4,.45,1)';s.style.transform='translateY(0)'}}
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)})();
 /* ---- swipe a recipe row: right = favourite, left = delete (asks first) ---- */
 (function(){var row=null,under=null,sx=0,sy=0,dx=0,mode='',TH=84,done=false;
  document.addEventListener('pointerdown',function(e){var r=e.target.closest('.rrow[data-open]');if(!r||e.pointerType==='mouse')return;row=r;sx=e.clientX;sy=e.clientY;dx=0;mode='';done=false});
  document.addEventListener('pointermove',function(e){if(!row)return;var mx=e.clientX-sx,my=e.clientY-sy;
   if(!mode){if(Math.abs(mx)>10&&Math.abs(mx)>Math.abs(my)*1.6){mode='h';start(e)}else if(Math.abs(my)>10){row=null}return}
   dx=mx;row.style.transform='translateX('+dx+'px)';row.style.transition='none';
   var k=Math.min(1,Math.abs(dx)/TH);under.style.background=dx>0?'#E4A93A':'#C8442F';under.textContent=dx>0?'Favourite':'Delete';under.style.justifyContent=dx>0?'flex-start':'flex-end';under.style.opacity=k;
   if(!done&&Math.abs(dx)>TH){done=true;haptic('medium')}else if(done&&Math.abs(dx)<TH)done=false});
  function start(e){var p=row.parentElement;if(getComputedStyle(p).position==='static')p.style.position='relative';under=document.createElement('div');under.className='swu';under.style.cssText='top:'+row.offsetTop+'px;left:'+row.offsetLeft+'px;width:'+row.offsetWidth+'px;height:'+row.offsetHeight+'px';p.insertBefore(under,row)}
  function end(){if(!row)return;var r=row,u=under,d=dx,m=mode;row=null;under=null;if(m!=='h')return;
   r.style.transition='transform .4s cubic-bezier(.3,1.4,.5,1)';r.style.transform='none';setTimeout(function(){if(u)u.remove()},400);
   var id=r.dataset.open;
   if(d>TH){var x=rec(id);if(x){x.fav=!x.fav;save();haptic('heavy');draw()}}
   else if(d<-TH){var b=document.createElement('button');b.dataset.del=id;b.style.display='none';document.body.appendChild(b);b.click();b.remove()}
   window.__noClick=Date.now()}
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
  document.addEventListener('click',function(e){if(window.__noClick&&Date.now()-window.__noClick<350){e.stopPropagation();e.preventDefault();window.__noClick=0}},true)})();
 /* ---- pull to refresh: a glove hand grabs and tugs ---- */
 var HAND='<svg viewBox="0 0 90 150" width="64" height="107" aria-hidden="true"><path d="M45 0V70" stroke="#111" stroke-width="3" fill="none"/><g stroke="#111" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="#fff"><rect x="31" y="66" width="28" height="14" rx="5"/><path d="M26 82h38v16c0 12-8 20-19 20s-19-8-19-20z"/><g class="fg"><rect class="f1" x="26" y="52" width="9" height="34" rx="4.5"/><rect class="f2" x="36" y="46" width="9" height="40" rx="4.5"/><rect class="f3" x="46" y="48" width="9" height="38" rx="4.5"/><rect class="f4" x="56" y="54" width="9" height="32" rx="4.5"/></g><path class="th" d="M26 98C18 96 14 90 16 84c2-4 7-3 11 1"/></g></svg>';
 var hand=null,ind=null;
 function ensureHand(){if(ind&&ind.isConnected)return;var app=document.getElementById('app');if(!app)return;ind=document.createElement('div');ind.id='ptr-hand';ind.innerHTML=HAND;app.appendChild(ind);ind.style.opacity='0'}
 (function(){var main=null,sy=0,dy=0,on=false,busy=false,TH=78;
  function homeOk(){return typeof U!=='undefined'&&U.tab==='home'&&!U.stack.length&&!U.sheet&&!busy}
  document.addEventListener('touchstart',function(e){var m=e.target.closest('.main');if(!m||!homeOk()||e.target.closest('.ml,.hs,input,textarea,select,.rrow'))return;if(m.scrollTop>0)return;main=m;sy=e.touches[0].clientY;dy=0;on=true},{passive:true});
  document.addEventListener('touchmove',function(e){if(!on)return;var d=e.touches[0].clientY-sy;if(d<=0){if(dy>0){dy=0;set(0)}return}
   if(main.scrollTop>0){on=false;set(0);return}
   e.preventDefault();var was=dy>=TH;dy=d<TH?d:TH+(d-TH)*.25;set(dy);if(!was&&dy>=TH)haptic('medium')},{passive:false});
  function set(v){ensureHand();if(!main)return;main.style.transition='none';main.style.transform='translateY('+(v*.55)+'px)';ind.style.opacity=String(Math.min(1,v/30));
   ind.style.top=(main.getBoundingClientRect().top-ind.parentNode.getBoundingClientRect().top-(main.style.transform?(v*.55):0))+'px';ind.style.transition='none';ind.style.transform='translate(-50%,'+(Math.min(v,TH+30)*.62-70)+'px)';ind.classList.toggle('fist',v>=TH)}
  function end(){if(!on)return;on=false;if(dy>=TH){busy=true;var m=main;m.style.transition='transform .35s cubic-bezier(.25,1.2,.4,1)';m.style.transform='translateY(46px)';ind.style.transition='transform .35s cubic-bezier(.25,1.2,.4,1)';ind.classList.add('fist','tug');
   var job=(typeof CLOUD!=='undefined'&&CLOUD&&typeof pullIdle==='function')?pullIdle():new Promise(function(r){setTimeout(r,900)});
   var t0=Date.now();Promise.resolve(job).catch(function(){}).then(function(){var w=Math.max(0,1000-(Date.now()-t0));setTimeout(function(){haptic('heavy');m.style.transition='transform .5s cubic-bezier(.25,1.3,.4,1)';m.style.transform='';ind.classList.remove('tug');ind.style.transition='transform .45s ease-in,opacity .3s';ind.style.transform='translate(-50%,-110px)';ind.style.opacity='0';setTimeout(function(){ind.classList.remove('fist');busy=false;if(typeof draw==='function')draw()},500)},w)})}
   else if(dy>0){main.style.transition='transform .4s cubic-bezier(.25,1.4,.45,1)';main.style.transform='';ind.style.transition='transform .35s,opacity .3s';ind.style.transform='translate(-50%,-110px)';ind.style.opacity='0'}
   dy=0}
  document.addEventListener('touchend',end);document.addEventListener('touchcancel',end)})();
})();
