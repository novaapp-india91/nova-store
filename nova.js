window.NOVA_JS='v54';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const THK='nova_theme';
function applyTheme(t){document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem(THK,t)}catch(e){}}
(function(){let t='dark';try{t=localStorage.getItem(THK)||'dark'}catch(e){}applyTheme(t)})();
const K='nova_v1';
const SB_URL='https://aaaqdkgmmuuretlxglzh.supabase.co',SB_KEY='sb_publishable_wdxUiJ5ENY1rL7ecW-9n5w_ITgYp7Ja';
const SITE='https://novaapp-india91.github.io/nova-store/';
let db={shop:'Meri Dukaan',items:[],sales:[],exp:[],chat:[],owner:null,store:{slug:'',phone:'',base:SITE+'store.html',area:''},orders:[],cfg:{url:SB_URL,key:SB_KEY,fn:'rapid-task'}};
let actx=null,alarmT=null,alarmOn=true,seenOrd=null;
let payInfo=null,payList=[],rzBusy=false,payPrices=null,payCur='',payAuto=null;
try{alarmOn=localStorage.getItem('kwik-alarm')!=='0'}catch(e){}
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

const SUBV=['bill','sales','exp','khata','wallet','ai','set'];
function show(v){$$('section').forEach(s=>s.classList.toggle('on',s.id===v));const nv=SUBV.includes(v)?'profile':v;$$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===nv));render();if(v==='orders'&&sb&&user)loadStore();if(v==='profile')fillProfile();if(v==='ws')wsOpen();window.scrollTo(0,0)}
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
 $('#tItems').innerHTML=db.items.length?`<table><tr><th>Item</th><th>Maatra</th><th>Kharid</th><th>Bikri</th><th>Photo</th><th>Online</th><th></th></tr>${db.items.map(i=>`<tr><td>${esc(i.name)}${i.mrp?'<div class="small">MRP ₹'+esc(i.mrp)+'</div>':''}</td><td class="${i.qty<=5?'low':''}">${i.qty}</td><td>${inr(i.cost)}</td><td>${inr(i.price)}</td><td>${photoCell(i)}</td><td><input type="checkbox" data-on="${i.id}" ${i.online?'checked':''} aria-label="Online dikhao" style="min-width:0;flex:none"></td><td><button class="x" data-di="${i.id}" aria-label="Hatao">✕</button></td></tr>`).join('')}</table>`:'<p class="empty">Abhi koi item nahi. Upar se pehla item jodo.</p>';
 $('#sI').innerHTML=db.items.length?db.items.map(i=>`<option value="${i.id}">${esc(i.name)} (${i.qty} bacha)</option>`).join(''):'<option value="">Pehle stock me item jodo</option>';
 const rs=[...db.sales].reverse().slice(0,30);
 $('#tSales').innerHTML=rs.length?`<table><tr><th>Tareekh</th><th>Item</th><th>Maatra</th><th>Bikri</th><th>Munafa</th></tr>${rs.map(x=>`<tr><td>${x.d}</td><td>${esc(x.name)}</td><td>${x.qty}</td><td>${inr(x.rev)}</td><td class="pos">${inr(x.profit)}</td></tr>`).join('')}</table>`:'<p class="empty">Abhi koi bikri darj nahi hui.</p>';
 const re=[...db.exp].reverse().slice(0,30);
 $('#tExp').innerHTML=re.length?`<table><tr><th>Tareekh</th><th>Kharcha</th><th>Rakam</th><th></th></tr>${re.map(e=>`<tr><td>${e.d}</td><td>${esc(e.note)}</td><td>${inr(e.amt)}</td><td><button class="x" data-de="${e.id}" aria-label="Hatao">✕</button></td></tr>`).join('')}</table>`:'<p class="empty">Abhi koi kharcha nahi.</p>';
 const ch=$('#chat');
 const pendHtml=pend?`<div class="m assistant"><b>Ye kaam karun?</b>\n${pend.map(a=>'• '+esc(descAct(a))).join('\n')}<div class="row" style="margin:10px 0 0"><button class="btn" data-pa="y">Haan, kar do</button><button class="btn g" data-pa="n">Nahi</button></div></div>`:'';
 const cq=(($('#chatQ')||{}).value||'').trim().toLowerCase(),msgs=cq?db.chat.filter(m=>String(m.t).toLowerCase().includes(cq)):db.chat;
 ch.innerHTML=(msgs.length?msgs.map(m=>`<div class="m ${m.r}" data-notr>${esc(String(m.t).replace(/\*\*/g,''))}</div>`).join(''):cq?'<p class="empty">Is naam se koi chat nahi mili.</p>':'<p class="empty">Mujhse stock, bikri ya munafa ke baare me poochho, ya kaam bolo (jaise "2 chai bik gayi").</p>')+pendHtml;ch.scrollTop=ch.scrollHeight;
 $('#cShop').value=db.shop;$('#cFn').value=db.cfg.fn;$('#who').textContent=user?('Login: '+user.email):'';
 $('#stSlug').value=db.store.slug||'';$('#stPhone').value=db.store.phone||'';$('#stBase').value=db.store.base||'';
 if(document.activeElement!==$('#nmArea'))$('#nmArea').value=db.store.area||'';
 const od=[...db.orders].reverse();
 $('#tOrders').innerHTML=od.length?od.map(o=>`<div class="card" style="margin-bottom:12px"><b>${esc(o.name)}</b> · ${esc(o.phone)} · <span class="${o.status==='new'?'low':'pos'}">${ST[o.status]||o.status}</span><div class="small">${esc(o.address)}</div><div>${o.items.map(i=>esc(i.name)+' × '+i.qty).join(', ')} — <b>${inr(o.total)}</b> ${o.paid?'<span class="pos">✅ Online paid (paisa Kwiknook se milega)</span>':o.kind==='pickup'?'(pickup)':'(cash on delivery)'}</div>${delivHtml(o)}<div class="row" style="margin:10px 0 0">${o.status==='new'?`<button class="btn" data-os="${o.id}" data-to="confirmed">Confirm</button><button class="btn g" data-os="${o.id}" data-to="cancelled">Cancel</button>`:''}${o.status==='confirmed'?`<button class="btn" data-os="${o.id}" data-to="delivered">${o.kind==='pickup'?'Saaman de diya ✓':'Delivered'}</button><button class="btn g" data-os="${o.id}" data-to="cancelled">Cancel</button>`:''}</div></div>`).join(''):'<p class="empty">Abhi koi online order nahi aaya.</p>';
 chart();
}

/* ---- Cloud ---- */
async function pull(retry){
 const q=t=>sb.from(t).select('*').order('created_at');
 const [a,b,c]=await Promise.all([q('items'),q('sales'),q('expenses')]);
 const er=a.error||b.error||c.error;if(er){toast('Cloud se data nahi aaya: '+er.message);return}
 const empty=!a.data.length&&!b.data.length&&!c.data.length;
 if(empty&&!retry&&(db.items.length||db.sales.length||db.exp.length)){if(await push())return pull(true);return}
 db.items=a.data.map(i=>({id:i.id,name:i.name,qty:+i.qty,cost:+i.cost,price:+i.price,online:!!i.online,barcode:i.barcode||''}));
 db.sales=b.data.map(s=>({id:s.id,d:day(new Date(s.created_at)),name:s.item_name,qty:+s.qty,rev:+s.revenue,profit:+s.profit}));
 db.exp=c.data.map(e=>({id:e.id,d:day(new Date(e.created_at)),note:e.note,amt:+e.amount}));
 const cm=await sb.from('chat_messages').select('role,content').order('created_at',{ascending:false}).limit(60);
 if(cm.error)toast('AI yaaddasht ke liye chat-memory.sql Run karo');
 else if(cm.data.length)db.chat=cm.data.reverse().map(r=>({r:r.role,t:r.content}));
 await loadStore();
 await loadBills();
 await loadPlan();loadGrowth();
 await loadDelivery();
 await autoDispatch();
 pnSync('nova.html');
 save();render();
}
async function loadStore(){
 const od=await sb.from('orders').select('*,order_items(*)').order('created_at');
 if(od.error)toast('Orders ke liye store.sql Run karo');
 else db.orders=od.data.map(o=>({id:o.id,name:o.customer_name,phone:o.phone,address:o.address,total:+o.total,status:o.status,kind:o.kind||'delivery',paid:!!o.paid_online,d:day(new Date(o.created_at)),items:(o.order_items||[]).map(i=>({item_id:i.item_id,name:i.item_name,qty:+i.qty,price:+i.price}))}));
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
  const r=signup?await sb.auth.signUp({email,password,options:{emailRedirectTo:SITE+'nova.html'}}):await sb.auth.signInWithPassword({email,password});
  if(r.error)throw r.error;
  if(r.data.session){amsg('Login ho gaya');await enter(r.data.user)}
  else amsg('Account ban gaya. Email me aaya link dabao, phir yahan wapas aakar Login karo');
 }catch(e){amsg('Error: '+(e.message||e),1)}
 clearTimeout(slow);
}
/* ---- v12: email OTP se login / naya account ---- */
let otpWait=0,otpTimer=null,resetMode=false;
function otpCooldown(){const b=$('#bOtp');clearInterval(otpTimer);otpWait=60;
 otpTimer=setInterval(()=>{otpWait--;if(otpWait<=0){clearInterval(otpTimer);b.disabled=false;b.textContent='📧 OTP dobara bhejo'}else{b.disabled=true;b.textContent='OTP dobara bhejo ('+otpWait+' sec baad)'}},1000);b.disabled=true}
$('#bOtp').onclick=async()=>{
 const email=$('#aE').value.trim();
 if(!email)return amsg('Pehle upar Email likho, phir OTP bhejo',1);
 amsg('OTP bhej raha hoon... ruko');
 try{
  if(typeof supabase==='undefined')throw new Error('Library load nahi hui, page refresh karo');
  if(!makeClient())throw new Error('Supabase URL aur key daalo');
  const r=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:!resetMode,emailRedirectTo:SITE+'nova.html'}});
  if(r.error)throw r.error;
  $('#otpBox').style.display='block';$('#oC').focus();otpCooldown();
  amsg('OTP '+email+' par bhej diya. Email (Inbox ya Spam) dekho aur code yahan likho.')
 }catch(e){amsg(resetMode&&/signup|not allowed|not found/i.test(e.message||'')?'Is email se koi account nahi mila. Email sahi likho ya "Naya account" banao':'OTP nahi gaya: '+(e.message||e),1)}};
async function otpGo(){
 const email=$('#aE').value.trim(),token=$('#oC').value.replace(/\D/g,'');
 if(!email)return amsg('Email likho',1);if(token.length<6)return amsg('Email me aaya poora OTP likho',1);
 amsg('Check kar raha hoon...');
 try{
  if(!sb&&!makeClient())throw new Error('Supabase URL aur key daalo');
  const r=await sb.auth.verifyOtp({email,token,type:'email'});
  if(r.error)throw r.error;
  if(!r.data||!r.data.session)throw new Error('Login nahi hua, dobara try karo');
  $('#oC').value='';$('#otpBox').style.display='none';
  if(resetMode){pendingUser=r.data.user;$('#npBox').style.display='block';$('#nP').focus();return amsg('OTP sahi hai. Ab naya password rakho')}
  amsg('Login ho gaya');await enter(r.data.user)
 }catch(e){amsg('OTP galat ya purana hai: '+(e.message||e),1)}}
let pendingUser=null;
let fgClick=false;
$('#bOtp').addEventListener('click',()=>{resetMode=fgClick;fgClick=false},true);
$('#bForgot').onclick=()=>{
 const email=$('#aE').value.trim();
 if(!email)return amsg('Pehle upar apna Email likho, phir "Password bhool gaye" dabao',1);
 $('#npBox').style.display='none';amsg('Password reset: aapke email par OTP bhej raha hoon...');fgClick=true;$('#bOtp').click()};
$('#bNpGo').onclick=async()=>{
 const a=$('#nP').value,b=$('#nP2').value;
 if(a.length<6)return amsg('Password kam se kam 6 akshar ka rakho',1);
 if(a!==b)return amsg('Dono password alag hain, dobara likho',1);
 amsg('Password set ho raha hai...');
 try{const r=await sb.auth.updateUser({password:a});if(r.error)throw r.error;
  resetMode=false;$('#nP').value='';$('#nP2').value='';$('#npBox').style.display='none';$('#aP').value='';
  amsg('Naya password set ho gaya ✓ Login ho gaya');await enter(pendingUser||(r.data&&r.data.user));pendingUser=null
 }catch(e){amsg('Password nahi badla: '+(e.message||e)+(/same|different/i.test(e.message||'')?'':' (OTP purana ho gaya ho to "Password bhool gaye" dobara dabao)'),1)}};
$('#bOtpGo').onclick=otpGo;
$('#oC').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();otpGo()}};
$('#fAuth').noValidate=true;
$('#fAuth').onsubmit=e=>{e.preventDefault();doAuth(false)};
$('#bLogin').onclick=e=>{e.preventDefault();doAuth(false)};
$('#bSign').onclick=()=>doAuth(true);
const syncAl=()=>{$('#bAl').textContent='🔔 Order alarm: '+(alarmOn?'CHALU':'BAND')};
$('#bAl').onclick=()=>{aUnlock();alarmOn=!alarmOn;try{localStorage.setItem('kwik-alarm',alarmOn?'1':'0')}catch(e){}if(!alarmOn&&alarmT)alarmStop();syncAl();if(alarmOn)beep()};
$('#bAlT').onclick=()=>{aUnlock();setTimeout(()=>{beep();try{navigator.vibrate&&navigator.vibrate([400,150,400])}catch(e){}toast('Ye alarm ki awaaz hai. Awaaz na aaye to phone ka media volume badhao')},150)};
syncAl();
$('#bPw').onclick=async()=>{const p=prompt('Naya password likho (kam se kam 6 akshar):');if(p===null)return;if(p.length<6)return toast('Password kam se kam 6 akshar ka ho');
 if(prompt('Naya password dobara likho:')!==p)return toast('Dono password alag the, dobara try karo');
 const r=await sb.auth.updateUser({password:p});toast(r.error?'Nahi badla: '+r.error.message:'Password badal gaya ✓')};
$('#bOut').onclick=async()=>{if(!confirm('Logout karna hai?'))return;try{await sb.auth.signOut()}catch(e){}
 db.items=[];db.sales=[];db.exp=[];db.chat=[];db.orders=[];db.store={slug:'',phone:'',base:db.store.base,area:''};db.owner=null;user=null;save();render();showAuth()};

/* ---- Kaam (form aur AI dono yahi use karte hain) ---- */
const findItem=n=>{n=String(n||'').trim().toLowerCase();if(!n)return null;return db.items.find(i=>i.name.toLowerCase()===n)||db.items.find(i=>i.name.toLowerCase().includes(n)||n.includes(i.name.toLowerCase()))};
function addItem(name,qty,cost,price,barcode){const it={id:uid(),name,qty,cost,price};if(barcode)it.barcode=barcode;db.items.push(it);save();render();cloud(sb&&sb.from('items').insert(it));return it}
function doSale(it,q){it.qty-=q;const s={id:uid(),d:day(),name:it.name,qty:q,rev:q*it.price,profit:q*(it.price-it.cost)};db.sales.push(s);save();render();
 cloud(sb&&sb.from('items').update({qty:it.qty}).eq('id',it.id));
 cloud(sb&&sb.from('sales').insert({id:s.id,item_name:s.name,qty:s.qty,revenue:s.rev,profit:s.profit}))}
function addExp(note,amt){const x={id:uid(),d:day(),note,amt};db.exp.push(x);save();render();cloud(sb&&sb.from('expenses').insert({id:x.id,note:x.note,amount:x.amt}))}

$('#fItem').onsubmit=e=>{e.preventDefault();
 addItem($('#iN').value.trim(),+$('#iQ').value,+$('#iC').value,+$('#iP').value,$('#iB').value.trim());e.target.reset();toast('Item jud gaya')};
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

