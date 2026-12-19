window.NOVA_JS='v6';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const THK='nova_theme';
function applyTheme(t){document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem(THK,t)}catch(e){}}
(function(){let t='dark';try{t=localStorage.getItem(THK)||'dark'}catch(e){}applyTheme(t)})();
const K='nova_v1';
const SB_URL='https://aaaqdkgmmuuretlxglzh.supabase.co',SB_KEY='sb_publishable_wdxUiJ5ENY1rL7ecW-9n5w_ITgYp7Ja';
const SITE='https://novaapp-india91.github.io/nova-store/';
let db={shop:'Meri Dukaan',items:[],sales:[],exp:[],chat:[],owner:null,store:{slug:'',phone:'',base:SITE+'store.html',area:''},orders:[],cfg:{url:SB_URL,key:SB_KEY,fn:'rapid-task'}};
try{const s=localStorage.getItem(K);if(s)db={...db,...JSON.parse(s)}}catch(e){}
if(!db.cfg.fn||db.cfg.fn==='ai-chat')db.cfg.fn='rapid-task';
if(!db.cfg.url)db.cfg.url=SB_URL;if(!db.cfg.key)db.cfg.key=SB_KEY;
if(!db.store.base)db.store.base=SITE+'store.html';
let sb=null,user=null,pend=null;
const ST={new:'Naya',confirmed:'Confirm',delivered:'Delivered',cancelled:'Cancel'};
const save=()=>{try{localStorage.setItem(K,JSON.stringify(db))}catch(e){toast('Data save nahi hua')}};
const uid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c=='x'?r:(r&3|8)).toString(16)});
const day=d=>(d||new Date()).toLocaleDateString('en-CA');
const inr=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3000)}
async function cloud(p){if(!sb||!user)return;try{const r=await p;if(r.error)throw r.error}catch(e){toast('Cloud save nahi hua: '+(e.message||e))}}

function show(v){$$('section').forEach(s=>s.classList.toggle('on',s.id===v));$$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));render();if(v==='orders'&&sb&&user)loadStore()}
$$('nav button').forEach(b=>b.onclick=()=>show(b.dataset.v));

