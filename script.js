const MIN_ORDER=500;
let S={products:[],traders:[],orders:[],pays:[],cfg:{n:5,pct:5,days:7,wa:""},me:null,view:"login",tab:"cat",cart:{},err:"",pm:"cash",note:""};
const KEY="wholesale-demo-v1";
function load(){}
function save(){if(window.FB)FB.sync()}
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ST={new:"جديد",prep:"مؤكد (قيد التجهيز)",done:"تم التسليم",cancel:"ملغي"};
const TIERS={w:"مخزن جملة",h:"مخزن توزيع (نص جملة)",r:"صاحب محل",p:"صيدلية"};
const pz=p=>p.prices[S.me.tier]||0;
function go(v,t){S.view=v;if(t)S.tab=t;S.err="";render()}
function logout(){if(window.FB)FB.logout();S.me=null;S.cart={};S.products=[];S.traders=[];S.orders=[];S.pays=[];go("login")}
function render(){
 $("brand").innerHTML=logo(30,"h")+"<span>الربيع</span>";document.body.classList.toggle("lgn",["login","register","olog"].includes(S.view));
 $("hd").innerHTML=S.me?`<span class="mut">${esc(S.me.name||"صاحب المخزن")}</span> ${window.Notification&&Notification.permission!=="granted"?`<button class="s" onclick="FB.enablePush()">🔔 فعّل الإشعارات</button> `:""}<button class="s" onclick="logout()">خروج</button>`:"";
 const a=$("app");
 if(S.view==="login")a.innerHTML=loginV();
 else if(S.view==="register")a.innerHTML=regV();
 else if(S.view==="olog")a.innerHTML=ologV();
 else if(S.view==="owner")a.innerHTML=ownerV();
 else a.innerHTML=traderV();
}
function loginV(){return heroV()+`<div class="card lg"><h2>دخول التاجر</h2>
 <label>رقم الموبايل</label><input id="ph" inputmode="tel">
 <label>كلمة السر</label><input id="pw" type="password">
 <div class="err">${S.err}</div>
 <button onclick="doLogin()">دخول</button> <button class="s" onclick="go('register')">تسجيل تاجر جديد</button></div>
 <div class="card lg"><h2>صاحب المخزن</h2><p class="mut">الدخول للإدارة بحساب خاص (اسم مستخدم وكلمة سر).</p>
 <button class="s" onclick="go('olog')">دخول صاحب المخزن</button>
 </div>`}
function regV(){return heroV()+`<div class="card lg"><h2>تسجيل تاجر جديد</h2>
 <p class="mut">التسجيل لأصحاب المحلات والمخازن فقط، والحساب بيتفعل بعد موافقة صاحب المخزن.</p>
 <label>اسم المحل / المخزن</label><input id="rn"><label>اسم صاحب المحل</label><input id="ro">
 <label>رقم الموبايل</label><input id="rp" inputmode="tel"><label>العنوان / المدينة</label><input id="ra">
 <label>نوع النشاط</label><select id="rt"><option value="w">مخزن جملة</option><option value="h">مخزن توزيع (نص جملة)</option><option value="r">صاحب محل</option><option value="p">صيدلية</option></select>
 <label>كلمة السر</label><input id="rw" type="password">
 <div class="err">${S.err}</div>
 <button onclick="doReg()">إرسال الطلب</button> <button class="s" onclick="go('login')">رجوع</button></div>`}
async function doReg(){const v=i=>$(i).value.trim();
 if(!v("rn")||!v("rp")||!v("rw")||!v("ro")){S.err="كمّل البيانات الأساسية";return render()}
 if(v("rw").length<6){S.err="كلمة السر 6 حروف على الأقل";return render()}
 const e=await FB.register({name:v("rn"),owner:v("ro"),phone:v("rp"),addr:v("ra"),tier:$("rt").value,pw:v("rw")});
 if(e){S.err=e;return render()}
 S.err="";S.view="login";render();$("app").insertAdjacentHTML("afterbegin",`<div class="card">تم إرسال طلبك. هنتواصل معاك بعد المراجعة.</div>`)}
