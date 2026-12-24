/* Paste it: sorts pasted recipe text (a video description, a web page, a message) into our recipe format.
   Nothing is invented: it only splits what was pasted. The result opens in the editor to be checked. */
const PT_UNITS={g:'g',gm:'g',gms:'g',gram:'g',grams:'g',kg:'kg',kgs:'kg',kilo:'kg',kilos:'kg',ml:'ml',l:'l',ltr:'l',litre:'l',litres:'l',liter:'l',liters:'l',
 tsp:'tsp',teaspoon:'tsp',teaspoons:'tsp',tbsp:'tbsp',tbs:'tbsp',tablespoon:'tbsp',tablespoons:'tbsp',cup:'cup',cups:'cup',pinch:'pinch',pinches:'pinch',
 bunch:'bunch',bunches:'bunch',pcs:'pcs',pc:'pcs',piece:'pcs',pieces:'pcs',nos:'pcs',no:'pcs'};
const PT_FR={'½':' 1/2','¼':' 1/4','¾':' 3/4','⅓':' 1/3','⅔':' 2/3','⅛':' 1/8'};
const PT_Q='(\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?)';
const PT_RANGE='(?:\\s*(?:-|–|—|to)\\s*\\d+(?:\\.\\d+)?(?:\\s+\\d+\\/\\d+|\\/\\d+)?)?';
const PT_U='(g|gm|gms|grams?|kgs?|kilos?|ml|l|ltr|litres?|liters?|tsp|teaspoons?|tbsp|tbs|tablespoons?|cups?|pinch(?:es)?|bunch(?:es)?|pcs|pc|pieces?|nos|no)';
const PT_TASTE='(?:to taste|as required|as needed|as per taste|as per your taste|as you like|for frying|for garnish(?:ing)?|for serving|for greasing)';
const PT_ING=/^(?:#+\s*)?(?:ingredients?|what you(?:'ll| will)? need|you(?:'ll| will)? need|things you need|items needed|materials?)\b/i;
const PT_MET=/^(?:#+\s*)?(?:method|directions?|instructions?|preparation|procedure|steps?|how to (?:make|cook|prepare)|process|cooking method|recipe method)\b/i;
const PT_NOTE=/^(?:#+\s*)?(?:notes?|tips?|pro tips?|chef'?s? tips?|serving suggestions?)\s*[:\-]/i;
const PT_JUNK=/(https?:\/\/|www\.|@\w{3,}|^#\w|^(?:subscribe|follow|like|share|instagram|facebook|twitter|business|music|credits?|contact|email|join|download|buy|shop|affiliate|disclaimer|copyright|©|watch|click|turn on)\b)/i;
const PT_STAMP=/^\(?\d{1,2}:\d{2}(?::\d{2})?\)?\s/;
function ptQty(s){s=String(s).trim();let m;if(m=s.match(/^(\d+)\s+(\d+)\/(\d+)$/))return+m[1]+m[2]/m[3];if(m=s.match(/^(\d+)\/(\d+)$/))return m[1]/m[2];const n=parseFloat(s);return isNaN(n)?'':Math.round(n*100)/100}
function ptClean(l){return l.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,'').replace(/[½¼¾⅓⅔⅛]/g,c=>PT_FR[c]).replace(/\s+/g,' ').trim()}
function ptCap(s){s=s.trim();return s?s[0].toUpperCase()+s.slice(1):s}
function ptTail(name){let note='';const p=name.match(/\(([^)]*)\)/);if(p){note=p[1].trim();name=name.replace(/\([^)]*\)/,' ')}
 const c=name.indexOf(',');if(c>0){note=(note?note+'; ':'')+name.slice(c+1).trim();name=name.slice(0,c)}
 return{n:ptCap(name.replace(/\s+/g,' ').replace(/^of\s+/i,'').replace(/[\s:–—-]+$/,'')),note}}
// one ingredient line -> {n,q,u,note} or null when it does not look like an ingredient
function ptParseIng(raw){let s=raw.replace(/^[\s\-–—•*·▪▫●○✓✔►»>]+/,'').replace(/^\d+[.)]\s+(?=[A-Za-z])/,'').trim();if(!s||s.length>90)return null;let m,t;
 if(m=s.match(/^(a handful of|handful of|a few|few|a sprig of|a pinch of|a small|a large|some)\s+(.+)$/i)){t=ptTail(m[2]);return t.n?{n:t.n,q:'',u:'',note:[m[1].replace(/^a /i,'').replace(/ of$/i,''),t.note].filter(Boolean).join('; ')}:null}
 if(m=s.match(new RegExp('^'+PT_Q+PT_RANGE+'\\s*'+PT_U+'\\b\\.?\\s*(?:of\\s+)?(.+)$','i'))){t=ptTail(m[3]);return t.n?{n:t.n,q:ptQty(m[1]),u:PT_UNITS[m[2].toLowerCase()]||'',note:t.note}:null}
 if(m=s.match(new RegExp('^'+PT_Q+PT_RANGE+'\\s+(.+)$','i'))){t=ptTail(m[2]);return t.n?{n:t.n,q:ptQty(m[1]),u:'',note:t.note}:null}
 if(m=s.match(new RegExp('^(.+?)\\s*[-–—:]\\s*'+PT_Q+PT_RANGE+'\\s*'+PT_U+'\\b\\.?\\s*(.*)$','i'))){t=ptTail(m[1]);const x=ptTail(m[4]||'');return{n:t.n,q:ptQty(m[2]),u:PT_UNITS[m[3].toLowerCase()]||'',note:[t.note,x.n||'',x.note].filter(Boolean).join('; ')}}
 if(m=s.match(new RegExp('^(.+?)\\s*[-–—:]\\s*'+PT_Q+PT_RANGE+'\\s*(.*)$','i'))){t=ptTail(m[1]);const x=ptTail(m[3]||'');return{n:t.n,q:ptQty(m[2]),u:'',note:[t.note,x.n||'',x.note].filter(Boolean).join('; ')}}
 if(m=s.match(new RegExp('^(.+?)\\s*(?:[-–—:]\\s*)?('+PT_TASTE+')\\s*$','i'))){t=ptTail(m[1]);return{n:t.n,q:'',u:'',note:[t.note,m[2].toLowerCase()].filter(Boolean).join('; ')}}
 return null}
