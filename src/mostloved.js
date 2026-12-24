/* Most loved: dish carousel (plates ride a ring, title wipes, card and thumbnails follow). */
(function(){
"use strict";
const NS="http://www.w3.org/2000/svg";
const KITCHEN=`<svg class="ml-k" viewBox="0 64 390 780" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="mlwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dadc"/><stop offset=".55" stop-color="#e6e7e8"/><stop offset="1" stop-color="#dcdddf"/></linearGradient>
        <radialGradient id="mlwin" cx=".15" cy=".05" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <linearGradient id="mlsteel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d9298"/><stop offset=".45" stop-color="#d9dcdf"/><stop offset="1" stop-color="#868b91"/></linearGradient>
        <linearGradient id="mlslab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f1f2"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
        <linearGradient id="mlunder" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
        <linearGradient id="mlwood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a4531"/><stop offset="1" stop-color="#3b261a"/></linearGradient>
        <radialGradient id="mlglow" cx=".5" cy=".2" r=".6"><stop offset="0" stop-color="#fff6dc" stop-opacity=".75"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient>
      </defs>
      <rect y="64" width="390" height="780" fill="url(#mlwall)"/><rect y="64" width="390" height="780" fill="url(#mlwin)"/>
      <rect x="-8" y="96" width="42" height="480" rx="6" fill="url(#mlsteel)"/><path d="M34 96v480" stroke="#6c7076" stroke-width="2"/><path d="M-8 330h42" stroke="#6c7076" stroke-width="2" opacity=".7"/>
      <rect x="22" y="150" width="6" height="120" rx="3" fill="#2a2c30"/><rect x="22" y="352" width="6" height="150" rx="3" fill="#2a2c30"/><rect x="23" y="156" width="1.5" height="100" fill="#fff" opacity=".35"/><rect x="23" y="358" width="1.5" height="130" fill="#fff" opacity=".35"/>
      <ellipse cx="318" cy="238" rx="86" ry="64" fill="url(#mlglow)"/>
      <path d="M318 64v86" stroke="#1b1b1d" stroke-width="1.6"/><rect x="314" y="140" width="8" height="12" rx="2" fill="#b8934a"/>
      <path d="M300 152h36c8 0 24 26 29 46H271c5-20 21-46 29-46z" fill="#1d1d20"/><path d="M304 160c-6 10-12 24-15 34" stroke="#fff" stroke-opacity=".18" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="318" cy="198" rx="47" ry="5" fill="#f5e7c0" opacity=".85"/>
      <rect x="0" y="780" width="390" height="64" fill="url(#mlwood)"/><g stroke="#2b1a11" stroke-opacity=".35" stroke-width="1"><path d="M0 800h390M0 820h390M70 780v20M210 800v20M130 820v24M300 780v20"/></g>
      <rect x="0" y="596" width="390" height="184" fill="#eceded"/><path d="M130 604v168M260 604v168" stroke="#d3d5d7" stroke-width="2"/><rect x="108" y="612" width="18" height="3" rx="1.5" fill="#8f9399"/><rect x="238" y="612" width="18" height="3" rx="1.5" fill="#8f9399"/><rect x="366" y="612" width="18" height="3" rx="1.5" fill="#8f9399"/><rect x="0" y="772" width="390" height="10" fill="#cbcdcf"/>
      <rect x="0" y="596" width="390" height="46" fill="url(#mlunder)"/>
      <path d="M-6 556L396 556L408 584L-18 584z" fill="url(#mlslab)"/><rect x="-6" y="584" width="402" height="12" fill="#f4f4f5"/><rect x="-6" y="595" width="402" height="1.5" fill="#d1d3d5"/><path d="M-6 556h402" stroke="#d9dbdd" stroke-width="1"/>
      <ellipse cx="256" cy="572" rx="18" ry="3.5" fill="#000" opacity=".12"/><rect x="244" y="544" width="24" height="26" rx="5" fill="#fbfbfa"/><path d="M268 551c9 0 9 13 0 13" stroke="#fbfbfa" stroke-width="4" fill="none"/><rect x="244" y="544" width="24" height="5" rx="2.5" fill="#8a5a33"/>
      <ellipse cx="338" cy="572" rx="20" ry="3.5" fill="#000" opacity=".14"/><path d="M325 550h26l-3 21h-20z" fill="#27272a"/><g fill="#3f8a3a"><ellipse cx="338" cy="540" rx="4.5" ry="12" transform="rotate(-8 338 540)"/><ellipse cx="331" cy="543" rx="3.5" ry="10" transform="rotate(-38 331 543)"/><ellipse cx="346" cy="543" rx="3.5" ry="10" transform="rotate(38 346 543)"/></g>
    </svg>`;
const reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
var mlUid=0;
  function rng(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function plateBase(rim, inner) {
    return '<circle cx="0" cy="0" r="97" fill="url(#mlrim)"/><circle cx="0" cy="0" r="97" fill="none" stroke="rgba(0,0,0,.08)"/><circle cx="0" cy="0" r="78" fill="' + inner + '" stroke="rgba(0,0,0,.07)"/>';
  }
  function wrap(body) {
    return '<svg viewBox="-100 -100 200 200"><defs><radialGradient id="mlrim" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fbfaf6"/><stop offset="1" stop-color="#cfcbbd"/></radialGradient></defs>' + body + '</svg>';
  }
  var DISH = [
    { id: "rice", t1: "Sunday lemon", t2: "Rice", by: "Grandma Ruth", byl: "Sunday kitchen", desc: "Turmeric rice tempered with mustard, peanuts and a squeeze of fresh lemon.", rate: "4.9", cooked: "Cooked 12 times",
      svg: function () { var r = rng(11), g = "";
        g += plateBase("", "#faf9f4") + '<circle cx="-4" cy="2" r="52" fill="url(#mlri)"/>';
        for (var i = 0; i < 110; i++) { var a = r() * 6.28, d = Math.sqrt(r()) * 50; g += '<ellipse cx="' + (-4 + Math.cos(a) * d).toFixed(1) + '" cy="' + (2 + Math.sin(a) * d).toFixed(1) + '" rx="3.2" ry="1.3" transform="rotate(' + (r() * 180 | 0) + ' ' + (-4 + Math.cos(a) * d).toFixed(1) + ' ' + (2 + Math.sin(a) * d).toFixed(1) + ')" fill="' + (r() > .5 ? "#fdf0a5" : "#e9c63b") + '" opacity=".9"/>'; }
        for (i = 0; i < 16; i++) { a = r() * 6.28; d = Math.sqrt(r()) * 44; g += '<ellipse cx="' + (-4 + Math.cos(a) * d).toFixed(1) + '" cy="' + (2 + Math.sin(a) * d).toFixed(1) + '" rx="3.4" ry="2.6" fill="#c8884a"/>'; }
        for (i = 0; i < 6; i++) { a = r() * 6.28; d = 20 + r() * 26; var x = -4 + Math.cos(a) * d, y = 2 + Math.sin(a) * d; g += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'q7-9 14-2q-6 9-14 2z" fill="#3f7d2c" transform="rotate(' + (r() * 360 | 0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>'; }
        g += '<g transform="translate(46 44) rotate(30)"><path d="M-22 0a22 22 0 0 1 44 0z" fill="#f6dc4a"/><path d="M-18 -1a18 18 0 0 1 36 0z" fill="#fbed93"/><path d="M0 -1v-17M-9-1l-4-15M9-1l4-15" stroke="#f6dc4a" stroke-width="1.2"/></g>';
        return wrap('<defs><radialGradient id="mlri" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fbe970"/><stop offset="1" stop-color="#dcae1e"/></radialGradient></defs>' + g); } },
    { id: "bread", t1: "Grandma's", t2: "Banana bread", by: "Mum", byl: "Weekend baking", desc: "Dark, sticky and not too sweet. Two ripe bananas make all the difference.", rate: "4.8", cooked: "Cooked 9 times",
      svg: function () { var g = plateBase("", "#faf6ee"), r = rng(5);
        function slice(x, y, rot) { var s = '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><rect x="-34" y="-26" width="68" height="52" rx="12" fill="#8d5326"/><rect x="-30" y="-22" width="60" height="44" rx="9" fill="#dfb177"/>';
          for (var i = 0; i < 18; i++) s += '<circle cx="' + (-26 + r() * 52).toFixed(1) + '" cy="' + (-18 + r() * 36).toFixed(1) + '" r="' + (1 + r() * 1.5).toFixed(1) + '" fill="#b57f45" opacity=".8"/>';
          s += '<circle cx="-12" cy="-4" r="9" fill="#f6e3a4"/><circle cx="-12" cy="-4" r="5" fill="#ecd07c"/><circle cx="14" cy="6" r="9" fill="#f6e3a4"/><circle cx="14" cy="6" r="5" fill="#ecd07c"/><path d="M-24 -16q8-6 12-2q-6 6-12 2zM8 -18q8-4 12 0q-6 6-12 0z" fill="#8a5a2c"/></g>'; return s; }
        g += slice(-8, -22, -8) + slice(10, 28, 6);
        return wrap(g); } },
    { id: "gobi", t1: "Aloo", t2: "Gobi", by: "Priya", byl: "Weeknight dinners", desc: "Dry-spiced cauliflower and potato with a little ginger and a lot of coriander.", rate: "4.7", cooked: "Cooked 15 times",
      svg: function () { var r = rng(23), g = plateBase("", "#faf8f2");
        g += '<ellipse cx="0" cy="2" rx="60" ry="56" fill="url(#mlcu)"/>';
        for (var i = 0; i < 7; i++) { var a = r() * 6.28, d = 10 + r() * 36, x = Math.cos(a) * d, y = 2 + Math.sin(a) * d; g += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (r() * 360 | 0) + ')"><circle cx="-5" cy="0" r="8" fill="#efe0b4"/><circle cx="4" cy="-4" r="8" fill="#f4e8c4"/><circle cx="4" cy="5" r="7" fill="#e7d3a0"/><circle cx="-1" cy="1" r="3" fill="#cf9a2a" opacity=".6"/></g>'; }
        for (i = 0; i < 7; i++) { a = r() * 6.28; d = 8 + r() * 42; x = Math.cos(a) * d; y = 2 + Math.sin(a) * d; g += '<rect x="' + (x - 6).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" width="12" height="12" rx="3" fill="#e4a928" transform="rotate(' + (r() * 90 | 0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>'; }
        for (i = 0; i < 24; i++) { a = r() * 6.28; d = r() * 50; g += '<circle cx="' + (Math.cos(a) * d).toFixed(1) + '" cy="' + (2 + Math.sin(a) * d).toFixed(1) + '" r="1.6" fill="#3f8a2e"/>'; }
        g += '<path d="M30 -30q14 6 22 20" stroke="#2f8a2a" stroke-width="5" fill="none" stroke-linecap="round"/>';
        return wrap('<defs><radialGradient id="mlcu" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#eeaa2b"/><stop offset="1" stop-color="#c26f10"/></radialGradient></defs>' + g); } },
    { id: "chai", t1: "Masala", t2: "Chai", by: "Anderson", byl: "My own recipes", desc: "Strong tea simmered with cardamom, ginger and a little cinnamon, then milk.", rate: "4.9", cooked: "Cooked 31 times",
      svg: function () { var g = '<circle cx="0" cy="0" r="97" fill="url(#mlrim)"/><circle cx="0" cy="0" r="97" fill="none" stroke="rgba(0,0,0,.08)"/><circle cx="0" cy="0" r="68" fill="#f3f1ea" stroke="rgba(0,0,0,.08)"/>';
        g += '<rect x="48" y="-12" width="40" height="24" rx="12" fill="none" stroke="#f7f5ee" stroke-width="9"/><rect x="48" y="-12" width="40" height="24" rx="12" fill="none" stroke="rgba(0,0,0,.1)" stroke-width="1"/>';
        g += '<circle cx="0" cy="0" r="54" fill="#fbfaf6" stroke="rgba(0,0,0,.12)"/><circle cx="0" cy="0" r="46" fill="url(#mlte)"/><ellipse cx="-14" cy="-16" rx="18" ry="9" fill="#fff" opacity=".28" transform="rotate(-30 -14 -16)"/><path d="M-30 12q10 8 26 6" stroke="#8a5222" stroke-width="2" fill="none" opacity=".4"/>';
        g += '<g transform="translate(-72 56) rotate(-28)"><rect x="-20" y="-3.500" width="40" height="7" rx="3.500" fill="#9a5a2a"/><path d="M-18 0h36" stroke="#6e3c18" stroke-width="1.200"/></g><g transform="translate(-56 72) rotate(-12)"><rect x="-17" y="-3" width="34" height="6" rx="3" fill="#a96a35"/></g>';
        g += '<g transform="translate(60 -62)"><path d="M0 -10l3 7 8-2-5 6 6 5-8 0-2 8-3-7-8 2 5-6-6-5 8 0z" fill="#6b3d1b"/><circle r="2.500" fill="#4a2810"/></g>';
        return wrap('<defs><radialGradient id="mlte" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#d89a58"/><stop offset="1" stop-color="#9c5e2c"/></radialGradient></defs>' + g); } },
    { id: "pay", t1: "Coconut", t2: "Payasam", by: "Mum", byl: "Festival sweets", desc: "Vermicelli simmered in milk with cardamom, cashews and golden raisins.", rate: "5.0", cooked: "Cooked 6 times",
      svg: function () { var r = rng(41), g = '<circle cx="0" cy="0" r="97" fill="url(#mlbr)"/><circle cx="0" cy="0" r="97" fill="none" stroke="rgba(0,0,0,.14)"/><circle cx="0" cy="0" r="80" fill="url(#mlbr2)"/><circle cx="0" cy="0" r="72" fill="url(#mlcr)"/>';
        g += '<path d="M-40 6q20-22 40-4t40 -2" stroke="#fff6dc" stroke-width="3" fill="none" opacity=".7"/><path d="M-30 26q22-12 44-2t26 -6" stroke="#fff6dc" stroke-width="2.500" fill="none" opacity=".6"/>';
        for (var i = 0; i < 16; i++) { var a = r() * 6.28, d = 8 + r() * 50, x = Math.cos(a) * d, y = Math.sin(a) * d; g += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'c4-7 11-5 10 1c-1 5-7 6-10-1z" fill="#d6a05a" transform="rotate(' + (r() * 360 | 0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>'; }
        for (i = 0; i < 12; i++) { a = r() * 6.28; d = 8 + r() * 52; g += '<ellipse cx="' + (Math.cos(a) * d).toFixed(1) + '" cy="' + (Math.sin(a) * d).toFixed(1) + '" rx="4" ry="3" fill="#8a5a1f"/>'; }
        for (i = 0; i < 4; i++) { a = r() * 6.28; d = 10 + r() * 44; g += '<ellipse cx="' + (Math.cos(a) * d).toFixed(1) + '" cy="' + (Math.sin(a) * d).toFixed(1) + '" rx="4" ry="2.200" fill="#7fa34a"/>'; }
        return wrap('<defs><radialGradient id="mlbr" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#f4dc9a"/><stop offset="1" stop-color="#b9893a"/></radialGradient><radialGradient id="mlbr2" cx=".4" cy=".35" r=".9"><stop offset="0" stop-color="#e2c375"/><stop offset="1" stop-color="#a7782e"/></radialGradient><radialGradient id="mlcr" cx=".4" cy=".35" r=".9"><stop offset="0" stop-color="#fcf1d2"/><stop offset="1" stop-color="#ecd49a"/></radialGradient></defs>' + g); } }
  ];

  const ART={};DISH.forEach(function(d){ART[d.id]=d.svg});
  function artFor(r){
    if(r.photo)return '<img class="ml-img" alt="" src="'+esc(r.photo)+'">';
    const n=(r.name||"").toLowerCase();
    if(/lemon.*rice|rice.*lemon/.test(n))return ART.rice();
    if(/banana/.test(n))return ART.bread();
    if(/gobi|gobhi/.test(n))return ART.gobi();
    if(/chai/.test(n))return ART.chai();
    if(/payasam|kheer/.test(n))return ART.pay();
    var i=[...String(r.name)].reduce(function(a,c){return a+c.charCodeAt(0)},0)%PAL.length,p=PAL[i],q=rng(i*7+3),g="",k;
    g+=plateBase("","#faf9f4")+'<circle cx="0" cy="2" r="56" fill="'+p[0]+'"/>';
    for(k=0;k<26;k++){var a=q()*6.28,dd=Math.sqrt(q())*50;g+='<circle cx="'+(Math.cos(a)*dd).toFixed(1)+'" cy="'+(2+Math.sin(a)*dd).toFixed(1)+'" r="'+(2+q()*4).toFixed(1)+'" fill="'+(k%3?p[1]:"#fff")+'" opacity="'+(k%3?.75:.35)+'"/>'}
    return wrap(g)}
  function words(name){
    const w=String(name||"").trim().split(/\s+/);
    if(w.length<2)return["",w[0]||""];
    let n=1;if(w[w.length-1].length<4&&w.length>2)n=2;
    return[w.slice(0,w.length-n).join(" "),w.slice(w.length-n).join(" ")]}

  /* ---------- data ---------- */
  window.mlItems=function(){
    const v=visible(),cnt=function(r){return st.history.filter(function(h){return h.rid===r.id}).length};
    return v.map(function(r){const c=cnt(r);return{r:r,c:c,s:c*2+(r.fav?3:0)}}).filter(function(x){return x.s>0}).sort(function(a,b){return b.s-a.s}).slice(0,5)};
  window.mlHas=function(){return window.mlItems().length>=2};

  /* ---------- the orbit ---------- */
  const CX=361,CY=326,RAD=255,STEP=88;
  let TX0=22;const TSTEP=66;
  const C=function(x){return Math.max(0,Math.min(1,x))};
  const easeIO=function(x){x=C(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
  const easeO=function(x){x=C(x);return 1-Math.pow(1-x,3)};
  const easeI=function(x){x=C(x);return x*x*x};
  const T_OUT=.34,T_MOVE0=.22,T_MOVE1=1.12,T_SWAP=.92,T_IN0=1.0,T_IN1=1.5,TOTAL=1.6;
  let M=null; // persistent widget state
  function clip(el,side,p){const v=(p*100).toFixed(1)+"%";el.style.clipPath=side==="r"?"inset(0 "+v+" 0 0)":"inset(0 0 0 "+v+")"}
  function q(sel){return M.el.querySelector(sel)}

  function build(items,key){
    TX0=Math.round((390-items.length*TSTEP+6)/2);
    const el=document.createElement("div");el.className="ml";
    el.innerHTML='<div class="ml-in">'+KITCHEN+
      '<svg class="ml-ring" viewBox="0 0 390 640" aria-hidden="true"><circle cx="361" cy="326" r="255" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="130"/></svg>'+
      '<div class="ml-plates"></div><button class="ml-hit" aria-label="Open recipe"></button>'+
      '<div class="ml-kick"></div><div class="ml-title"><div class="ml-t1"></div><div class="ml-t2"></div></div>'+
      '<div class="ml-acts"><button data-ml="open">Open recipe</button><button data-ml="fav"></button></div>'+
      '<div class="ml-info"><div class="ml-rate"></div><div class="ml-who"><b></b><i></i><p></p></div><div class="ml-pill"><span></span></div></div>'+
      '<div class="ml-dock"></div><div class="ml-strip"><div class="ml-sel"></div></div></div>';
    const plates=el.querySelector(".ml-plates"),strip=el.querySelector(".ml-strip");
    M={el:el,key:key,items:items,cur:0,pos:0,anim:null,selX:TX0-3,selT:TX0-3,plates:[],ths:[],used:false,timer:0,vis:true,last:0,raf:0,scale:1};
    items.forEach(function(it,i){
      const p=document.createElement("div");p.className="ml-plate";p.innerHTML=artFor(it.r);plates.appendChild(p);M.plates.push(p);
      const t=document.createElement("button");t.className="ml-th";t.style.left=(TX0+i*TSTEP)+"px";
      t.innerHTML='<div class="c">'+artFor(it.r)+'</div><span>'+esc(words(it.r.name)[1]||it.r.name)+'</span>';
      t.addEventListener("click",function(ev){ev.stopPropagation();used();go(i)});strip.appendChild(t);M.ths.push(t)});
    [["left:0",'<path d="M10 2L4 7l6 5z"/>',-1],["right:0",'<path d="M4 2l6 5-6 5z"/>',1]].forEach(function(a){
      const b=document.createElement("button");b.className="ml-arr";b.style.cssText=a[0];b.setAttribute("aria-label",a[2]<0?"Previous dish":"Next dish");b.innerHTML='<svg viewBox="0 0 14 14">'+a[1]+'</svg>';
      b.addEventListener("click",function(ev){ev.stopPropagation();used();go((M.cur+a[2]+M.items.length)%M.items.length)});strip.appendChild(b)});
    el.querySelector('[data-ml="open"]').addEventListener("click",function(){const b=el.querySelector(".ml-hit");b.click()});
    // swipe
    let d=null;
    el.addEventListener("pointerdown",function(e){d={x:e.clientX,y:e.clientY}});
    el.addEventListener("pointerup",function(e){if(!d)return;const dx=(e.clientX-d.x)/M.scale,dy=(e.clientY-d.y)/M.scale;d=null;
      if(Math.abs(dx)<32||Math.abs(dx)<Math.abs(dy)*1.3)return;
      used();go((M.cur+(dx<0?1:-1)+M.items.length)%M.items.length);el.dataset.sw=String(Date.now())});
    el.addEventListener("click",function(e){if(Date.now()-Number(el.dataset.sw||0)<350){e.stopPropagation();e.preventDefault()}},true);
    el.addEventListener("pointercancel",function(){d=null});
    if("ResizeObserver" in window)new ResizeObserver(fit).observe(el);
    if("IntersectionObserver" in window)new IntersectionObserver(function(es){M.vis=es[0].isIntersecting;if(M.vis)auto()}).observe(el);
    setText(0);idle();place(0);
    return el}
  function fit(){if(!M)return;const w=M.el.clientWidth;if(!w)return;M.scale=w/390;q(".ml-in").style.transform="scale("+M.scale.toFixed(4)+")"}
  function used(){M.hold=Date.now()+2000;clearTimeout(M.timer);auto()}
  function auto(){clearTimeout(M.timer);if(!M.vis)return;const wait=Math.max(reduce?4500:2600,(M.hold||0)-Date.now());M.timer=setTimeout(function(){if(!M)return;if(M.vis&&!document.hidden&&!M.anim&&Date.now()>=(M.hold||0))go((M.cur+1)%M.items.length);auto()},wait)}

  function place(pos){
    const N=M.items.length;
    for(let i=0;i<N;i++){
      let rel=i-pos;rel=((rel+N/2)%N+N)%N-N/2;
      const a=(150-rel*STEP)*Math.PI/180,x=CX+RAD*Math.cos(a),y=CY-RAD*Math.sin(a);
      const off=Math.abs(rel*STEP)*(rel<0?1:.75),op=C(1-(off-20)/36),sc=.86+.14*op,p=M.plates[i];
      p.style.opacity=op.toFixed(3);
      p.style.transform="translate3d("+x.toFixed(1)+"px,"+y.toFixed(1)+"px,0) rotate("+(rel*STEP*1.35+i*37).toFixed(1)+"deg) scale("+sc.toFixed(3)+")";
      p.style.zIndex=op>.5?2:1}}
  function fitTitle(){
    if(!M||!M.el.isConnected)return;
    [q(".ml-t1"),q(".ml-t2")].forEach(function(e){e.style.fontSize="";const base=parseFloat(getComputedStyle(e).fontSize),sw=e.scrollWidth;if(sw>338)e.style.fontSize=(base*338/sw).toFixed(1)+"px"})}
  function setText(i){
    const it=M.items[i],r=it.r,w=words(r.name);
    q(".ml-kick").textContent="#"+(i+1)+" Most loved";
    const t1=q(".ml-t1"),t2=q(".ml-t2");t1.textContent=w[0];t2.textContent=w[1];
    fitTitle();
    q(".ml-rate").innerHTML=it.c?it.c+"<small>cooked</small>":"&#9829;<small>favourite</small>";
    q(".ml-who b").textContent=r.by?uname(r.by):"";
    q(".ml-who i").textContent=[r.cat,total(r)?mins(total(r)):""].filter(Boolean).join(" · ");
    q(".ml-who p").textContent=r.desc||"";
    q(".ml-pill span").textContent=it.c?"Cooked "+it.c+" time"+(it.c>1?"s":""):"Not cooked yet";
    q(".ml-hit").dataset.open=r.id;
    const f=q('[data-ml="fav"]');f.dataset.fav=r.id;f.className=r.fav?"on":"";f.innerHTML=(r.fav?"&#9829; Favourite":"&#9825; Favourite");
    q('[data-ml="open"]').dataset.open=r.id}
  function idle(){clip(q(".ml-t1"),"l",0);clip(q(".ml-t2"),"r",0);const s=function(sel,o){const e=q(sel);e.style.opacity=o;e.style.transform=""};
    s(".ml-info",1);s(".ml-kick",1);s(".ml-acts",1);q(".ml-rate").style.transform=""}
  function go(to){
    if(M.anim||to===M.cur)return;const N=M.items.length;let d=to-M.cur;if(d>N/2)d-=N;if(d<-N/2)d+=N;
    M.anim={from:M.cur,delta:d,to:to,t:0,swapped:false};M.last=0;cancelAnimationFrame(M.raf);M.raf=requestAnimationFrame(tick)}
  function tick(ts){
    if(!M||!M.anim)return;
    const dt=M.last?Math.min(.05,(ts-M.last)/1000):1/60;M.last=ts;
    const A=M.anim,sp=reduce?.5:1.3;A.t+=dt*sp;const t=A.t;
    const pos=A.from+A.delta*easeIO((t-T_MOVE0)/(T_MOVE1-T_MOVE0));
    const t1=q(".ml-t1"),t2=q(".ml-t2"),info=q(".ml-info"),rate=q(".ml-rate"),kick=q(".ml-kick"),acts=q(".ml-acts");
    if(t<T_SWAP){const o=easeI(t/T_OUT);clip(t1,"l",o);clip(t2,"r",o);const f=1-C(t/.3);info.style.opacity=f;rate.style.transform="scale("+(.7+.3*f)+")";kick.style.opacity=f;acts.style.opacity=f}
    if(t>=T_SWAP&&!A.swapped){A.swapped=true;setText(A.to);clip(t1,"l",1);clip(t2,"r",1)}
    if(t>=T_SWAP){const p=easeO((t-T_IN0)/(T_IN1-T_IN0));clip(t1,"l",1-p);clip(t2,"r",1-p);
      const g=C((t-1.05)/.4);info.style.opacity=g;info.style.transform="translateY("+((1-easeO(g))*14).toFixed(1)+"px)";rate.style.transform="scale("+(.7+.3*easeO(g))+")";kick.style.opacity=g;acts.style.opacity=g}
    M.selT=TX0-3+A.to*TSTEP;
    place(((pos%N0())+N0())%N0());
    M.selX+=(M.selT-M.selX)*(1-Math.exp(-dt/.09));q(".ml-sel").style.transform="translate3d("+M.selX.toFixed(1)+"px,0,0)";
    if(t>=TOTAL){M.cur=A.to;M.anim=null;idle();place(M.cur);M.selX=M.selT;q(".ml-sel").style.transform="translate3d("+M.selT+"px,0,0)";auto();return}
    M.raf=requestAnimationFrame(tick)}
  function N0(){return M.items.length}

  /* ---------- mount: the widget lives outside the redraw so a swipe keeps playing ---------- */
  window.mountLoved=function(){
    const slot=document.getElementById("ml-slot");
    if(!slot){return}
    const items=window.mlItems();if(items.length<2)return;
    const key=items.map(function(x){return x.r.id+":"+x.c+":"+(x.r.name||"")+":"+(x.r.photo||"").slice(-24)}).join("|");
    if(!M||M.key!==key){
      const keepId=M&&M.items[M.cur]&&M.items[M.cur].r.id,hold0=M&&M.hold;
      if(M){clearTimeout(M.timer);cancelAnimationFrame(M.raf)}
      const el=build(items,key);
      const at=keepId?items.findIndex(function(x){return x.r.id===keepId}):-1;
      if(at>0){M.cur=at;M.pos=at;setText(at);place(at);M.selX=M.selT=TX0-3+at*TSTEP;q(".ml-sel").style.transform="translate3d("+M.selT+"px,0,0)"}
      else{q(".ml-sel").style.transform="translate3d("+M.selT+"px,0,0)"}
      if(hold0)M.hold=hold0;
    } else {
      // same dishes: only refresh the favourite heart (rest unchanged)
      M.items=items;const f=q('[data-ml="fav"]'),r=items[M.cur].r;f.className=r.fav?"on":"";f.innerHTML=r.fav?"&#9829; Favourite":"&#9825; Favourite";
    }
    slot.appendChild(M.el);fit();fitTitle();auto();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitTitle)};
})();