async function doLogin(){S.err=await FB.login($("ph").value.trim(),$("pw").value)||"";render()}
async function ownerLogin(){if(Date.now()<lockUntil){S.err="محاولات كتير غلط، استنى نص دقيقة وجرّب تاني";return render()}
 const e=await FB.ownerLogin($("ou").value.trim(),$("op").value);
 if(e){fails++;if(fails>=5){lockUntil=Date.now()+30000;fails=0}S.err=e;return render()}
 fails=0}
/* trader */
function cartTotal(){return S.products.reduce((s,p)=>s+(S.cart[p.id]||0)*pz(p),0)}
function traderV(){
 const tabs=`<div class="tabs"><button class="${S.tab=="cat"?"on":""}" onclick="go('trader','cat')">المنتجات</button><button class="${S.tab=="my"?"on":""}" onclick="go('trader','my')">طلباتي</button><button class="${S.tab=="acc"?"on":""}" onclick="go('trader','acc')">حسابي</button></div>`;
 if(S.tab==="acc")return tabs+accV();
 if(S.tab==="my"){const o=S.orders.filter(o=>o.tid===S.me.id).reverse();
  return tabs+sentB()+(o.length?o.map(orderCard).join(""):`<div class="card mut">مفيش طلبات لسه</div>`)}
 const tot=cartTotal();
 return tabs+`${promoB()}<div class="card"><h2>أسعارك (${TIERS[S.me.tier]})</h2>`+S.products.map(p=>`<div class="row"><div class="pr">${imgT(p)}<div>${esc(p.name)}<div class="mut">${pz(p)} ج للوحدة · ${p.stock>0?"متاح "+p.stock:"نفذت الكمية"}</div></div></div>
  <div><input class="q" type="number" min="0" max="${p.stock||0}" ${p.stock>0?"":"disabled"} value="${S.cart[p.id]||0}" onchange="S.cart[${p.id}]=Math.min(${p.stock||0},Math.max(0,+this.value||0));render()"></div></div>`).join("")+`</div>
  <div class="card">${dp0()?`<div class="row"><span>خصم الولاء ${dp0()}%</span><span>- ${tot-net()} ج</span></div>`:""}<div class="row"><b>الإجمالي</b><b>${net()} ج</b></div>
  <p class="mut">أقل قيمة للطلب ${MIN_ORDER} ج</p><label>طريقة الدفع</label><select onchange="S.pm=this.value;render()"><option value="cash" ${S.pm=="cash"?"selected":""}>كاش عند الاستلام</option><option value="credit" ${S.pm=="credit"?"selected":""}>أجل (المتاح ${Math.max(0,(tl().limit||0)-bal(S.me.id))} ج)</option></select><input placeholder="ملاحظات على الطلب (اختياري)" value="${esc(S.note)}" onchange="S.note=this.value"><div class="err">${S.err}</div>
  <button onclick="sendOrder()">إرسال الطلب</button></div>`}
function sendOrder(){const items=S.products.filter(p=>S.cart[p.id]>0).map(p=>({pid:p.id,name:p.name,price:pz(p),qty:S.cart[p.id]}));
 const tot=cartTotal();
 if(!items.length){S.err="اختار منتجات الأول";return render()}
 const bad=S.products.find(p=>S.cart[p.id]>(p.stock||0));if(bad){S.err="الكمية المتاحة من "+bad.name+" أقل من المطلوب";return render()}
 if(tot<MIN_ORDER){S.err="الطلب أقل من الحد الأدنى";return render()}
 if(S.pm==="credit"&&bal(S.me.id)+net()>(tl().limit||0)){S.err="الطلب بيعدّي حد الأجل بتاعك، اختار كاش أو قلّل الكمية";return render()}
 S.orders.push({id:Date.now(),tid:S.me.id,tname:S.me.name,phone:S.me.phone,items,total:net(),sub:tot,disc:dp0(),status:"new",pm:S.pm,note:S.note.trim(),date:new Date().toLocaleDateString("ar-EG")});
 S.sent=S.orders[S.orders.length-1].id;save();S.cart={};S.note="";S.pm="cash";go("trader","my")}