function stats(){
 const t=day(),ts=db.sales.filter(s=>s.d===t);
 const rev=ts.reduce((a,s)=>a+s.rev,0),pr=ts.reduce((a,s)=>a+s.profit,0);
 const ex=db.exp.filter(e=>e.d===t).reduce((a,e)=>a+e.amt,0);
 return{rev,net:pr-ex,val:db.items.reduce((a,i)=>a+i.qty*i.cost,0),low:db.items.filter(i=>i.qty<=5).length}
}
function chart(){
 const c=$('#cv');if(!c.offsetWidth)return;
 const r=devicePixelRatio||1,w=c.width=c.offsetWidth*r,h=c.height=220*r,x=c.getContext('2d');
 const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return day(d)});
 const rev=days.map(d=>db.sales.filter(s=>s.d===d).reduce((a,s)=>a+s.rev,0));
 const pro=days.map(d=>db.sales.filter(s=>s.d===d).reduce((a,s)=>a+s.profit,0));
 const mx=Math.max(1,...rev),bw=w/7;x.clearRect(0,0,w,h);x.font=`${11*r}px Sora`;x.textAlign='center';
 days.forEach((d,i)=>{
  const a=rev[i]/mx*(h-40*r),b=Math.max(0,pro[i])/mx*(h-40*r),X=i*bw+bw*.2;
  x.fillStyle='#d8b87c';x.fillRect(X,h-22*r-a,bw*.28,a);
  x.fillStyle='#6fd3a8';x.fillRect(X+bw*.32,h-22*r-b,bw*.28,b);
  x.fillStyle='#8d95b3';x.fillText(d.slice(8)+'/'+d.slice(5,7),i*bw+bw/2,h-6*r)});
}
function render(){
 $('#shopName').textContent=db.shop;
 const s=stats();$('#s1').textContent=inr(s.rev);$('#s2').textContent=inr(s.net);$('#s3').textContent=inr(s.val);$('#s4').textContent=s.low;
 $('#tItems').innerHTML=db.items.length?`<table><tr><th>Item</th><th>Maatra</th><th>Kharid</th><th>Bikri</th><th>Online</th><th></th></tr>${db.items.map(i=>`<tr><td>${esc(i.name)}</td><td class="${i.qty<=5?'low':''}">${i.qty}</td><td>${inr(i.cost)}</td><td>${inr(i.price)}</td><td><input type="checkbox" data-on="${i.id}" ${i.online?'checked':''} aria-label="Online dikhao" style="min-width:0;flex:none"></td><td><button class="x" data-di="${i.id}" aria-label="Hatao">✕</button></td></tr>`).join('')}</table>`:'<p class="empty">Abhi koi item nahi. Upar se pehla item jodo.</p>';
 $('#sI').innerHTML=db.items.length?db.items.map(i=>`<option value="${i.id}">${esc(i.name)} (${i.qty} bacha)</option>`).join(''):'<option value="">Pehle stock me item jodo</option>';
 const rs=[...db.sales].reverse().slice(0,30);
 $('#tSales').innerHTML=rs.length?`<table><tr><th>Tareekh</th><th>Item</th><th>Maatra</th><th>Bikri</th><th>Munafa</th></tr>${rs.map(x=>`<tr><td>${x.d}</td><td>${esc(x.name)}</td><td>${x.qty}</td><td>${inr(x.rev)}</td><td class="pos">${inr(x.profit)}</td></tr>`).join('')}</table>`:'<p class="empty">Abhi koi bikri darj nahi hui.</p>';
 const re=[...db.exp].reverse().slice(0,30);
 $('#tExp').innerHTML=re.length?`<table><tr><th>Tareekh</th><th>Kharcha</th><th>Rakam</th><th></th></tr>${re.map(e=>`<tr><td>${e.d}</td><td>${esc(e.note)}</td><td>${inr(e.amt)}</td><td><button class="x" data-de="${e.id}" aria-label="Hatao">✕</button></td></tr>`).join('')}</table>`:'<p class="empty">Abhi koi kharcha nahi.</p>';
 const ch=$('#chat');
 const pendHtml=pend?`<div class="m assistant"><b>Ye kaam karun?</b>\n${pend.map(a=>'• '+esc(descAct(a))).join('\n')}<div class="row" style="margin:10px 0 0"><button class="btn" data-pa="y">Haan, kar do</button><button class="btn g" data-pa="n">Nahi</button></div></div>`:'';
 const cq=(($('#chatQ')||{}).value||'').trim().toLowerCase(),msgs=cq?db.chat.filter(m=>String(m.t).toLowerCase().includes(cq)):db.chat;
 ch.innerHTML=(msgs.length?msgs.map(m=>`<div class="m ${m.r}">${esc(String(m.t).replace(/\*\*/g,''))}</div>`).join(''):cq?'<p class="empty">Is naam se koi chat nahi mili.</p>':'<p class="empty">Mujhse stock, bikri ya munafa ke baare me poochho, ya kaam bolo (jaise "2 chai bik gayi").</p>')+pendHtml;ch.scrollTop=ch.scrollHeight;
 $('#cShop').value=db.shop;$('#cFn').value=db.cfg.fn;$('#who').textContent=user?('Login: '+user.email):'';
 $('#stSlug').value=db.store.slug||'';$('#stPhone').value=db.store.phone||'';$('#stBase').value=db.store.base||'';
 if(document.activeElement!==$('#nmArea'))$('#nmArea').value=db.store.area||'';
 const od=[...db.orders].reverse();
 $('#tOrders').innerHTML=od.length?od.map(o=>`<div class="card" style="margin-bottom:12px"><b>${esc(o.name)}</b> · ${esc(o.phone)} · <span class="${o.status==='new'?'low':'pos'}">${ST[o.status]||o.status}</span><div class="small">${esc(o.address)}</div><div>${o.items.map(i=>esc(i.name)+' × '+i.qty).join(', ')} — <b>${inr(o.total)}</b> (cash on delivery)</div><div class="row" style="margin:10px 0 0">${o.status==='new'?`<button class="btn" data-os="${o.id}" data-to="confirmed">Confirm</button><button class="btn g" data-os="${o.id}" data-to="cancelled">Cancel</button>`:''}${o.status==='confirmed'?`<button class="btn" data-os="${o.id}" data-to="delivered">Delivered</button><button class="btn g" data-os="${o.id}" data-to="cancelled">Cancel</button>`:''}</div></div>`).join(''):'<p class="empty">Abhi koi online order nahi aaya.</p>';
 chart();
}