/* ---- Kwiknook Market ---- */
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
 if(t==='update_item')return'Change '+a.name+': '+['price','cost','qty','online','new_name'].filter(k=>a[k]!==undefined&&a[k]!=='').map(k=>k+' → '+a[k]).join(', ');
 if(t==='delete_item')return'Remove product: '+a.name;
 if(t==='khata')return(a.kind==='jama'?'Khata payment received ₹':'Khata credit ₹')+a.amount+': '+a.name;
 if(t==='wholesale_request')return'Wholesale request: '+a.text;
 if(t==='rename_shop')return'Rename shop to: '+a.name;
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
 if(t==='update_item'){const it=findItem(a.name);if(!it)return'Item not found: '+a.name;const up={};
  if(a.price!==undefined&&a.price!==''&&+a.price>=0){it.price=+a.price;up.price=it.price}
  if(a.cost!==undefined&&a.cost!==''&&+a.cost>=0){it.cost=+a.cost;up.cost=it.cost}
  if(a.qty!==undefined&&a.qty!==''&&+a.qty>=0){it.qty=+a.qty;up.qty=it.qty}
  if(typeof a.online==='boolean'){it.online=a.online;up.online=it.online}
  if(a.new_name&&String(a.new_name).trim()){it.name=String(a.new_name).trim().slice(0,120);up.name=it.name}
  if(!Object.keys(up).length)return'Nothing to change for '+it.name;save();render();cloud(sb&&sb.from('items').update(up).eq('id',it.id));return it.name+' updated'}
 if(t==='delete_item'){const it=findItem(a.name);if(!it)return'Item not found: '+a.name;db.items=db.items.filter(i=>i.id!==it.id);save();render();cloud(sb&&sb.from('items').delete().eq('id',it.id));return it.name+' removed'}
 if(t==='khata'){const n=String(a.name||'').trim(),amt=+a.amount,kind=a.kind==='jama'?'jama':'udhaar';if(!n||!(amt>0))return'Khata needs a customer name and amount';
  khAdd(kind,n,'',amt,'AI');return(kind==='jama'?'Payment noted: ':'Credit noted: ')+n+' ₹'+amt}
 if(t==='wholesale_request'){const tx=String(a.text||'').trim();if(tx.length<5)return'Please say what to source';
  sb.rpc('ws_request_add',{p_body:tx,p_country:a.country||null}).then(r=>{if(r.data==='ok'&&typeof W!=='undefined')W.reqs=null});return'Wholesale request sent: '+tx}
 if(t==='rename_shop'){const n=String(a.name||'').trim();if(!n)return'Shop name is empty';db.shop=n.slice(0,60);save();render();if(sb&&user){sb.auth.updateUser({data:{shop:db.shop}});if(db.store&&db.store.slug)cloud(sb.from('shops').update({name:db.shop}).eq('user_id',user.id))}return'Shop renamed to '+db.shop}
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
 const ctx=`Zaroori: is app ka naam Kwiknook hai (pehle NOVA tha). Apne aap ko hamesha Kwiknook bolo, NOVA nahi. Dukaan: ${db.shop}. Stock: ${db.items.map(i=>i.name+': '+i.qty+' bacha, kharid bhav ₹'+i.cost+', bikri bhav ₹'+i.price).join('; ')||'khali'}. Aaj ki bikri ₹${s.rev}, aaj ka munafa ₹${s.net} (kharcha ghatakar). Aaj bika: ${sold}. Kam stock (5 ya kam bacha): ${db.items.filter(i=>i.qty<=5).map(i=>i.name).join(', ')||'koi nahi'}. Online orders (pending): ${orders}. Dukaan ke sawal ho to sirf isi data se jawab do, andaza mat lagao. Dukaan se alag sawal par aam jaankari se sikhao. ${ACT_RULES2}`;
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


/* ---- v7: Bill Book + barcode scanner ---- */
let cart=[],stream=null,scanTimer=null,zxr=null,lastCode='',lastAt=0;
if(!db.bills)db.bills=[];if(!db.billNo)db.billNo=0;
const scanMsg=t=>{$('#scanMsg').textContent=t};
const byCode=c=>db.items.find(i=>i.barcode&&String(i.barcode)===String(c));
function beep(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator();o.frequency.value=880;o.connect(a.destination);o.start();setTimeout(()=>{o.stop();a.close()},120)}catch(e){}try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}
function addCart(it){
 const l=cart.find(x=>x.id===it.id);const q=(l?l.q:0)+1;
 if(q>it.qty){scanMsg(it.name+': stock me sirf '+it.qty+' bacha hai');toast('Stock kam hai: '+it.name);return}
 if(l)l.q=q;else cart.push({id:it.id,q:1});
 scanMsg('✓ '+it.name+' jud gaya');renderCart()}
function renderCart(){
 const ls=cart.map(l=>({l,it:db.items.find(i=>i.id===l.id)})).filter(x=>x.it);
 const tot=ls.reduce((a,x)=>a+x.l.q*x.it.price,0);
 $('#bCart').innerHTML=ls.length?`<table><tr><th>Item</th><th>Maatra</th><th>Bhav</th><th class="r">Rakam</th><th></th></tr>${ls.map(x=>`<tr><td>${esc(x.it.name)}</td><td><span class="cartq"><button type="button" data-cm="${x.it.id}" aria-label="Kam">−</button>${x.l.q}<button type="button" data-cp="${x.it.id}" aria-label="Badhao">+</button></span></td><td>${inr(x.it.price)}</td><td class="r">${inr(x.l.q*x.it.price)}</td><td><button class="x" type="button" data-cx="${x.it.id}" aria-label="Hatao">✕</button></td></tr>`).join('')}</table><p style="text-align:right;font:700 28px 'Cormorant Garamond',serif;color:var(--gold);margin:10px 0">Kul: ${inr(tot)}</p>`:'<p class="empty">Bill khaali hai. Barcode scan karo ya naam likhke jodo.</p>';
 const hs=[...db.bills].reverse().slice(0,15);
 $('#bHist').innerHTML=hs.length?`<table><tr><th>No.</th><th>Tareekh</th><th>Grahak</th><th class="r">Rakam</th></tr>${hs.map(b=>`<tr data-bv="${b.no}" style="cursor:pointer"><td>${b.hash?'🔒 ':''}${esc(b.no)}</td><td>${esc(b.d)}</td><td>${esc(b.cust||'-')}</td><td class="r">${inr(b.total)}</td></tr>`).join('')}</table><p class="small" style="margin-top:8px">Bill dekhne ke liye us par dabao. 🔒 wale bill cloud me surakshit hain.</p>`:'<p class="empty">Abhi koi bill nahi bana.</p>'}
$('#bCart').onclick=e=>{const m=e.target.closest('[data-cm]'),p=e.target.closest('[data-cp]'),x=e.target.closest('[data-cx]');
 if(m){const l=cart.find(a=>a.id===m.dataset.cm);if(l){l.q--;if(l.q<1)cart=cart.filter(a=>a!==l);renderCart()}}
 if(p){const it=db.items.find(i=>i.id===p.dataset.cp);if(it)addCart(it)}
 if(x){cart=cart.filter(a=>a.id!==x.dataset.cx);renderCart()}};
$('#bClr').onclick=()=>{cart=[];$('#bLinkBox').style.display='none';scanMsg('');renderCart()};

function unknownCode(code){
 beep();scanMsg('Ye barcode abhi stock me nahi hai: '+code);
 const opts=db.items.map(i=>`<option value="${i.id}">${esc(i.name)}</option>`).join('');
 const box=$('#bLinkBox');box.style.display='block';
 box.innerHTML=`<h2>Naya barcode: ${esc(code)}</h2><p class="small" style="margin-bottom:10px">Ye kaun sa item hai? Ek baar jodoge to agli baar scan karte hi pehchan lega.</p>${db.items.length?`<div class="row"><select id="lkSel">${opts}</select><button class="btn" type="button" id="lkDo">Is item se jodo</button></div>`:''}<div class="row"><button class="btn g" type="button" id="lkNew">+ Naya item banao</button><button class="btn g" type="button" id="lkNo">Chhodo</button></div>`;
 $('#lkNo').onclick=()=>{box.style.display='none'};
 if($('#lkDo'))$('#lkDo').onclick=()=>{const it=db.items.find(i=>i.id===$('#lkSel').value);if(!it)return;
  it.barcode=code;save();cloud(sb&&sb.from('items').update({barcode:code}).eq('id',it.id));box.style.display='none';addCart(it);toast('Barcode jud gaya')};
 $('#lkNew').onclick=()=>{
  const n=(prompt('Item ka naam?')||'').trim();if(!n)return;
  const q=+prompt('Stock me kitna hai?','10'),c=+prompt('Kharid bhav (₹)?','0'),p=+prompt('Bikri bhav (₹)?','0');
  if(!(q>=0)||!(c>=0)||!(p>=0)||!(p>0))return toast('Maatra ya bhav galat tha, dobara try karo');
  const it=addItem(n,q,c,p,code);box.style.display='none';addCart(it)}}
function onCode(code){
 code=String(code||'').trim();if(!code)return;
 const now=Date.now();if(code===lastCode&&now-lastAt<2500)return;lastCode=code;lastAt=now;
 const it=byCode(code);if(it){beep();addCart(it)}else unknownCode(code)}
function addManual(){
 const v=$('#bCode').value.trim();if(!v)return scanMsg('Barcode ya item ka naam likho');
 $('#bCode').value='';const it=byCode(v)||findItem(v);
 if(it)addCart(it);else if(/^\d{6,}$/.test(v))unknownCode(v);else scanMsg('Ye item stock me nahi mila: '+v)}
$('#bAdd').onclick=addManual;
$('#bCode').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addManual()}};

function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('scanner library load nahi hui'));document.head.appendChild(s)})}
function stopScan(){
 if(scanTimer){clearInterval(scanTimer);scanTimer=null}
 try{zxr&&zxr.reset()}catch(e){}zxr=null;
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
 const v=$('#scanV');try{v.srcObject=null}catch(e){}
 $('#scanBox').style.display='none'}
$('#bScanStop').onclick=()=>{stopScan();scanMsg('Camera band')};
$('#bScan').onclick=async()=>{
 if(stream||zxr)return;
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return scanMsg('Is browser me camera nahi chal sakta. Chrome me https wala link kholo.');
 $('#scanBox').style.display='block';scanMsg('Camera khul raha hai...');
 const v=$('#scanV');
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});v.srcObject=stream;await v.play()}
 catch(e){stopScan();return scanMsg('Camera nahi khula. Address bar ke 🔒 par dabake Camera ki ijazat (Allow) do. ('+(e.name||'error')+')')}
 if('BarcodeDetector' in window){
  let det;try{det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf','qr_code']})}catch(e){det=new BarcodeDetector()}
  scanMsg('Barcode ko camera ke saamne rakho...');let busy=false;
  scanTimer=setInterval(async()=>{if(busy||v.readyState<2)return;busy=true;try{const r=await det.detect(v);if(r&&r.length)onCode(r[0].rawValue)}catch(e){}busy=false},250);
 }else{
  try{
   scanMsg('Scanner taiyar ho raha hai...');
   if(typeof ZXing==='undefined')await loadScript('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js');
   stream.getTracks().forEach(t=>t.stop());stream=null;
   zxr=new ZXing.BrowserMultiFormatReader();
   scanMsg('Barcode ko camera ke saamne rakho...');
   zxr.decodeFromVideoDevice(undefined,'scanV',(r)=>{if(r)onCode(r.getText())}).catch(e=>scanMsg('Scanner nahi chala: '+e.message));
  }catch(e){stopScan();scanMsg('Scanner nahi chala: '+e.message+'. Neeche barcode haath se likh sakte ho.')}}};

/* ---- v9: Kwiknook Wallet (hisaab) ---- */
const COMMISSION_PCT=0; // dukaandaar se commission: 0%. Badalna ho to yahan number badlo.
function renderWallet(){
 const dl=db.orders.filter(o=>o.status==='delivered'),t=day(),mo=t.slice(0,7);
 const com=o=>r2(o.total*COMMISSION_PCT/100),net=o=>r2(o.total-com(o));
 const sum=(a,f)=>a.reduce((x,o)=>x+f(o),0);
 $('#w1').textContent=inr(sum(dl.filter(o=>o.d===t),net));
 $('#w2').textContent=inr(sum(dl.filter(o=>(o.d||'').startsWith(mo)),net));
 $('#w3').textContent=inr(sum(dl,net));
 $('#w4').textContent=inr(sum(dl,com));
 $('#wNote').innerHTML=(COMMISSION_PCT>0?'Kwiknook har online order par <b>'+COMMISSION_PCT+'%</b> commission leta hai.':'Kwiknook aapse <b>koi commission nahi</b> leta. Online order ki poori rakam aapki hai.')+'<br>Abhi saare online order <b>cash on delivery</b> hain: grahak ka paisa aapko seedha milta hai, isliye wallet abhi sirf hisaab dikhata hai. Jab grahak UPI se online payment karne lagenge, tab ye paisa Kwiknook se guzarkar roz shaam aapke bank me jayega (ye hissa abhi baaki hai).';
 if(typeof renderGrowth==='function')renderGrowth();
 const by={};dl.forEach(o=>{const k=o.d||'-';(by[k]=by[k]||{n:0,b:0,c:0,m:0});by[k].n++;by[k].b+=o.total;by[k].c+=com(o);by[k].m+=net(o)});
 const ks=Object.keys(by).sort().reverse().slice(0,14);
 $('#wDays').innerHTML=ks.length?`<table><tr><th>Din</th><th>Order</th><th>Bikri</th><th>Commission</th><th>Aapko</th></tr>${ks.map(k=>`<tr><td>${esc(k)}</td><td>${by[k].n}</td><td>${inr(by[k].b)}</td><td>${inr(by[k].c)}</td><td class="pos">${inr(by[k].m)}</td></tr>`).join('')}</table><p class="small" style="margin-top:8px">Tareekh order aane ki hai. Sirf "Delivered" order gine jaate hain.</p>`:'<p class="empty">Abhi koi delivered online order nahi hai.</p>';
 const lo=[...dl].reverse().slice(0,10);
 $('#wOrd').innerHTML=lo.length?`<table><tr><th>Grahak</th><th>Rakam</th><th>Aapko</th></tr>${lo.map(o=>`<tr><td>${esc(o.name)}</td><td>${inr(o.total)}</td><td class="pos">${inr(net(o))}</td></tr>`).join('')}</table>`:'<p class="empty">Abhi koi delivered order nahi.</p>'}

/* ---- v10: monthly plan (dukaandaar se har mahine fee) ---- */
const PLAN_PRICE=299;            // ₹ har mahine. Badalna ho to yahan number badlo.
const NOVA_UPI='';              // apni UPI ID yahan likho, jaise 'naam@upi'. Khaali ho to dukaandaar ko "Kwiknook se poochho" dikhega.
let plan=null,planErr='';
async function loadPlan(){
 if(!sb||!user)return;
 const r=await sb.rpc('my_plan');
 if(r.error){plan=null;planErr=r.error.message}else{plan=r.data;planErr=''}
 renderPlan()}
function renderPlan(){
 const b=$('#planBanner'),t=$('#planTxt');if(!b||!t)return;
 if(!plan){t.textContent=planErr?'Plan ki jaankari nahi aayi ('+planErr+'). nova-plans.sql Run karna baaki hai.':'Login karke dekho.';b.style.display='none';return}
 const d=+plan.days_left,pay=NOVA_UPI?'₹'+PLAN_PRICE+' is UPI par bhejo: '+NOVA_UPI+' (jaisa bhejo, Kwiknook ko screenshot/naam bata do).':'Plan badhwane ke liye Kwiknook se sampark karo (₹'+PLAN_PRICE+' har mahine).';
 let msg,bad=false;
 if(d<0){msg='Aapka plan '+(-d)+' din pehle khatam ho gaya. Market me aapki dukaan abhi chhupi hai. Aapka hisaab-kitaab (stock, bikri, bill) pehle jaisa chal raha hai. '+pay;bad=true}
 else if(d<=7){msg='Aapka plan '+d+' din me khatam hoga ('+plan.paid_till+'). '+pay;bad=true}
 else msg='Aapka plan '+plan.paid_till+' tak chalu hai ('+d+' din baaki). Har mahine ₹'+PLAN_PRICE+'.';
 t.textContent=msg;
 b.style.display=bad?'block':'none';b.style.borderColor='var(--bad)';b.textContent=msg;
 $('#admCard').style.display='none';{const al=$('#adminLink');if(al)al.style.display=plan.is_admin?'block':'none'}
 /* v24: admin wala delivery-boy card sirf admin ko. Pehli baar admin banne ke liye link ke aakhir me #admin lagao */
 const rc=$('#rdCard'),cl=$('#adClaim');
 if(rc)rc.style.display='none';
 if(cl&&cl.parentElement)cl.parentElement.style.display=plan.is_admin?'none':''}