function orderCard(o){return `<div class="card"><div class="row"><b>${esc(o.tname)}</b><span class="mut">${o.date} · ${ST[o.status]}</span></div><div class="mut">طلب #${String(o.id).slice(-5)} · ${o.pm==="credit"?"أجل":"كاش"}${o.note?" · "+esc(o.note):""}</div>
 ${o.items.map(i=>`<div class="mut">${esc(i.name)} × ${i.qty}</div>`).join("")}${o.disc?`<div class="mut">خصم ولاء ${o.disc}%</div>`:""}<div class="row"><b>الإجمالي</b><b>${o.total} ج</b></div>
 ${!S.me.owner&&o.status==="new"&&waNo()?`<a class="wa" target="_blank" rel="noopener" href="${waOrder(o)}">📲 ابعت الطلب على واتساب</a> `:""}${!S.me.owner&&o.status==="new"?`<button class="d" onclick="setSt(${o.id},'cancel')">إلغاء الطلب</button>`:""}${S.me.owner?`<div><select onchange="setSt(${o.id},this.value)">${Object.keys(ST).map(k=>`<option value="${k}" ${o.status===k?"selected":""}>${ST[k]}</option>`).join("")}</select><div class="mut">موبايل: ${esc(o.phone)}</div><div class="mut">الكمية بتتخصم من المخزن لما تختار "مؤكد"</div></div>`:""}</div>`}
function setSt(id,v){const o=S.orders.find(o=>o.id===id),c=s=>s==="prep"||s==="done",pf=i=>S.products.find(p=>p.id===i.pid)||S.products.find(p=>p.name===i.name);
 if(c(v)&&!c(o.status)){const bad=o.items.find(i=>{const p=pf(i);return p&&(p.stock||0)<i.qty});
  if(bad){render();return notify("المتاح من "+bad.name+" مش كافي عشان تأكد الطلب")}
  o.items.forEach(i=>{const p=pf(i);if(p)p.stock=(p.stock||0)-i.qty})}
 else if(!c(v)&&c(o.status))o.items.forEach(i=>{const p=pf(i);if(p)p.stock=(p.stock||0)+i.qty});
 o.status=v;save();render()}
