// 3D light/dark switch for the Appearance screen. One persistent element (the app redraws its DOM often),
// three.js is loaded only when the screen is first shown, and frames are drawn only while the knob moves.
(function(){
 var PALS={
  leaf:{lb:'#cfdcb6',db:'#10170c',fl:'#7e9461',kl:'#e6efd0',kd:'#182011',lt:'#efffd0',ll:'#8ed14b',da:'#f0a24a',dbz:'#fff1db',dl:'#f0a24a'},
  picnic:{lb:'#f1dcc0',db:'#1d1512',fl:'#b59a78',kl:'#fff3dc',kd:'#2e2420',lt:'#fff0d0',ll:'#e9a23b',da:'#ee8a74',dbz:'#ffe6dc',dl:'#ee8a74'}};
 var S={el:null,state:'idle',T:null,P:0,tgt:0,from:0,tw:null,raf:0,w:0,look:'',pal:null};
 function sm(a,b,x){x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
 function ease(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
 function wantDark(){return darkNow(getTheme())}
 function mk(){
  var el=document.createElement('div');el.className='ts';el.setAttribute('role','switch');el.tabIndex=0;
  el.setAttribute('aria-label','Dark mode');el.setAttribute('aria-checked',String(wantDark()));
  el.innerHTML='<canvas class="ts-c" aria-hidden="true"></canvas><div class="ts-load">Loading…</div>';
  el.addEventListener('click',toggle);
  el.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}});
  return el}
 function toggle(){
  if(S.state!=='ready')return;
  var to=wantDark()?'light':'dark';
  go(to==='dark'?1:0);
  el_aria(to==='dark');
  setTimeout(function(){setTheme(to);draw()},Math.round(S.dur*1000*0.55));
 }
 function el_aria(d){S.el.setAttribute('aria-checked',String(d))}
 function loadThree(cb){
  if(window.THREE)return cb(true);
  var s=document.createElement('script');s.src='vendor/three.min.js';
  s.onload=function(){cb(!!window.THREE)};s.onerror=function(){cb(false)};document.head.appendChild(s)}
 function webgl(){try{var c=document.createElement('canvas');return !!(c.getContext('webgl')||c.getContext('experimental-webgl'))}catch(e){return false}}
 function build(){
  var THREE=window.THREE,cv=S.el.querySelector('canvas');
  var R=new THREE.WebGLRenderer({canvas:cv,antialias:true});
  R.setPixelRatio(Math.min(window.devicePixelRatio||1,3));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.outputEncoding=THREE.sRGBEncoding;
  var scene=new THREE.Scene(),LB=new THREE.Color(),DB=new THREE.Color(),tmp=new THREE.Color();scene.background=new THREE.Color();
  var cam=new THREE.PerspectiveCamera(30,1,.1,100);
  var HL=3.3,HW=1.18,DEPTH=.75;
  function pill(s,hl,hw){s.moveTo(-hl+hw,-hw);s.lineTo(hl-hw,-hw);s.absarc(hl-hw,0,hw,-Math.PI/2,Math.PI/2,false);s.lineTo(-hl+hw,hw);s.absarc(-hl+hw,0,hw,Math.PI/2,Math.PI*1.5,false);return s}
  var world=new THREE.Group();world.rotation.z=.36;scene.add(world);
  var sh=new THREE.Shape();sh.moveTo(-30,-30);sh.lineTo(30,-30);sh.lineTo(30,30);sh.lineTo(-30,30);sh.lineTo(-30,-30);sh.holes.push(pill(new THREE.Path(),HL,HW));
  var slabMat=new THREE.MeshStandardMaterial({color:'#c4bccb',roughness:.9,metalness:0});
  var slab=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:DEPTH,bevelEnabled:false,curveSegments:48}),slabMat);slab.position.z=-DEPTH;slab.castShadow=true;slab.receiveShadow=true;world.add(slab);
  var floorMat=new THREE.MeshStandardMaterial({color:'#aeb4c2',roughness:.85,metalness:0});
  var floor=new THREE.Mesh(new THREE.ShapeGeometry(pill(new THREE.Shape(),HL,HW),48),floorMat);floor.position.z=-DEPTH+.01;floor.receiveShadow=true;world.add(floor);
  var MAXA=R.capabilities.getMaxAnisotropy(),TW=1700,TH=Math.round(TW*760/2200),K=TW/2200;
  var FONT="900 "+Math.round(520*K)+"px 'Arial Black','Helvetica Neue',Impact,Arial,sans-serif";
  function tex(word,mode){var c=document.createElement('canvas');c.width=TW;c.height=TH;var g=c.getContext('2d');g.font=FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.lineJoin='round';
   var cx=TW/2,cy=400*K;
   if(mode==='glow'){g.filter='blur('+Math.round(34*K)+'px)';g.fillText(word,cx,cy);g.fillText(word,cx,cy)}
   else if(mode==='side'){for(var k=26;k>=1;k--)g.fillText(word,cx+k*.9*K,cy+k*1.1*K)}
   else g.fillText(word,cx,cy);
   var t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=MAXA;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;return t}
  function layer(word,mode,x,w,z,add){var m=new THREE.MeshBasicMaterial({map:tex(word,mode),transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});var p=new THREE.Mesh(new THREE.PlaneGeometry(w,w*760/2200),m);p.position.set(x,0,-DEPTH+z);world.add(p);return m}
  function plane(word,x,w){return{glow:layer(word,'glow',x,w,.03,true),side:layer(word,'side',x,w,.034,false),face:layer(word,'face',x,w,.04,false)}}
  var LT=plane('LIGHT',-1.55,3.1),DT=plane('DARK',1.55,3.0);
  var GL=new THREE.Color(),FC=new THREE.Color();
  function setTxt(T,op,face,glow){T.face.opacity=op;T.face.color.copy(face);T.side.opacity=op;T.side.color.copy(face).multiplyScalar(.3);T.glow.opacity=op*.85;T.glow.color.copy(glow)}
  var KR=1.04,KH=1.05,prof=[[0,0],[KR-.12,0],[KR-.03,.03],[KR,.13],[KR,KH-.13],[KR-.03,KH-.03],[KR-.14,KH],[0,KH]].map(function(p){return new THREE.Vector2(p[0],p[1])});
  var kg=new THREE.LatheGeometry(prof,72);kg.rotateX(Math.PI/2);var knobMat=new THREE.MeshStandardMaterial({color:'#d9d4db',roughness:.55,metalness:0});
  var knob=new THREE.Mesh(kg,knobMat);knob.castShadow=true;knob.receiveShadow=true;knob.position.z=-DEPTH+.02;world.add(knob);
  var amb=new THREE.AmbientLight('#fff',.6);scene.add(amb);
  var key=new THREE.DirectionalLight('#fff',1);key.position.set(-6,-4.5,9);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  key.shadow.camera.left=-9;key.shadow.camera.right=9;key.shadow.camera.top=9;key.shadow.camera.bottom=-9;key.shadow.camera.near=1;key.shadow.camera.far=30;key.shadow.bias=-.0006;key.shadow.radius=4;scene.add(key);
  var cyan=new THREE.PointLight('#5fe3ff',0,6,1.6);cyan.position.set(-2.1,0,-.1);world.add(cyan);
  var orange=new THREE.PointLight('#ff8a3d',0,6,1.6);orange.position.set(2.3,0.2,-.1);world.add(orange);
  var CL=new THREE.Color(),CO=new THREE.Color(),CC=new THREE.Color(),CW=new THREE.Color('#fff'),cF=new THREE.Color(),cK=new THREE.Color(),X0=1.95;
  function pal(p){S.pal=p;LB.set(p.lb);DB.set(p.db);CL.set(p.dbz);CO.set(p.da);CC.set(p.lt);cyan.color.set(p.ll);orange.color.set(p.dl)}
  function apply(){
   var P=S.P;knob.position.x=X0+(-X0-X0)*P;var p=S.pal,dk=sm(.28,1,P);
   tmp.copy(LB).lerp(DB,dk);scene.background.copy(tmp);slabMat.color.copy(tmp);
   floorMat.color.set(p.fl).lerp(cF.set('#0c0c0e'),dk);knobMat.color.set(p.kl).lerp(cK.set(p.kd),sm(.2,.95,P));
   amb.intensity=.34-.27*dk;key.intensity=.72-.5*dk;
   var lg=1-sm(.22,.7,P),dg=sm(.35,.82,P);
   setTxt(LT,lg,FC.copy(CW).lerp(CC,.3),GL.set(p.ll));setTxt(DT,dg,FC.copy(CO).lerp(CL,sm(.72,1,P)),GL.set(p.dl));
   cyan.intensity=.9*lg;orange.intensity=1.1*dg*(1-.55*sm(.8,1,P))}
  function layout(){
   var w=S.el.clientWidth||340,h=S.el.clientHeight||190;S.w=w;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
   var d=8.6*Math.max(1,1.6/cam.aspect),dir=new THREE.Vector3(-.08,-.74,.67).normalize();
   cam.position.copy(dir.multiplyScalar(d));cam.up.set(0,0,1);cam.lookAt(0,.1,0)}
  function draw1(){apply();R.render(scene,cam)}
  S.T={pal:function(l){pal(PALS[l]||PALS.leaf);draw1()},layout:function(){layout();draw1()},draw:draw1,apply:apply};
  pal(PALS[S.look||'leaf']);layout();draw1()}
 function go(to){
  S.from=S.P;S.tgt=to;var red=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  S.dur=Math.max(.15,.75*Math.abs(to-S.from))*(red?.4:1);S.tw={t:0};
  if(!S.raf){var last=0;var f=function(ts){var dt=last?Math.min(.05,(ts-last)/1000):1/60;last=ts;
    S.tw.t+=dt;var k=Math.min(1,S.tw.t/S.dur);S.P=S.from+(S.tgt-S.from)*ease(k);S.T.draw();
    if(k>=1){S.P=S.tgt;S.tw=null;S.raf=0;S.T.draw();return}S.raf=requestAnimationFrame(f)};S.raf=requestAnimationFrame(f)}}
 function sync(){
  if(S.state!=='ready')return;
  var look=getLook();if(look!==S.look){S.look=look;S.T.pal(look)}
  var d=wantDark()?1:0;el_aria(!!d);
  if(S.tw)return;
  if(S.tgt!==d||S.P!==d){if(S.P===S.tgt&&Math.abs(S.P-d)>0)go(d)}
  if(S.el.clientWidth&&Math.abs(S.el.clientWidth-S.w)>1)S.T.layout()}
 window.mountThemeSwitch=function(){
  var slot=document.getElementById('ts-slot');if(!slot)return;
  if(!S.el){S.el=mk();S.look=getLook()}
  if(S.el.parentNode!==slot)slot.appendChild(S.el);
  if(S.state==='idle'){
   S.state='loading';
   if(!webgl()){S.state='failed';slot.hidden=true;return}
   S.P=S.tgt=wantDark()?1:0;
   loadThree(function(ok){
    if(!ok){S.state='failed';S.el.hidden=true;return}
    try{S.state='ready';build();S.el.classList.add('on');var l=S.el.querySelector('.ts-load');if(l)l.remove()}catch(e){S.state='failed';S.el.hidden=true}
   })}
  else sync()};
 if(window.matchMedia)try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){sync()})}catch(e){}
})();