/* ---- Cloud ---- */
async function pull(retry){
 const q=t=>sb.from(t).select('*').order('created_at');
 const [a,b,c]=await Promise.all([q('items'),q('sales'),q('expenses')]);
 const er=a.error||b.error||c.error;if(er){toast('Cloud se data nahi aaya: '+er.message);return}
 const empty=!a.data.length&&!b.data.length&&!c.data.length;
 if(empty&&!retry&&(db.items.length||db.sales.length||db.exp.length)){if(await push())return pull(true);return}
 db.items=a.data.map(i=>({id:i.id,name:i.name,qty:+i.qty,cost:+i.cost,price:+i.price,online:!!i.online}));
 db.sales=b.data.map(s=>({id:s.id,d:day(new Date(s.created_at)),name:s.item_name,qty:+s.qty,rev:+s.revenue,profit:+s.profit}));
 db.exp=c.data.map(e=>({id:e.id,d:day(new Date(e.created_at)),note:e.note,amt:+e.amount}));
 const cm=await sb.from('chat_messages').select('role,content').order('created_at',{ascending:false}).limit(60);
 if(cm.error)toast('AI yaaddasht ke liye chat-memory.sql Run karo');
 else if(cm.data.length)db.chat=cm.data.reverse().map(r=>({r:r.role,t:r.content}));
 await loadStore();
 save();render();
}
async function loadStore(){
 const od=await sb.from('orders').select('*,order_items(*)').order('created_at');
 if(od.error)toast('Orders ke liye store.sql Run karo');
 else db.orders=od.data.map(o=>({id:o.id,name:o.customer_name,phone:o.phone,address:o.address,total:+o.total,status:o.status,items:(o.order_items||[]).map(i=>({item_id:i.item_id,name:i.item_name,qty:+i.qty,price:+i.price}))}));
 const sh=await sb.from('shops').select('*').maybeSingle();
 if(sh.data)db.store={...db.store,slug:sh.data.slug,phone:sh.data.phone||''};
 save();render();
}
async function push(){
 const items=db.items.map(i=>({id:uid(),name:i.name,qty:i.qty,cost:i.cost,price:i.price}));
 const sales=db.sales.map(s=>({id:uid(),item_name:s.name,qty:s.qty,revenue:s.rev,profit:s.profit,created_at:s.d+'T12:00:00'}));
 const exps=db.exp.map(e=>({id:uid(),note:e.note,amount:e.amt,created_at:e.d+'T12:00:00'}));
 const rs=[];
 if(items.length)rs.push(await sb.from('items').insert(items));
 if(sales.length)rs.push(await sb.from('sales').insert(sales));
 if(exps.length)rs.push(await sb.from('expenses').insert(exps));
 const er=rs.find(r=>r.error);if(er){toast('Upload nahi hua: '+er.error.message);return false}
 toast('Purana data cloud me save ho gaya');return true;
}

/* ---- Login ---- */
function showAuth(){$('#auth').style.display='flex';$('#aU').value=db.cfg.url;$('#aK').value=db.cfg.key;$('#dCfg').open=!(db.cfg.url&&db.cfg.key)}
function makeClient(){
 db.cfg.url=$('#aU').value.trim().replace(/\/+$/,'');db.cfg.key=$('#aK').value.trim();save();
 if(!db.cfg.url||!db.cfg.key){$('#dCfg').open=true;toast('Supabase URL aur key daalo');return false}
 sb=supabase.createClient(db.cfg.url,db.cfg.key);return true}
