/* Day/night sky toggle: a canvas pill where the sun rises along the horizon. t: 0 = night, 1 = day */
(function(){
 function mix(a,b,k){return a+(b-a)*k}
 function hex(c){return [parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]}
 function h2(n){n=Math.round(n);return (n<16?'0':'')+n.toString(16)}
 function lerpC(a,b,k){var x=hex(a),y=hex(b);return '#'+h2(mix(x[0],y[0],k))+h2(mix(x[1],y[1],k))+h2(mix(x[2],y[2],k))}
 function sm(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
 // keyframes of the sky: [t, top, horizon, hills]
 var KF=[[0,'#06050c','#1a0c1c','#050409'],[.3,'#1c1636','#6a3350','#150d18'],[.55,'#4a3f7a','#d27a66','#2a1a2a'],[.78,'#3f78c8','#c9a2b8','#2b3550'],[1,'#2a6bd4','#8cb9f0','#1d3050']];
 function key(t,i){for(var k=1;k<KF.length;k++)if(t<=KF[k][0]){var a=KF[k-1],b=KF[k],f=(t-a[0])/(b[0]-a[0]);return lerpC(a[i],b[i],f)}return KF[KF.length-1][i]}
 var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 var STARS=[];for(var i=0;i<130;i++)STARS.push({x:rnd(),y:rnd()*.78,r:.4+rnd()*.9,p:rnd()*6.28,a:.35+rnd()*.65});
 var CLOUDS=[{x:.22,y:.34,w:.2,h:.09},{x:.5,y:.2,w:.28,h:.06},{x:.38,y:.5,w:.14,h:.05}];
 function draw(cv,t,time){
  var dpr=Math.min(window.devicePixelRatio||1,3),W=cv.clientWidth,H=cv.clientHeight;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  var g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  var R=H/2;
  g.save();g.beginPath();g.roundRect?g.roundRect(0,0,W,H,R):g.rect(0,0,W,H);g.clip();
  var sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,key(t,1));sk.addColorStop(.85,key(t,2));g.fillStyle=sk;g.fillRect(0,0,W,H);
  // stars
  var sa=1-sm(0.05,.42,t);
  if(sa>0)STARS.forEach(function(s){var tw=.75+.25*Math.sin(time*1.6+s.p);g.globalAlpha=sa*s.a*tw;g.fillStyle='#fff';g.beginPath();g.arc(s.x*W,s.y*H,s.r*(H/90),0,6.283);g.fill()});
  g.globalAlpha=1;
  // clouds (day)
  var ca=sm(.6,1,t)*.5;
  if(ca>0)CLOUDS.forEach(function(c,i){var cx=(c.x+ (time*0.004*(i+1))%1.2)%1.15-.05;g.globalAlpha=ca;var gr=g.createRadialGradient(cx*W,c.y*H,0,cx*W,c.y*H,c.w*W/2);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.save();g.translate(cx*W,c.y*H);g.scale(1,c.h/c.w*W/ (W/ (W)) /W*W/ (1));g.restore();
   g.save();g.translate(cx*W,c.y*H);g.scale(1,(c.h*H)/(c.w*W/2));g.translate(-cx*W,-c.y*H);g.fillStyle=gr;g.beginPath();g.arc(cx*W,c.y*H,c.w*W/2,0,6.283);g.fill();g.restore()});
  g.globalAlpha=1;
  // sun
  var e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; // eased position
  var sx=mix(.095,.885,t)*W, sy=mix(.86,.46,sm(0,.75,t))*H;
  var sr=mix(.085,.17,sm(0,1,t))*H*1.0+ (H*.02);
  var col1=lerpC(lerpC('#ff5a14','#ffb35a',sm(.1,.5,t)),'#ffffff',sm(.6,1,t)), col2=lerpC('#ffb35a','#ffffff',sm(.55,1,t));
  var glowR=sr*mix(2.6,5.5,sm(0,1,t)),ga=mix(.3,.62,sm(0,1,t))*(1-.35*sm(.35,.6,t)*(1-sm(.6,.9,t)));
  var gl=g.createRadialGradient(sx,sy,sr*.4,sx,sy,glowR);gl.addColorStop(0,'rgba(255,200,140,'+ga+')');gl.addColorStop(1,'rgba(255,160,100,0)');
  g.globalCompositeOperation='lighter';g.fillStyle=gl;g.beginPath();g.arc(sx,sy,glowR,0,6.283);g.fill();g.globalCompositeOperation='source-over';
  var ra=sm(.6,1,t);
  if(ra>0){g.save();g.translate(sx,sy);g.globalCompositeOperation='lighter';
   for(var i=0;i<16;i++){var a=i/16*6.283+time*.05,L=sr*(i%2?2.0:2.9)*ra;g.rotate(0);g.save();g.rotate(a);var rg=g.createLinearGradient(0,0,L,0);rg.addColorStop(0,'rgba(255,255,255,'+.55*ra+')');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.beginPath();g.moveTo(0,-sr*.16);g.lineTo(L,0);g.lineTo(0,sr*.16);g.closePath();g.fill();g.restore()}
   g.restore()}
  var sg=g.createRadialGradient(sx,sy,0,sx,sy,sr);sg.addColorStop(0,col2);sg.addColorStop(.7,col2);sg.addColorStop(1,col1);g.fillStyle=sg;g.beginPath();g.arc(sx,sy,sr,0,6.283);g.fill();
  // hills
  var hc=key(t,3);g.fillStyle=hc;g.beginPath();g.moveTo(0,H);
  for(var x=0;x<=W;x+=4){var u=x/W;var y=H*(.82-.045*Math.sin(u*7+1)-.03*Math.sin(u*17+2)-.02*Math.sin(u*3));g.lineTo(x,y)}
  g.lineTo(W,H);g.closePath();g.fill();
  // lens flare orbs (day end)
  var fa=sm(.9,1,t);
  if(fa>0){var fx=[.62,.44,.3];fx.forEach(function(u,i){g.globalAlpha=fa*.35;g.fillStyle='#bcd8ff';g.beginPath();g.arc(mix(sx,W*.1,u*1.1),mix(sy,H*.7,u*.8),H*(.07-i*.015),0,6.283);g.fill()});g.globalAlpha=1}
  // glass rim + inner shadow
  var vg=g.createLinearGradient(0,0,0,H);vg.addColorStop(0,'rgba(0,0,0,.35)');vg.addColorStop(.18,'rgba(0,0,0,0)');vg.addColorStop(.8,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=vg;g.fillRect(0,0,W,H);
  g.restore();
  g.strokeStyle='rgba(255,255,255,'+mix(.1,.28,t)+')';g.lineWidth=1;g.beginPath();g.roundRect?g.roundRect(.5,.5,W-1,H-1,R):g.rect(.5,.5,W-1,H-1);g.stroke();
 }
 window.DayNight={draw:draw};
})();

// Appearance toggle: one persistent element (the app redraws its DOM), frames drawn only while it moves.
(function(){
 var S={el:null,cv:null,t:0,tgt:0,from:0,tw:null,raf:0,drag:null,clock:0,applied:null,dur:2.6};
 function ease(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
 var isDay=function(){return !darkNow(getTheme())};
 function paint(){DayNight.draw(S.cv,S.t,S.clock);S.el.setAttribute('aria-checked',String(!isDay()))}
 function applyTheme_(day){var want=day?'light':'dark';if(S.applied===want)return;S.applied=want;setTheme(want);draw()}
 function loop(){
  if(S.raf)return;var last=0;
  var f=function(ts){var dt=last?Math.min(.05,(ts-last)/1000):.016;last=ts;S.clock+=dt;
   if(S.tw){S.tw.t+=dt;var k=Math.min(1,S.tw.t/S.tw.d);S.t=S.from+(S.tgt-S.from)*ease(k);
    if((S.tgt>.5)!==(S.from>.5)&&((S.tgt>.5&&S.t>.5)||(S.tgt<.5&&S.t<.5)))applyTheme_(S.tgt>.5);
    if(k>=1){S.t=S.tgt;S.tw=null;applyTheme_(S.tgt>.5)}}
   paint();
   if(S.tw||S.drag){S.raf=requestAnimationFrame(f)}else S.raf=0};
  S.raf=requestAnimationFrame(f)}
 function go(to){var red=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  S.from=S.t;S.tgt=to;S.tw={t:0,d:Math.max(.35,S.dur*Math.abs(to-S.t))*(red?.3:1)};loop()}
 function mk(){
  var b=document.createElement('button');b.type='button';b.className='dn';b.setAttribute('role','switch');b.setAttribute('aria-label','Dark mode');
  b.innerHTML='<canvas class="dn-c"></canvas>';S.cv=b.firstChild;S.el=b;
  var sx=0,st0=0,moved=false;
  b.addEventListener('pointerdown',function(e){S.drag=true;moved=false;sx=e.clientX;st0=S.t;S.tw=null;try{b.setPointerCapture(e.pointerId)}catch(_){}});
  b.addEventListener('pointermove',function(e){if(!S.drag)return;var dx=e.clientX-sx;if(Math.abs(dx)>6)moved=true;if(moved){var was=S.t>.5;S.t=Math.max(0,Math.min(1,st0+dx/(b.clientWidth*.79)));if((S.t>.5)!==was&&window.haptic)haptic('medium');paint()}});
  function end(){if(!S.drag)return;S.drag=false;if(window.haptic)haptic('heavy');if(moved)go(S.t>.5?1:0);else go(S.t>.5?0:1)}
  b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);
  b.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();go(S.t>.5?0:1)}});
  b.addEventListener('click',function(e){e.preventDefault()});
 }
 window.mountDayNight=function(){
  var slot=document.getElementById('dn-slot');if(!slot)return;
  if(!S.el)mk();
  if(S.el.parentNode!==slot)slot.appendChild(S.el);
  S.applied=isDay()?'light':'dark';
  if(!S.tw&&!S.drag){S.t=S.tgt=isDay()?1:0}
  paint()};
 try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){if(S.el&&S.el.isConnected&&!S.tw&&!S.drag){S.t=S.tgt=isDay()?1:0;S.applied=isDay()?'light':'dark';paint()}})}catch(e){}
})();
