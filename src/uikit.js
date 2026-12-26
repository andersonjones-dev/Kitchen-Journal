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
})();