async function enter(u){
 user=u;$('#auth').style.display='none';
 if(db.owner&&db.owner!==u.id){db.items=[];db.sales=[];db.exp=[];db.chat=[];db.orders=[];db.store={slug:'',phone:'',base:SITE+'store.html',area:''}}
 db.owner=u.id;if(u.user_metadata&&u.user_metadata.shop)db.shop=u.user_metadata.shop;
 save();render();await pull();
}
function amsg(t,bad){const d=$('#dbg');if(d)d.innerHTML='<b style="color:'+(bad?'#ff6b6b':'#e6c27a')+'">'+t+'</b>';try{toast(t)}catch(e){}}
async function doAuth(signup){
 const email=$('#aE').value.trim(),password=$('#aP').value;
 if(!email)return amsg('Pehle upar Email likho',1);
 if(password.length<6)return amsg('Password likho (kam se kam 6 akshar)',1);
 amsg('Login ho raha hai... ruko');
 let slow=setTimeout(()=>amsg('12 second se zyada lag raha hai. Net ya Supabase URL/key check karo (Supabase connection kholo)',1),12000);
 try{
  if(typeof supabase==='undefined')throw new Error('Library load nahi hui, page refresh karo');
  if(!makeClient())throw new Error('Supabase URL aur key daalo');
  const r=signup?await sb.auth.signUp({email,password}):await sb.auth.signInWithPassword({email,password});
  if(r.error)throw r.error;
  if(r.data.session){amsg('Login ho gaya');await enter(r.data.user)}
  else amsg('Email me aaya link dabao, phir Login karo');
 }catch(e){amsg('Error: '+(e.message||e),1)}
 clearTimeout(slow);
}
$('#fAuth').noValidate=true;
$('#fAuth').onsubmit=e=>{e.preventDefault();doAuth(false)};
$('#bLogin').onclick=e=>{e.preventDefault();doAuth(false)};
$('#bSign').onclick=()=>doAuth(true);
$('#bOut').onclick=async()=>{if(!confirm('Logout karna hai?'))return;try{await sb.auth.signOut()}catch(e){}
 db.items=[];db.sales=[];db.exp=[];db.chat=[];db.orders=[];db.store={slug:'',phone:'',base:db.store.base,area:''};db.owner=null;user=null;save();render();showAuth()};

/* ---- Kaam (form aur AI dono yahi use karte hain) ---- */
const findItem=n=>{n=String(n||'').trim().toLowerCase();if(!n)return null;return db.items.find(i=>i.name.toLowerCase()===n)||db.items.find(i=>i.name.toLowerCase().includes(n)||n.includes(i.name.toLowerCase()))};
function addItem(name,qty,cost,price){const it={id:uid(),name,qty,cost,price};db.items.push(it);save();render();cloud(sb&&sb.from('items').insert(it));return it}
function doSale(it,q){it.qty-=q;const s={id:uid(),d:day(),name:it.name,qty:q,rev:q*it.price,profit:q*(it.price-it.cost)};db.sales.push(s);save();render();
 cloud(sb&&sb.from('items').update({qty:it.qty}).eq('id',it.id));
 cloud(sb&&sb.from('sales').insert({id:s.id,item_name:s.name,qty:s.qty,revenue:s.rev,profit:s.profit}))}
function addExp(note,amt){const x={id:uid(),d:day(),note,amt};db.exp.push(x);save();render();cloud(sb&&sb.from('expenses').insert({id:x.id,note:x.note,amount:x.amt}))}

$('#fItem').onsubmit=e=>{e.preventDefault();
 addItem($('#iN').value.trim(),+$('#iQ').value,+$('#iC').value,+$('#iP').value);e.target.reset();toast('Item jud gaya')};
$('#fSale').onsubmit=e=>{e.preventDefault();
 const it=db.items.find(i=>i.id===$('#sI').value),q=+$('#sQ').value;
 if(!it)return toast('Pehle item chuno');if(q>it.qty)return toast('Itna stock nahi hai (bacha: '+it.qty+')');
 doSale(it,q);e.target.reset();toast('Bikri darj ho gayi')};