$('#admLoad').onclick=async()=>{
 const m=t=>{$('#admMsg').textContent=t};m('Aa raha hai...');
 const r=await sb.rpc('admin_list');if(r.error)return m('Nahi aaya: '+r.error.message);
 m(r.data.length+' dukaan');
 $('#admList').innerHTML=r.data.length?`<table><tr><th>Dukaan</th><th>Plan tak</th><th>Din</th><th></th></tr>${r.data.map(x=>`<tr><td>${esc(x.shop)}<div class="small">${esc(x.email)}</div></td><td>${esc(x.paid_till)}</td><td class="${x.days_left<0?'low':''}">${x.days_left}</td><td><button class="btn g" type="button" data-ad="${esc(x.owner_id)}" style="padding:6px 10px">+30 din</button></td></tr>`).join('')}</table>`:''};
$('#admList').onclick=async e=>{const b=e.target.closest('[data-ad]');if(!b)return;
 const amt=+prompt('Kitne rupaye mile? (jaise '+PLAN_PRICE+')',String(PLAN_PRICE));if(!(amt>=0))return;
 if(!confirm('Is dukaan ka plan 30 din badhana hai?'))return;
 const r=await sb.rpc('admin_extend',{p_owner:b.dataset.ad,p_days:30,p_amount:amt});
 if(r.error)return toast('Nahi hua: '+r.error.message);toast('Plan badh gaya: '+r.data);$('#admLoad').click()};
const _show=show;show=function(v){if(v!=='bill')stopScan();_show(v);if(v==='bill'){renderCart();renderClose()}if(v==='wallet'){renderWallet();cashLoad()}if(v==='set')openLoad()};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.v));

function billText(b){return b.shop+'\nBill '+b.no+' | '+b.d+(b.cust?'\nGrahak: '+b.cust:'')+'\n'+b.lines.map(l=>l.name+' x '+l.q+' = '+inr(l.amt)).join('\n')+'\nKul: '+inr(b.total)+'\nDhanyavaad!'}
function showBill(b){
 $('#billBody').innerHTML=`<h3>${esc(b.shop)}</h3><p class="sm">Bill ${esc(b.no)} · ${esc(b.d)}${b.cust?' · '+esc(b.cust):''}</p><table style="margin-top:10px"><tr><th>Item</th><th>Maatra</th><th class="r">Rakam</th></tr>${b.lines.map(l=>`<tr><td>${esc(l.name)}</td><td>${l.q} × ${inr(l.rate)}</td><td class="r">${inr(l.amt)}</td></tr>`).join('')}</table><p class="tot">Kul: ${inr(b.total)}</p><p class="sm">Dhanyavaad! Phir padharein.</p>${b.hash?`<p class="sm noprint" style="margin-top:6px">🔒 ${b.cloud?'Surakshit':'Cloud me bheja ja raha hai'} · ${b.hash.slice(0,10)}</p>`:''}`;
 $('#billView').style.display='flex';$('#billView').dataset.no=b.no}
$('#bvClose').onclick=()=>{$('#billView').style.display='none'};
$('#bvPrint').onclick=()=>window.print();
$('#bvWa').onclick=()=>{const b=db.bills.find(x=>x.no===$('#billView').dataset.no);if(!b)return;
 const ph=String(b.phone||'').replace(/\D/g,'');const num=ph.length===10?'91'+ph:ph;
 window.open('https://wa.me/'+num+'?text='+encodeURIComponent(billText(b)),'_blank')};
$('#bHist').onclick=e=>{const r=e.target.closest('[data-bv]');if(!r)return;const b=db.bills.find(x=>x.no===r.dataset.bv);if(b)showBill(b)};
/* ---- v8: surakshit bill (hash chain + cloud, sirf jodna) aur din ka hisaab ---- */
let billsOk=null;
const fmtD=ts=>{try{return new Date(ts).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}catch(e){return ts}};
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const canon=b=>JSON.stringify([b.no,b.ts,b.shop,b.cust||'',b.phone||'',(b.lines||[]).map(l=>[l.name,+l.q,+l.rate,+l.amt]),+b.total,b.prev]);
const r2=n=>Math.round(n*100)/100;
const rowOf=b=>({no:b.no,ts:b.ts,shop:b.shop,cust:b.cust||'',phone:b.phone||'',lines:b.lines,total:b.total,prev_hash:b.prev,hash:b.hash});
async function loadBills(){
 if(!sb||!user)return;
 const r=await sb.from('nova_bills').select('*').order('created_at');
 if(r.error){billsOk=false;return}
 billsOk=true;
 let pending=db.bills.filter(b=>b.hash&&b.cloud===false);
 const legacy=db.bills.filter(b=>!b.hash);
 const have=new Set(r.data.map(b=>b.no));
 for(const b of pending){if(have.has(b.no))continue;const x=await sb.from('nova_bills').insert(rowOf(b));if(!x.error){b.cloud=true;have.add(b.no)}}
 const cl=r.data.map(b=>({no:b.no,ts:b.ts,d:fmtD(b.ts),shop:b.shop,cust:b.cust||'',phone:b.phone||'',lines:b.lines,total:+b.total,prev:b.prev_hash,hash:b.hash,cloud:true}));
 db.bills=[...legacy,...cl,...pending.filter(b=>!cl.some(c=>c.no===b.no))];
 db.billNo=Math.max(0,...db.bills.map(b=>parseInt(String(b.no).replace(/\D/g,''))||0));
 const c=await sb.from('nova_closings').select('*').order('created_at');
 if(!c.error)db.closings=c.data.map(x=>({d:x.day,open:+x.open_cash,expected:+x.expected,counted:+x.counted,diff:+x.diff}));
}
$('#bDone').onclick=async()=>{
 const ls=cart.map(l=>({l,it:db.items.find(i=>i.id===l.id)})).filter(x=>x.it);
 if(!ls.length)return toast('Bill khaali hai');
 for(const x of ls)if(x.l.q>x.it.qty)return toast(x.it.name+': stock kam hai (bacha '+x.it.qty+')');
 const lines=ls.map(x=>({name:x.it.name,q:x.l.q,rate:x.it.price,amt:r2(x.l.q*x.it.price)}));
 const total=r2(lines.reduce((a,l)=>a+l.amt,0));
 const cust=$('#bCust').value.trim(),phone=$('#bPh').value.trim();
 ls.forEach(x=>doSale(x.it,x.l.q));
 db.billNo=(db.billNo||0)+1;
 const ts=new Date().toISOString(),last=[...db.bills].reverse().find(b=>b.hash);
 const b={no:'NB-'+String(db.billNo).padStart(4,'0'),ts,d:fmtD(ts),shop:db.shop,cust,phone,lines,total,prev:last?last.hash:'GENESIS'};
 try{b.hash=await sha(canon(b))}catch(e){b.hash=''}
 b.cloud=false;
 db.bills.push(b);db.bills=db.bills.slice(-300);save();
 cart=[];$('#bCust').value='';$('#bPh').value='';$('#bLinkBox').style.display='none';scanMsg('');renderCart();stopScan();showBill(b);toast('Bill ban gaya, bikri darj ho gayi');
 if(sb&&user&&b.hash){const x=await sb.from('nova_bills').insert(rowOf(b));
  if(x.error){toast('Bill cloud me surakshit nahi hua: '+x.error.message+' (nova-secure.sql Run karo)')}
  else{b.cloud=true;save();renderCart();if($('#billView').dataset.no===b.no)showBill(b)}}};
$('#bVerify').onclick=async()=>{
 const ch=db.bills.filter(b=>b.hash);const m=t=>{$('#vMsg').textContent=t};
 if(!ch.length)return m('Abhi koi surakshit bill nahi hai.');
 let prev=null,bad=[];
 for(const b of ch){
  if(prev!==null&&b.prev!==prev)bad.push(b.no+' (beech ka bill gayab ya badla)');
  if(await sha(canon(b))!==b.hash)bad.push(b.no+' (bill ki rakam ya item badla hua)');
  prev=b.hash}
 const notc=ch.filter(b=>b.cloud===false).length;
 m(bad.length?'⚠ Gadbad mili: '+bad.join(', '):'✓ Sab '+ch.length+' bill sahi hain, kisi me chhed-chhad nahi.'+(notc?' ('+notc+' bill abhi cloud me nahi gaye)':'')+(billsOk===false?' Cloud surakshit nahi: nova-secure.sql Run karo.':''))};

if(!db.closings)db.closings=[];
const todayExp=()=>db.exp.filter(e=>e.d===day()).reduce((a,e)=>a+e.amt,0);
function closeInfo(){const s=stats(),o=+$('#cOpen').value||0,ex=todayExp(),exp=r2(o+s.rev-ex);
 $('#cInfo').textContent='Aaj ki bikri '+inr(s.rev)+' − kharcha '+inr(ex)+' + subah ka cash '+inr(o)+' = galle me hona chahiye '+inr(exp);return exp}
$('#cOpen').oninput=closeInfo;
function renderClose(){closeInfo();
 const hs=[...db.closings].reverse().slice(0,7);
 $('#cHist').innerHTML=hs.length?`<table style="margin-top:8px"><tr><th>Din</th><th>Hona chahiye</th><th>Gina</th><th>Fark</th></tr>${hs.map(c=>`<tr><td>${esc(c.d)}</td><td>${inr(c.expected)}</td><td>${inr(c.counted)}</td><td class="${c.diff===0?'pos':'low'}">${c.diff===0?'barabar ✓':(c.diff<0?'−':'+')+inr(Math.abs(c.diff))}</td></tr>`).join('')}</table>`:''}
$('#cDone').onclick=async()=>{
 const raw=$('#cCnt').value;if(raw==='')return $('#cMsg').textContent='Pehle galle me gine hue paise likho.';
 const cnt=+raw,exp=closeInfo(),diff=r2(cnt-exp),rec={d:day(),open:+$('#cOpen').value||0,expected:exp,counted:cnt,diff};
 db.closings.push(rec);db.closings=db.closings.slice(-60);save();
 $('#cMsg').textContent=diff===0?'Hisaab barabar hai ✓':'⚠ '+inr(Math.abs(diff))+(diff<0?' kam':' zyada')+' hai. Bill, kharcha aur udhaar ek baar dobara dekho.';
 $('#cCnt').value='';renderClose();
 if(sb&&user){const x=await sb.from('nova_closings').insert({day:rec.d,open_cash:rec.open,expected:rec.expected,counted:rec.counted,diff:rec.diff});
  if(x.error)toast('Din ka hisaab cloud me nahi gaya: '+x.error.message+' (nova-secure.sql Run karo)')}};
renderClose();
renderCart();
$('#bReset').onclick=async()=>{if(!confirm('Cloud aur phone, dono jagah ka sara data hamesha ke liye hat jayega. Pakka?'))return;
 if(sb&&user){await cloud(sb.from('sales').delete().not('id','is',null));await cloud(sb.from('expenses').delete().not('id','is',null));await cloud(sb.from('items').delete().not('id','is',null));await cloud(sb.from('chat_messages').delete().not('id','is',null));await cloud(sb.from('orders').delete().not('id','is',null))}
 db.items=[];db.sales=[];db.exp=[];db.chat=[];db.orders=[];save();render()};
addEventListener('resize',chart);

/* ---- v28: naye order ka tez alarm (app khula ho tab) ---- */
function aUnlock(){try{if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}}
addEventListener('pointerdown',aUnlock,{passive:true});
function beep(){if(!actx)return;try{const t=actx.currentTime;[0,.28,.56].forEach((d,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.type='square';o.frequency.value=i%2?1100:1500;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.9,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.24);o.connect(g);g.connect(actx.destination);o.start(t+d);o.stop(t+d+.26)})}catch(e){}}
function alarmStart(n){
 if(!alarmOn||alarmT)return;
 let b=document.getElementById('alarmBar');
 if(!b){b=document.createElement('div');b.id='alarmBar';b.style.cssText='position:fixed;left:8px;right:8px;top:8px;z-index:99999;background:#d62828;color:#fff;font-weight:800;font-size:18px;padding:16px;border-radius:14px;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,.5)';document.body.appendChild(b)}
 b.textContent='🔔 NAYA ORDER AAYA! Dabao aur dekho'+(n>1?' ('+n+')':'');b.style.display='block';
 b.onclick=alarmStop;
 const ring=()=>{beep();try{navigator.vibrate&&navigator.vibrate([400,150,400,150,400])}catch(e){}};
 ring();alarmT=setInterval(ring,2200)}
function alarmStop(){
 clearInterval(alarmT);alarmT=null;try{navigator.vibrate&&navigator.vibrate(0)}catch(e){}
 const b=document.getElementById('alarmBar');if(b)b.style.display='none';
 try{show('orders')}catch(e){}}
function checkAlarm(){
 const ids=db.orders.map(o=>String(o.id));
 if(!seenOrd){seenOrd=new Set(ids);return}
 const fresh=db.orders.filter(o=>o.status==='new'&&!seenOrd.has(String(o.id)));
 ids.forEach(i=>seenOrd.add(i));
 if(fresh.length)alarmStart(fresh.length);
 if(alarmT&&!db.orders.some(o=>o.status==='new'))alarmStop()}
document.addEventListener('click',e=>{if(e.target.closest('[data-os]')&&alarmT)alarmStop()},true);
/* ---- Kwiknook delivery boys: auto dispatch (v14) ---- */
const DELIVERY_FEE=20; // sirf dikhane ke liye; asli charge server me fixed Rs 20 hai (nova-riders.sql)
let delv={},dispBusy=false,dispMsg='';
const DST={assigned:'Boy ko diya gaya',picked:'Saaman le gaya (raste me) · grahak ke code se hi deliver hoga',delivered:'Boy ne deliver kar diya',cancelled:'Delivery band'};
async function loadDelivery(){
 rdWho();
 if(!sb||!user)return;
 const r=await sb.rpc('my_dispatches');
 if(r.error){delv={};dispMsg=r.error.message.indexOf('my_dispatches')>=0?'Delivery ke liye nova-riders.sql Run karo':r.error.message;return}
 dispMsg='';delv={};(r.data||[]).forEach(d=>{delv[d.order_id]=d})}
// Naya order aate hi Kwiknook apne aap delivery boy ko de deta hai (jo boy duty par hai aur sabse kam kaam wala)
async function autoDispatch(){
 if(!sb||!user||dispBusy||dispMsg)return;dispBusy=true;let changed=false;
 try{for(const o of db.orders){
  if(!(o.status==='new'||o.status==='confirmed')||delv[String(o.id)])continue;
  const r=await sb.rpc('dispatch_order',{p_order:String(o.id),p_name:o.name,p_phone:o.phone,p_address:o.address,p_items:o.items.map(i=>i.name+' x'+i.qty).join(', '),p_total:o.total});
  if(!r.error&&r.data&&r.data.length){delv[String(o.id)]=r.data[0];changed=true}}}
 catch(e){}
 dispBusy=false;if(changed)render()}
async function pollOrders(){
 if(!sb||!user)return;
 const od=await sb.from('orders').select('*,order_items(*)').order('created_at');
 if(od.error)return;
 const old=db.orders.length;
 db.orders=od.data.map(o=>({id:o.id,name:o.customer_name,phone:o.phone,address:o.address,total:+o.total,status:o.status,kind:o.kind||'delivery',paid:!!o.paid_online,d:day(new Date(o.created_at)),items:(o.order_items||[]).map(i=>({item_id:i.item_id,name:i.item_name,qty:+i.qty,price:+i.price}))}));
 checkAlarm();
 await loadDelivery();await autoDispatch();save();
 if(db.orders.length!==old&&!$('#set').classList.contains('on'))render();
 else if($('#orders').classList.contains('on'))render()}