/* owner */
function ownerV(){
 const tabs=`<div class="tabs">${[["orders","الطلبات"],["traders","التجار"],["prods","المنتجات"],["promo","العروض والتذكير"]].map(([k,l])=>`<button class="${S.tab==k?"on":""}" onclick="go('owner','${k}')">${l}${k=="orders"&&nn()?`<span class="badge">${nn()}</span>`:k=="traders"&&np()?`<span class="badge">${np()}</span>`:""}</button>`).join("")}</div>`;
 if(S.tab==="orders"){const o=[...S.orders].reverse();return tabs+sentB()+(o.length?o.map(orderCard).join(""):`<div class="card mut">مفيش طلبات لسه</div>`)}
 if(S.tab==="promo")return tabs+promoV();
 if(S.tab==="traders")return tabs+`<div class="card">`+(S.traders.length?S.traders.map(t=>`<div class="row"><div><b>${esc(t.name)}</b> · ${TIERS[t.tier]}<div class="mut">${esc(t.owner)} · ${esc(t.phone)} · ${esc(t.addr)}</div><div class="mut">مديونية: ${bal(t.id)} ج · حد الأجل: <input class="q" type="number" value="${t.limit||0}" onchange="lm(${t.id},+this.value)"></div><div><input class="q" id="pay${t.id}" type="number" placeholder="دفعة"> <button class="s" onclick="addPay(${t.id})">تسجيل دفعة</button></div></div>
  <div><select onchange="tt(${t.id},this.value)">${Object.keys(TIERS).map(k=>`<option value="${k}" ${t.tier===k?"selected":""}>${TIERS[k]}</option>`).join("")}</select>${t.status==="active"?`<button class="d" onclick="tr(${t.id},'blocked')">إيقاف</button>`:`<button onclick="tr(${t.id},'active')">${t.status==="pending"?"موافقة":"تفعيل"}</button>`}</div></div>`).join(""):`<span class="mut">مفيش تجار مسجلين</span>`)+`</div>`;
 return tabs+`<div class="card"><h2>المنتجات</h2>`+S.products.map(p=>`<div class="row"><div style="width:100%"><b>${esc(p.name)}</b>${(p.stock||0)<=5?` <span class="badge">${p.stock>0?"قرب يخلص":"نفذ"}</span>`:""} <button class="d" onclick="dp(${p.id})">حذف</button> <label class="fl">📷 إضافة صور<input type="file" accept="image/*" multiple hidden onchange="addImgs(${p.id},this)"></label></div><div style="width:100%">${(p.imgs||[]).map((s,j)=>`<span class="tw"><img class="th" src="${s}" alt=""><button class="d x" onclick="delImg(${p.id},${j})">×</button></span>`).join("")}</div><div class="mut" style="flex:1;min-width:90px">الكمية في المخزن<input type="number" min="0" value="${p.stock||0}" onchange="stk(${p.id},+this.value)"></div>${Object.keys(TIERS).map(k=>`<div class="mut" style="flex:1;min-width:90px">${TIERS[k]}<input type="number" value="${p.prices[k]}" onchange="pr(${p.id},'${k}',+this.value)"></div>`).join("")}</div>`).join("")+`</div>
 <div class="card"><h2>منتج جديد</h2><input id="pn" placeholder="اسم المنتج"><div><label class="fl">📷 صور المنتج (تقدر تختار أكثر من صورة)<input type="file" accept="image/*" multiple hidden onchange="pv(this)"></label><div id="pvw"></div></div><input id="pst" type="number" min="0" placeholder="الكمية الموجودة في المخزن"><input id="pw1" type="number" placeholder="سعر مخزن الجملة"><input id="ph1" type="number" placeholder="سعر مخزن التوزيع (نص جملة)"><input id="pr1" type="number" placeholder="سعر صاحب المحل"><input id="pp1" type="number" placeholder="سعر الصيدلية"><button onclick="ap()">إضافة</button></div>`}
const bal=id=>S.orders.filter(o=>o.tid===id&&o.pm==="credit"&&o.status!=="cancel").reduce((s,o)=>s+o.total,0)-S.pays.filter(p=>p.tid===id).reduce((s,p)=>s+p.amount,0);
const tl=()=>S.traders.find(x=>x.id===S.me.id)||S.me;
const nn=()=>S.orders.filter(o=>o.status==="new").length, np=()=>S.traders.filter(t=>t.status==="pending").length;
function accV(){const t=tl(),b=bal(t.id),ps=S.pays.filter(p=>p.tid===t.id).reverse();
 return `<div class="card"><h2>حسابي</h2><div class="row"><span>المديونية الحالية</span><b>${b} ج</b></div><div class="row"><span>حد الأجل</span><b>${t.limit||0} ج</b></div><div class="row"><span>المتاح</span><b>${Math.max(0,(t.limit||0)-b)} ج</b></div></div><div class="card"><h2>الدفعات</h2>${ps.length?ps.map(p=>`<div class="row"><span>${p.date}</span><b>${p.amount} ج</b></div>`).join(""):'<span class="mut">مفيش دفعات لسه</span>'}</div>`}