function ptTimer(t){const m=t.match(/(\d+)(?:\s*(?:-|–|to)\s*\d+)?\s*(hours?|hrs?|minutes?|mins?)\b/i);if(!m)return 0;const n=+m[1],sec=/^h/i.test(m[2])?n*3600:n*60;return sec>0&&sec<=10800?sec:0}
function ptMinutes(n,u){n=+n;return /^h/i.test(u)?n*60:n}
function ptSteps(lines){const out=[];lines.forEach(l=>{l=l.replace(/^(?:step\s*)?\d+\s*[.):\-]\s*/i,'').replace(/^[\s•*·\-–—]+/,'').trim();if(!l)return;
  if(l.length<=240){out.push(l);return}
  const parts=l.split(/([.!?])\s+/),sent=[];for(let i=0;i<parts.length;i+=2)sent.push((parts[i]||'')+(parts[i+1]||''));
  let cur='';sent.forEach(x=>{if(cur&&(cur+' '+x).length>200){out.push(cur);cur=x}else cur=cur?cur+' '+x:x});if(cur)out.push(cur)});return out}
function parseRecipeText(text){
 const raw=String(text||'').replace(/\r/g,'').split('\n'),lines=[];let link='';
 raw.forEach(l=>{const u=l.match(/https?:\/\/(?:www\.)?(?:youtu\.be\/[\w-]+|youtube\.com\/(?:watch\?\S+|shorts\/[\w-]+))\S*/i);if(u&&!link)link=u[0];const c=ptClean(l);if(!c){lines.push('');return}if(PT_STAMP.test(c)||PT_JUNK.test(c))return;lines.push(c)});
 const r={name:'',desc:'',serv:0,prep:0,cook:0,ings:[],steps:[],tips:'',link};
 let mode='',group='',free=[],ings=[],steps=[],tips=[],m;
 lines.forEach(l=>{if(!l)return;
  if(m=l.match(/serv(?:es|ings?)\s*[:\-]?\s*(\d+)/i)||l.match(/(\d+)\s*servings?/i)||l.match(/makes\s*(\d+)/i)){if(!r.serv)r.serv=+m[1];if(/^(serv|makes|yield)/i.test(l)&&l.length<40)return}
  if(m=l.match(/prep(?:aration)?\s*time\s*[:\-]?\s*(\d+)\s*(h\w*|min\w*)/i)){r.prep=ptMinutes(m[1],m[2]);return}
  if(m=l.match(/cook(?:ing)?\s*time\s*[:\-]?\s*(\d+)\s*(h\w*|min\w*)/i)){r.cook=ptMinutes(m[1],m[2]);return}
  if(l.length<=40&&PT_ING.test(l)&&(/:$/.test(l)||l.length<=24||/\)$/.test(l))){mode='i';return}
  if(l.length<=40&&PT_MET.test(l)&&(/:$/.test(l)||l.length<=22)){mode='s';return}
  if(m=l.match(PT_NOTE)){mode='n';const rest=l.slice(m[0].length).trim();if(rest)tips.push(rest);return}
  if(mode==='i'){if(/:$/.test(l)&&l.length<45){group=ptCap(l.replace(/[:\s]+$/,'').replace(/^for\s+(the\s+)?/i,''));return}
   const p=ptParseIng(l);if(p)ings.push(Object.assign(p,{g:group}));else if(l.length>70){mode='s';steps.push(l)}else ings.push({n:ptCap(l),q:'',u:'',note:'',g:group});return}
  if(mode==='s'){steps.push(l);return}
  if(mode==='n'){tips.push(l);return}
  free.push(l)});
 if(!ings.length&&!steps.length){const rest=[];free.forEach(l=>{const p=ptParseIng(l);if(p&&(p.q!==''||p.note)&&l.length<60)ings.push(Object.assign(p,{g:''}));else rest.push(l)});
  const st=[];rest.forEach((l,i)=>{if(i===0&&l.length<=80)return;if(l.length>=40||/^\d+[.)]/.test(l))st.push(l)});steps=st;free=rest.slice(0,1)}
 const first=free[0]||'';
 if(first&&first.length<=90)r.name=ptCap(first.replace(/\s*[|–—]\s+.*$/,'').replace(/^recipe\s*[:\-]\s*/i,'').replace(/[\s:–—-]+$/,''));
 const blurb=free.slice(first&&first.length<=90?1:0).join(' ');r.desc=blurb.length>280?blurb.slice(0,277).replace(/\s+\S*$/,'')+'…':blurb;
 r.ings=ings;r.steps=ptSteps(steps).map(t=>({t,timer:ptTimer(t)}));r.tips=tips.join('\n');return r}