setInterval(()=>{if(user&&!document.hidden)pollOrders()},25000);
function delivHtml(o){
 if(o.kind==='pickup')return '<div class="card" style="margin:8px 0 0;border-color:var(--ac)"><b>🏪 PICKUP order</b><div class="small">Grahak khud dukaan par aayega. Delivery boy nahi lagega aur delivery charge nahi hai. Saaman taiyaar karke grahak ko phone karo, fir Confirm dabao. Saaman dene par "Saaman de diya" dabao.</div><div class="small">Grahak se lena: <b>'+inr(o.total)+'</b></div></div>';
 const fee=Number(o.dfee!=null?o.dfee:DELIVERY_FEE),pay=Number(o.total||0)+fee;
 let h='<div class="small" style="margin-top:6px">Grahak se lena: <b>'+inr(o.total)+'</b> + delivery <b>'+inr(fee)+'</b> = <b>'+inr(pay)+'</b></div>';
 const d=delv[String(o.id)];
 if(d&&d.status!=='cancelled'){
  h+='<div style="margin-top:6px">🛵 <b>'+esc(d.rider_name||'Delivery boy')+'</b> · Boy ID <b>'+esc(d.rider_code||'-')+'</b>'+(d.rider_phone?' · <a href="tel:'+esc(d.rider_phone)+'">'+esc(d.rider_phone)+'</a>':'')+' — '+(DST[d.status]||d.status)+'</div>';
  if(d.status==='assigned')h+='<div class="card" style="margin:8px 0 0;border-color:var(--ac)"><div class="small">🔐 Pickup code (sirf dukaandaar ko dikhta hai)</div><div style="font-size:28px;font-weight:800;letter-spacing:6px">'+esc(d.pickup_code)+'</div><div class="small">Saaman tabhi do jab boy ka Boy ID <b>'+esc(d.rider_code||'')+'</b> ho aur wo ye code apne phone me daale. Boy ko ye code mat bolo, wo aapse maangega.</div><div class="row" style="margin:8px 0 0"><button class="btn g" type="button" data-rea="'+esc(o.id)+'">Doosra boy do</button></div></div>';
 }else if(o.status==='new'||o.status==='confirmed')h+='<div class="small" style="margin-top:6px">⏳ '+(dispMsg||'Abhi koi delivery boy duty par nahi hai. Kwiknook apne aap dhoondhta rahega.')+'</div>';
 return h}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-rea]');if(!b||!sb)return;
 if(!confirm('Doosre delivery boy ko order dena hai? Naya pickup code banega.'))return;
 b.disabled=true;const r=await sb.rpc('dispatch_reassign',{p_order:b.dataset.rea});
 if(r.error)toast('Nahi hua: '+r.error.message);else if(!r.data)toast('Abhi doosra boy available nahi hai');else toast('Doosre boy ko de diya');
 await loadDelivery();render()});
const _setStatus=setStatus;
setStatus=function(id,to){_setStatus(id,to);if(to==='delivered'&&sb)cloud(sb.rpc('dispatch_close',{p_order:String(id)})).then(()=>loadDelivery()).then(()=>render());if(to==='cancelled'&&sb)cloud(sb.rpc('dispatch_cancel',{p_order:String(id)})).then(()=>loadDelivery()).then(()=>render())};
const rdCopy=async()=>{const u=SITE+'delivery.html';try{await navigator.clipboard.writeText(u);toast('Link copy ho gaya')}catch(_){prompt('Delivery boy ban-ne ka link:',u)}};
$('#adClaim').onclick=async()=>{
 if(!sb||!user)return toast('Pehle login karo');
 if(!confirm('Is account ('+user.email+') ko Kwiknook admin banana hai? Ye sirf tab hota hai jab abhi koi admin na ho.'))return;
 const r=await sb.rpc('claim_admin');
 if(r.error)return toast(/claim_admin|schema cache/i.test(r.error.message)?'Pehle nova-admin-claim.sql Supabase me Run karo':'Nahi hua: '+r.error.message);
 if(!r.data)return toast('Admin pehle se bana hua hai (agar aap hi ho to "Delivery boy dikhao" dabao, warna us account se login karo).');
 toast('Aap ab Kwiknook admin ho ✓');await loadPlan();$('#rdLoad').click()};
$('#rdLink').onclick=rdCopy;$('#rdLink2').onclick=rdCopy;
$('#rdWa').href='https://wa.me/?text='+encodeURIComponent('Kwiknook delivery boy banne ke liye yahan request bhejo: '+SITE+'delivery.html');
function rdWho(){const w=$('#rdWho');if(w)w.textContent=user?('Aap abhi is email se login ho: '+user.email):''}
$('#rdLoad').onclick=async()=>{
 const m=t=>{$('#rdMsg').textContent=t};rdWho();m('Aa raha hai...');
 const r=await sb.rpc('admin_riders');if(r.error)return m(/admin/i.test(r.error.message)?'Ye account abhi Kwiknook admin nahi hai. Supabase me nova-make-admin.sql isi email ke saath Run karo (upar likha email).':/admin_riders|schema cache/i.test(r.error.message)?'nova-riders.sql abhi Run nahi hui. Pehle use Supabase me Run karo.':'Nahi aaya: '+r.error.message);
 m(r.data.length+' delivery boy request / member');
 $('#rdList').innerHTML=r.data.length?r.data.map(x=>'<div class="card" style="margin-bottom:10px"><b>'+esc(x.name)+'</b> · '+esc(x.phone)+'<div class="small">'+esc(x.email||'')+' · '+esc(x.area||'')+'</div><div class="small">Status: <b class="'+(x.status==='approved'?'pos':'low')+'">'+(x.status==='approved'?'Manjoor ('+esc(x.rider_code)+')':x.status==='blocked'?'Band':'Intezaar me')+'</b>'+(x.status==='approved'?' · '+(x.on_duty?'duty par':'duty band')+' · deliver: '+x.delivered:'')+'</div><div class="row" style="margin:8px 0 0">'+(x.status!=='approved'?'<button class="btn" type="button" data-rs="approved" data-rid="'+x.id+'">✅ Manjoor karo, ID do</button>':'')+(x.status!=='blocked'?'<button class="btn g" type="button" data-rs="blocked" data-rid="'+x.id+'">Band karo</button>':'')+'</div></div>').join(''):'<p class="empty">Abhi koi request nahi.</p>'};
$('#rdList').onclick=async e=>{const b=e.target.closest('[data-rs]');if(!b)return;
 if(!confirm(b.dataset.rs==='approved'?'Is delivery boy ko manjoor karna hai? Use Boy ID mil jayega.':'Is delivery boy ko band karna hai?'))return;
 const r=await sb.rpc('admin_rider_set',{p_id:b.dataset.rid,p_status:b.dataset.rs});
 if(r.error)return toast('Nahi hua: '+r.error.message);toast(b.dataset.rs==='approved'?'Manjoor. Boy ID: '+r.data:'Band kar diya');$('#rdLoad').click()};

/* ---- Product photo (v17) ---- */
function photoUrl(id){const sl=db.store&&db.store.slug;if(!sl||!db.cfg.url)return '';db.pv=db.pv||{};return db.cfg.url+'/storage/v1/object/public/product-photos/'+encodeURIComponent(sl)+'/'+id+'.jpg'+(db.pv[id]?'?t='+db.pv[id]:'')}
function photoCell(i){const u=photoUrl(i.id);
 return '<label class="ph" title="Photo lagao"><img src="'+u+'" alt="" onerror="this.style.display=\'none\'" onload="this.nextElementSibling.style.display=\'none\'"><span>📷</span><input type="file" accept="image/*" data-up="'+i.id+'" hidden></label>'}
function shrink(file,max=640){return new Promise((res,rej)=>{
 const im=new Image(),u=URL.createObjectURL(file);
 im.onload=()=>{const r=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*r);c.height=Math.round(im.height*r);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
  c.toBlob(b=>b?res(b):rej(new Error('photo nahi bani')),'image/jpeg',0.72)};
 im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Ye photo khul nahi payi'))};im.src=u})}
document.addEventListener('change',async e=>{
 const f=e.target.closest('[data-up]');if(!f||!f.files[0])return;
 const id=f.dataset.up,sl=db.store&&db.store.slug;
 if(!sb||!user)return toast('Pehle login karo');
 if(!sl){f.value='';return toast('Pehle Settings me Online store ka link (slug) banao')}
 try{toast('Photo bhej raha hun...');const b=await shrink(f.files[0]);
  const r=await sb.storage.from('product-photos').upload(sl+'/'+id+'.jpg',b,{upsert:true,contentType:'image/jpeg',cacheControl:'60'});
  if(r.error)throw r.error;
  db.pv=db.pv||{};db.pv[id]=Date.now();save();render();toast('Photo lag gayi ✓')}
 catch(err){const m=String(err.message||err);const hint=/not found/i.test(m)?'Bucket nahi bana: nova-photos.sql Run karo':/row-level|policy|unauthor|permission/i.test(m)?'Permission nahi mili: Settings ka store slug aur Supabase ka slug match nahi ya SQL poori Run nahi hui':'';toast('Photo nahi gayi: '+m+(hint?' | '+hint:''));console.log('photo error',err)}
 f.value=''});

/* ---- Push notification (v19) ---- */
const VAPID_PUB='BOMAyZcXPINkoitNxL11WgPkaWHrd0_oiAhEFCvDyuDDY2aqS-AjyFswjgy4-z5Sj7GtCgjx3nZNtaMTpFyfIy8';
function pnKey(){const p='='.repeat((4-VAPID_PUB.length%4)%4),b=(VAPID_PUB+p).replace(/-/g,'+').replace(/_/g,'/'),r=atob(b);return Uint8Array.from(r,c=>c.charCodeAt(0))}
async function pnActive(reg){if(reg.active)return reg;const w=reg.installing||reg.waiting;if(!w)return reg;await new Promise(r=>{if(w.state==='activated')return r();w.addEventListener('statechange',()=>{if(w.state==='activated')r()})});return reg}
function pnOk(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
async function pnSave(sub){const j=sub.toJSON();return sb.rpc('save_push',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth})}
async function pnEnable(page){
 if(!pnOk())return 'Ye browser notification nahi deta. Chrome me kholo.';
 if(!sb||!user)return 'Pehle login karo.';
 const perm=await Notification.requestPermission();
 if(perm!=='granted')return 'Notification band hai. Chrome ⋮ → Settings → Site settings → Notifications me is site ko Allow karo, phir dobara dabao.';
 const reg=await pnActive(await navigator.serviceWorker.register('sw.js',{scope:page}));
 let sub=await reg.pushManager.getSubscription();
 if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pnKey()});
 const r=await pnSave(sub);if(r.error)return 'Save nahi hua: '+r.error.message+(/save_push/.test(r.error.message)?' (nova-push.sql Run karo)':'');
 return 'ok'}
async function pnSync(page){try{if(!pnOk()||Notification.permission!=='granted'||!sb||!user)return;const reg=await navigator.serviceWorker.getRegistration(page);if(!reg)return;const sub=await reg.pushManager.getSubscription();if(sub)await pnSave(sub)}catch(_){}}

$('#pnOn').onclick=async()=>{const m=$('#pnMsg');m.textContent='Chalu ho raha hai...';
 try{const r=await pnEnable('nova.html');m.textContent=r==='ok'?'✅ Is phone par notification chalu hai. Naye order par turant ping aayegi. "Test bhejo" dabake dekho. Agar ping na aaye to Chrome ki battery "Unrestricted" karo.':r}catch(e){m.textContent='Nahi hua: '+(e.message||e)}};
$('#pnTest').onclick=async()=>{const m=$('#pnMsg');if(!sb||!user){m.textContent='Pehle login karo.';return}
 const r=await sb.rpc('push_test');m.textContent=r.error?(/push_test/.test(r.error.message)?'nova-push.sql abhi Run nahi hui.':r.error.message):(r.data?'Test bhej diya. 5-10 second me notification aana chahiye. Na aaye to function (nova-push) deploy aur "Verify JWT" band hai ya nahi dekho.':'Is phone ki subscription nahi mili. Pehle "Notification chalu karo" dabao.')};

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

/* ---- v20: notification dabate hi Orders tab khule (nova.html#orders) ---- */
(function(){let n=0;const t=setInterval(()=>{n++;
 if(location.hash==='#orders'&&typeof user!=='undefined'&&user){clearInterval(t);try{show('orders')}catch(e){}}
 else if(n>40||location.hash!=='#orders')clearInterval(t)},500);
 window.addEventListener('hashchange',()=>{if(location.hash==='#orders'){try{show('orders')}catch(e){}}})})();

/* ---- v21: asli app (PWA) install + app ki tarah chalna ---- */
(function(){
 const isApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 try{if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{scope:'nova.html'}).catch(()=>{})}catch(e){}
 const c=$('#instCard'),b=$('#instBtn'),m=$('#instMsg');if(!c||!b)return;
 if(isApp()){c.style.display='none';return}
 b.onclick=async()=>{
  if(window.__ip){window.__ip.prompt();let r;try{r=await window.__ip.userChoice}catch(e){}window.__ip=null;
   m.textContent=r&&r.outcome==='accepted'?'✅ Install ho gaya. Home screen / app list me "Kwiknook" dhundo.':'Install nahi hua. Dobara dabao.';return}
  m.textContent='Chrome ⋮ (teen dot) dabao → "Install app" ya "Add to Home screen" → Install. Agar ye option na dikhe to pehle page ek baar refresh karo.'};
 addEventListener('appinstalled',()=>{c.style.display='none'});
})();

window.addEventListener('hashchange',()=>{try{renderPlan()}catch(e){}});

/* ---- v29: Digital Khata (udhaar) ---- */
let kh=[],khOpen=null;
async function khLoad(){
 if(!sb||!user){$('#khList').innerHTML='<p class="empty">Pehle login karo.</p>';return}
 const r=await sb.from('khata_entries').select('*').order('created_at');
 if(r.error){$('#khList').innerHTML='<p class="empty">'+(/khata_entries|schema cache|does not exist/i.test(r.error.message)?'Pehle kwiknook-khata.sql Supabase me Run karo.':esc(r.error.message))+'</p>';return}
 kh=r.data||[];khRender()}
function khParties(){
 const m={};kh.forEach(e=>{const k=e.party.trim().toLowerCase();const p=m[k]||(m[k]={name:e.party.trim(),phone:'',bal:0,last:e.created_at,rows:[]});
  p.bal+=(e.kind==='udhaar'?1:-1)*Number(e.amount);if(e.phone)p.phone=e.phone;if(e.created_at>p.last)p.last=e.created_at;p.rows.push(e)});
 return Object.values(m)}