$('#fExp').onsubmit=e=>{e.preventDefault();
 addExp($('#eN').value.trim(),+$('#eA').value);e.target.reset();toast('Kharcha jud gaya')};
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-di]'),b=e.target.closest('[data-de]');
 if(a&&confirm('Ye item hatana hai?')){const id=a.dataset.di;db.items=db.items.filter(i=>i.id!==id);save();render();cloud(sb&&sb.from('items').delete().eq('id',id))}
 if(b&&confirm('Ye kharcha hatana hai?')){const id=b.dataset.de;db.exp=db.exp.filter(i=>i.id!==id);save();render();cloud(sb&&sb.from('expenses').delete().eq('id',id))}});

/* ---- Online store ---- */
document.addEventListener('change',e=>{const c=e.target.closest('[data-on]');if(!c)return;
 const it=db.items.find(i=>i.id===c.dataset.on);if(!it)return;
 it.online=c.checked;save();cloud(sb&&sb.from('items').update({online:it.online}).eq('id',it.id));toast(it.online?'Online dikhega':'Online se hat gaya')});
function setStatus(id,to){
 const o=db.orders.find(x=>x.id===id);if(!o)return;const was=o.status;
 const stock=(it,sign)=>{const m=db.items.find(i=>i.id===it.item_id);if(m){m.qty=Math.max(0,m.qty+sign*it.qty);cloud(sb&&sb.from('items').update({qty:m.qty}).eq('id',m.id))}};
 if(to==='confirmed'&&was==='new')o.items.forEach(it=>stock(it,-1));
 else if(to==='cancelled'&&was==='confirmed')o.items.forEach(it=>stock(it,1));
 else if(to==='delivered'&&was==='confirmed')o.items.forEach(it=>{const m=db.items.find(i=>i.id===it.item_id),x={id:uid(),d:day(),name:it.name,qty:it.qty,rev:it.qty*it.price,profit:it.qty*(it.price-(m?m.cost:0))};db.sales.push(x);cloud(sb&&sb.from('sales').insert({id:x.id,item_name:x.name,qty:x.qty,revenue:x.rev,profit:x.profit}))});
 else if(!(to==='cancelled'&&was==='new'))return;
 o.status=to;save();render();cloud(sb&&sb.from('orders').update({status:to}).eq('id',id));toast('Order: '+ST[to])}
document.addEventListener('click',e=>{const b=e.target.closest('[data-os]');if(b)setStatus(b.dataset.os,b.dataset.to)});
$('#bStore').onclick=async()=>{
 const slug=$('#stSlug').value.trim().toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
 if(slug.length<3)return toast('Store ka naam kam se kam 3 english akshar ka rakho');
 db.store={...db.store,slug,phone:$('#stPhone').value.trim(),base:$('#stBase').value.trim()};save();
 if(sb&&user){const r=await sb.from('shops').upsert({user_id:user.id,slug,name:db.shop,phone:db.store.phone},{onConflict:'user_id'});
  if(r.error)return toast(r.error.code==='23505'?'Ye store naam le liya gaya hai, doosra chuno':'Store save nahi hua: '+r.error.message)}
 render();toast('Store save ho gaya')};
$('#bLink').onclick=async()=>{const t=db.store;if(!t.slug||!t.base)return toast('Pehle store naam aur online address save karo');
 const link=t.base+(t.base.includes('?')?'&':'?')+'s='+encodeURIComponent(t.slug)+'&u='+encodeURIComponent(db.cfg.url)+'&k='+encodeURIComponent(db.cfg.key);
 try{await navigator.clipboard.writeText(link);toast('Link copy ho gaya')}catch(e){prompt('Ye link copy karo:',link)}};

