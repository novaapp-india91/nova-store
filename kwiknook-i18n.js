/* Kwiknook languages (v1): one language for the whole screen, in every app.
   Translates all text on screen through the Edge Function kwiknook-translate (cached on the phone and on the server).
   Set window.KW_MIXED=true BEFORE this file in apps whose source text is mixed Hindi/English (shop, delivery): they are translated even when English is chosen. */
(function(){
if(window.KW)return;
var FN='https://aaaqdkgmmuuretlxglzh.supabase.co/functions/v1/kwiknook-translate',PK='sb_publishable_wdxUiJ5ENY1rL7ecW-9n5w_ITgYp7Ja';
var LANGS=[['en','English','English'],['hi','हिन्दी','Hindi'],['bn','বাংলা','Bengali'],['te','తెలుగు','Telugu'],['mr','मराठी','Marathi'],['ta','தமிழ்','Tamil'],['ur','اردو','Urdu'],['gu','ગુજરાતી','Gujarati'],['kn','ಕನ್ನಡ','Kannada'],['ml','മലയാളം','Malayalam'],['or','ଓଡ଼ିଆ','Odia'],['pa','ਪੰਜਾਬੀ','Punjabi'],['as','অসমীয়া','Assamese'],['ne','नेपाली','Nepali'],['ar','العربية','Arabic'],['fa','فارسی','Persian'],['es','Español','Spanish'],['fr','Français','French'],['de','Deutsch','German'],['pt','Português','Portuguese'],['it','Italiano','Italian'],['nl','Nederlands','Dutch'],['pl','Polski','Polish'],['uk','Українська','Ukrainian'],['ru','Русский','Russian'],['tr','Türkçe','Turkish'],['id','Bahasa Indonesia','Indonesian'],['ms','Bahasa Melayu','Malay'],['fil','Filipino','Filipino'],['vi','Tiếng Việt','Vietnamese'],['th','ไทย','Thai'],['zh','简体中文','Chinese'],['ja','日本語','Japanese'],['ko','한국어','Korean'],['si','සිංහල','Sinhala'],['sw','Kiswahili','Swahili']];
var RTL={ar:1,ur:1,fa:1},MIXED=!!window.KW_MIXED,LK='kwik_lang',SK='kwik_tr2_';
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function known(c){return LANGS.some(function(l){return l[0]===c})}
function detect(){var n=((navigator.languages&&navigator.languages[0])||navigator.language||'en').toLowerCase().split('-')[0];if(n==='tl')n='fil';if(n==='no'||n==='nb')n='en';return known(n)?n:'en'}
var lang=ls(LK);if(!lang||!known(lang))lang=detect();
var M={},FAIL={},Q={},busy=false,timer=null,shownCount=0;
function mem(l){if(M[l])return M[l];var o={};try{o=JSON.parse(ls(SK+l)||'{}')}catch(e){}return M[l]=o}
function persist(l){var s='';try{s=JSON.stringify(M[l])}catch(e){return}
 if(s.length>900000){var k=Object.keys(M[l]);k.slice(0,k.length>>1).forEach(function(x){delete M[l][x]});s=JSON.stringify(M[l])}
 ls(SK+l,s)}
function tok(s){var n=[];var k=s.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+|https?:\/\/\S+|\d+(?:[.,]\d+)*/g,function(m){n.push(m);return'{'+(n.length-1)+'}'});return{k:k,n:n}}
function fill(t,n){return t.replace(/\{(\d+)\}/g,function(m,i){return n[+i]!==undefined?n[+i]:m})}
var SCR={hi:'\u0900-\u097F',mr:'\u0900-\u097F',ne:'\u0900-\u097F',bn:'\u0980-\u09FF',as:'\u0980-\u09FF',pa:'\u0A00-\u0A7F',gu:'\u0A80-\u0AFF',or:'\u0B00-\u0B7F',ta:'\u0B80-\u0BFF',te:'\u0C00-\u0C7F',kn:'\u0C80-\u0CFF',ml:'\u0D00-\u0D7F',si:'\u0D80-\u0DFF',th:'\u0E00-\u0E7F',ko:'\uAC00-\uD7AF\u1100-\u11FF',ja:'\u3040-\u30FF\u4E00-\u9FFF',zh:'\u4E00-\u9FFF',ar:'\u0600-\u06FF\u0750-\u077F',ur:'\u0600-\u06FF\u0750-\u077F',fa:'\u0600-\u06FF\u0750-\u077F',ru:'\u0400-\u04FF',uk:'\u0400-\u04FF'};
/* true when the text only uses letters of the chosen language's script (Latin is always allowed for brand names) */
function scriptOk(l,t){var r=SCR[l];var other=/[^\u0000-\u024F\u1E00-\u1EFF\u2000-\u2BFF\u3000-\u303F\uFF00-\uFFEF\s\d\p{P}\p{S}]/gu;var m=t.match(other);if(!m)return true;if(!r)return false;var ok=new RegExp('['+r+']','u');return m.every(function(c){return ok.test(c)})}
function eligible(k){return /\p{L}{2}/u.test(k)&&k.length<=480}
/* translate a string; returns null when not known yet (and queues it) */
function lookup(raw){
 var m=/^(\s*)([\s\S]*?)(\s*)$/.exec(raw);if(!m[2])return null;
 if(m[2].length>480){var parts=m[2].split(/(\n+|(?<=[.!?\u0964])\s+)/),res=[],ok=true;for(var i=0;i<parts.length;i++){var p=parts[i];if(i%2||!/\p{L}/u.test(p)){res.push(p);continue}if(p.length>480){ok=false;continue}var r=lookup(p);if(r===null){if(/\p{L}/u.test(p))ok=false;res.push(p)}else res.push(r)}return ok?m[1]+res.join('')+m[3]:null}
 var t=tok(m[2].replace(/\s+/g,' '));if(!eligible(t.k))return null;
 var c=mem(lang)[t.k];
 if(c!==undefined&&scriptOk(lang,c))return m[1]+fill(c,t.n)+m[3];
 var f=FAIL[lang+'|'+t.k];if(!f||Date.now()-f>30000){Q[t.k]=1;sched()}
 return null}
function needs(){return lang!=='en'||MIXED}
var SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1,TEXTAREA:1,CODE:1,PRE:1,SVG:1,CANVAS:1};
function skipEl(el){return !el||SKIP[el.nodeName.toUpperCase()]||(el.closest&&el.closest('[data-notr],.notranslate,[translate=no]'))}
var ATTRS=['placeholder','title','aria-label','alt'];
function doText(n){
 var cur=n.nodeValue,st=n.__kw;
 if(st&&cur===st.shown){ /* ours; recompute for language change */ }
 else{st=n.__kw={src:cur,shown:null}}
 if(skipEl(n.parentNode)){if(st.shown!==null){n.nodeValue=st.src;st.shown=null}return}
 var out=needs()?lookup(st.src):null;
 if(out===null)out=st.src;
 if(n.nodeValue!==out){n.nodeValue=out}
 st.shown=out===st.src?null:out;
 if(st.shown===null)n.__kw={src:n.nodeValue,shown:null}}