function lm(id,v){S.traders.find(t=>t.id===id).limit=v;save()}
function addPay(id){const v=+$("pay"+id).value;if(!(v>0))return;S.pays.push({id:Date.now(),tid:id,amount:v,date:new Date().toLocaleDateString("ar-EG")});save();render()}
function beep(){try{const a=new(window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator();o.connect(a.destination);o.frequency.value=880;o.start();setTimeout(()=>{o.stop();a.close()},250)}catch(e){}}
function notify(m){$("bn").innerHTML=`<div class="bnr">🔔 ${esc(m)} <button class="s" onclick="this.parentNode.remove()">تمام</button></div>`;beep();try{if(window.Notification&&Notification.permission==="granted")new Notification(m)}catch(e){}}

const OK="wholesale-owner-v1";let fails=0,lockUntil=0;
const getOwner=()=>true;
async function hp(pw,salt){const en=new TextEncoder(),k=await crypto.subtle.importKey("raw",en.encode(pw),"PBKDF2",false,["deriveBits"]),b=await crypto.subtle.deriveBits({name:"PBKDF2",salt:en.encode(salt),iterations:100000,hash:"SHA-256"},k,256);return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("")}
function ologV(){if(!getOwner())return heroV()+`<div class="card lg"><h2>إنشاء حساب صاحب المخزن</h2><p class="mut">أول مرة: اعمل اسم مستخدم وكلمة سر، وهما اللي هيدخّلوك الإدارة بعد كده.</p><label>اسم المستخدم</label><input id="ou" autocomplete="username"><label>كلمة السر (6 حروف على الأقل)</label><input id="op" type="password" autocomplete="new-password"><label>تأكيد كلمة السر</label><input id="oc" type="password" autocomplete="new-password"><div class="err">${S.err}</div><button onclick="ownerSetup()">إنشاء الحساب</button> <button class="s" onclick="go('login')">رجوع</button></div>`;
 return heroV()+`<div class="card lg"><h2>دخول صاحب المخزن</h2><label>اسم المستخدم</label><input id="ou" autocomplete="username"><label>كلمة السر</label><input id="op" type="password" autocomplete="current-password"><div class="err">${S.err}</div><button onclick="ownerLogin()">دخول</button> <button class="s" onclick="go('login')">رجوع</button></div>`}
async function ownerSetup(){const u=$("ou").value.trim(),p=$("op").value,c=$("oc").value;
 if(u.length<3){S.err="اسم المستخدم 3 حروف على الأقل";return render()}
 if(p.length<6){S.err="كلمة السر 6 حروف على الأقل";return render()}
 if(p!==c){S.err="كلمتين السر مش زي بعض";return render()}
 const s=Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
 try{localStorage.setItem(OK,JSON.stringify({u,s,h:await hp(p,s)}))}catch(e){S.err="المتصفح منع الحفظ";return render()}
 S.err="";S.view="olog";render()}
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&S.view==="olog")(getOwner()?ownerLogin:ownerSetup)()});
let newImgs=[];
const imgT=p=>{const a=p.imgs||[];return a.length?`<img class="th" src="${a[0]}" alt="" style="cursor:pointer" onclick="gal(${p.id})">`:`<div class="th ph">📦</div>`};
function gal(id,i=0){const p=S.products.find(x=>x.id===id),a=(p&&p.imgs)||[];if(!a.length)return;i=(i+a.length)%a.length;let g=$("gv");if(!g){g=document.createElement("div");g.id="gv";g.className="gv";document.body.appendChild(g)}
 g.innerHTML=`<div class="gb"><img src="${a[i]}" alt=""><div class="gn"><button onclick="gal(${id},${i-1})">›</button><span>${i+1} / ${a.length}</span><button onclick="gal(${id},${i+1})">‹</button><button class="s" onclick="$('gv').remove()">إغلاق</button></div></div>`}