/* ---- NOVA Market ---- */
const nmMsg=t=>{$('#nmMsg').textContent=t};
$('#nmSave').onclick=()=>{
 if(!sb||!user)return nmMsg('Pehle login karo.');
 if(!db.store.slug)return nmMsg('Pehle upar Online store me store ka naam daalke "Store save karo" dabao.');
 if(!navigator.geolocation)return nmMsg('Is phone me location support nahi hai.');
 nmMsg('Location le raha hoon... (dukaan par khade hokar karo)');
 navigator.geolocation.getCurrentPosition(async p=>{
  const area=$('#nmArea').value.trim();
  const r=await sb.rpc('save_shop',{p_slug:db.store.slug,p_name:db.shop,p_lat:p.coords.latitude,p_lng:p.coords.longitude,p_address:area});
  if(r.error)return nmMsg('Save nahi hua: '+r.error.message);
  db.store.area=area;save();
  nmMsg('Ho gaya ✓ Location save ho gayi (andaza '+Math.round(p.coords.accuracy)+' meter tak sahi)');
 },()=>nmMsg('Location nahi mili. Chrome me is site ko location ki ijazat do (address bar ka 🔒 → Permissions).'),{enableHighAccuracy:true,timeout:20000});
};
$('#nmLink').onclick=async()=>{
 const l=SITE+'market.html?u='+encodeURIComponent(db.cfg.url)+'&k='+encodeURIComponent(db.cfg.key);
 try{await navigator.clipboard.writeText(l);nmMsg('Market link copy ho gaya.')}catch(e){prompt('Ye link copy karo:',l)}};

/* ---- AI: baat bhi, kaam bhi ---- */
const ACT_RULES=`Agar user dukaan ka data badalna chahe (stock jodna, bikri darj karna, kharcha likhna, online order confirm/deliver/cancel karna), to pehle chhota jawab likho ki tum kya karoge, phir jawab ke bilkul aakhir me nayi line me sirf ye likho: ACTION: [ ... ] (sahi JSON list). Types: {"type":"add_item","name":"","qty":0,"cost":0,"price":0} naya item; {"type":"add_stock","name":"","qty":0} maujooda item ka stock badhana; {"type":"sale","name":"","qty":0} bikri; {"type":"expense","note":"","amount":0} kharcha; {"type":"order_status","name":"grahak ka naam","to":"confirmed"} (to: confirmed, delivered ya cancelled). Item ka naam stock list se hi lo. Agar koi jaankari kam ho (jaise naye item ka bhav) to ACTION mat likho, pehle poochho. Normal sawal par ACTION mat likho.`;
function parseAct(txt){
 const m=String(txt).match(/ACTION:\s*([\s\S]*)$/);if(!m)return{text:String(txt).trim(),acts:null};
 const raw=m[1].trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();let acts=null;
 try{const j=JSON.parse(raw);acts=(Array.isArray(j)?j:[j]).filter(a=>a&&typeof a==='object').slice(0,10)}catch(e){}
 return{text:String(txt).slice(0,m.index).trim(),acts}}
function descAct(a){const t=a.type;
 if(t==='add_item')return'Naya item: '+a.name+' ('+a.qty+' maatra, kharid ₹'+a.cost+', bikri ₹'+a.price+')';
 if(t==='add_stock')return a.name+' ka stock +'+a.qty;
 if(t==='sale')return'Bikri: '+a.name+' × '+a.qty;
 if(t==='expense')return'Kharcha ₹'+a.amount+': '+a.note;
 if(t==='order_status')return'Order ('+a.name+'): '+({confirmed:'Confirm',delivered:'Delivered',cancelled:'Cancel'}[a.to]||a.to);
 return'Ek kaam'}