function doAttr(el,a){
 var cur=el.getAttribute(a);if(cur===null)return;
 var m=el.__kwa||(el.__kwa={}),st=m[a];
 if(st&&st.shown!==null&&cur===st.shown){}else{st=m[a]={src:cur,shown:null}}
 if(skipEl(el)){if(st.shown!==null){el.setAttribute(a,st.src);st.shown=null}return}
 var out=needs()?lookup(st.src):null;if(out===null)out=st.src;
 if(cur!==out)el.setAttribute(a,out);
 st.shown=out===st.src?null:out}
function walk(root){
 if(!root)return;
 if(root.nodeType===3){doText(root);return}
 if(root.nodeType!==1)return;
 if(skipEl(root))return;
 var w=document.createTreeWalker(root,5,null),n=w.currentNode;
 (function visit(el){
  if(el.nodeType===1){ATTRS.forEach(function(a){if(el.hasAttribute&&el.hasAttribute(a))doAttr(el,a)});
   if(el.nodeName==='INPUT'&&/^(button|submit|reset)$/i.test(el.type||'')&&el.hasAttribute('value'))doAttr(el,'value')}})(root);
 while((n=w.nextNode())){
  if(n.nodeType===3){if(n.nodeValue&&n.nodeValue.trim())doText(n)}
  else if(n.nodeType===1&&!SKIP[n.nodeName.toUpperCase()]){ATTRS.forEach(function(a){if(n.hasAttribute(a))doAttr(n,a)});
   if(n.nodeName==='INPUT'&&/^(button|submit|reset)$/i.test(n.type||'')&&n.hasAttribute('value'))doAttr(n,'value')}}}