function khRender(){
 const ps=khParties(),q=($('#kQ').value||'').trim().toLowerCase(),all=$('#kAll').checked;
 $('#khTot').textContent=inr(ps.reduce((s,p)=>s+Math.max(0,p.bal),0));
 $('#kNames').innerHTML=ps.map(p=>'<option value="'+esc(p.name)+'">').join('');
 const list=ps.filter(p=>(all||p.bal>0.005)&&(!q||p.name.toLowerCase().includes(q))).sort((a,b)=>b.bal-a.bal);
 $('#khList').innerHTML=list.length?list.map(p=>{const k=p.name.toLowerCase(),open=khOpen===k;
  return '<div class="card" style="margin-bottom:10px"><b>'+esc(p.name)+'</b>'+(p.phone?' · '+esc(p.phone):'')+'<div style="font-size:20px;font-weight:800" class="'+(p.bal>0.005?'low':'pos')+'">'+(p.bal>0.005?inr(p.bal)+' baaki':p.bal<-0.005?inr(-p.bal)+' zyada mila':'Hisaab barabar ✓')+'</div>'+
  '<div class="row" style="margin:8px 0 0"><button class="btn g" data-kp="'+esc(k)+'">✅ Paisa mila</button><button class="btn g" data-kx="'+esc(k)+'">➕ Udhaar</button>'+(p.bal>0.005&&p.phone?'<button class="btn g" data-kw="'+esc(k)+'">📲 WhatsApp yaad</button>':'')+'<button class="btn g" data-ko="'+esc(k)+'">'+(open?'Chhupao':'Hisaab dekho')+'</button></div>'+
  (open?'<div style="margin-top:8px">'+p.rows.slice().reverse().map(e=>'<div class="small" style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid var(--line,#333)"><span>'+new Date(e.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short'})+' · '+(e.kind==='udhaar'?'Udhaar':'Mila')+(e.note?' · '+esc(e.note):'')+'</span><span><b class="'+(e.kind==='udhaar'?'low':'pos')+'">'+inr(e.amount)+'</b> <button class="btn g" style="padding:2px 8px" data-kd="'+e.id+'" aria-label="Ye entry hatao">✕</button></span></div>').join('')+'</div>':'')+'</div>'}).join(''):'<p class="empty">'+(kh.length?'Koi udhaar baaki nahi 🎉':'Abhi khata khaali hai. Upar se pehla hisaab jodo.')+'</p>'}
async function khAdd(kind,name,phone,amt,note){
 name=String(name||'').trim();amt=Number(amt);
 if(!name)return toast('Grahak ka naam likho');if(!(amt>0))return toast('Rakam sahi likho');
 if(!sb||!user)return toast('Pehle login karo');
 const r=await sb.from('khata_entries').insert({party:name.slice(0,60),phone:(phone||'').replace(/[^\d+]/g,'').slice(0,15)||null,kind,amount:amt,note:(note||'').trim().slice(0,200)||null});
 if(r.error)return toast('Nahi hua: '+r.error.message);
 toast(kind==='udhaar'?'Udhaar likh liya ✓':'Paisa mila, hisaab kam ho gaya ✓');await khLoad();return true}
$('#fKh').onsubmit=async e=>{e.preventDefault();if(await khAdd('udhaar',$('#kN').value,$('#kP').value,$('#kA').value,$('#kT').value)){$('#fKh').reset()}};
$('#kJ').onclick=async()=>{if(await khAdd('jama',$('#kN').value,$('#kP').value,$('#kA').value,$('#kT').value)){$('#fKh').reset()}};
$('#kQ').oninput=khRender;$('#kAll').onchange=khRender;
$('#khList').onclick=async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 const P=k=>khParties().find(p=>p.name.toLowerCase()===k);
 if(d.ko!==undefined){khOpen=khOpen===d.ko?null:d.ko;return khRender()}
 if(d.kp!==undefined){const p=P(d.kp),a=prompt(p.name+' ne kitna paisa diya? (₹)',p.bal>0?String(Math.round(p.bal)):'');if(a)await khAdd('jama',p.name,p.phone,a,'');return}
 if(d.kx!==undefined){const p=P(d.kx),a=prompt(p.name+' ko kitna naya udhaar diya? (₹)');if(a)await khAdd('udhaar',p.name,p.phone,a,'');return}
 if(d.kw!==undefined){const p=P(d.kw);let n=p.phone.replace(/\D/g,'');if(n.length===10)n='91'+n;
  const t='Namaste '+p.name+' ji, '+db.shop+' me aapka '+inr(p.bal)+' udhaar baaki hai. Jab suvidha ho tab de dijiye. Dhanyavaad 🙏';
  window.open('https://wa.me/'+n+'?text='+encodeURIComponent(t),'_blank','noopener');return}
 if(d.kd!==undefined){if(!confirm('Ye entry hata dein? (galti se likhi ho tabhi)'))return;
  const r=await sb.from('khata_entries').delete().eq('id',d.kd);if(r.error)return toast('Nahi hata: '+r.error.message);toast('Entry hat gayi');await khLoad()}};
(function(){const _s2=show;show=function(v){_s2(v);if(v==='khata')khLoad()}})();

/* ---- v31: plan payment UPI se ---- */
async function payRender(){
 const bx=$('#payBox');if(!bx)return;
 if(!plan||!sb||!user){bx.style.display='none';return}
 if(!payInfo){const r=await sb.rpc('plan_pay_info');payInfo=r.error?{}:(r.data||{})}
 const m=await sb.rpc('my_plan_payments');payList=m.error?[]:(m.data||[]);
 if(!payPrices){const pp=await sb.rpc('plan_prices');payPrices=(!pp.error&&Array.isArray(pp.data)&&pp.data.length)?pp.data:[{currency:'INR',amount:PLAN_PRICE,symbol:'₹'}]}
 if(!payPrices.some(x=>x.currency===payCur)){
  let c='';try{c=localStorage.getItem('kwik-cur')||''}catch(e){}
  if(!payPrices.some(x=>x.currency===c)){const reg=((navigator.language||'').split('-')[1]||'').toUpperCase();
   const MAP={IN:'INR',US:'USD',GB:'GBP',AE:'AED',SG:'SGD',DE:'EUR',FR:'EUR',IT:'EUR',ES:'EUR',NL:'EUR',IE:'EUR',BE:'EUR',AT:'EUR',PT:'EUR',FI:'EUR'};c=MAP[reg]||'INR'}
  payCur=payPrices.some(x=>x.currency===c)?c:payPrices[0].currency}
 {const ap=await sb.rpc('my_autopay');payAuto=ap.error?null:ap.data}
 const cp=payPrices.find(x=>x.currency===payCur),cps=cp.symbol+Number(cp.amount).toLocaleString('en-IN',{maximumFractionDigits:2});
 bx.style.display='block';
 const ST2={pending:'⏳ Jaanch me',approved:'✅ Approve',rejected:'❌ Nahi mila'};
 const hist=payList.length?'<div class="small" style="margin-top:10px">Aapke UPI payment (manual):</div>'+payList.map(p=>'<div class="small">'+new Date(p.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short'})+' · '+inr(p.amount)+' · UTR '+esc(p.utr)+' · <b>'+ST2[p.status]+'</b></div>').join(''):'';
 let h='<b>Plan badhao: '+cps+' = 30 din</b>'+(payPrices.length>1?' <select id="curSel" style="margin-left:8px">'+payPrices.map(x=>'<option value="'+x.currency+'"'+(x.currency===payCur?' selected':'')+'>'+x.currency+'</option>').join('')+'</select>':'')+'<div class="small" style="margin:6px 0">UPI (GPay/PhonePe/Paytm), card ya netbanking se. Payment pakka hote hi plan apne aap badh jaata hai.</div>'+
  '<div class="row"><button class="btn" id="rzPay" type="button">💳 '+cps+' abhi bharo (ek baar)</button></div>'+
  (payAuto&&payAuto.status==='active'?'<div class="card" style="margin:8px 0;border-color:var(--ac)"><b>🔁 Autopay chalu hai</b><div class="small">'+(payAuto.provider==='paypal'?'PayPal':'Razorpay')+' se har mahine '+esc(payAuto.currency)+' '+Number(payAuto.amount).toLocaleString('en-IN',{maximumFractionDigits:2})+' apne aap kat-ta hai aur plan badhta hai.</div><div class="row" style="margin-top:6px"><button class="btn g" id="apStop" type="button">Autopay band karo</button></div></div>'
   :'<div class="row" style="margin-top:6px"><button class="btn g" id="apRz" type="button">🔁 Autopay chalu karo (har mahine apne aap)</button>'+(payCur!=='INR'?'<button class="btn g" id="apPp" type="button">🅿️ PayPal se autopay</button>':'')+'</div><div class="small">Autopay me har mahine paisa apne aap kat jaata hai. Kabhi bhi band kar sakte ho.'+(payAuto&&payAuto.status==='created'?' (Pichla autopay adhura reh gaya tha, dobara chalu kar sakte ho.)':'')+'</div>')+
  '<p class="small" id="rzMsg"></p>';
 if(payInfo.upi){
  const link='upi://pay?pa='+encodeURIComponent(payInfo.upi)+'&pn='+encodeURIComponent(payInfo.name||'Kwiknook')+'&am='+PLAN_PRICE+'&cu=INR&tn='+encodeURIComponent('Kwiknook plan');
  h+='<details style="margin-top:6px"><summary class="small">Ya seedha UPI se bhejo (admin jaanch ke baad plan badhayega)</summary><div class="small" style="margin:6px 0">1) Neeche button se UPI app kholo aur ₹'+PLAN_PRICE+' bhejo.<br>2) UPI app me <b>UTR / Reference number (12 ank)</b> milega, use yahan likho.</div>'+
  '<div class="row"><a class="btn g" href="'+link+'" style="text-decoration:none;text-align:center">UPI app kholo</a><button class="btn g" id="upiCopy" type="button">UPI ID copy</button></div><div class="small">UPI ID: <b>'+esc(payInfo.upi)+'</b></div>'+
  '<div class="row" style="margin-top:8px"><input id="utrIn" inputmode="numeric" maxlength="14" placeholder="12 ank ka UTR number"><button class="btn" id="utrGo" type="button">Paisa bhej diya</button></div><p class="small" id="utrMsg"></p></details>'}
 bx.innerHTML=h+hist}
function rzLoad(){return new Promise((ok,no)=>{if(window.Razorpay)return ok();const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=()=>no(new Error('Razorpay load nahi hua. Internet check karo'));document.head.appendChild(s)})}
async function payCall(body){
 const FN='kwiknook-pay-ts';
 const r=await sb.functions.invoke(FN,{body});
 let d=r.data,err=r.error;
 if(err){
  const nm=err.name||'';
  if(/FetchError/i.test(nm)||/Failed to send/i.test(err.message||''))
   throw new Error('Function tak request nahi pahunchi. Check karo: (1) function ka naam "'+FN+'" hai, (2) us function me Verify JWT OFF hai. [FETCH]');
  if(err.context&&err.context.json){
   let b=null;try{b=await err.context.json()}catch(_){}
   const st=err.context.status||0,m=(b&&b.error)||err.message||'';
   if(st===404)throw new Error('Function "'+FN+'" mila nahi (404). Supabase me naam check karo. [404]');
   if(st===401)throw new Error('Function ne login nahi maana (401). Us function me Verify JWT OFF karo, aur dobara login karke dekho. [401]');
   if(m==='not_configured')throw new Error('Razorpay ki Key Supabase secrets me nahi mili. Secret ke naam RAZORPAY_KEY_ID aur RAZORPAY_KEY_SECRET hone chahiye. [503]');
   throw new Error(m+(b&&b.detail?' ('+b.detail+')':'')+' ['+st+']')}
  throw new Error(err.message||'Kuch gadbad hui')}
 return d}
function payPoll(before,say,okMsg){let n=0;const t=setInterval(async()=>{n++;await loadPlan();renderPlan();if((plan&&plan.paid_till)!==before){clearInterval(t);toast(okMsg||'Plan badh gaya ✓')}else if(n>=10){clearInterval(t);say('Payment mil gaya hai. Plan kuch minute me badh jaayega. Na badhe to page refresh karo.')}},3000)}
async function rzOpen(opts,say,before,doneMsg){
 await rzLoad();
 const rz=new Razorpay({...opts,name:'Kwiknook',description:'Plan 30 din',theme:{color:'#1aa05a'},
  handler:()=>{say(doneMsg);payPoll(before,say)},
  modal:{ondismiss:()=>say('Payment pura nahi hua. Dobara try kar sakte ho.')}});
 rz.on('payment.failed',e=>say('Payment fail hua: '+((e.error&&e.error.description)||'dobara try karo')));
 rz.open()}
async function rzPay(){
 if(rzBusy)return;const mm=$('#rzMsg'),say=t=>{if(mm)mm.textContent=t};
 rzBusy=true;say('Payment page khul raha hai...');
 try{const d=await payCall({currency:payCur});if(!d||!d.order_id)throw new Error('Order nahi bana');
  await rzOpen({key:d.key_id,order_id:d.order_id,amount:d.amount,currency:d.currency,prefill:{email:d.email||''}},say,plan&&plan.paid_till,'Payment ho gaya ✓ Plan pakka ho raha hai, thodi der ruko...');
 }catch(e){say(e.message||String(e))}
 rzBusy=false}
async function apStart(provider){
 if(rzBusy)return;const mm=$('#rzMsg'),say=t=>{if(mm)mm.textContent=t};
 rzBusy=true;say('Autopay set ho raha hai...');
 try{const d=await payCall({action:'subscribe',provider,currency:payCur});
  if(provider==='paypal'){if(!d||!d.approve_url)throw new Error('PayPal link nahi mila');say('PayPal khul raha hai...');location.href=d.approve_url;return}
  if(!d||!d.subscription_id)throw new Error('Autopay nahi bana');
  await rzOpen({key:d.key_id,subscription_id:d.subscription_id,prefill:{email:d.email||''}},say,plan&&plan.paid_till,d.starts_later?'Autopay chalu ho gaya ✓ Aapka abhi ka plan khatam hone par agla paisa kategaa.':'Autopay chalu ho gaya ✓ Plan pakka ho raha hai...');
  setTimeout(()=>{payRender().catch(()=>{})},4000);
 }catch(e){say(e.message||String(e))}
 rzBusy=false}
async function apStop(){
 if(!confirm('Autopay band kar dein? Iske baad har mahine paisa nahi katega. Abhi ka plan chalta rahega.'))return;
 const mm=$('#rzMsg'),say=t=>{if(mm)mm.textContent=t};say('Band ho raha hai...');
 try{await payCall({action:'cancel'});toast('Autopay band ho gaya');payAuto=null;payRender().catch(()=>{})}catch(e){say(e.message||String(e))}}
// PayPal se wapas aane par
(function(){try{const q=new URLSearchParams(location.search).get('pp');if(!q)return;history.replaceState(null,'',location.pathname+location.hash);
 if(q==='ok'){setTimeout(()=>{toast('PayPal autopay chalu ho raha hai. Plan thodi der me badhega');const before=plan&&plan.paid_till;payPoll(before,t=>toast(t),'PayPal se plan badh gaya ✓')},2500)}else toast('PayPal autopay cancel kiya')}catch(e){}})();
$('#payBox').onchange=e=>{if(e.target.id==='curSel'){payCur=e.target.value;try{localStorage.setItem('kwik-cur',payCur)}catch(_){}payRender().catch(()=>{})}};
$('#payBox').onclick=async e=>{
 if(e.target.closest('#rzPay'))return rzPay();
 if(e.target.closest('#apRz'))return apStart('razorpay');
 if(e.target.closest('#apPp'))return apStart('paypal');
 if(e.target.closest('#apStop'))return apStop();
 if(e.target.closest('#upiCopy')){try{await navigator.clipboard.writeText(payInfo.upi);toast('UPI ID copy ho gayi')}catch(_){prompt('UPI ID:',payInfo.upi)}return}
 if(e.target.closest('#utrGo')){const u=$('#utrIn').value.replace(/\D/g,''),mm=$('#utrMsg');
  if(u.length!==12){mm.textContent='UTR 12 ank ka hota hai. UPI app me payment detail me dekho.';return}
  mm.textContent='Bhej raha hoon...';const r=await sb.rpc('plan_submit_payment',{p_utr:u,p_amount:PLAN_PRICE});
  if(r.error){mm.textContent='Nahi hua: '+r.error.message;return}
  if(r.data!=='ok'){mm.textContent=r.data;return}
  toast('Bhej diya. Admin jaanch karke plan badhayega');payRender()}};
/* ---- v39: delivery fee ke niyam (admin) ---- */
const DR=[['base_fee','Base fee (₹)'],['base_km','Base fee kitne km tak'],['per_km','Uske baad har km (₹)'],['max_km','Sabse zyada km delivery'],['free_above','Is rakam se upar free (0 = band)'],['small_below','Chhota order: isse kam'],['small_fee','Chhote order par extra (₹)'],['night_fee','Raat ka extra (₹)'],['night_from','Raat shuru (baje, 0-23)'],['night_to','Raat khatam (baje, 0-23)'],['rain_fee','Baarish ka extra (₹)'],['cash_limit','Boy ke cash ki limit (0 = band)']];
$('#drLoad').onclick=async()=>{const m=$('#drMsg');m.textContent='Aa raha hai...';
 const r=await sb.rpc('delivery_rules');if(r.error||!r.data)return m.textContent=/delivery_rules|schema cache/i.test((r.error&&r.error.message)||'')?'Pehle kwiknook-delivery-rules.sql Run karo':'Nahi aaya: '+((r.error&&r.error.message)||'');
 const d=r.data;m.textContent='';
 $('#drBox').innerHTML='<div class="row" style="flex-wrap:wrap">'+DR.map(([k,l])=>'<label class="small" style="flex:1 1 45%">'+l+'<input data-dr="'+k+'" type="number" inputmode="decimal" min="0" value="'+esc(String(d[k]))+'"></label>').join('')+'</div>'
 +'<label class="small" style="display:block;margin-top:8px"><input type="checkbox" id="drNight"'+(d.night_on?' checked':'')+'> Raat ka extra chalu</label>'
 +'<label class="small" style="display:block"><input type="checkbox" id="drRain"'+(d.rain_on?' checked':'')+'> Tez baarish / tyohaar ka extra abhi chalu</label>'
 +'<div class="row" style="margin-top:8px"><button class="btn" id="drSave" type="button">Save karo</button></div>'};
$('#drBox').onclick=async e=>{if(!e.target.closest('#drSave'))return;const m=$('#drMsg'),p={};
 document.querySelectorAll('[data-dr]').forEach(i=>{if(i.value!=='')p[i.dataset.dr]=Number(i.value)});
 p.night_on=$('#drNight').checked;p.rain_on=$('#drRain').checked;m.textContent='Save ho raha hai...';
 const r=await sb.rpc('admin_set_rules',{p});m.textContent=r.error?'Nahi hua: '+r.error.message:(r.data==='ok'?'Niyam save ho gaye ✓ Naye orders par lagenge':r.data)};
/* ---- v40: delivery boy ka cash (dukaandaar) ---- */
async function cashLoad(){
 const el=$('#cashBox');if(!el||!sb||!user)return;
 const um=await sb.rpc('my_upi'),upi=um.error?'':(um.data||''),upiHtml='<div style="margin-top:10px"><div class="small">💳 Aapka UPI ID (Kwiknook paisa yahin bhejega)</div><div style="display:flex;gap:8px;margin-top:4px"><input id="upiIn" placeholder="naam@okaxis" value="'+esc(upi||'')+'" style="flex:1" autocapitalize="off"><button class="btn" data-upis type="button" style="margin:0">Save</button></div><div class="small" id="upiMsg"></div></div>';
 const od=await sb.rpc('owner_online_due'),odv=(!od.error&&Number(od.data)>0)?'<div class="card" style="margin:8px 0;border:2px solid #1aa05a"><div class="small">💳 Online paid orders ka paisa jo Kwiknook se milna hai</div><div style="font-size:22px;font-weight:800">'+inr(Number(od.data))+'</div><div class="small">Delivered orders ka hisaab. Kwiknook aapko ye paisa bhejega.</div></div>':'';
 const r=await sb.rpc('owner_cash');
 if(r.error){el.innerHTML='<div class="small">'+(/owner_cash|schema cache/i.test(r.error.message)?'Pehle kwiknook-cash-track.sql Run karo':'Nahi aaya: '+esc(r.error.message))+'</div>';return}
 el.innerHTML=upiHtml+odv+(r.data.length?r.data.map(x=>'<div class="card" style="margin:8px 0"><b>'+esc(x.rider_name||'Boy')+'</b> · ID '+esc(x.rider_code||'-')+(x.rider_phone?' · <a href="tel:'+esc(x.rider_phone)+'">'+esc(x.rider_phone)+'</a>':'')+'<div style="font-size:22px;font-weight:800">'+inr(x.due)+' <span class="small">baaki</span></div><div class="row" style="margin-top:6px"><button class="btn" data-cs="'+esc(x.rider_id)+'" data-due="'+Number(x.due)+'" type="button">Jama mila</button></div></div>').join(''):'<div class="small">Kisi boy ke paas aapka cash baaki nahi ✓</div>')}
document.addEventListener('click',async e=>{if(e.target.closest('[data-upis]')){const m=$('#upiMsg'),v=($('#upiIn').value||'').trim();m.textContent='Save ho raha hai...';const r=await sb.rpc('set_my_upi',{p_upi:v});m.textContent=r.error?'Nahi hua: '+(/set_my_upi|schema cache/i.test(r.error.message)?'Pehle kwiknook-payout-upi.sql Run karo':r.error.message):(r.data==='ok'?'UPI ID save ho gaya ✓':r.data);return}
 const b=e.target.closest('[data-cs]');if(!b)return;
 const due=Number(b.dataset.due),v=prompt('Boy ne kitna paisa diya? (baaki '+due+')',String(due));if(v===null)return;
 const amt=Number(String(v).replace(/[^\d.]/g,''));if(!(amt>0))return toast('Rakam sahi daalo');
 b.disabled=true;const r=await sb.rpc('owner_cash_settle',{p_rider:b.dataset.cs,p_amount:amt});b.disabled=false;
 if(r.error)return toast('Nahi hua: '+r.error.message);if(r.data!=='ok')return toast(r.data);toast('Jama ho gaya ✓');cashLoad()});
/* ---- v41: dukaan khuli/band ---- */
let shopOpen=true;
function openPaint(){const b=$('#openTg');if(!b)return;b.textContent=shopOpen?'✅ Dukaan khuli hai (band karo)':'⛔ Dukaan band hai (kholo)';b.classList.toggle('g',!shopOpen)}
async function openLoad(){if(!sb||!user)return;const r=await sb.rpc('my_shop_open');if(r.error){const m=$('#openMsg');if(m)m.textContent=/my_shop_open|schema cache/i.test(r.error.message)?'Pehle kwiknook-open-close.sql Run karo':'';return}shopOpen=r.data!==false;openPaint()}
document.addEventListener('click',async e=>{if(!e.target.closest('#openTg'))return;const m=$('#openMsg');m.textContent='Ho raha hai...';
 const want=!shopOpen,r=await sb.rpc('shop_set_open',{p_open:want});
 if(r.error)return m.textContent='Nahi hua: '+r.error.message;if(r.data!=='ok')return m.textContent=r.data;
 shopOpen=want;openPaint();m.textContent=want?'Dukaan khul gayi ✓ Grahak order de sakte hain':'Dukaan band ✓ Grahak naya order nahi de payega'});
(function(){const _rp=renderPlan;renderPlan=function(){_rp();payRender().catch(()=>{})};if(plan)payRender().catch(()=>{})})();
$('#upiSave').onclick=async()=>{const r=await sb.rpc('admin_set_upi',{p_upi:$('#upiId').value,p_name:$('#upiNm').value});
 $('#payMsg').textContent=r.error?'Nahi hua: '+r.error.message:(r.data==='ok'?'UPI ID save ho gayi ✓':r.data);if(!r.error&&r.data==='ok')payInfo=null};
$('#payLoad').onclick=async()=>{const m=$('#payMsg');m.textContent='Aa raha hai...';
 const r=await sb.rpc('admin_payments');if(r.error)return m.textContent=/admin_payments|schema cache/i.test(r.error.message)?'Pehle kwiknook-upi-pay.sql Run karo':'Nahi aaya: '+r.error.message;
 m.textContent=r.data.length?r.data.length+' payment jaanch ke liye. Apne bank/UPI app me dekho ki UTR aur rakam match karti hai:':'Koi payment baaki nahi';
 $('#payList').innerHTML=r.data.map(p=>'<div class="card" style="margin:8px 0"><b>'+esc(p.shop)+'</b><div class="small">'+esc(p.email)+'</div><div>'+inr(p.amount)+' · UTR <b>'+esc(p.utr)+'</b></div><div class="small">'+new Date(p.created_at).toLocaleString('en-IN')+'</div><div class="row" style="margin-top:8px"><button class="btn" data-pa="'+p.id+'">✅ Mila, plan badhao</button><button class="btn g" data-pr="'+p.id+'">❌ Nahi mila</button></div></div>').join('')};
$('#payList').onclick=async e=>{const a=e.target.closest('[data-pa]'),b=e.target.closest('[data-pr]');if(!a&&!b)return;
 const id=(a||b).dataset.pa||(a||b).dataset.pr,ok=!!a;
 if(!confirm(ok?'Bank/UPI me ye rakam aur UTR dikh rahi hai? Plan 30 din badh jaayega.':'Ye payment reject karna hai?'))return;
 const r=await sb.rpc('admin_payment_decide',{p_id:id,p_approve:ok});if(r.error)return toast('Nahi hua: '+r.error.message);toast(r.data);$('#payLoad').click()};

/* ---- v51: Zero-Store growth (launch offer, ambassador, commission, catalog) ---- */
let growth=null;
try{const m=(location.search.match(/[?&]amb=([A-Za-z0-9]{3,20})/)||[])[1];if(m)localStorage.setItem('kwik_amb',m.toUpperCase())}catch(e){}
async function loadGrowth(){
 if(!sb||!user)return;
 try{const sv=localStorage.getItem('kwik_amb');if(sv){const r=await sb.rpc('shop_set_ambassador',{p_code:sv});if(!r.error)localStorage.removeItem('kwik_amb')}}catch(e){}
 const r=await sb.rpc('my_growth');growth=r.error?null:r.data;renderGrowth()}
function renderGrowth(){
 const b=$('#grBox');if(!b)return;
 if(!growth){b.innerHTML='Offers will appear here after the latest update.';return}
 let h='';
 if(growth.launch_days)h+='<p>🎁 <b>Launch bonus:</b> you got <b>'+growth.launch_days+' extra free days</b> on your plan.</p>';
 if(growth.amb_code)h+='<p>🤝 Joined through ambassador code <b>'+esc(growth.amb_code)+'</b>.</p>';
 else h+='<p>Have an ambassador code?</p><div class="row"><input id="ambIn" placeholder="Code" maxlength="20" style="text-transform:uppercase"><button class="btn" id="ambGo" type="button">Apply</button></div><p class="small">Only before your first paid plan payment.</p>';
 h+=growth.comm_on?'<p>🏷️ Category commission is <b>on</b>: '+(growth.rates||[]).filter(x=>+x.pct>0).map(x=>esc(x.cat)+' '+x.pct+'%').join(', ')+'.'+(+growth.comm_due>0?' Commission to pay on cash orders: <b>'+inr(growth.comm_due)+'</b>.':'')+'</p>':'<p>🏷️ Commission: <b>0%</b> on all your orders.</p>';
 b.innerHTML=h;
 const g=$('#ambGo');if(g)g.onclick=async()=>{const c=$('#ambIn').value.trim();if(!c)return toast('Enter the code');const r=await sb.rpc('shop_set_ambassador',{p_code:c});toast(r.error?'Failed: '+r.error.message:(r.data==='ok'?'Code applied ✓':r.data));loadGrowth()};
 const n=$('#wNote');if(n&&growth.comm_on&&!n.innerHTML.includes('Category commission is on'))n.innerHTML+='<br><b>Category commission is on.</b> Online-paid orders have it deducted from your payout'+(+growth.comm_due>0?'; cash orders owe <b>'+inr(growth.comm_due)+'</b>':'')+'.'}
let catRows=[],catSel={};
function catDraw(){
 const q=($('#catQ').value||'').toLowerCase(),c=$('#catC').value,have=new Set(db.items.map(i=>i.name.toLowerCase()));
 const list=catRows.filter(x=>(!c||x.category===c)&&(!q||x.name.toLowerCase().includes(q))&&!have.has(x.name.toLowerCase()));
 $('#catL').innerHTML=list.length?list.slice(0,120).map(x=>{const s=catSel[x.id];return '<div class="row" style="align-items:center;margin:4px 0"><label style="flex:2;min-width:150px"><input type="checkbox" data-cs="'+x.id+'" style="min-width:0;width:auto"'+(s?' checked':'')+'> '+esc(x.name)+'</label>'+(s?'<input type="number" data-cp="'+x.id+'" placeholder="Price ₹" min="0" step="any" value="'+esc(s.price)+'" style="flex:1;min-width:70px"><input type="number" data-cq="'+x.id+'" placeholder="Qty" min="0" step="any" value="'+esc(s.qty)+'" style="flex:1;min-width:60px">':'')+'</div>'}).join(''):'<p class="empty">No more matching products.</p>';
 const n=Object.keys(catSel).length;$('#catAdd').textContent='Add selected ('+n+')';$('#catAdd').disabled=!n}
$('#catOpen').onclick=async()=>{
 const b=$('#catBox');if(b.style.display!=='none'){b.style.display='none';return}
 if(!sb||!user)return toast('Log in first');
 b.style.display='block';b.innerHTML='<p class="small">Loading...</p>';
 const r=await sb.rpc('catalog_list',{p_q:null,p_cat:null});
 if(r.error){b.innerHTML='<p class="small">Catalog is not ready yet.</p>';return}
 catRows=r.data||[];catSel={};const cats=[...new Set(catRows.map(x=>x.category))].sort();
 b.innerHTML='<div class="row"><input id="catQ" placeholder="Search products"><select id="catC"><option value="">All categories</option>'+cats.map(x=>'<option>'+esc(x)+'</option>').join('')+'</select></div><div id="catL" style="max-height:340px;overflow:auto;margin-top:6px"></div><button class="btn" id="catAdd" type="button" disabled>Add selected (0)</button><p class="small">Items are added to your stock and shown online. Cost price is set equal to your price; edit it later in the list.</p>';
 $('#catQ').oninput=catDraw;$('#catC').onchange=catDraw;
 $('#catL').onchange=e=>{const t=e.target;if(t.dataset.cs){if(t.checked)catSel[t.dataset.cs]={price:'',qty:10};else delete catSel[t.dataset.cs];catDraw()}};
 $('#catL').oninput=e=>{const t=e.target,s=catSel[t.dataset.cp||t.dataset.cq];if(!s)return;if(t.dataset.cp)s.price=t.value;else if(t.dataset.cq)s.qty=t.value};
 $('#catAdd').onclick=()=>{
  const ids=Object.keys(catSel),bad=ids.filter(i=>!(+catSel[i].price>0));
  if(bad.length)return toast('Enter a price for each ticked product');
  ids.forEach(i=>{const x=catRows.find(z=>z.id===i),s=catSel[i],p=+s.price,it={id:uid(),name:x.name,qty:+s.qty||0,cost:p,price:p,online:true};db.items.push(it);cloud(sb&&sb.from('items').insert(it))});
  save();render();toast(ids.length+' products added ✓');catSel={};catDraw()};
 catDraw()};

/* ================= v53: Profile hub, product camera scan, Wholesale ================= */
function fillProfile(){const e=$('#pfHead');if(!e)return;e.innerHTML='<h2>'+esc(($('#shopName')||{}).textContent||'My shop')+'</h2><p class="small">'+esc((user&&user.email)||'')+'</p>'}
SUBV.forEach(id=>{const s=document.getElementById(id);if(s)s.insertAdjacentHTML('afterbegin','<button class="btn g" data-go="profile" type="button" style="margin-bottom:12px">← Profile</button>')});
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){e.preventDefault();show(g.dataset.go)}});

/* ---- product camera scan ---- */
function blobB64(b){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=()=>rej(new Error('Could not read the photo'));r.readAsDataURL(b)})}
let SC=null;
$('#pscIn').onchange=async ev=>{
 const f=ev.target.files[0];ev.target.value='';if(!f)return;
 if(!sb||!user)return toast('Please log in first');
 const box=$('#pscBox');box.innerHTML='<p class="small">Reading the product… ⏳</p>';
 try{
  const big=await shrink(f,1400),small=await shrink(f,640);
  const r=await sb.functions.invoke('kwiknook-product-scan',{body:{image:await blobB64(big),mime:'image/jpeg'}});
  if(r.error){let m=r.error.message;try{const j=await r.error.context.json();m=j.error||m}catch(e){}throw new Error(m)}
  const p=r.data&&r.data.product;if(!p||!p.name)throw new Error('Could not find a product in this photo. Try again with the front of the pack in good light.');
  SC={photo:small,url:URL.createObjectURL(small),p,remote:''};scanForm()}
 catch(err){box.innerHTML='<p class="small" style="color:var(--bad)">'+esc(err.message||err)+'</p>'}};
function scanForm(){
 const p=SC.p,nm=((p.brand&&!p.name.toLowerCase().startsWith(p.brand.toLowerCase())?p.brand+' ':'')+p.name).trim();
 $('#pscBox').innerHTML='<div class="row" style="align-items:flex-start;flex-wrap:nowrap">'+(SC.url?'<img class="scanph" src="'+esc(SC.url)+'" alt="">':'<div class="scanph" style="display:grid;place-items:center;font-size:30px">📦</div>')+'<div style="flex:1;min-width:0"><label class="small">Product name</label><input id="spN" value="'+esc(nm)+'"><label class="small">Net weight / volume</label><input id="spW" value="'+esc(p.net||'')+'" placeholder="e.g. 500 g"></div></div>'
  +'<div class="row"><div style="flex:1"><label class="small">MRP ₹</label><input id="spM" type="number" step="any" min="0" value="'+(p.mrp||'')+'"></div><div style="flex:1"><label class="small">Your selling price ₹</label><input id="spP" type="number" step="any" min="0" value="'+(p.mrp||'')+'"></div></div>'
  +'<div class="row"><div style="flex:1"><label class="small">Cost price ₹ (optional)</label><input id="spC" type="number" step="any" min="0"></div><div style="flex:1"><label class="small">Quantity in stock</label><input id="spQ" type="number" step="any" min="0" value="1"></div></div>'
  +'<label class="small">Barcode</label><input id="spB" value="'+esc(p.barcode||'')+'" inputmode="numeric">'
  +(p.mrp?'':'<p class="small" style="color:var(--bad)">MRP was not clearly visible. Please type it.</p>')
  +'<div class="row"><button class="btn" id="spSave" type="button">Add to stock</button><button class="btn g" id="spX" type="button">Cancel</button></div>';
 $('#spX').onclick=()=>{SC=null;$('#pscBox').innerHTML=''};
 $('#spSave').onclick=scanSave}
async function scanSave(){
 const w=($('#spW').value||'').trim();let nm=($('#spN').value||'').trim();if(!nm)return toast('Enter the product name');
 if(w&&!nm.toLowerCase().includes(w.toLowerCase()))nm+=' '+w;
 const mrp=+$('#spM').value||0,price=+$('#spP').value||0,cost=+$('#spC').value||price,qty=+$('#spQ').value||0,bc=($('#spB').value||'').replace(/\D/g,'');
 if(!(price>0))return toast('Enter your selling price');
 const same=db.items.find(i=>(bc&&i.barcode===bc)||i.name.toLowerCase()===nm.toLowerCase());
 let id;
 if(same){id=same.id;same.qty=(+same.qty||0)+qty;if(mrp)same.mrp=mrp;save();render();cloud(sb&&sb.from('items').update({qty:same.qty}).eq('id',id));toast('Already in stock: quantity increased')}
 else{id=uid();const it={id,name:nm,qty,cost,price,online:true};if(bc)it.barcode=bc;const loc=Object.assign({},it);if(mrp)loc.mrp=mrp;db.items.push(loc);save();render();cloud(sb&&sb.from('items').insert(it));toast('Product added ✓')}
  const sl=db.store&&db.store.slug;
 let blob=SC&&SC.photo;if(!blob&&SC&&SC.remote){try{const r=await fetch(SC.remote);if(r.ok)blob=await r.blob()}catch(e){}}
 if(sl&&blob){try{const r=await sb.storage.from('product-photos').upload(sl+'/'+id+'.jpg',blob,{upsert:true,contentType:'image/jpeg',cacheControl:'60'});if(r.error)throw r.error;db.pv=db.pv||{};db.pv[id]=Date.now();save();render()}catch(e){toast('Product saved, but the photo could not be uploaded')}}
 else if(!sl)toast('Product saved. Set your online store link in Settings to save photos.');
 if(bc&&sb)sb.rpc('product_master_save',{p_barcode:bc,p_name:($('#spN').value||'').trim(),p_brand:SC&&SC.p.brand||null,p_net:w||null,p_mrp:mrp||null,p_cat:SC&&SC.p.category||null,p_photo:SC&&SC.remote||null}).then(()=>{},()=>{});
 SC=null;$('#pscBox').innerHTML=''}

/* ---- Wholesale ---- */
const W={tab:'cat',items:[],f:{countries:[],categories:[]},cart:{},q:'',country:'',cat:'',orders:null,reqs:null,plan:'',loaded:false};
const WST={requested:'Waiting for quote',quoted:'Quote ready',confirmed:'Confirmed',shipped:'Shipped',delivered:'Delivered',cancelled:'Cancelled'};
const money=(c,v)=>{try{return new Intl.NumberFormat('en-IN',{style:'currency',currency:c||'INR',maximumFractionDigits:2}).format(v)}catch(e){return (c||'')+' '+v}};
const werr=r=>String((r.error&&r.error.message)||r.data||'').replace(/^WS_BAD:\s*/,'');
function wsOpen(){if(!W.loaded){W.loaded=true;wsLoadCat()}else wsDraw()}
async function wsLoadCat(){
 if(!sb||!user){$('#wsBox').innerHTML='<p class="empty">Please log in.</p>';return}
 const [f,c]=await Promise.all([sb.rpc('ws_filters'),sb.rpc('ws_catalog',{p_q:W.q||null,p_country:W.country||null,p_cat:W.cat||null})]);
 W.setup=!!(c.error&&/ws_catalog/.test(c.error.message));
 if(f.data&&Array.isArray(f.data.countries))W.f=f.data;W.items=Array.isArray(c.data)?c.data:[];wsDraw()}
async function wsLoadOrd(){const [o,r]=await Promise.all([sb.rpc('ws_my_orders'),sb.rpc('ws_my_requests')]);W.orders=Array.isArray(o.data)?o.data:[];W.reqs=Array.isArray(r.data)?r.data:[];wsDraw()}
function cartN(){return Object.values(W.cart).reduce((a,x)=>a+x.qty,0)}
function cartInr(){let t=0,ok=true;Object.values(W.cart).forEach(x=>{if(x.p.inr==null)ok=false;else t+=x.qty*x.p.inr});return ok?t:null}
function wsDraw(){
 if(W.role==='biz'){bizDraw();return}
 $('#wsTabs').style.display='';$('#bzTabs').style.display='none';
 if(W.tab==='bl'){blDraw();$$('#wsTabs .chip').forEach(b=>b.classList.toggle('on',b.dataset.wt==='bl'));return}
 $$('#wsTabs .chip').forEach(b=>b.classList.toggle('on',b.dataset.wt===W.tab));
 const box=$('#wsBox');
 if(W.tab==='cat'){
  if(W.setup){box.innerHTML='<div class="card"><p class="empty">Wholesale is not set up yet. Run kwiknook-wholesale.sql in Supabase.</p></div>';return}
  let h='<div class="card"><div class="row"><input id="wsQ" type="search" placeholder="Search products or brands" value="'+esc(W.q)+'"></div><div class="row"><select id="wsC"><option value="">All countries</option>'+W.f.countries.map(x=>'<option'+(x===W.country?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select><select id="wsG"><option value="">All categories</option>'+W.f.categories.map(x=>'<option'+(x===W.cat?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></div></div>';
  if(!W.items.length)h+='<div class="card"><p class="empty">No products match yet. The catalog is growing: use <b>Find a product</b> and our team will source it for you from any country.</p><button class="btn" data-wt="req" type="button">Find a product</button></div>';
  else h+='<div class="card">'+W.items.map(p=>{const c=W.cart[p.id];return '<div class="wsp"><div><b>'+esc(p.name)+(p.verified?'<span class="tag ok">Verified</span>':'')+'</b><span class="small">'+esc([p.brand,p.pack].filter(Boolean).join(' · '))+'</span><span class="small">'+esc(p.supplier)+' · '+esc(p.country)+(p.lead_days?' · ~'+p.lead_days+' days':'')+'</span><span class="small">Min order: '+p.moq+' '+esc(p.unit)+'</span></div><div style="text-align:right"><b>'+money(p.currency,p.price)+'</b><span class="small">per '+esc(p.unit)+'</span>'+(p.currency!=='INR'&&p.inr!=null?'<span class="small">≈ '+inr(p.inr)+'</span>':'')+'<div class="qty" style="margin-top:6px;justify-content:flex-end">'+(c?'<button data-wm="'+p.id+'" type="button">−</button><b>'+c.qty+'</b><button data-wp="'+p.id+'" type="button">+</button>':'<button class="btn" data-wp="'+p.id+'" type="button" style="width:auto;height:auto;padding:6px 14px;font-size:13px">Add</button>')+'</div></div></div>'}).join('')+'</div>';
  const n=cartN();
  if(n){const t=cartInr();h+='<div class="wsbar"><div><b>'+n+' units</b><span class="small" style="display:block">'+(t==null?'Price will be confirmed in your quote':'Products ≈ '+inr(t))+'. Shipping and import duty are added in the quote.</span></div><button class="btn" id="wsSend" type="button">Request quote</button></div><div class="card" style="margin-top:12px"><input id="wsNote" placeholder="Note for our team (optional)" maxlength="400"></div>'}
  box.innerHTML=h;return}
 if(W.tab==='req'){
  box.innerHTML='<div class="card"><h2>Find a product</h2><p class="small" style="margin-bottom:10px">Tell us what you need, from any country or brand. Our team finds suppliers and replies with prices.</p><textarea id="rqT" rows="4" maxlength="600" placeholder="Example: Chocolates from Dubai, 500 cartons, monthly"></textarea><input id="rqC" placeholder="Country (optional)"><button class="btn" id="rqGo" type="button">Send request</button></div><div id="rqL"></div>';
  if(W.reqs===null)wsLoadOrd();else rqList();return}
 if(W.tab==='ord'){
  if(W.orders===null){box.innerHTML='<p class="empty">Loading…</p>';wsLoadOrd();return}
  box.innerHTML=W.orders.length?W.orders.map(o=>{const q=o.status==='quoted'||o.status==='confirmed'||o.status==='shipped'||o.status==='delivered';const tot=(+o.items_inr||0)+(+o.shipping_inr||0)+(+o.duty_inr||0);
   return '<div class="card"><b>'+esc(WST[o.status]||o.status)+'</b><span class="small"> · '+new Date(o.created_at).toLocaleDateString('en-IN')+'</span>'+o.items.map(i=>'<div class="small">'+i.qty+' × '+esc(i.name)+' ('+esc(i.supplier)+', '+esc(i.country)+')</div>').join('')
    +(q&&o.shipping_inr!=null?'<div style="margin-top:8px">Products '+(o.items_inr!=null?inr(o.items_inr):'as quoted')+' + shipping '+inr(o.shipping_inr)+' + duty '+inr(o.duty_inr)+(o.items_inr!=null?'<br><b>Total '+inr(tot)+'</b>':'')+'</div>'+(o.quote_note?'<div class="small">'+esc(o.quote_note)+'</div>':''):'')
    +'<div class="row" style="margin-top:8px">'+(o.status==='quoted'?'<button class="btn" data-oa="accept" data-o="'+o.id+'" type="button">Accept quote</button>':'')+((o.status==='requested'||o.status==='quoted')?'<button class="btn g" data-oa="cancel" data-o="'+o.id+'" type="button">Cancel</button>':'')+'</div></div>'}).join(''):'<div class="card"><p class="empty">No orders yet.</p></div>';return}
 if(W.tab==='biz'){
  box.innerHTML='<div class="card"><h2>Start a new business</h2><p class="small" style="margin-bottom:10px">Get a starter plan: what to stock, how much, and what to import. Then order everything here.</p><select id="bzT"><option>Grocery / kirana store</option><option>Supermarket</option><option>Bakery and sweets</option><option>Fruits and vegetables</option><option>Cafe or tea shop</option><option>General store</option></select><input id="bzCity" placeholder="City"><select id="bzB"><option>₹50,000</option><option>₹2 lakh</option><option>₹5 lakh</option><option>₹10 lakh or more</option></select><button class="btn" id="bzGo" type="button">Make my starter plan</button><div id="bzOut" style="white-space:pre-wrap;margin-top:12px"></div></div>'+(W.plan?'':'');
  if(W.plan)$('#bzOut').textContent=W.plan}}
function rqList(){const e=$('#rqL');if(!e)return;e.innerHTML=(W.reqs||[]).map(r=>'<div class="card"><div>'+esc(r.body)+'</div><div class="small">'+(r.country?esc(r.country)+' · ':'')+new Date(r.created_at).toLocaleDateString('en-IN')+' · '+(r.status==='replied'?'Replied':'Open')+'</div>'+(r.reply?'<div style="margin-top:8px;padding:10px;border:1px solid var(--gold);border-radius:10px"><b>Kwiknook team:</b> '+esc(r.reply)+'</div>':'')+'</div>').join('')}
document.addEventListener('click',async e=>{
 const t=e.target.closest('#wsTabs [data-wt],#wsBox [data-wt]');
 if(t){W.tab=t.dataset.wt;if(W.tab==='ord')W.orders=null;if(W.tab==='bl')W.bl=null;wsDraw();return}
 if(!e.target.closest('#ws'))return;
 const pl=e.target.closest('[data-wp]'),mi=e.target.closest('[data-wm]');
 if(pl||mi){const id=(pl||mi).dataset.wp||(pl||mi).dataset.wm,p=W.items.find(x=>x.id===id);if(!p)return;const c=W.cart[id]||(W.cart[id]={p,qty:0});
  if(pl)c.qty=c.qty?c.qty+1:p.moq;else{c.qty-=1;if(c.qty<p.moq)c.qty=0}
  if(!c.qty)delete W.cart[id];wsDraw();return}
 if(e.target.id==='wsSend'){const items=Object.entries(W.cart).map(([id,x])=>({id,qty:x.qty}));e.target.disabled=true;
  const r=await sb.rpc('ws_place_order',{p_items:items,p_note:($('#wsNote')||{}).value||null});e.target.disabled=false;
  if(r.error||!String(r.data).startsWith('ok:'))return toast(werr(r)||'Could not send');
  W.cart={};W.orders=null;W.tab='ord';toast('Quote requested ✓');wsDraw();return}
 const oa=e.target.closest('[data-oa]');
 if(oa){if(oa.dataset.oa==='cancel'&&!confirm('Cancel this order?'))return;const r=await sb.rpc('ws_order_act',{p_order:oa.dataset.o,p_act:oa.dataset.oa});toast(r.data==='ok'?(oa.dataset.oa==='accept'?'Quote accepted ✓ Our team will contact you for payment':'Cancelled'):werr(r));W.orders=null;wsDraw();return}
 if(e.target.id==='rqGo'){const b=($('#rqT').value||'').trim();const r=await sb.rpc('ws_request_add',{p_body:b,p_country:$('#rqC').value||null});
  if(r.data==='ok'){toast('Request sent ✓');$('#rqT').value='';W.reqs=null;wsDraw()}else toast(werr(r));return}
 if(e.target.id==='bzGo'){const b=e.target;b.disabled=true;$('#bzOut').textContent='Preparing your plan… ⏳';
  const type=$('#bzT').value,city=($('#bzCity').value||'').trim()||'my city',bud=$('#bzB').value;
  try{const lang=window.KW&&KW.lang!=='en'?' Write the answer in '+KW.langName+'.':'';
   const rep=await ask([{role:'user',content:'I want to start a '+type+' in '+city+', India with a budget of '+bud+'. Give a short, practical starter plan: (1) 12-15 product groups to stock with approximate share of budget, (2) which items are better bought wholesale in bulk and which can be imported from another country, (3) three tips to get the first customers online and offline. Use plain text with short lines. No tables.'+lang}],'');
   W.plan=rep;$('#bzOut').textContent=rep+'\n\nNext: open Catalog to order, or use Find a product to get a quote from any country.'}
  catch(err){$('#bzOut').textContent='Could not make the plan: '+(err.message||err)}b.disabled=false;return}});
let wsT=0;document.addEventListener('input',e=>{if(e.target.id==='wsQ'){clearTimeout(wsT);const v=e.target.value;wsT=setTimeout(()=>{W.q=v;wsLoadCat().then(()=>{const i=$('#wsQ');if(i){i.focus();i.setSelectionRange(v.length,v.length)}})},350)}});
document.addEventListener('change',e=>{if(e.target.id==='wsC'){W.country=e.target.value;wsLoadCat()}else if(e.target.id==='wsG'){W.cat=e.target.value;wsLoadCat()}});

/* ================= v54: barcode scanner, product search, Blinkit-style profile ================= */
$('#pfShare').onclick=async()=>{const u=location.href.split('#')[0],t='Kwiknook: run your shop from your phone';try{if(navigator.share)await navigator.share({title:'Kwiknook',text:t,url:u});else{await navigator.clipboard.writeText(u);toast('Link copied')}}catch(e){}};
$('#pfOut').onclick=()=>$('#bOut').click();
const OFFH=['world.openfoodfacts.org','world.openbeautyfacts.org','world.openproductsfacts.org'];
async function getJ(u,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||6000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)return null;return await r.json()}catch(e){return null}finally{clearTimeout(t)}}
const offP=(p,code)=>({barcode:code||p.code||'',name:String(p.product_name||'').trim(),brand:Array.isArray(p.brands)?p.brands[0]:String(p.brands||'').split(',')[0].trim(),net:String(p.quantity||'').trim(),mrp:0,category:'Other',photo_url:p.image_front_url||p.image_front_small_url||''});
async function lookupCode(code){
 code=String(code||'').replace(/\D/g,'');if(code.length<8)return toast('Enter a valid barcode number');
 const box=$('#pscBox');box.innerHTML='<p class="small">Looking up '+esc(code)+'… ⏳</p>';
 const loc=db.items.find(i=>i.barcode===code);
 let p=null,src='';
 if(sb){const r=await sb.rpc('product_lookup',{p_barcode:code});if(r.data&&r.data.name){p=r.data;src='shops'}}
 if(!p){for(const h of OFFH){const j=await getJ('https://'+h+'/api/v2/product/'+code+'.json?fields=code,product_name,brands,quantity,image_front_url,image_front_small_url');
   if(j&&j.status===1&&j.product&&String(j.product.product_name||'').trim()){p=offP(j.product,code);src='world';break}}}
 if(!p){p={barcode:code,name:loc?loc.name:'',brand:'',net:'',mrp:loc&&loc.mrp||0,category:'Other',photo_url:''}}
 SC={photo:null,url:p.photo_url||'',remote:p.photo_url||'',p};scanForm();
 const n=document.createElement('p');n.className='small';n.style.marginTop='6px';
 n.textContent=loc?'This product is already in your stock. Saving will add to its quantity.':src?'Product found. Check the details, set your price and save.':'This barcode is not in our database yet. Type the details once; the next shop will get them automatically.';
 box.appendChild(n)}
let bcS=null,bcT=null,bcZ=null,bcDone=false;
function bcStop(){if(bcT){clearInterval(bcT);bcT=null}try{bcZ&&bcZ.reset()}catch(e){}bcZ=null;if(bcS){bcS.getTracks().forEach(t=>t.stop());bcS=null}try{$('#bcV').srcObject=null}catch(e){}$('#bcOv').classList.remove('on')}
function bcFound(c){if(bcDone)return;bcDone=true;bcStop();lookupCode(c)}
$('#bcX').onclick=bcStop;
$('#bcOk').onclick=()=>{const c=($('#bcMan').value||'').replace(/\D/g,'');if(c.length<8)return $('#bcMsg').textContent='Enter at least 8 digits';bcFound(c)};
$('#bcGo').onclick=async()=>{
 if(!sb||!user)return toast('Please log in first');
 bcDone=false;$('#bcMan').value='';$('#bcOv').classList.add('on');const m=$('#bcMsg'),v=$('#bcV');m.textContent='Opening camera…';
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){m.textContent='Camera is not available here. Type the barcode number below.';return}
 try{bcS=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});v.srcObject=bcS;await v.play()}
 catch(e){m.textContent='Camera did not open. Allow camera permission (tap the 🔒 in the address bar) or type the barcode below.';return}
 m.textContent='Point the camera at the barcode';
 if('BarcodeDetector' in window){let det;try{det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf']})}catch(e){det=new BarcodeDetector()}
  let busy=false;bcT=setInterval(async()=>{if(busy||v.readyState<2)return;busy=true;try{const r=await det.detect(v);if(r&&r.length)bcFound(r[0].rawValue)}catch(e){}busy=false},250)}
 else{try{if(typeof ZXing==='undefined')await loadScript('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js');
   bcS.getTracks().forEach(t=>t.stop());bcS=null;bcZ=new ZXing.BrowserMultiFormatReader();
   bcZ.decodeFromVideoDevice(undefined,'bcV',r=>{if(r)bcFound(r.getText())}).catch(e=>m.textContent='Scanner failed: '+e.message)}
  catch(e){m.textContent='Scanner could not start. Type the barcode below.'}}};