function runAction(a){const t=a.type;
 if(t==='add_item'){const n=String(a.name||'').trim(),q=+a.qty,c=+a.cost,p=+a.price;
  if(!n||!(q>=0)||!(c>=0)||!(p>=0))return'Item jodne ke liye naam, maatra, kharid bhav aur bikri bhav chahiye';
  if(db.items.some(i=>i.name.toLowerCase()===n.toLowerCase()))return n+' pehle se stock me hai';
  addItem(n,q,c,p);return n+' stock me jud gaya'}
 if(t==='add_stock'){const it=findItem(a.name),q=+a.qty;if(!it)return'Item nahi mila: '+a.name;if(!(q>0))return'Maatra galat hai';
  it.qty+=q;save();render();cloud(sb&&sb.from('items').update({qty:it.qty}).eq('id',it.id));return it.name+' ka stock '+it.qty+' ho gaya'}
 if(t==='sale'){const it=findItem(a.name),q=+a.qty;if(!it)return'Item nahi mila: '+a.name;if(!(q>0))return'Maatra galat hai';
  if(q>it.qty)return it.name+': itna stock nahi hai (bacha '+it.qty+')';doSale(it,q);return'Bikri darj: '+it.name+' × '+q}
 if(t==='expense'){const amt=+a.amount,note=String(a.note||'').trim();if(!note||!(amt>0))return'Kharcha ke liye cheez aur rakam chahiye';addExp(note,amt);return'Kharcha jud gaya: '+note+' ₹'+amt}
 if(t==='order_status'){const to=a.to,nm=String(a.name||'').toLowerCase();
  const ok=o=>(to==='confirmed'&&o.status==='new')||(to==='delivered'&&o.status==='confirmed')||(to==='cancelled'&&(o.status==='new'||o.status==='confirmed'));
  const o=[...db.orders].reverse().find(o=>o.name.toLowerCase().includes(nm)&&ok(o));
  if(!o)return'Is naam ka koi order nahi mila jo ye badlav le sake: '+a.name;setStatus(o.id,to);return o.name+' ka order: '+ST[to]}
 return'Ye kaam samajh nahi aaya'}
function say(role,t){db.chat.push({r:role,t});db.chat=db.chat.slice(-60);save();cloud(sb&&sb.from('chat_messages').insert({role,content:t}))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pa]');if(!b||!pend)return;
 const acts=pend;pend=null;
 if(b.dataset.pa==='y'){say('assistant','Ho gaya:\n'+acts.map(runAction).map(r=>'• '+r).join('\n'))}
 else say('assistant','Theek hai, kuch nahi badla.');
 render()});

async function ask(messages,context){
 if(!sb||!user)throw new Error('Pehle login karo');
 const {data,error}=await sb.functions.invoke(db.cfg.fn||'rapid-task',{body:{messages,context:context||''}});
 if(error){let m=error.message;try{const j=await error.context.json();m=j.error||m}catch(e){}throw new Error(m)}
 return data.reply}
$('#fChat').onsubmit=async e=>{e.preventDefault();
 const v=$('#cIn').value.trim();if(!v)return;$('#cIn').value='';pend=null;
 db.chat.push({r:'user',t:v});db.chat=db.chat.slice(-60);save();render();
 cloud(sb&&sb.from('chat_messages').insert({role:'user',content:v}));
 const s=stats(),t=day(),sold=db.sales.filter(x=>x.d===t).map(x=>x.name+' '+x.qty+' bika').join(', ')||'kuch nahi';
 const orders=db.orders.filter(o=>o.status==='new'||o.status==='confirmed').map(o=>o.name+' ('+ST[o.status]+'): '+o.items.map(i=>i.name+' x'+i.qty).join(', ')+' ₹'+o.total).join('; ')||'koi pending nahi';
 const ctx=`Dukaan: ${db.shop}. Stock: ${db.items.map(i=>i.name+': '+i.qty+' bacha, kharid bhav ₹'+i.cost+', bikri bhav ₹'+i.price).join('; ')||'khali'}. Aaj ki bikri ₹${s.rev}, aaj ka munafa ₹${s.net} (kharcha ghatakar). Aaj bika: ${sold}. Kam stock (5 ya kam bacha): ${db.items.filter(i=>i.qty<=5).map(i=>i.name).join(', ')||'koi nahi'}. Online orders (pending): ${orders}. Dukaan ke sawal ho to sirf isi data se jawab do, andaza mat lagao. Dukaan se alag sawal par aam jaankari se sikhao. ${ACT_RULES}`;
 try{const rep=await ask(db.chat.filter(m=>!/^Ho gaya:|^Theek hai, kuch nahi/.test(m.t)).slice(-30).map(m=>({role:m.r,content:m.t})),ctx);
  const p=parseAct(rep);say('assistant',p.text||'Theek hai');
  if(p.acts&&p.acts.length)pend=p.acts}
 catch(err){db.chat.push({r:'assistant',t:'Dikkat: '+err.message})}
 save();render()};