function scanAll(){walk(document.body);doTitle()}
var tSrc=null,tShown=null;
function doTitle(){var cur=document.title;if(tShown===null||cur!==tShown)tSrc=cur;var out=needs()?lookup(tSrc):null;if(out===null)out=tSrc;if(document.title!==out)document.title=out;tShown=out}
/* batch + send */
function sched(){clearTimeout(timer);timer=setTimeout(flush,120);bar(true)}
function pick(keys){var b=[],n=0;for(var i=0;i<keys.length&&b.length<70;i++){n+=keys[i].length;if(n>11000)break;b.push(keys[i])}return b.length?b:[keys[0]]}
function flush(){
 if(busy)return;var keys=Object.keys(Q);if(!keys.length){bar(false);return}
 var l=lang,batch=pick(keys);batch.forEach(function(k){delete Q[k]});busy=true;
 fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:PK,Authorization:'Bearer '+PK},body:JSON.stringify({lang:l,texts:batch})})
 .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})})
 .then(function(x){
  var out=x.j&&x.j.out;
  if(!x.ok||!out||out.length!==batch.length){batch.forEach(function(k){FAIL[l+'|'+k]=Date.now()});return}
  var c=mem(l);batch.forEach(function(k,i){if(x.j.partial||!out[i]||!scriptOk(l,out[i]))FAIL[l+'|'+k]=Date.now();else c[k]=out[i]});
  persist(l);if(l===lang)scanAll()})
 .catch(function(){batch.forEach(function(k){FAIL[l+'|'+k]=Date.now()})})
 .then(function(){busy=false;if(Object.keys(Q).length)setTimeout(flush,60);else{bar(false);scanAll()}})}
/* observer */
var obs,pend=[],raf=0;
function onMut(list){
 for(var i=0;i<list.length;i++){var m=list[i];
  if(m.type==='childList'){for(var j=0;j<m.addedNodes.length;j++)pend.push(m.addedNodes[j])}
  else if(m.type==='characterData')pend.push(m.target);
  else if(m.type==='attributes')pend.push(m.target)}
 if(!pend.length)return;var p=pend;pend=[];
 obs.disconnect();try{p.forEach(function(n){if(n.nodeType===1&&n.hasAttribute){ATTRS.forEach(function(a){if(n.hasAttribute(a))doAttr(n,a)})}walk(n)});if(document.title!==tShown)doTitle()}finally{attach()}}