/* search by name: our shops + catalog + Open Food Facts (world database) */
let PS=[],psTm=0,psSeq=0;
$('#psQ').oninput=e=>{clearTimeout(psTm);const q=e.target.value.trim();if(q.length<3){$('#psList').innerHTML='';return}psTm=setTimeout(()=>psRun(q),350)};
async function psRun(q){
 const my=++psSeq,list=$('#psList');list.innerHTML='<p class="small">Searching…</p>';
 const enc=encodeURIComponent(q);
 const [r,s1]=await Promise.all([sb?sb.rpc('product_search',{p_q:q}):{data:[]},getJ('https://search.openfoodfacts.org/search?q='+enc+'&page_size=8&fields=code,product_name,brands,quantity,image_front_small_url',7000)]);
 let off=[];
 if(s1&&Array.isArray(s1.hits))off=s1.hits.map(h=>offP(h,h.code));
 else{const s2=await getJ('https://world.openfoodfacts.org/cgi/search.pl?search_terms='+enc+'&search_simple=1&action=process&json=1&page_size=8&fields=code,product_name,brands,quantity,image_front_small_url',7000);if(s2&&Array.isArray(s2.products))off=s2.products.map(h=>offP(h,h.code))}
 if(my!==psSeq)return;
 const mine=Array.isArray(r.data)?r.data.map(x=>({barcode:x.barcode||'',name:x.name,brand:x.brand||'',net:x.net||'',mrp:x.mrp||0,category:x.category||'Other',photo_url:x.photo_url||'',src:x.src})):[];
 const seen=new Set();PS=[...mine,...off.map(x=>({...x,src:'world'}))].filter(x=>x.name&&!seen.has((x.barcode||x.name).toLowerCase())&&seen.add((x.barcode||x.name).toLowerCase())).slice(0,16);
 list.innerHTML=PS.length?PS.map((x,i)=>'<div class="psr" data-ps="'+i+'">'+(x.photo_url?'<img loading="lazy" src="'+esc(x.photo_url)+'" alt="">':'<div class="ph">📦</div>')+'<div><b>'+esc(x.name)+'</b><span class="small">'+esc([x.brand,x.net].filter(Boolean).join(' · ')||(x.src==='catalog'?'Common product':''))+'</span></div><span class="tag">'+(x.src==='world'?'World':x.src==='shops'?'Shops':'Catalog')+'</span></div>').join(''):'<p class="small">No match. Try the barcode scanner, or add it by typing below.</p>'}
