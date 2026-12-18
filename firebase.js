import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getMessaging,getToken,isSupported} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js";
import {getFirestore,collection,doc,getDoc,setDoc,deleteDoc,onSnapshot,query,where} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const app=initializeApp({
  apiKey:"AIzaSyAmOgSYh651soDAhlho-Wv9JKDaCxYfbdc",
  authDomain:"alrabee.firebaseapp.com",
  projectId:"alrabee",
  storageBucket:"alrabee.firebasestorage.app",
  messagingSenderId:"881041910418",
  appId:"1:881041910418:web:2d8b246c61512b9082944b"
});
const auth=getAuth(app),db=getFirestore(app),DOM="@alrabee.app";
const COLS=["products","tierPrices","traders","orders","pays","settings"];
let role=null,uid=null,busy=false,unsubs=[],P=[],TP={},last={};
const reset=()=>{COLS.forEach(c=>last[c]={});P=[];TP={}};reset();
const sj=x=>JSON.stringify(x,(k,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,c)=>(a[c]=v[c],a),{}):v);
const msg=e=>({"auth/email-already-in-use":"الرقم ده مسجل قبل كده","auth/invalid-credential":"البيانات غلط","auth/wrong-password":"البيانات غلط","auth/user-not-found":"البيانات غلط","auth/invalid-email":"البيانات غلط","auth/weak-password":"كلمة السر ضعيفة (6 حروف على الأقل)","auth/too-many-requests":"محاولات كتير، جرّب بعد شوية","auth/network-request-failed":"مفيش اتصال بالإنترنت","permission-denied":"مفيش صلاحية"}[e.code]||("حصل خطأ: "+(e.code||e.message)));

/* ---- مزامنة البيانات: بتكتب بس اللي اتغيّر ---- */
const uidOf=tid=>{const t=S.traders.find(t=>t.id===tid);return t?t.uid:uid};
function docsFor(){const d={};COLS.forEach(c=>d[c]={});
  S.products.forEach(p=>{const {prices,...r}=p;d.products[p.id]=r;for(const t in prices)d.tierPrices[t+"_"+p.id]={tier:t,pid:p.id,price:prices[t]}});
  S.traders.forEach(t=>d.traders[t.uid]=t);
  S.orders.forEach(o=>d.orders[o.id]=Object.assign({uid:uidOf(o.tid)},o));
  S.pays.forEach(p=>d.pays[p.id]=Object.assign({uid:uidOf(p.tid)},p));
  d.settings.cfg=S.cfg;return d}
async function sync(){if(!role)return;const d=docsFor(),ops=[],W=role==="owner"?COLS:["orders"];
  for(const c of W){
    for(const id in d[c]){const j=sj(d[c][id]);if(last[c][id]!==j){last[c][id]=j;ops.push(setDoc(doc(db,c,id),JSON.parse(j)).catch(e=>{console.error(e);notify("مقدرتش أحفظ: "+(e.code||e.message))}))}}
    if(role==="owner")for(const id in last[c])if(!(id in d[c])){delete last[c][id];ops.push(deleteDoc(doc(db,c,id)).catch(e=>console.error(e)))}}
  await Promise.all(ops)}

/* ---- الاستماع للبيانات لحظياً ---- */
function paint(){if(!S.me)return;const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)&&a.closest&&a.closest("#app"))return;render()}
function feed(q,fn){unsubs.push(onSnapshot(q,s=>{fn(s);paint()},e=>console.error(e)))}
function put(c,s){last[c]={};const a=[];s.forEach(d=>{const x=d.data();last[c][d.id]=sj(x);a.push(x)});return a}
function asm(){const tiers=role==="owner"?["w","h","r","p"]:[S.me.tier];
  S.products=P.map(p=>{const pr={};tiers.forEach(t=>pr[t]=(TP[p.id]&&TP[p.id][t])||0);return Object.assign({},p,{prices:pr})}).sort((a,b)=>a.id-b.id)}
const setTP=a=>{TP={};a.forEach(x=>{(TP[x.pid]=TP[x.pid]||{})[x.tier]=x.price});asm()};
const cfgSnap=s=>{if(s.exists()){S.cfg=Object.assign(S.cfg,s.data());last.settings.cfg=sj(S.cfg)}};

function startOwner(){let fo=true,ft=true;const ko=new Set(),kt=new Set();
  feed(collection(db,"products"),s=>{P=put("products",s);asm()});
  feed(collection(db,"tierPrices"),s=>setTP(put("tierPrices",s)));
  feed(collection(db,"traders"),s=>{S.traders=put("traders",s).sort((a,b)=>a.id-b.id);
    if(!ft)S.traders.forEach(t=>{if(!kt.has(t.uid)&&t.status==="pending")notify("تاجر جديد مستني موافقتك: "+t.name)});
    S.traders.forEach(t=>kt.add(t.uid));ft=false});
  feed(collection(db,"orders"),s=>{S.orders=put("orders",s).sort((a,b)=>a.id-b.id);
    if(!fo)S.orders.forEach(o=>{if(!ko.has(o.id)&&o.status==="new")notify("وصل طلب جديد من "+o.tname)});
    S.orders.forEach(o=>ko.add(o.id));fo=false});
  feed(collection(db,"pays"),s=>{S.pays=put("pays",s)});
  feed(doc(db,"settings","cfg"),cfgSnap)}