function attach(){obs.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS.concat(['value'])})}
/* sync helper for alert / confirm / prompt */
function tSync(s){if(!needs()||typeof s!=='string')return s;return lookup(s)||s}
['alert','confirm','prompt'].forEach(function(f){var o=window[f];if(!o)return;window[f]=function(a,b){return o.call(window,tSync(a),b)}});
/* UI: round button + sheet */
var host,sheet,barEl;
function css(){var s=document.createElement('style');s.setAttribute('data-notr','');s.textContent='#kwb{position:fixed;left:10px;bottom:84px;z-index:2147483000;width:42px;height:42px;border-radius:50%;border:1px solid rgba(128,128,128,.35);background:rgba(20,22,34,.82);color:#fff;font:600 19px/1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;cursor:pointer;backdrop-filter:blur(6px);padding:0}#kwb span{font-size:9px;position:absolute;bottom:3px;letter-spacing:.3px}#kws{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.55);display:none;align-items:flex-end;justify-content:center}#kws.on{display:flex}#kws .p{background:#fff;color:#1b1d28;width:100%;max-width:480px;max-height:82vh;border-radius:18px 18px 0 0;padding:14px 14px 18px;display:flex;flex-direction:column;font-family:system-ui,sans-serif}#kws h3{margin:0 0 8px;font-size:17px}#kws input{width:100%;padding:11px 12px;border:1px solid #d5d8e0;border-radius:10px;font:inherit;font-size:15px;margin-bottom:8px;box-sizing:border-box;color:#1b1d28;background:#f6f7fa}#kws .l{overflow:auto;flex:1}#kws button.o{display:flex;width:100%;justify-content:space-between;align-items:center;gap:8px;text-align:left;border:0;background:none;padding:12px 8px;border-bottom:1px solid #eceef3;font:inherit;font-size:16px;color:#1b1d28;cursor:pointer}#kws button.o small{color:#7a8094;font-size:12px}#kws button.o.on{color:#0c831f;font-weight:700}#kwbar{position:fixed;left:50%;transform:translateX(-50%);bottom:132px;z-index:2147483002;background:rgba(20,22,34,.92);color:#fff;padding:7px 14px;border-radius:20px;font:13px system-ui,sans-serif;display:none}';document.head.appendChild(s)}
function buildUI(){
 css();
 if(!window.KW_NOFLOAT){host=document.createElement('button');host.id='kwb';host.type='button';host.setAttribute('data-notr','');host.setAttribute('aria-label','Language');
 host.innerHTML='🌐<span></span>';host.onclick=open;document.body.appendChild(host)}
 sheet=document.createElement('div');sheet.id='kws';sheet.setAttribute('data-notr','');
 sheet.innerHTML='<div class="p"><h3>🌐 Language · भाषा</h3><input id="kwq" placeholder="Search · खोजें" autocomplete="off"><div class="l" id="kwl"></div></div>';
 sheet.onclick=function(e){if(e.target===sheet)close()};document.body.appendChild(sheet);
 barEl=document.createElement('div');barEl.id='kwbar';barEl.setAttribute('data-notr','');barEl.textContent='🌐 …';document.body.appendChild(barEl);
 document.getElementById('kwq').oninput=draw;mark()}
function mark(){if(host)host.lastChild.textContent=lang.toUpperCase()}
function draw(){var q=(document.getElementById('kwq').value||'').toLowerCase();
 document.getElementById('kwl').innerHTML=LANGS.filter(function(l){return!q||l[1].toLowerCase().indexOf(q)>-1||l[2].toLowerCase().indexOf(q)>-1}).map(function(l){return'<button type="button" class="o'+(l[0]===lang?' on':'')+'" data-l="'+l[0]+'"><span>'+l[1]+' <small>'+l[2]+'</small></span><span>'+(l[0]===lang?'✓':'')+'</span></button>'}).join('');
 [].forEach.call(document.querySelectorAll('#kwl .o'),function(b){b.onclick=function(){set(b.getAttribute('data-l'));close()}})}
function open(){document.getElementById('kwq').value='';draw();sheet.classList.add('on')}
function close(){sheet.classList.remove('on')}
function bar(on){if(!barEl)return;barEl.style.display=on&&needs()?'block':'none'}
function setDir(){var d=document.documentElement;d.setAttribute('lang',lang);d.setAttribute('dir',RTL[lang]?'rtl':'ltr')}
function set(l){if(!known(l))return;lang=l;ls(LK,l);setDir();mark();FAIL={};Q={};obs.disconnect();try{scanAll()}finally{attach()}
 try{window.dispatchEvent(new CustomEvent('kwlang',{detail:l}))}catch(e){}}
function nameOf(l){for(var i=0;i<LANGS.length;i++)if(LANGS[i][0]===l)return LANGS[i][2];return'English'}
window.KW={get lang(){return lang},get langName(){return nameOf(lang)},set:set,open:function(){if(sheet)open()},t:tSync,
 /* sentence for AI prompts */ aiNote:function(){return lang==='en'?'':' Always reply in '+nameOf(lang)+' (use its normal script).'}};
function init(){buildUI();setDir();obs=new MutationObserver(onMut);scanAll();attach();
 document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-kwlang]');if(b){e.preventDefault();open()}})}
if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