document.addEventListener('click',e=>{const r=e.target.closest('[data-ps]');if(!r||!$('#psList').contains(r))return;const x=PS[+r.dataset.ps];if(!x)return;
 $('#psList').innerHTML='';$('#psQ').value='';
 if(x.barcode)return lookupCode(x.barcode);
 SC={photo:null,url:'',remote:'',p:{name:x.name,brand:'',net:'',mrp:0,barcode:'',category:x.category||'Other'}};scanForm()});

/* ---- AI: can do everything in the app; answers in the language the user writes ---- */
const ACT_RULES2=`You can do everything in this shop app for the owner. When the owner wants data changed, write a short reply saying what you will do, then on a new last line write ONLY: ACTION: [ ... ] (valid JSON list, max 10). Action types:
{"type":"add_item","name":"","qty":0,"cost":0,"price":0} new product;
{"type":"add_stock","name":"","qty":0} increase stock of an existing product;
{"type":"update_item","name":"existing product","price":0,"cost":0,"qty":0,"online":true,"new_name":""} change any of these fields (only include the ones to change; qty sets the exact stock);
{"type":"delete_item","name":""} remove a product;
{"type":"sale","name":"","qty":0} record a sale (for a bill with several products send several sale actions);
{"type":"expense","note":"","amount":0} record an expense;
{"type":"khata","name":"customer","amount":0,"kind":"udhaar"} credit given to a customer (kind "jama" when the customer paid money back);
{"type":"order_status","name":"customer name","to":"confirmed"} (to: confirmed, delivered or cancelled);
{"type":"wholesale_request","text":"what to source","country":""} send a sourcing request to the Kwiknook wholesale team;
{"type":"rename_shop","name":""} change the shop name.
Use product names exactly as in the stock list. If information is missing (for example the price of a new product) do not write ACTION, ask first. For normal questions do not write ACTION. You can also write anything the owner needs: offers, WhatsApp messages, product descriptions, price plans, festival ideas, reports from the data you were given, and plans to grow the shop.
LANGUAGE: always reply in the same language and script the owner writes in (Hindi, Hinglish, English, Gujarati, Tamil, Arabic, any language). If they write Hindi in English letters, reply the same way.`;