function startTrader(x){let prev={};
  feed(doc(db,"traders",uid),s=>{if(!s.exists())return;const d=s.data();
    if(d.status!=="active"){window.logout();go("login");return}
    last.traders[uid]=sj(d);S.traders=[d];S.me=d});
  feed(collection(db,"products"),s=>{P=put("products",s);asm()});
  feed(query(collection(db,"tierPrices"),where("tier","==",x.tier)),s=>setTP(put("tierPrices",s)));
  feed(query(collection(db,"orders"),where("uid","==",uid)),s=>{const a=put("orders",s).sort((p,q)=>p.id-q.id);
    a.forEach(o=>{if(prev[o.id]&&prev[o.id]!==o.status)notify("حالة طلبك اتحدّثت: "+ST[o.status])});
    prev={};a.forEach(o=>prev[o.id]=o.status);S.orders=a});
  feed(query(collection(db,"pays"),where("uid","==",uid)),s=>{S.pays=put("pays",s)});
  feed(doc(db,"settings","cfg"),cfgSnap)}

/* ---- الدخول ---- */
async function enter(user,ownerOnly){
  const adm=(await getDoc(doc(db,"admins",user.uid))).exists();
  if(ownerOnly&&!adm){await signOut(auth);return "ده مش حساب صاحب المخزن"}
  uid=user.uid;
  if(adm){role="owner";S.me={name:"صاحب المخزن",owner:true,uid};startOwner();go("owner","orders");autoPush();return ""}
  const t=await getDoc(doc(db,"traders",uid));
  if(!t.exists()){await signOut(auth);return "الحساب ده مش متسجل كتاجر"}
  const x=t.data();
  if(x.status==="pending"){await signOut(auth);return "حسابك لسه تحت المراجعة"}
  if(x.status!=="active"){await signOut(auth);return "الحساب موقوف"}
  role="trader";S.me=x;S.traders=[x];startTrader(x);go("trader","cat");autoPush();return ""}
async function login(phone,pw){busy=true;try{const c=await signInWithEmailAndPassword(auth,phone.replace(/\D/g,"")+DOM,pw);return await enter(c.user)}catch(e){return msg(e)}finally{busy=false}}
async function ownerLogin(u,pw){busy=true;try{const c=await signInWithEmailAndPassword(auth,u.includes("@")?u:u+DOM,pw);return await enter(c.user,true)}catch(e){return msg(e)}finally{busy=false}}
async function register(f){busy=true;try{
  const c=await createUserWithEmailAndPassword(auth,f.phone.replace(/\D/g,"")+DOM,f.pw);
  await setDoc(doc(db,"traders",c.user.uid),{uid:c.user.uid,id:Date.now(),name:f.name,owner:f.owner,phone:f.phone,addr:f.addr,tier:f.tier,status:"pending",limit:0});
  await signOut(auth);return ""}catch(e){return msg(e)}finally{busy=false}}
async function logout(){if(curToken){try{await deleteDoc(doc(db,"fcmTokens",curToken))}catch(e){}curToken=null}unsubs.forEach(f=>f());unsubs=[];role=null;uid=null;reset();try{await signOut(auth)}catch(e){}}

/* ---- الإشعارات (FCM) ---- */
const VAPID="PUT_YOUR_VAPID_KEY_HERE";   // من Firebase: Project settings > Cloud Messaging > Web Push certificates
let curToken=null;
async function saveToken(){
  if(!VAPID||VAPID.startsWith("PUT_"))throw new Error("مفتاح VAPID لسه مش متحط");
  const reg=await navigator.serviceWorker.register("firebase-messaging-sw.js");
  const t=await getToken(getMessaging(app),{vapidKey:VAPID,serviceWorkerRegistration:reg});
  if(!t)return;
  curToken=t;
  await setDoc(doc(db,"fcmTokens",t),{uid,token:t,role,updated:Date.now()})}
async function enablePush(){
  try{
    if(!("Notification" in window)||!(await isSupported())){notify("المتصفح ده مش بيدعم الإشعارات. على الآيفون ثبّت الموقع على الشاشة الرئيسية الأول.");return}
    const p=await Notification.requestPermission();
    if(p!=="granted"){notify("لازم تسمح بالإشعارات من إعدادات المتصفح");render();return}
    await saveToken();notify("تم تفعيل الإشعارات على الجهاز ده");render()
  }catch(e){console.error(e);notify("مقدرتش أفعّل الإشعارات: "+(e.code||e.message))}}
function autoPush(){if("Notification" in window&&Notification.permission==="granted")saveToken().catch(e=>console.error(e))}

window.FB={sync,login,ownerLogin,register,logout,enablePush};
if("serviceWorker" in navigator)navigator.serviceWorker.register("firebase-messaging-sw.js").catch(e=>console.error(e));
onAuthStateChanged(auth,u=>{if(u&&!role&&!busy)enter(u).then(m=>{if(m){S.err=m;render()}})});