function shrink(f,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const m=420,s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);cb(c.toDataURL("image/jpeg",0.72))};im.onerror=()=>cb("");im.src=r.result};r.onerror=()=>cb("");r.readAsDataURL(f)}
function many(i,cb){const fs=Array.from(i.files).slice(0,6),out=[];if(!fs.length)return;let n=0;fs.forEach((f,k)=>shrink(f,d=>{if(d)out[k]=d;if(++n===fs.length)cb(out.filter(Boolean))}))}
function pv(i){many(i,a=>{newImgs=newImgs.concat(a).slice(0,6);$("pvw").innerHTML=newImgs.map(s=>`<img class="th" src="${s}" alt="">`).join("")})}
function addImgs(id,i){many(i,a=>{const p=S.products.find(p=>p.id===id);p.imgs=(p.imgs||[]).concat(a).slice(0,6);save();render()})}
function delImg(id,j){const p=S.products.find(p=>p.id===id);p.imgs.splice(j,1);save();render()}
function stk(id,v){S.products.find(p=>p.id===id).stock=Math.max(0,Math.floor(v)||0);save()}
const logo=(s,id)=>`<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true"><defs><linearGradient id="lg${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#lg${id})"/><path d="M10 30 32 14l22 16v22H10z" fill="#fff"/><rect x="24" y="38" width="16" height="14" rx="2" fill="#0f766e"/><path d="M32 5c7 0 11 4 11 10-7 0-11-4-11-10z" fill="#fde68a"/><path d="M32 5c-7 0-11 4-11 10 7 0 11-4 11-10z" fill="#86efac"/></svg>`;
const heroV=()=>`<div class="hero">${logo(96,"x")}<h1>الربيع</h1><p>للتجارة بالجملة والتوزيع</p><div class="chips"><span>🏪 أصحاب المحلات</span><span>💊 الصيدليات</span><span>🏬 المخازن</span></div>${instB()}</div>`;
const monthCount=id=>{const n=new Date();return S.orders.filter(o=>{const d=new Date(o.id);return o.tid===id&&o.status!=="cancel"&&d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear()}).length};
const dp0=()=>monthCount(S.me.id)>=S.cfg.n?S.cfg.pct:0;
const net=()=>Math.round(cartTotal()*(100-dp0())/100);
function promoB(){const c=S.cfg,m=monthCount(S.me.id);if(!c.pct)return"";return m>=c.n?`<div class="card" style="border-color:var(--pri)">🎉 مبروك! خصم ${c.pct}% متفعّل على طلباتك لحد آخر الشهر.</div>`:`<div class="card">🎁 طلباتك الشهر ده: ${m} من ${c.n}. اطلب ${c.n-m} كمان ويتفعّل خصم ${c.pct}% على طلباتك.</div>`}
function cfw(v){S.cfg.wa=String(v).replace(/\D/g,"");save()}
const waNo=()=>{let p=String(S.cfg.wa||"").replace(/\D/g,"");if(p.startsWith("0"))p="20"+p.slice(1);return p};
const waOrder=o=>{const lines=o.items.map(i=>`• ${i.name} × ${i.qty} = ${i.price*i.qty} ج`).join("\n");
 const t=`طلب جديد من الربيع 🌿\nرقم الطلب: #${String(o.id).slice(-5)}\nالتاجر: ${o.tname}\n${lines}\n${o.disc?`خصم ولاء ${o.disc}%\n`:""}الإجمالي: ${o.total} ج\nالدفع: ${o.pm==="credit"?"أجل":"كاش"}${o.note?"\nملاحظات: "+o.note:""}`;
 return "https://wa.me/"+waNo()+"?text="+encodeURIComponent(t)};
