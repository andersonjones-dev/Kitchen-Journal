// Pull to refresh with the cartoon glove: pull the page down and let go, the hand drops out, closes its fingers on the page and tugs it back up.
(function(){
 var NS='http://www.w3.org/2000/svg',BY=150,D2R=Math.PI/180,DROP=148,THR=72;
 var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function clamp(v,a,b){return v<a?a:v>b?b:v}function lerp(a,b,t){return a+(b-a)*t}
 function spring(s,t,k,c,dt){var n=Math.max(1,Math.ceil(dt/(1/240))),h=dt/n;for(var i=0;i<n;i++){s.v+=(k*(t-s.x)-c*s.v)*h;s.x+=s.v*h}}
 function rubber(x){return 190*(1-Math.exp(-x/190))}
 var FG=[{x:49.5,L:[24,15,13],w:15.5,spread:-8,base:.05,lag:0},{x:63.5,L:[27,17,14],w:16,spread:-2.5,base:.07,lag:.03},{x:77,L:[25,16,13],w:15.5,spread:3,base:.09,lag:.06},{x:90.5,L:[19,12,11],w:14,spread:9,base:.12,lag:.1}];
 var TH={x:48,y:124,L:[24,20],w:22},OUT='#111',BODY='#fdfdfd',HI='#ffffff',SH='#6c6c78';
 var el=null,cr=null,fing=[],thumb=null,stitch=null,creases=[],mainRest=0;
 var HANDSVG='<svg viewBox="0 0 140 250" style="width:140px;height:250px;overflow:visible"><defs><linearGradient id="pgl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fbfbfb"/><stop offset="1" stop-color="#dcdcdf"/></linearGradient><linearGradient id="pcf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d4d4d8"/></linearGradient><clipPath id="ppclip"><rect x="-40" y="149.5" width="220" height="200"/></clipPath></defs><g stroke="#111" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path d="M71 -900C71 -400 66 56 70 96" fill="none" stroke="#111" stroke-width="13"/><g class="fingers"></g><path d="M38 112c0-12 8-18 18-18h30c10 0 18 6 18 18v22c0 10-2 16-6 18H46c-4-2-8-8-8-18z" fill="url(#pgl)"/><g class="stitch" fill="none" stroke-width="3.4"><path d="M55 114l1 14M70 116v16M85 114l-1 14"/></g><g class="thumbg"></g><path d="M42 90c0-5 4-8 9-8h38c5 0 9 3 9 8v14c0 5-4 8-9 8H51c-5 0-9-3-9-8z" fill="url(#pcf)"/><path d="M47 104c10 3 36 3 46 0" fill="none" stroke-width="2" opacity=".35"/></g></svg>';
 function ln(p,col,ex){var e=document.createElementNS(NS,'line');e.setAttribute('stroke',col);e.setAttribute('stroke-linecap','round');if(ex)for(var k in ex)e.setAttribute(k,ex[k]);p.appendChild(e);return e}
 function setLn(e,x1,y1,x2,y2,w,op){e.setAttribute('x1',x1.toFixed(2));e.setAttribute('y1',y1.toFixed(2));e.setAttribute('x2',x2.toFixed(2));e.setAttribute('y2',y2.toFixed(2));e.setAttribute('stroke-width',w.toFixed(2));if(op!=null)e.setAttribute('opacity',op.toFixed(3))}
 function mkLimb(parent,n,clip){var g=document.createElementNS(NS,'g');parent.appendChild(g);var L={out:[],edge:[],body:[],hi:[],sh:[],cr:[]};var gO=document.createElementNS(NS,'g');g.appendChild(gO);for(var i=0;i<n;i++)L.out.push(ln(gO,OUT));var gB=document.createElementNS(NS,'g');g.appendChild(gB);
  for(i=0;i<n;i++){var gi=document.createElementNS(NS,'g');gB.appendChild(gi);L.edge.push(i?ln(gi,OUT):null);L.body.push(ln(gi,BODY));L.sh.push(ln(gi,SH));L.hi.push(ln(gi,HI))}
  for(i=1;i<n;i++)L.cr.push(ln(gB,OUT));
  if(clip){[gO.firstChild,L.body[0],L.sh[0],L.hi[0]].forEach(function(e){e.setAttribute('clip-path','url(#ppclip)')})}
  L.g=g;return L}
 /* cloth creases that radiate from the hand */
 function ridge(x0,y0,cx,cy,x1,y1,w){var N=16,L=[],R=[];for(var j=0;j<=N;j++){var t=j/N,mt=1-t,x=mt*mt*x0+2*mt*t*cx+t*t*x1,y=mt*mt*y0+2*mt*t*cy+t*t*y1,dx=2*mt*(cx-x0)+2*t*(x1-cx),dy=2*mt*(cy-y0)+2*t*(y1-cy),m=Math.hypot(dx,dy)||1,nx=-dy/m,ny=dx/m,wd=w*Math.pow(Math.sin(Math.PI*Math.min(1,t*.85+.08)),.7)*(1-t*.55)/2;L.push([x+nx*wd,y+ny*wd]);R.push([x-nx*wd,y-ny*wd])}
  return 'M'+L.concat(R.reverse()).map(function(q){return q[0].toFixed(1)+' '+q[1].toFixed(1)}).join('L')+'Z'}
 function build(){
  var app=document.getElementById('app');if(!app)return false;
  el=document.createElement('div');el.id='ph-hand';el.innerHTML=HANDSVG;
  var f=el.querySelector('.fingers');fing=[];for(var i=0;i<FG.length;i++)fing.push(mkLimb(f,3,true));thumb=mkLimb(el.querySelector('.thumbg'),2,false);stitch=el.querySelector('.stitch');
  cr=document.createElementNS(NS,'svg');cr.setAttribute('id','ph-cr');cr.setAttribute('viewBox','0 0 390 330');cr.setAttribute('aria-hidden','true');
  var bl=document.createElementNS(NS,'filter');bl.setAttribute('id','pwb');bl.innerHTML='<feGaussianBlur stdDeviation="2.6"/>';cr.appendChild(bl);
  var ang=[-64,-52,-41,-30,-19,-9,9,19,30,41,52,64],len=[175,235,290,215,250,150,160,255,225,300,240,180];creases=[];
  ang.forEach(function(a,i){var r=a*D2R,Ln=len[i]*.9,x0=195+a*.5,y0=36,x1=195+Math.sin(r)*Ln,y1=30+Math.cos(r)*Ln*.9,bend=(i%3-1)*15+(a<0?-8:8),cx=(x0+x1)/2+Math.cos(r)*bend,cy=(y0+y1)/2-Math.sin(r)*bend,w=6+(i*5%5),g=document.createElementNS(NS,'g'),hi=document.createElementNS(NS,'path'),lo=document.createElementNS(NS,'path'),side=a<0?-1:1;
   lo.setAttribute('d',ridge(x0,y0,cx,cy,x1,y1,w));lo.setAttribute('fill','rgba(80,80,92,.2)');hi.setAttribute('d',ridge(x0+side*4,y0,cx+side*4,cy,x1+side*4,y1,w*.75));hi.setAttribute('fill','rgba(255,255,255,.75)');g.appendChild(hi);g.appendChild(lo);g.setAttribute('filter','url(#pwb)');g.style.transformOrigin='195px 30px';cr.appendChild(g);creases.push({g:g,i:i})});
  app.appendChild(cr);app.appendChild(el);return true}
 function pose(c,clock){
  for(var i=0;i<FG.length;i++){var f=FG[i],P=fing[i],ci=(c-f.lag)/(1-f.lag);ci=f.base+ci*(1-f.base);var a1=ci*85*D2R,a2=a1+ci*95*D2R,a3=a2+ci*55*D2R,A=[a1,a2,a3],wig=Math.sin(clock*2.6+i*1.1)*1.8*clamp(1-c,0,1);
   P.g.setAttribute('transform','translate('+((70-f.x)*.12*clamp(c,0,1.1)).toFixed(2)+' 0) rotate('+(f.spread*(1-.7*clamp(c,0,1))+wig).toFixed(2)+' '+f.x+' '+BY+')');
   var y=BY,z=0,prev=0;for(var s=0;s<3;s++){var L=f.L[s],w=f.w*(1-.08*s),y2=y+L*Math.cos(A[s]),z2=z+L*Math.sin(A[s]),ww=w*(1-.0035*((z+z2)/2)),sn=Math.sin(A[s]);
    setLn(P.out[s],f.x,y,f.x,y2,ww+3.6);setLn(P.body[s],f.x,y,f.x,y2,ww);setLn(P.sh[s],f.x,y,f.x,y2,ww,.42*sn*sn);setLn(P.hi[s],f.x-ww*.17,Math.min(y,y2)+1,f.x-ww*.17,Math.max(y,y2)-1,ww*.2,.5*(1-sn*sn));
    if(s){setLn(P.edge[s],f.x,y,f.x,y2,ww+3.6,clamp((A[s]-prev)/(35*D2R),0,1));setLn(P.cr[s-1],f.x-ww*.28,y,f.x+ww*.28,y,1.2,0)}prev=A[s];y=y2;z=z2}}
  var T=thumb,th1=lerp(-32,38,clamp(c,-.1,1.15))*D2R,th2=th1+lerp(-4,34,clamp(c,-.1,1.15))*D2R,tx0=TH.x,ty0=TH.y+c*4,tx1=tx0+TH.L[0]*(1-.2*c)*Math.sin(th1),ty1=ty0+TH.L[0]*(1-.2*c)*Math.cos(th1),tx2=tx1+TH.L[1]*Math.sin(th2),ty2=ty1+TH.L[1]*Math.cos(th2),tw=[TH.w,TH.w*.82],X=[[tx0,ty0,tx1,ty1],[tx1,ty1,tx2,ty2]];
  for(var k=0;k<2;k++){var q=X[k];setLn(T.out[k],q[0],q[1],q[2],q[3],tw[k]+3.6);setLn(T.body[k],q[0],q[1],q[2],q[3],tw[k]);setLn(T.sh[k],q[0],q[1],q[2],q[3],tw[k],0);setLn(T.hi[k],q[0]-2.5,q[1]-.5,q[2]-2.5,q[3]-.5,tw[k]*.2,.45);if(k)setLn(T.edge[k],q[0],q[1],q[2],q[3],tw[k]+3.6,clamp(c*1.5,0,1))}
  setLn(T.cr[0],tx1-4,ty1,tx1+4,ty1,1.3,0);stitch.setAttribute('opacity',(1-.6*clamp(c,0,1)).toFixed(2))}
 /* ---- state ---- */
 var off={x:0,v:0},fp={x:0,v:0},curl={x:0,v:0},fpT=0,curlT=0,T=0,Tt=0,mode='idle',coupled=false,holdT=0,gt=0,gstep=0,t3=0,jobDone=false,clock=0,raf=0,last=0,readyShown=false,main=null,sy=0,dy=0,onT=false;
 function homeOk(){return typeof U!=='undefined'&&U.tab==='home'&&!U.stack.length&&!U.sheet&&mode==='idle'}
 function mainEl(){var m=document.querySelector('.main');return m}
 function render(){
  if(!el||!el.isConnected){if(!build())return}
  var m=mainEl();if(!m)return;var app=m.parentNode,ar=app.getBoundingClientRect();
  var rest=m.getBoundingClientRect().top-ar.top-(parseFloat(m.dataset.po)||0);m.dataset.po=off.x.toFixed(2);
  m.style.transform='translate3d(0,'+off.x.toFixed(2)+'px,0)';
  var sc=ar.width/390,p=fp.x,sway=Math.sin(clock*1.7)*2.2*clamp(p,0,1),ty=-(1-p)*250,s2=.62+.38*Math.min(1.1,Math.max(0,p));
  el.style.top=(rest-DROP+26)+'px';el.style.visibility=(p>.004||curlT)?'visible':'hidden';
  el.style.transform='translate3d(0,'+ty.toFixed(1)+'px,0) rotate('+sway.toFixed(2)+'deg) scale('+s2.toFixed(3)+','+(s2*(p>1?1+(p-1)*.6:1)).toFixed(3)+')';
  pose(clamp(curl.x,-.1,1.15),clock);
  var tt=Math.max(T,mode==='drag'?clamp(off.x/THR,0,1)*.25:0);
  cr.style.top=(rest)+'px';cr.style.transform='translate3d(0,'+off.x.toFixed(2)+'px,0) scale('+sc+')';
  creases.forEach(function(c){var reach=clamp(tt*1.2-(c.i%4)*.05,0,1);c.g.style.transform='scale('+(.15+.85*reach).toFixed(3)+')';c.g.style.opacity=Math.min(.75,tt*.9).toFixed(3)})}
 function done(){mode='idle';coupled=false;curlT=0;fpT=0;off.x=off.v=0;fp.x=fp.v=0;curl.x=curl.v=0;T=Tt=0;var m=mainEl();if(m){m.style.transform='';delete m.dataset.po}if(el)el.style.visibility='hidden';if(cr)cr.style.opacity=0;creases.forEach(function(c){c.g.style.opacity=0});
  if(typeof draw==='function')draw()}
 function step(dt){
  clock+=dt;
  if(mode==='grab'){gt+=dt;
   if(gstep===0&&gt>.62){gstep=1;curlT=1;haptic('heavy')}
   if(gstep===1&&gt>.86&&jobDone){gstep=2;t3=gt;fpT=0;Tt=1;coupled=true;haptic('medium')}
   if(gstep===2&&gt-t3>.32){gstep=3;Tt=0}
   if(gstep===3&&gt-t3>.89){gstep=4;haptic('light');done();return}}
  if(mode!=='drag'){var tgt=coupled?DROP*clamp(fp.x,0,1.05):holdT;spring(off,tgt,230,15.2,dt);
   if(mode==='free'&&Math.abs(off.x)<.3&&Math.abs(off.v)<2){done();return}}
  if(fpT===0)spring(fp,0,150,21,dt);else spring(fp,1,210,12,dt);
  spring(curl,curlT,420,24,dt);
  T+=(Tt-T)*(1-Math.exp(-dt/(Tt>T?.11:.3)));
  render()}
 function loop(){if(raf)return;last=0;var f=function(ts){var dt=last?Math.min(.05,(ts-last)/1000):.016;last=ts;step(dt);raf=(mode==='idle')?0:requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
 document.addEventListener('touchstart',function(e){var m=e.target.closest('.main');if(!m||!homeOk()||e.target.closest('.ml,.hs,input,textarea,select,.rrow'))return;if(m.scrollTop>0)return;main=m;sy=e.touches[0].clientY;dy=0;onT=true;readyShown=false},{passive:true});
 document.addEventListener('touchmove',function(e){if(!onT)return;var d=e.touches[0].clientY-sy;if(d<=0&&mode!=='drag')return;
  if(main.scrollTop>0&&mode!=='drag'){onT=false;return}
  e.preventDefault();mode='drag';dy=Math.max(0,d);off.x=rubber(dy);off.v=0;var r=off.x>=THR;if(r!==readyShown){readyShown=r;if(r)haptic('medium')}loop();render()},{passive:false});
 function end(){if(!onT)return;onT=false;if(mode!=='drag')return;
  if(off.x>=THR){mode='grab';gt=0;gstep=0;holdT=DROP;fpT=1;curlT=0;Tt=0;coupled=false;jobDone=false;
   var job=(typeof CLOUD!=='undefined'&&CLOUD&&typeof pullIdle==='function')?pullIdle():new Promise(function(r){setTimeout(r,700)});
   Promise.resolve(job).catch(function(){}).then(function(){jobDone=true})}
  else{mode='free';holdT=0}
  loop()}
 document.addEventListener('touchend',end);document.addEventListener('touchcancel',end);
 window.__ph={step:step,state:function(){return{mode:mode,off:off.x,fp:fp.x,curl:curl.x,T:T,gstep:gstep}}};
})();