/* ---- Settings ---- */
$('#bSave').onclick=()=>{db.shop=$('#cShop').value.trim()||'Meri Dukaan';db.cfg.fn=$('#cFn').value.trim()||'rapid-task';save();render();
 if(sb&&user){sb.auth.updateUser({data:{shop:db.shop}});if(db.store.slug)cloud(sb.from('shops').update({name:db.shop}).eq('user_id',user.id))}toast('Settings save ho gayi')};
$('#bTest').onclick=async()=>{try{await ask([{role:'user',content:'Sirf "OK" likho'}]);toast('AI connection kaam kar raha hai')}catch(err){toast(err.message)}};
$('#bSync').onclick=async()=>{if(sb&&user){await pull();toast('Cloud se load ho gaya')}};
$('#bExp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='nova-backup-'+day()+'.json';a.click()};
/* ---- v6: theme, chips, chat search/clear, account delete ---- */
$('#bTheme').onclick=()=>{applyTheme(document.documentElement.getAttribute('data-theme')==='light'?'dark':'light');render()};
const CHIPS=['Aaj ki bikri kitni hui?','Kam stock wale item batao','Is hafte ka munafa batao','Aaj ka kharcha likho','Mere naye orders kaun se hain?'];
$('#chips').innerHTML=CHIPS.map(c=>`<button type="button" class="chip">${esc(c)}</button>`).join('');
$('#chips').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;$('#cIn').value=b.textContent;$('#fChat').requestSubmit?$('#fChat').requestSubmit():$('#fChat').dispatchEvent(new Event('submit',{cancelable:true}))};
$('#chatQ').oninput=()=>render();
$('#bChatClr').onclick=async()=>{if(!confirm('Poori chat history hat jayegi. Pakka?'))return;
 if(sb&&user)await cloud(sb.from('chat_messages').delete().not('id','is',null));
 db.chat=[];$('#chatQ').value='';save();render();toast('Chat saaf ho gayi')};
const delMsg=t=>{$('#delMsg').textContent=t};
$('#bDelAcc').onclick=async()=>{
 if(!sb||!user)return delMsg('Pehle login karo.');
 if(!confirm('Aapka account aur poora data hamesha ke liye hat jayega. Ye wapas nahi hoga. Pakka?'))return;
 if(prompt('Pakka karne ke liye DELETE likho')!=='DELETE')return delMsg('Delete nahi hua (DELETE nahi likha).');
 delMsg('Hata raha hoon...');
 try{
  for(const t of ['sales','expenses','chat_messages','orders','items']){const r=await sb.from(t).delete().not('id','is',null);if(r.error)throw r.error}
  const r=await sb.rpc('delete_my_account');
  if(r.error)throw r.error;
  try{await sb.auth.signOut()}catch(e){}
  db.items=[];db.sales=[];db.exp=[];db.chat=[];db.orders=[];db.owner=null;user=null;save();render();showAuth();
  amsg('Account delete ho gaya');
 }catch(e){delMsg('Delete poora nahi hua: '+(e.message||e)+' (nova-delete-account.sql Run karna padega)')}};

$('#bReset').onclick=async()=>{if(!confirm('Cloud aur phone, dono jagah ka sara data hamesha ke liye hat jayega. Pakka?'))return;
 if(sb&&user){await cloud(sb.from('sales').delete().not('id','is',null));await cloud(sb.from('expenses').delete().not('id','is',null));await cloud(sb.from('items').delete().not('id','is',null));await cloud(sb.from('chat_messages').delete().not('id','is',null));await cloud(sb.from('orders').delete().not('id','is',null))}
 db.items=[];db.sales=[];db.exp=[];db.chat=[];db.orders=[];save();render()};
addEventListener('resize',chart);

/* ---- Start ---- */
(async()=>{
 render();
 try{
  if(db.cfg.url&&db.cfg.key){
   sb=supabase.createClient(db.cfg.url,db.cfg.key);
   const {data}=await sb.auth.getSession();
   if(data.session){await enter(data.session.user);return}
  }
 }catch(e){}
 showAuth();
})();