function sentB(){if(S.me.owner||!S.sent||!waNo())return"";const o=S.orders.find(x=>x.id===S.sent);if(!o)return"";return `<div class="card" style="border-color:var(--pri)">✅ طلبك اتسجّل. عشان يوصل صاحب المخزن أسرع، ابعت نسخة منه على واتساب:<div style="margin-top:8px"><a class="wa" target="_blank" rel="noopener" href="${waOrder(o)}">📲 ابعت الطلب على واتساب</a></div></div>`}
function cf(k,v){S.cfg[k]=Math.max(k==="pct"?0:1,v||0);save()}
const wa=(t,n)=>{let p=String(t.phone).replace(/\D/g,"");if(p.startsWith("0"))p="20"+p.slice(1);const c=S.cfg,m=`أهلاً ${t.name}، معاك الربيع 🌿 فاكرينك! اطلب دلوقتي من الموقع. لو كمّلت ${c.n} طلبات في الشهر هتاخد خصم ${c.pct}% على طلباتك.${n?` لحد دلوقتي عملت ${n} طلب الشهر ده.`:""} ${location.origin+location.pathname}`;return "https://wa.me/"+p+"?text="+encodeURIComponent(m)};
function promoV(){const c=S.cfg,list=S.traders.filter(t=>t.status==="active").map(t=>{const os=S.orders.filter(o=>o.tid===t.id&&o.status!=="cancel"),last=os.length?Math.max(...os.map(o=>o.id)):t.id;return{t,d:Math.floor((Date.now()-last)/864e5),n:monthCount(t.id)}}).filter(x=>x.d>=c.days).sort((a,b)=>b.d-a.d);
 return `<div class="card"><h2>إعدادات العرض</h2><label>رقم واتساب صاحب المخزن (لاستقبال الطلبات)</label><input type="tel" inputmode="tel" placeholder="مثال: 01012345678" value="${c.wa||""}" onchange="cfw(this.value)"><label>عدد الطلبات في الشهر عشان يتفعّل الخصم</label><input type="number" min="1" value="${c.n}" onchange="cf('n',+this.value)"><label>نسبة الخصم %</label><input type="number" min="0" max="50" value="${c.pct}" onchange="cf('pct',+this.value)"><label>نفكّر التاجر بعد كام يوم من آخر طلب</label><input type="number" min="1" value="${c.days}" onchange="cf('days',+this.value)"></div><div class="card"><h2>تجار محتاجين تذكير (${list.length})</h2>${list.length?list.map(x=>`<div class="row"><div><b>${esc(x.t.name)}</b><div class="mut">من آخر طلب (أو التسجيل): ${x.d} يوم · طلبات الشهر: ${x.n}</div></div><a class="wa" target="_blank" rel="noopener" href="${wa(x.t,x.n)}">📲 واتساب</a></div>`).join(""):'<span class="mut">كل التجار طلبوا قريب 👌</span>'}</div>`}
let instEv=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();instEv=e;render()});
addEventListener("appinstalled",()=>{instEv=null;render()});
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent),isStd=matchMedia("(display-mode: standalone)").matches||navigator.standalone;
const instB=()=>isStd?"":instEv?`<button class="s inst" onclick="instEv.prompt()">📲 ثبّت التطبيق على موبايلك</button>`:isIOS?`<div class="hint">على الآيفون: دوس Share ثم Add to Home Screen</div>`:"";
function tr(id,s){S.traders.find(t=>t.id===id).status=s;save();render()}
function pr(id,k,v){S.products.find(p=>p.id===id).prices[k]=v;save()}
function tt(id,v){S.traders.find(t=>t.id===id).tier=v;save()}
function dp(id){S.products=S.products.filter(p=>p.id!==id);save();render()}
function ap(){const n=$("pn").value.trim(),w=+$("pw1").value,h=+$("ph1").value,r=+$("pr1").value,q=+$("pp1").value;if(!n||!w||!h||!r||!q){S.err="اكتب الاسم والأربع أسعار";return alert0()}S.products.push({id:Date.now(),name:n,imgs:newImgs,stock:Math.max(0,Math.floor(+$("pst").value)||0),prices:{w,h,r,p:q}});newImgs=[];save();render()}
function alert0(){const e=document.createElement("div");e.className="err";e.textContent=S.err;$("pn").before(e)}
load();render();