function sheetPaste(){return `<h3>Paste a recipe</h3><p class="small mute" style="margin-top:0">Copy the recipe text from a YouTube description (tap <b>more</b> under the video title), a website or a message, and paste it here. The app sorts it into ingredients and steps. You check everything before saving.</p>
<div class="fld"><label for="pt-text">Recipe text</label><textarea class="inp" id="pt-text" rows="9" placeholder="Paste here"></textarea></div>
<div class="fld" style="margin-top:8px"><label for="pt-url">Video or website link (optional)</label><input class="inp" id="pt-url" placeholder="https://" inputmode="url"></div>
<div class="note" style="margin-top:10px">Nothing is invented. Anything the app cannot sort is left out, so read the result through.</div>
<div class="row" style="margin-top:12px"><button class="btn ghost" data-a="closesheet" style="flex:1">Cancel</button><button class="btn" data-a="pastego" style="flex:1">Make recipe</button></div>`}
const A_paste={pastego(){const t=($('#pt-text')||{}).value||'';if(t.trim().length<20)return toast('Paste the recipe text first');
 const p=parseRecipeText(t),r=blank(),url=(($('#pt-url')||{}).value||'').trim()||p.link;
 r.name=p.name;r.desc=p.desc;if(p.serv)r.serv=p.serv;if(p.prep)r.prep=p.prep;if(p.cook)r.cook=p.cook;r.tips=p.tips;
 r.ings=p.ings.map(i=>I(i.n,i.q,i.u,i.g,i.note));r.steps=p.steps.map(s=>S(s.t,'',s.timer?{timer:s.timer}:{}));
 if(url)r.links.push({id:uid(),url,title:/youtu/i.test(url)?'Video':'Source',desc:''});
 U.sheet=null;U.ed={r,isNew:true,dirty:true,open:{d:true,i:true,s:true,p:false,v:false,a:!!url},note:`Sorted from pasted text: ${r.ings.length} ingredients and ${r.steps.length} steps. Check the names, amounts and steps, then save.`};
 U.stack.pop();open({t:'ed'})}};