/* v54: phone Back button goes to Home first (then leaves the app) */
(function(){const _s=show;let pop=0;
 show=function(v){if(!pop){const g=history.state&&history.state.g;if(v==='home'){if(g){history.back();return}}else if(!g)try{history.pushState({g:1},'')}catch(e){}}return _s(v)};
 window.addEventListener('popstate',()=>{pop=1;try{const o=$('#bcOv');if(o&&o.classList.contains('on'))bcStop();_s('home')}finally{pop=0}})})();


/* ================= v55: Wholesale Customer / Business roles ================= */
W.role='buy';W.my=null;W.inq=null;W.bt='my';W.bl=null;W.edit=null;
const BST={pending:['Waiting for approval',''],approved:['Live',' ok'],rejected:['Not approved',' low'],hidden:['Hidden','']};
async function blLoad(){const r=await sb.rpc('ws_biz_catalog',{p_q:W.q||null,p_country:null,p_cat:null});W.bl=Array.isArray(r.data)?r.data:[];W.blSetup=!!(r.error&&/ws_biz/.test(r.error.message));wsDraw()}
function blDraw(){const box=$('#wsBox');
 if(W.bl===null){box.innerHTML='<p class="empty">Loading…</p>';blLoad();return}
 if(W.blSetup){box.innerHTML='<div class="card"><p class="empty">Not set up yet. Run kwiknook-wholesale-biz.sql in Supabase.</p></div>';return}
 box.innerHTML='<div class="card"><input id="blQ" type="search" placeholder="Search products from other businesses" value="'+esc(W.q)+'"></div>'+(W.bl.length?W.bl.map(p=>'<div class="card"><b>'+esc(p.name)+'</b><span class="small" style="display:block">'+esc([p.brand,p.pack].filter(Boolean).join(' · '))+'</span><span class="small" style="display:block">'+esc(p.shop_name||'Business')+' · '+esc([p.city,p.country].filter(Boolean).join(', '))+'</span>'+(p.about?'<div class="small" style="margin:4px 0">'+esc(p.about)+'</div>':'')+'<div style="margin-top:6px"><b>'+money(p.currency,p.price)+'</b> / '+esc(p.unit||'unit')+' <span class="small">· Min order '+p.moq+'</span></div>'+(p.mine?'<span class="small">Your product</span>':'<div class="row" style="margin-top:8px"><button class="btn" data-bq="'+p.id+'" type="button">Send inquiry</button></div>')+'<div id="bqf'+p.id+'"></div></div>').join(''):'<div class="card"><p class="empty">No products from businesses yet. Be the first: open the <b>Business</b> option and list your product.</p></div>')
 +'<p class="small">Kwiknook connects you with the seller. Agree on price, quality and payment with the seller directly and check the goods before you pay.</p>'}
async function bizLoad(){const [m,i]=await Promise.all([sb.rpc('ws_biz_my'),sb.rpc('ws_biz_inquiries')]);W.my=Array.isArray(m.data)?m.data:[];W.inq=Array.isArray(i.data)?i.data:[];W.bzSetup=!!((m.error&&/ws_biz/.test(m.error.message)));wsDraw()}
function bizForm(p){p=p||{};const v=k=>esc(p[k]==null?'':p[k]);
 return '<div class="card"><h2>'+(p.id?'Edit product':'List your product')+'</h2><p class="small" style="margin-bottom:8px">Any product you make, import or sell in bulk. Our team checks it, then other shops can see it.</p>'
 +'<input id="bfN" placeholder="Product name" maxlength="120" value="'+v('name')+'"><input id="bfB" placeholder="Brand (optional)" value="'+v('brand')+'"><input id="bfC" placeholder="Category (for example Snacks)" value="'+v('category')+'"><input id="bfP" placeholder="Pack (for example 24 x 40 g)" value="'+v('pack')+'">'
 +'<div class="row"><input id="bfPr" type="number" inputmode="decimal" placeholder="Price per unit" value="'+v('price')+'"><input id="bfCu" placeholder="Currency" maxlength="3" value="'+(p.currency||'INR')+'" style="max-width:90px"></div>'
 +'<div class="row"><input id="bfU" placeholder="Unit (carton, kg, piece)" value="'+v('unit')+'"><input id="bfM" type="number" inputmode="numeric" placeholder="Minimum order" value="'+(p.moq||1)+'" style="max-width:130px"></div>'
 +'<div class="row"><input id="bfCo" placeholder="Country" value="'+v('country')+'"><input id="bfCi" placeholder="City" value="'+v('city')+'"></div><textarea id="bfA" rows="3" maxlength="500" placeholder="About the product (optional)">'+v('about')+'</textarea>'
 +'<div class="row"><button class="btn" id="bfSave" data-id="'+(p.id||'')+'" type="button">Submit for approval</button>'+(p.id?'<button class="btn g" data-bt="my" type="button">Cancel</button>':'')+'</div></div>'}
function bizDraw(){
 $('#wsTabs').style.display='none';$('#bzTabs').style.display='';$$('#bzTabs .chip').forEach(b=>b.classList.toggle('on',b.dataset.bt===W.bt));
 const box=$('#wsBox');
 if(W.my===null){box.innerHTML='<p class="empty">Loading…</p>';bizLoad();return}
 if(W.bzSetup){box.innerHTML='<div class="card"><p class="empty">Not set up yet. Run kwiknook-wholesale-biz.sql in Supabase.</p></div>';return}
 if(W.bt==='add'){box.innerHTML=bizForm(W.edit);return}
 if(W.bt==='inq'){box.innerHTML=W.inq.length?W.inq.map(i=>'<div class="card"><b>'+esc(i.product)+'</b> <span class="small">× '+i.qty+'</span><div>'+esc(i.buyer||'Buyer')+' · <a href="tel:'+esc(i.phone)+'">'+esc(i.phone)+'</a></div>'+(i.msg?'<div class="small">'+esc(i.msg)+'</div>':'')+'<div class="small">'+new Date(i.at).toLocaleDateString('en-IN')+'</div></div>').join(''):'<div class="card"><p class="empty">No inquiries yet. Once your product is live, interested shops will contact you here.</p></div>';return}
 box.innerHTML='<div class="row" style="margin-bottom:10px"><button class="btn" data-bt="add" data-new="1" type="button">➕ List a product</button></div>'+(W.my.length?W.my.map(p=>{const s=BST[p.status]||[p.status,''];return '<div class="card"><b>'+esc(p.name)+'</b> <span class="tag'+s[1]+'">'+s[0]+'</span><div class="small">'+esc([p.brand,p.pack].filter(Boolean).join(' · '))+'</div><div>'+money(p.currency,p.price)+' / '+esc(p.unit||'unit')+' <span class="small">· Min '+p.moq+' · '+p.inquiries+' inquiries</span></div>'+(p.admin_note?'<div class="small">Note from Kwiknook: '+esc(p.admin_note)+'</div>':'')+'<div class="row" style="margin-top:8px"><button class="btn g" data-be="'+p.id+'" type="button">Edit</button><button class="btn g" data-bd="'+p.id+'" type="button">Delete</button></div></div>'}).join(''):'<div class="card"><p class="empty">You have not listed any product. List your first product so other shops can buy from you.</p></div>')}
document.addEventListener('click',async e=>{
 const wr=e.target.closest('#wsRole [data-wr]');
 if(wr){W.role=wr.dataset.wr;$$('#wsRole .chip').forEach(b=>b.classList.toggle('on',b===wr));if(W.role==='biz')W.my=null;wsDraw();return}
 if(!e.target.closest('#ws'))return;
 const bt=e.target.closest('[data-bt]');
 if(bt){W.bt=bt.dataset.bt;if(bt.dataset.new||W.bt!=='add')W.edit=null;if(W.bt==='inq')W.my=null;wsDraw();return}
 const be=e.target.closest('[data-be]');if(be){W.edit=(W.my||[]).find(x=>x.id===be.dataset.be)||null;W.bt='add';wsDraw();return}
 const bd=e.target.closest('[data-bd]');if(bd){if(!confirm('Delete this product?'))return;const r=await sb.rpc('ws_biz_delete',{p_id:bd.dataset.bd});toast(r.data==='ok'?'Deleted':werr(r));W.my=null;wsDraw();return}
 if(e.target.id==='bfSave'){const b=e.target;b.disabled=true;
  const r=await sb.rpc('ws_biz_save',{p_id:b.dataset.id||null,p_shop:db.shop||null,p_name:$('#bfN').value,p_brand:$('#bfB').value,p_cat:$('#bfC').value,p_pack:$('#bfP').value,p_moq:parseInt($('#bfM').value)||1,p_unit:$('#bfU').value,p_cur:$('#bfCu').value||'INR',p_price:parseFloat($('#bfPr').value),p_country:$('#bfCo').value,p_city:$('#bfCi').value,p_about:$('#bfA').value});
  b.disabled=false;if(r.data==='ok'){toast('Submitted. We will review it soon ✓');W.edit=null;W.bt='my';W.my=null;wsDraw()}else toast(werr(r));return}
 const bq=e.target.closest('[data-bq]');
 if(bq){const id=bq.dataset.bq,p=W.bl.find(x=>x.id===id),f=$('#bqf'+id);if(!p||!f)return;
  f.innerHTML='<div style="margin-top:8px"><input id="bqQ'+id+'" type="number" inputmode="numeric" placeholder="Quantity (min '+p.moq+')" value="'+p.moq+'"><input id="bqN'+id+'" placeholder="Your name" value="'+esc(db.shop||'')+'"><input id="bqP'+id+'" type="tel" placeholder="Your phone number"><input id="bqM'+id+'" placeholder="Message (optional)"><button class="btn" data-bqs="'+id+'" type="button">Send</button></div>';return}
 const bs=e.target.closest('[data-bqs]');
 if(bs){const id=bs.dataset.bqs;bs.disabled=true;const r=await sb.rpc('ws_inquiry_send',{p_listing:id,p_qty:parseInt($('#bqQ'+id).value)||0,p_msg:$('#bqM'+id).value,p_name:$('#bqN'+id).value,p_phone:$('#bqP'+id).value});bs.disabled=false;
  if(r.data==='ok'){toast('Inquiry sent ✓ The seller will call you');$('#bqf'+id).innerHTML='<p class="small">Inquiry sent.</p>'}else toast(werr(r));return}});
document.addEventListener('input',e=>{if(e.target.id==='blQ'){clearTimeout(wsT);const v=e.target.value;wsT=setTimeout(()=>{W.q=v;sb.rpc('ws_biz_catalog',{p_q:v||null,p_country:null,p_cat:null}).then(r=>{W.bl=Array.isArray(r.data)?r.data:[];blDraw();const i=$('#blQ');if(i){i.focus();i.setSelectionRange(v.length,v.length)}})},350)}});
