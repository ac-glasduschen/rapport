/* Rapport AC – Web-App für A. Corso Glas-Duschen
   Daten: lokal auf dem Gerät (localStorage + IndexedDB) und abgeglichen mit OneDrive:
   - Aufträge:   <appPfad>/Einsaetze/<id>.json   (Claude legt neue Aufträge hier ab)
   - Ablage:     <kundenPfad>/<Kundenordner>/Rapport JJJJ-MM-TT Name Vorname.pdf + Fotos */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CFG=Object.assign({clientId:'',authority:'https://login.microsoftonline.com/common',kundenPfad:'KUNDEN ORDNER',appPfad:'Rapport-App'},window.RAPPORT_CONFIG||{});
const ARTEN=[['Ausmass','Ausm'],['Service','Serv'],['Montage','Mont'],['Erweiterung','Erw']];
const LOES=['Runddusche','Eckdusche','Nische','Seitenwand alleinstehend','Badewannenabtrennung'];
const ZAHL=['Twint','Bar','Rechnung'];
const DIENST=['Abholung im Baumarkt','Silikonfugen ersetzen','Silikonfugen neu (ohne Ersetzen)','Dichtungen ersetzen','Rollen ersetzen','Montage','Demontage','Entsorgung','Elysion Wasserfilter installieren'];
const GLAS=['ESG klar','ESG klar, eisenarm','ESG satiniert','ESG mit Beschichtung','VSG klar'];
const DICKE=['6 mm','8 mm','10 mm','12 mm'];
const SILIKON=['transparent','weiss','grau','bahamabeige','jasmin','manhattan'];
const WD=['So','Mo','Di','Mi','Do','Fr','Sa'];
const MO=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const IC={
back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>',
search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
l:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
r:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>',
cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/></svg>',
gal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 17 5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="8.5" r="1.6"/></svg>',
doc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 2.5h8l4 4v15H6z"/><path d="M14 2.5v4h4M9 13h6M9 17h6"/></svg>',
cloud:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z"/><path d="M12 15V10m-2.5 2.5L12 10l2.5 2.5"/></svg>',
sync:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16m0 4v-4h-4"/></svg>',
pen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21c3-1 4-4 6-4s1 3 4 3 4-2 8-2"/><path d="m14 4 4 4-8 8H6v-4z"/></svg>'};
const SHAPE={
'Runddusche':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 5h22v4M5 5v22h4"/><path d="M27 9A18 18 0 0 1 9 27"/></svg>',
'Eckdusche':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 5h22v4M5 5v22h4"/><path d="M27 9v18H9"/></svg>',
'Nische':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 27V5h22v22"/><path d="M5 25h22"/></svg>',
'Seitenwand alleinstehend':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 5h22M5 5v4"/><path d="M16 5v20"/></svg>',
'Badewannenabtrennung':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="4" y="12" width="24" height="12" rx="5"/><path d="M8 12V4"/></svg>'};

/* ---------- Helfer ---------- */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseD=s=>{const p=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return p?new Date(+p[1],+p[2]-1,+p[3]):null};
const dLong=s=>{const d=parseD(s);return d?`${WD[d.getDay()]}, ${d.getDate()}. ${MO[d.getMonth()]} ${d.getFullYear()}`:'Ohne Datum'};
const dShort=s=>{const d=parseD(s);return d?`${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}`:''};
const nowHM=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const mins=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const q4=m=>Math.round(m/15)/4;
const hf=h=>h==null?'–':h.toFixed(2).replace('.',',')+' h';
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:0};
const durTxt=(a,b)=>{const s=mins(a),e=mins(b);if(s==null||e==null)return'';let d=e-s;if(d<0)d+=1440;return`${Math.floor(d/60)}:${pad(d%60)}`};
const clean=s=>String(s||'').replace(/[\/\\:*?"<>|#%]/g,'').replace(/\s+/g,' ').trim();
const full=o=>clean(`${o.kunde.vorname} ${o.kunde.name}`);
const nameVn=o=>clean(`${o.kunde.name} ${o.kunde.vorname}`)||'Ohne Namen';
/* Kundenordner wie bisher in OneDrive: "Name Vorname, Strasse Nr, PLZ Ort" */
const folderName=o=>{const k=o.kunde;return[clean(`${k.name} ${k.vorname}`),clean(k.strasse),clean(`${k.plz} ${k.ort}`)].filter(Boolean).join(', ').replace(/[. ]+$/,'')||'Ohne Namen'};
const pdfName=o=>`Rapport ${o.datum||iso(new Date())} ${nameVn(o)}.pdf`;
const stable=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((a,k2)=>(a[k2]=x[k2],a),{}):x);
const short=a=>(ARTEN.find(x=>x[0]===a)||[a,(a||'–').slice(0,4)])[1];
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function blank(){return{id:'e'+Date.now().toString(36),nr:'',datum:iso(new Date()),zeitVon:'',zeitBis:'',art:'Service',status:'offen',
kunde:{name:'',vorname:'',strasse:'',plz:'',ort:'',tel:'',email:''},kontakt:'',auftragsnr:'',hersteller:'',modell:'',beschreibung:'',anweisungen:'',
aufwand:{ankunft:'',ende:'',anfahrt:'',pause:''},material:[],dienst:[],loesung:'',bezahlung:'',glas:{art:'',dicke:'',masse:'',beschlaege:'',silikon:''},
taetigkeiten:'',bemerkung:'',fotos:[],unterschrift:null,abgeschlossen:null,ordner:'',ablage:null}}
function norm(v,id){const o=Object.assign(blank(),v||{});o.id=id||o.id;
for(const k of['kunde','aufwand','glas'])o[k]=Object.assign(blank()[k],(v&&v[k])||{});
for(const k of['material','dienst','fotos'])if(!Array.isArray(o[k]))o[k]=[];
for(const k of Object.keys(o.kunde))o.kunde[k]=o.kunde[k]==null?'':String(o.kunde[k]);
return o}
function calc(o){const a=o.aufwand;const s=mins(a.ankunft),e=mins(a.ende);let arb=null;
if(s!=null&&e!=null){let d=e-s;if(d<0)d+=1440;arb=Math.max(0,d-num(a.pause))}
const arbH=arb==null?null:q4(arb),anfH=q4(num(a.anfahrt));return{arbH,anfH,tot:arbH==null?null:arbH+anfH}}

/* ---------- Lokaler Speicher ---------- */
const KEY='rapport-ac-v1';
let L={orders:{},dirty:{},gone:{},meta:{},firma:{name:'A. Corso Glas-Duschen',adresse:'',tel:'',email:'',web:''},cfg:{kundenPfad:CFG.kundenPfad,appPfad:CFG.appPfad},kunden:null,ui:{filter:'offen',day:'',fotoTyp:'vorher'}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s){for(const k in s)L[k]=s[k];L.ui=Object.assign({filter:'offen',day:'',fotoTyp:'vorher'},s.ui||{});L.cfg=Object.assign({kundenPfad:CFG.kundenPfad,appPfad:CFG.appPfad},s.cfg||{});L.meta=L.meta||{}}}catch(e){}
for(const id in L.orders)L.orders[id]=norm(L.orders[id],id);
let lsWarned=false;
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(L))}catch(e){if(!lsWarned&&e&&e.name==='QuotaExceededError'){lsWarned=true;toast('Speicher auf dem Gerät ist voll')}}};
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
const idb=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('rapport-ac',1);r.onupgradeneeded=()=>{r.result.createObjectStore('f');r.result.createObjectStore('out')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
const tx=(st,m,fn)=>open().then(d=>new Promise((res,rej)=>{const t=d.transaction(st,m);const q=fn(t.objectStore(st));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)}));
return{get:(k,st='f')=>tx(st,'readonly',s=>s.get(k)).catch(()=>null),put:(k,v,st='f')=>tx(st,'readwrite',s=>s.put(v,k)).catch(()=>null),del:(k,st='f')=>tx(st,'readwrite',s=>s.delete(k)).catch(()=>null),
all:st=>open().then(d=>new Promise((res,rej)=>{const out=[];const t=d.transaction(st,'readonly');const c=t.objectStore(st).openCursor();c.onsuccess=()=>{const x=c.result;if(x){out.push([x.key,x.value]);x.continue()}};t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error)})).catch(()=>[])}})();
const urls={};

/* ---------- Zustand ---------- */
let view='list',curId=null,tab='einsatz',edit=false,sync='lokal';
const cur=()=>L.orders[curId];
let outSum={};   // Einsatz-ID -> wartende Uploads

/* ---------- Microsoft-Anmeldung ---------- */
const SCOPES=['Files.ReadWrite','User.Read'];
let msalApp=null,account=null,auth=CFG.clientId?'start':'aus';   // start | aus | abgemeldet | ok | erneuern
if(CFG.clientId)sync='busy';
const redirectUri=()=>location.origin+location.pathname.replace(/index\.html$/,'');
async function initAuth(){
if(!CFG.clientId||!window.msal||!/^https?:/.test(location.protocol)){auth='aus';return}
try{msalApp=new msal.PublicClientApplication({auth:{clientId:CFG.clientId,authority:CFG.authority,redirectUri:redirectUri(),navigateToLoginRequestUrl:false},cache:{cacheLocation:'localStorage',storeAuthStateInCookie:true}});
if(msalApp.initialize)await msalApp.initialize();
const r=await msalApp.handleRedirectPromise();if(r&&r.account)account=r.account}catch(e){console.warn(e);toast('Anmeldung nicht abgeschlossen: '+(e.errorCode||e.message||e))}
if(!account&&msalApp){const a=msalApp.getAllAccounts();if(a.length)account=a[0]}
auth=account?'ok':'abgemeldet'}
async function token(){
if(!msalApp||!account)throw{code:'login'};
try{const r=await msalApp.acquireTokenSilent({scopes:SCOPES,account});if(auth!=='ok'){auth='ok';renderBanner()}return r.accessToken}
catch(e){if((window.msal&&e instanceof msal.InteractionRequiredAuthError)||/interaction_required|login_required|consent_required|no_tokens_found|monitor_window_timeout|token_renewal/i.test(String(e.errorCode||e.message))){auth='erneuern';renderBanner();throw{code:'login'}}throw{code:'net'}}}
function login(){persist();if(!msalApp){toast('Microsoft-Verbindung ist noch nicht eingerichtet');return}
const p=account?msalApp.acquireTokenRedirect({scopes:SCOPES,account}):msalApp.loginRedirect({scopes:SCOPES,prompt:'select_account'});
p&&p.catch&&p.catch(e=>toast('Anmeldung nicht möglich: '+(e.errorCode||e.message||e)))}
function logout(){if(msalApp&&account)msalApp.logoutRedirect({account,postLogoutRedirectUri:redirectUri()})}

/* ---------- OneDrive (Microsoft Graph) ---------- */
const G='https://graph.microsoft.com/v1.0';
const enc=p=>p.split('/').filter(Boolean).map(encodeURIComponent).join('/');
const pathUrl=(p,s)=>s?`/me/drive/root:/${enc(p)}:${s}`:`/me/drive/root:/${enc(p)}`;
async function gfetch(u,opt={}){const t=await token();let r;
try{r=await fetch(u.startsWith('http')?u:G+u,Object.assign({},opt,{headers:Object.assign({Authorization:'Bearer '+t},opt.headers||{})}))}catch(e){throw{code:'net'}}
if(r.status===401){auth='erneuern';renderBanner();throw{code:'login'}}
if(r.status===429||r.status===503){throw{code:'net'}}
return r}
/* Dateien lesen nur über die downloadUrl: /content leitet um, was der Browser mit Anmeldung nicht zulässt */
async function readText(p){const r=await gfetch(pathUrl(p));if(r.status===404)return null;if(!r.ok)throw{code:'graph',status:r.status};
const it=await r.json();const dl=it['@microsoft.graph.downloadUrl'];if(!dl)return null;let x;try{x=await fetch(dl)}catch(e){throw{code:'net'}}return x.ok?x.text():null}
async function listChildren(p){let u=pathUrl(p,'/children?$top=200');const out=[];
while(u){const r=await gfetch(u);if(r.status===404)return null;if(!r.ok)throw{code:'graph',status:r.status};const j=await r.json();out.push(...j.value);u=j['@odata.nextLink']||null}return out}
async function putFile(p,blob,type){const r=await gfetch(pathUrl(p,'/content?@microsoft.graph.conflictBehavior=replace'),{method:'PUT',headers:{'Content-Type':type||'application/octet-stream'},body:blob});
if(!r.ok)throw{code:'graph',status:r.status};return r.json()}
const okFolders=new Set();
async function ensureFolder(p){p=p.split('/').filter(Boolean).join('/');if(!p||okFolders.has(p))return;
const r=await gfetch(pathUrl(p));if(r.ok){okFolders.add(p);return}if(r.status!==404)throw{code:'graph',status:r.status};
const i=p.lastIndexOf('/'),parent=i<0?'':p.slice(0,i),name=p.slice(i+1);if(parent)await ensureFolder(parent);
const c=await gfetch(parent?pathUrl(parent,'/children'):'/me/drive/root/children',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,folder:{},'@microsoft.graph.conflictBehavior':'fail'})});
if(!c.ok&&c.status!==409)throw{code:'graph',status:c.status};okFolders.add(p)}
const ordersDir=()=>L.cfg.appPfad.replace(/\/+$/,'')+'/Einsaetze';
const online=()=>navigator.onLine!==false;

/* ---------- Abgleich der Aufträge ---------- */
let syncing=false,syncAgain=false,lastSync=0;
function setSync(s){if(s)sync=s;const t={ok:'Mit OneDrive abgeglichen',busy:'Gleicht ab…',offline:'Offline – auf dem iPad gesichert',lokal:'Nur auf diesem Gerät',login:'Anmeldung nötig',fehler:'OneDrive-Fehler'}[sync]||'';
const el=$('#sync');if(el){el.dataset.s=sync==='login'?'offline':sync==='fehler'?'fehler':sync;el.querySelector('span').textContent=t;el.title=t}}
async function syncAll(){
if(auth!=='ok'){setSync(auth==='aus'?'lokal':'login');return}
if(!online()){setSync('offline');return}
if(syncing){syncAgain=true;return}
syncing=true;setSync('busy');
try{
await ensureFolder(ordersDir());
for(const id of Object.keys(L.gone)){const r=await gfetch(pathUrl(ordersDir()+'/'+id+'.json'),{method:'DELETE'});if(r.ok||r.status===404){delete L.gone[id];delete L.meta[id]}}
for(const id of Object.keys(L.dirty))await pushOrder(id);
const items=await listChildren(ordersDir())||[];const seen=new Set();let changed=false;
for(const it of items){if(!it.file||!/\.json$/i.test(it.name))continue;const id=it.name.replace(/\.json$/i,'');seen.add(id);
if(L.dirty[id]||L.gone[id])continue;const m=L.meta[id];
if(!L.orders[id]||!m||m.mod!==it.lastModifiedDateTime){
let v;try{v=JSON.parse(await readText(ordersDir()+'/'+it.name))}catch(e){if(e&&e.code==='login')throw e;continue}
if(!v||typeof v!=='object')continue;L.orders[id]=norm(v,id);L.meta[id]={mod:it.lastModifiedDateTime};changed=true}}
for(const id of Object.keys(L.orders))if(L.meta[id]&&!seen.has(id)&&!L.dirty[id]){delete L.orders[id];delete L.meta[id];changed=true}
await pullSettings();
persist();lastSync=Date.now();setSync(Object.keys(L.dirty).length?'busy':'ok');
if(changed)softRender();
}catch(e){setSync(e&&e.code==='login'?'login':e&&e.code==='net'?'offline':'fehler');if(e&&e.code==='graph')console.warn('Graph',e.status)}
syncing=false;
if(syncAgain){syncAgain=false;setTimeout(syncAll,300)}else processOutbox()}
async function pushOrder(id){const o=L.orders[id];if(!o){delete L.dirty[id];return}const snap=stable(o);
const res=await putFile(ordersDir()+'/'+id+'.json',new Blob([snap],{type:'application/json'}),'application/json');
L.meta[id]={mod:res.lastModifiedDateTime};if(stable(L.orders[id])===snap)delete L.dirty[id];persist()}
let setT=null;
async function pullSettings(){try{const t=await readText(L.cfg.appPfad+'/einstellungen.json');if(t){const v=JSON.parse(t);if(v&&v.firma&&!L.firmaDirty)L.firma=Object.assign(L.firma,v.firma)}}catch(e){if(e&&e.code==='login')throw e}
if(L.firmaDirty){await putFile(L.cfg.appPfad+'/einstellungen.json',new Blob([JSON.stringify({firma:L.firma},null,2)]),'application/json');L.firmaDirty=false}}
const timers={};
function save(o,quick){o.geaendert=new Date().toISOString();L.orders[o.id]=o;L.dirty[o.id]=1;persist();clearTimeout(timers.s);
timers.s=setTimeout(syncAll,quick?100:1500);if(auth==='ok')setSync('busy')}
/* Nicht mitten im Tippen neu zeichnen */
function softRender(){const a=document.activeElement;if(view==='order'&&a&&a.matches&&a.matches('input,textarea,select'))return;if($('#ov').classList.contains('on'))return;render()}
addEventListener('online',()=>syncAll());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-lastSync>20000)syncAll()});
setInterval(()=>{if(document.visibilityState==='visible'&&(Object.keys(L.dirty).length||Date.now()-lastSync>90000))syncAll()},30000);

/* ---------- Kundenordner finden ---------- */
async function loadKunden(force){
if(!force&&L.kunden&&L.kunden.t&&Date.now()-L.kunden.t<10*60000)return L.kunden.list;
const items=await listChildren(L.cfg.kundenPfad);
L.kunden={t:Date.now(),list:(items||[]).filter(x=>x.folder).map(x=>({name:x.name,sub:x.folder.childCount||0}))};persist();return L.kunden.list}
function scoreKunden(o,list){const n=nrm(o.kunde.name),v=nrm(o.kunde.vorname),st=nrm(o.kunde.strasse).split(' ')[0],plz=nrm(o.kunde.plz);if(!n)return[];
return list.map(k=>{const t=' '+nrm(k.name)+' ';let s=0;if(t.includes(' '+n+' '))s+=4;if(v&&t.includes(' '+v+' '))s+=2;if(st&&st.length>2&&t.includes(' '+st))s+=2;if(plz&&t.includes(' '+plz+' '))s+=1;if(nrm(k.name).startsWith(n))s+=1;return{k,s}})
.filter(x=>x.s>=4).sort((a,b)=>b.s-a.s)}
const matchKunden=(o,list)=>scoreKunden(o,list).map(x=>x.k);
/* Vorschlag: eindeutiger Treffer -> dieser; mehrere ähnliche -> auswählen lassen; keiner -> neuer Ordner nach Muster */
async function suggestFolder(o){const base=L.cfg.kundenPfad;
try{const list=await loadKunden();const exact=list.find(k=>nrm(k.name)===nrm(folderName(o)));if(exact)return{path:base+'/'+exact.name,auto:true,many:false};
const m=scoreKunden(o,list);
if(m.length===1||(m.length>1&&m[0].s>=6&&m[0].s-m[1].s>=2))return{path:base+'/'+m[0].k.name,auto:true,many:false};
if(m.length>1)return{path:'',many:true}}catch(e){if(e&&e.code==='login')throw e}
return{path:base+'/'+folderName(o),auto:true,neu:true,many:false}}

/* ---------- Ablage-Warteschlange (lädt hoch, sobald Internet da ist) ---------- */
let outBusy=false;
async function refreshOutSum(){const all=await idb.all('out');outSum={};for(const[,v]of all){(outSum[v.oid]=outSum[v.oid]||[]).push(v.label)}}
async function outAdd(item){await idb.put(item.key,item,'out')}
async function processOutbox(){
if(outBusy||auth!=='ok'||!online())return;outBusy=true;
try{const all=(await idb.all('out')).sort((a,b)=>a[1].t-b[1].t);
for(const[k,v]of all){const dir=v.path.slice(0,v.path.lastIndexOf('/'));await ensureFolder(dir);await putFile(v.path,v.blob,v.type);await idb.del(k,'out');
const o=L.orders[v.oid];if(o&&o.ablage){o.ablage.ok=(o.ablage.ok||0)+1;if(o.ablage.ok>=o.ablage.n){o.ablage.status='fertig';o.ablage.fertig=new Date().toISOString()}save(o)}
await refreshOutSum();if(view==='order'&&curId===v.oid&&tab==='rapport')softRender()}
}catch(e){if(e&&e.code==='graph')toast('Ablage in OneDrive fehlgeschlagen ('+e.status+')')}
outBusy=false;await refreshOutSum();if(view==='list')softRender()}
async function ablegen(o,pdfBlob){
if(!o.ordner){const s=auth==='ok'&&online()?await suggestFolder(o).catch(()=>null):null;
if(s&&s.many){await new Promise(res=>pickFolder(o,res));if(!o.ordner)return toast('Kein Ordner gewählt – Ablage später im Reiter Rapport')}
else o.ordner=(s&&s.path)||L.cfg.kundenPfad+'/'+folderName(o)}
const all=await idb.all('out');for(const[k,v]of all)if(v.oid===o.id)await idb.del(k,'out');
const t=Date.now();let n=0;
await outAdd({key:o.id+'|pdf',oid:o.id,t:t,path:o.ordner+'/'+pdfName(o),blob:pdfBlob,type:'application/pdf',label:pdfName(o)});n++;
const cnt={vorher:0,nachher:0};
for(const f of o.fotos){cnt[f.typ]=(cnt[f.typ]||0)+1;const b=await fotoBlob(f);if(!b)continue;const name=`${o.datum} ${nameVn(o)} ${f.typ} ${cnt[f.typ]}.jpg`;
await outAdd({key:o.id+'|'+f.id,oid:o.id,t:t+n,path:o.ordner+'/'+name,blob:b,type:'image/jpeg',label:name});n++}
o.ablage={status:'wartet',n,ok:0,zeit:new Date().toISOString()};save(o,true);await refreshOutSum();render();
if(auth!=='ok')toast('Gespeichert – wird nach der Microsoft-Anmeldung abgelegt');else if(!online())toast('Gespeichert – wird hochgeladen, sobald Internet da ist');
processOutbox()}

/* ---------- Fotos ---------- */
function shrink(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file);const im=new Image();
im.onload=()=>{const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');
c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
c.toBlob(b=>b?res(b):rej(new Error('leer')),'image/jpeg',.82)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Bildformat'))};im.src=u})}
async function fotoBlob(f){return await idb.get(f.id)}
async function addPhotos(files){const o=cur();if(!o)return;let n=0;
for(const file of files){try{const blob=await shrink(file);const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
await idb.put(id,blob);urls[id]=URL.createObjectURL(blob);o.fotos.push({id,typ:L.ui.fotoTyp,t:new Date().toISOString()});n++;save(o);render()}catch(e){toast('Foto konnte nicht gelesen werden')}}
if(n)toast(n===1?'Foto hinzugefügt':n+' Fotos hinzugefügt')}
function fillImgs(){document.querySelectorAll('img[data-foto]').forEach(async im=>{const id=im.dataset.foto;if(urls[id]){im.src=urls[id];return}
const b=await idb.get(id);if(b){urls[id]=URL.createObjectURL(b);im.src=urls[id]}else im.alt='Foto nur auf dem Aufnahme-Gerät'})}

/* ---------- Ansicht: Kopf + Liste ---------- */
function renderHeader(){
const right=`<div class="sync" id="sync"><span></span><i></i></div>`;
if(view==='list'){$('#hd').innerHTML=`<div class="wrap bar"><button class="ib" data-act="settings" aria-label="Einstellungen"><img class="logo" src="logo.png" alt="AC Corso Glas-Duschen"></button><h1>Einsätze</h1>${right}</div>`}
else{const o=cur();const tabs=[['einsatz','Einsatz'],['aufwand','Aufwand'],['arbeiten','Arbeiten'],['fotos',`Fotos (${o.fotos.length})`],['rapport','Rapport']];
$('#hd').innerHTML=`<div class="wrap bar"><button class="ib" data-act="back" aria-label="Zurück">${IC.back}</button><h1>${esc(o.nr||'Neuer Einsatz')}<small>${esc(nameVn(o))}</small></h1>${right}</div>
<div class="wrap tabs" role="tablist">${tabs.map(([k,t])=>`<button role="tab" data-act="tab" data-v="${k}" aria-selected="${tab===k}">${esc(t)}</button>`).join('')}</div>`}
setSync()}
function bannerHtml(){const wait=Object.values(outSum).reduce((a,b)=>a+b.length,0);let h='';
if(auth==='aus')h+=`<div class="banner"><p><b>Nur auf diesem Gerät.</b> Die Verbindung zu OneDrive ist noch nicht eingerichtet.</p></div>`;
else if(auth==='abgemeldet')h+=`<div class="banner"><p><b>Mit Microsoft anmelden</b>, damit Aufträge und Rapporte mit OneDrive abgeglichen werden.</p><button class="btn" data-act="login">Anmelden</button></div>`;
else if(auth==='erneuern')h+=`<div class="banner warn2"><p><b>Anmeldung abgelaufen.</b> Alles ist auf dem iPad gesichert. Kurz neu anmelden, dann wird abgeglichen.</p><button class="btn" data-act="login">Neu anmelden</button></div>`;
if(wait)h+=`<div class="banner warn2"><p>${wait} ${wait===1?'Datei wartet':'Dateien warten'} auf die Ablage in OneDrive.</p>${auth==='ok'&&online()?'<button class="btn plain" data-act="retryOut">Jetzt hochladen</button>':''}</div>`;
return h}
function renderBanner(){const b=$('#banner');if(b)b.innerHTML=bannerHtml();setSync()}
function renderList(){
const today=iso(new Date());const q=(L.ui.q||'').toLowerCase().trim();
let list=Object.values(L.orders).filter(o=>L.ui.filter==='alle'||o.status===L.ui.filter);
if(L.ui.day)list=list.filter(o=>o.datum===L.ui.day);
if(q)list=list.filter(o=>[o.nr,o.auftragsnr,o.kunde.name,o.kunde.vorname,o.kunde.ort,o.kunde.strasse,o.beschreibung,o.modell,o.hersteller].join(' ').toLowerCase().includes(q));
const desc=L.ui.filter==='abgeschlossen';
list.sort((a,b)=>((a.datum||'9')+(a.zeitVon||'99')).localeCompare((b.datum||'9')+(b.zeitVon||'99'))*(desc?-1:1));
const groups=[];for(const o of list){const g=groups[groups.length-1];if(g&&g.d===o.datum)g.l.push(o);else groups.push({d:o.datum,l:[o]})}
const dayLbl=L.ui.day?(L.ui.day===today?'Heute, ':'')+dLong(L.ui.day):'Alle Tage';
const counts={offen:0,abgeschlossen:0};for(const o of Object.values(L.orders))counts[o.status]=(counts[o.status]||0)+1;
$('#main').innerHTML=`<div id="banner">${bannerHtml()}</div>
<div class="tools"><label class="search" aria-label="Suchen">${IC.search}<input id="q" type="search" placeholder="Name, Ort, Nummer, Modell…" value="${esc(L.ui.q||'')}"></label>
<div class="seg" role="group" aria-label="Status">${[['offen',`Offen (${counts.offen})`],['abgeschlossen','Abgeschlossen'],['alle','Alle']].map(([k,t])=>`<button data-act="filter" data-v="${k}" aria-pressed="${L.ui.filter===k}">${t}</button>`).join('')}</div></div>
<div class="days"><button class="sq" data-act="day" data-v="-1" aria-label="Vorheriger Tag">${IC.l}</button><button class="sq" data-act="day" data-v="1" aria-label="Nächster Tag">${IC.r}</button>
<span class="lbl">${esc(dayLbl)}</span><button class="chip" data-act="today" aria-pressed="${L.ui.day===today}">Heute</button><button class="chip" data-act="allDays" aria-pressed="${!L.ui.day}">Alle Tage</button>${auth==='ok'?`<button class="sq" data-act="sync" aria-label="Mit OneDrive abgleichen">${IC.sync}</button>`:''}</div>
${groups.length?groups.map(g=>`<div class="grp ${g.d&&g.d<today&&L.ui.filter==='offen'?'late':''}">${g.d===today?'Heute · ':''}${esc(dLong(g.d))}${g.d&&g.d<today&&L.ui.filter==='offen'?' · überfällig':''}</div>${g.l.map(card).join('')}`).join('')
:`<div class="empty">${Object.keys(L.orders).length?'Keine Einsätze für diese Auswahl.':'Noch keine Einsätze.<br>Leiten Sie Claude eine Auftrags-Mail weiter, oder tippen Sie unten auf „Neuer Einsatz“.'}</div>`}
${Object.keys(L.orders).some(id=>id.startsWith('demo-'))?'<p class="sample">Einsätze mit Nummer „Beispiel“ sind erfundene Musterdaten zum Ausprobieren.</p>':''}
<button class="fab" data-act="new">+ Neuer Einsatz</button>`}
function card(o){const done=o.status==='abgeschlossen';const adr=[o.kunde.strasse,clean(`${o.kunde.plz} ${o.kunde.ort}`)].filter(Boolean).join(', ');
const wait=(outSum[o.id]||[]).length;
return`<button class="card ${done?'done':''}" data-act="open" data-id="${esc(o.id)}"><span class="kind">${esc(short(o.art))}</span>
<span class="mid"><span class="meta">${esc(o.nr||'ohne Nr.')}${o.auftragsnr?' · M: '+esc(o.auftragsnr):''}${o.hersteller?' · '+esc(o.hersteller):''}</span><b>${esc(nameVn(o))}</b>
<span class="desc">${esc(o.beschreibung||o.modell||'')}</span><span class="ort">${esc(adr)}</span>${done?`<span class="ok">✓ abgeschlossen${o.abgeschlossen&&!o.abgeschlossen.mitUnterschrift?' (ohne Unterschrift)':''}${wait?' · Ablage ausstehend':o.ablage&&o.ablage.status==='fertig'?' · in OneDrive':''}</span>`:''}<span class="dur">${durTxt(o.zeitVon,o.zeitBis)}</span></span>
<span class="time"><span>${esc(o.zeitVon||'–:–')}</span><i></i><span>${esc(o.zeitBis||'')}</span></span></button>`}

/* ---------- Ansicht: Einsatz ---------- */
const kv=(k,v)=>v?`<div class="kv"><span>${k}</span><div>${v}</div></div>`:'';
const inp=(f,lbl,v,attr='')=>`<label>${lbl}<input data-f="${f}" value="${esc(v)}" ${attr}></label>`;
function tabEinsatz(o){
if(edit)return`<div class="form">
<label>Auftragsart<select data-f="art">${ARTEN.map(([a])=>`<option ${o.art===a?'selected':''}>${a}</option>`).join('')}</select></label>
${inp('nr','Einsatz-Nr.',o.nr,'placeholder="z. B. 2026-014"')}
${inp('datum','Datum',o.datum,'type="date"')}
<div class="row" style="gap:12px">${inp('zeitVon','Zeit von',o.zeitVon,'type="time"')}${inp('zeitBis','bis',o.zeitBis,'type="time"')}</div>
<h2 class="full">Kunde / Objektadresse</h2>
${inp('kunde.name','Name',o.kunde.name,'autocomplete="off"')}${inp('kunde.vorname','Vorname',o.kunde.vorname,'autocomplete="off"')}
<div class="full">${inp('kunde.strasse','Strasse, Nr.',o.kunde.strasse,'autocomplete="off"')}</div>
${inp('kunde.plz','PLZ',o.kunde.plz,'inputmode="numeric" autocomplete="off"')}${inp('kunde.ort','Ort',o.kunde.ort,'autocomplete="off"')}
${inp('kunde.tel','Telefon',o.kunde.tel,'type="tel" autocomplete="off"')}${inp('kunde.email','E-Mail',o.kunde.email,'type="email" autocomplete="off"')}
<div class="full">${inp('kontakt','Kontaktperson vor Ort',o.kontakt,'placeholder="falls nicht der Kunde selbst"')}</div>
<h2 class="full">Auftrag</h2>
${inp('auftragsnr','Auftragsnummer',o.auftragsnr)}${inp('hersteller','Hersteller / Auftraggeber',o.hersteller,'placeholder="leer = Direktauftrag"')}
<div class="full">${inp('modell','Modell der Duschkabine',o.modell)}</div>
<label class="full">Auftrag – Beschreibung<textarea data-f="beschreibung">${esc(o.beschreibung)}</textarea></label>
<label class="full">Auftrag – Anweisungen<textarea data-f="anweisungen">${esc(o.anweisungen)}</textarea></label>
<div class="full row"><button class="btn" data-act="edit">Fertig</button><span class="grow"></span><button class="btn ghost" data-act="delOrder">${IC.x} Einsatz löschen</button></div></div>`;
const k=o.kunde,adr=[k.strasse,clean(`${k.plz} ${k.ort}`)].filter(Boolean);
const map=adr.length?`<a href="https://maps.apple.com/?q=${encodeURIComponent(adr.join(', '))}" target="_blank" rel="noopener">${esc(adr.join(', '))}</a>`:'';
const tel=k.tel?`<a href="tel:${esc(k.tel.replace(/[^\d+]/g,''))}">${esc(k.tel)}</a>`:'';
const mail=k.email?`<a href="mailto:${esc(k.email)}">${esc(k.email)}</a>`:'';
return`<div class="info"><div><h2>Kunde / Objektadresse</h2>${kv('Name',esc(full(o))||'–')}${kv('Adresse',map)}${kv('Telefon',tel)}${kv('E-Mail',mail)}${kv('Kontaktperson',esc(o.kontakt))}</div>
<div><h2>Einsatz</h2>${kv('Auftragsart',esc(o.art))}${kv('Termin',esc(dLong(o.datum))+(o.zeitVon?`, ${esc(o.zeitVon)}–${esc(o.zeitBis)}`:''))}${kv('Einsatz-Nr.',esc(o.nr))}${kv('Auftragsnummer',esc(o.auftragsnr))}${kv('Hersteller',esc(o.hersteller)||'Direktauftrag')}${kv('Modell',esc(o.modell))}</div></div>
<hr class="rule"><h2>Auftrag – Beschreibung</h2><p class="txt">${esc(o.beschreibung)||'<span class="mut">–</span>'}</p>
<h2>Auftrag – Anweisungen</h2><p class="txt">${esc(o.anweisungen)||'<span class="mut">–</span>'}</p>
<div class="row" style="margin-top:24px"><button class="btn" data-act="edit">Einsatzdaten bearbeiten</button><button class="btn plain" data-act="tab" data-v="aufwand">Weiter zu Aufwand</button></div>`}
function tabAufwand(o){const a=o.aufwand,c=calc(o);
const step=(f,vals)=>`<div class="steps">${vals.map(v=>`<button class="chip" data-act="set" data-f="${f}" data-v="${v}" aria-pressed="${String(a[f.split('.')[1]])===String(v)}">${v} Min.</button>`).join('')}</div>`;
return`<h2>Arbeitszeit</h2><div class="times">
<div class="tbox"><label for="t1">Ankunft beim Kunden</label><div class="row"><input id="t1" type="time" data-f="aufwand.ankunft" value="${esc(a.ankunft)}"><button class="btn" data-act="now" data-f="aufwand.ankunft">Jetzt</button></div></div>
<div class="tbox"><label for="t2">Fertig (Rapport)</label><div class="row"><input id="t2" type="time" data-f="aufwand.ende" value="${esc(a.ende)}"><button class="btn" data-act="now" data-f="aufwand.ende">Jetzt</button></div></div>
<div class="tbox"><label for="t3">Pause (Minuten)</label><input id="t3" inputmode="numeric" data-f="aufwand.pause" value="${esc(a.pause)}" placeholder="0">${step('aufwand.pause',[0,15,30])}</div>
<div class="tbox"><label for="t4">Anfahrt (Minuten)</label><input id="t4" inputmode="numeric" data-f="aufwand.anfahrt" value="${esc(a.anfahrt)}" placeholder="0">${step('aufwand.anfahrt',[15,30,45,60])}</div></div>
<div class="total" id="total">${totalHtml(c)}</div>
<p class="note">Arbeitszeit = Fertig − Ankunft − Pause, auf Viertelstunden gerundet (z. B. 09:00–09:30 = 0,50 h).</p>
<div class="row" style="margin-top:18px"><button class="btn plain" data-act="tab" data-v="arbeiten">Weiter zu Arbeiten</button></div>`}
const totalHtml=c=>`<div><span>Arbeitszeit</span><b>${hf(c.arbH)}</b></div><div><span>Anfahrt</span><b>${hf(c.anfH)}</b></div><div><span>Total</span><b>${hf(c.tot)}</b></div>`;
function tabArbeiten(o){const g=o.glas;
const mats=[...new Map(Object.values(L.orders).flatMap(x=>x.material).filter(m=>m.bez).map(m=>[m.bez,m])).values()];
return`<h2>Lösung</h2><div class="opts">${LOES.map(x=>`<button class="opt" data-act="pick" data-f="loesung" data-v="${esc(x)}" aria-pressed="${o.loesung===x}">${SHAPE[x]}${esc(x)}</button>`).join('')}</div>
<h2>Tätigkeiten <span class="mut" style="font:400 15px 'Source Sans 3',sans-serif">– steht im Rapport</span></h2><textarea data-f="taetigkeiten" placeholder="Was wurde gemacht?" style="min-height:140px">${esc(o.taetigkeiten)}</textarea>
<h2>Glas &amp; Beschläge</h2><div class="form">
<label>Glasart<input data-f="glas.art" list="glasL" value="${esc(g.art)}"></label>
<label>Dicke<input data-f="glas.dicke" list="dickeL" value="${esc(g.dicke)}"></label>
<label>Masse<input data-f="glas.masse" value="${esc(g.masse)}" placeholder="z. B. 800 × 2000 mm"></label>
<label>Silikon<input data-f="glas.silikon" list="silL" value="${esc(g.silikon)}"></label>
<label class="full">Beschläge<input data-f="glas.beschlaege" value="${esc(g.beschlaege)}" placeholder="z. B. Pendeltürband, Stabilisator, Griff"></label></div>
<h2>Material</h2><div class="lines"><div class="lh"><span>Art.-Nr.</span><span>Bezeichnung</span><span>Menge</span><span></span></div>
${o.material.map((m,i)=>`<div class="li"><input data-f="material.${i}.nr" value="${esc(m.nr)}" aria-label="Artikelnummer"><input data-f="material.${i}.bez" list="matL" value="${esc(m.bez)}" aria-label="Bezeichnung"><input data-f="material.${i}.menge" inputmode="decimal" value="${esc(m.menge)}" aria-label="Menge"><button class="del" data-act="delRow" data-f="material" data-v="${i}" aria-label="Zeile löschen">${IC.x}</button></div>`).join('')}</div>
<button class="add" data-act="addMat">+ Material hinzufügen</button>
<h2>Dienstleistungen</h2><div class="opts">${DIENST.map(x=>`<button class="chip" data-act="addDienst" data-v="${esc(x)}">+ ${esc(x)}</button>`).join('')}</div>
<div class="lines dl" style="margin-top:14px"><div class="lh"><span>Bezeichnung</span><span>Menge</span><span></span></div>
${o.dienst.map((m,i)=>`<div class="li"><input data-f="dienst.${i}.bez" value="${esc(m.bez)}" aria-label="Bezeichnung"><input data-f="dienst.${i}.menge" inputmode="decimal" value="${esc(m.menge)}" aria-label="Menge"><button class="del" data-act="delRow" data-f="dienst" data-v="${i}" aria-label="Zeile löschen">${IC.x}</button></div>`).join('')}</div>
<button class="add" data-act="addDienst" data-v="">+ Andere Dienstleistung</button>
<h2>Bezahlung</h2><div class="opts">${ZAHL.map(x=>`<button class="opt" data-act="pick" data-f="bezahlung" data-v="${x}" aria-pressed="${o.bezahlung===x}">${x}</button>`).join('')}</div>
<div class="intern"><h2>Bemerkung – intern</h2><p class="note" style="margin:0 0 8px">Erscheint nicht im Rapport für den Kunden.</p><textarea data-f="bemerkung" placeholder="z. B. Wand nicht im Lot, Nachbestellung nötig…">${esc(o.bemerkung)}</textarea></div>
<datalist id="matL">${mats.map(m=>`<option value="${esc(m.bez)}"></option>`).join('')}</datalist>
<datalist id="glasL">${GLAS.map(x=>`<option value="${x}"></option>`).join('')}</datalist>
<datalist id="dickeL">${DICKE.map(x=>`<option value="${x}"></option>`).join('')}</datalist>
<datalist id="silL">${SILIKON.map(x=>`<option value="${x}"></option>`).join('')}</datalist>
<div class="row" style="margin-top:18px"><button class="btn plain" data-act="tab" data-v="fotos">Weiter zu Fotos</button></div>`}
function tabFotos(o){
return`<h2>Fotos vorher / nachher</h2><div class="row"><span>Neue Fotos als:</span><div class="seg">${['vorher','nachher'].map(t=>`<button data-act="fotoTyp" data-v="${t}" aria-pressed="${L.ui.fotoTyp===t}">${t==='vorher'?'Vorher':'Nachher'}</button>`).join('')}</div></div>
<div class="picks"><button class="btn big" data-act="cam">${IC.cam} Foto aufnehmen</button><button class="btn big ghost" data-act="gal">${IC.gal} Aus Galerie wählen</button></div>
${o.fotos.length?`<div class="photos">${o.fotos.map((f,i)=>`<div class="ph"><img data-foto="${esc(f.id)}" alt="${f.typ==='nachher'?'Nachher':'Vorher'}-Foto ${i+1}">
<div class="row"><div class="seg">${['vorher','nachher'].map(t=>`<button data-act="fotoSet" data-i="${i}" data-v="${t}" aria-pressed="${f.typ===t}">${t==='vorher'?'Vorher':'Nachher'}</button>`).join('')}</div><span class="grow"></span><button class="del" data-act="delFoto" data-v="${i}" aria-label="Foto löschen">${IC.x}</button></div></div>`).join('')}</div>`:'<div class="empty">Noch keine Fotos. Zuerst „Vorher“ fotografieren, nach der Arbeit auf „Nachher“ umstellen.</div>'}
<p class="note">Die Fotos bleiben auf diesem iPad und werden beim Abschliessen in den Kundenordner in OneDrive gelegt.</p>
<div class="row" style="margin-top:18px"><button class="btn plain" data-act="tab" data-v="rapport">Weiter zum Rapport</button></div>`}
function missing(o){const m=[];const a=o.aufwand;if(!a.ankunft||!a.ende)m.push('Arbeitszeit (Ankunft und Fertig)');if(!o.taetigkeiten.trim())m.push('Tätigkeiten');if(!o.loesung)m.push('Lösung');if(!o.bezahlung)m.push('Bezahlung');if(!o.fotos.some(f=>f.typ==='nachher'))m.push('Nachher-Foto');if(!o.kunde.name)m.push('Kundenname');return m}
function folderBox(o){const f=o.ordner;const shown=f?f.split('/').slice(-2).join(' / '):'';
return`<div class="mut">Ablage in OneDrive</div><div class="folder"><code id="fold">${f?esc(shown):(auth==='ok'?'wird gesucht…':esc(L.cfg.kundenPfad+' / '+folderName(o)))}</code>${auth==='ok'?'<button class="btn plain" data-act="pickFolder">Ordner ändern</button>':''}</div>`}
function tabRapport(o){const c=calc(o),done=o.status==='abgeschlossen',miss=missing(o);
const sum=`<div class="sum">${kv('Kunde',esc(full(o))+(o.kunde.strasse?'<br>'+esc(o.kunde.strasse)+', '+esc(clean(o.kunde.plz+' '+o.kunde.ort)):''))}
${kv('Auftrag',esc(o.art)+(o.modell?' · '+esc(o.modell):''))}${kv('Lösung',esc(o.loesung))}
${kv('Arbeitszeit',(o.aufwand.ankunft?esc(o.aufwand.ankunft)+'–'+esc(o.aufwand.ende)+' · ':'')+hf(c.arbH)+(c.anfH?' + Anfahrt '+hf(c.anfH):''))}
${kv('Tätigkeiten','<span class="txt">'+esc(o.taetigkeiten)+'</span>')}
${kv('Glas',esc([o.glas.art,o.glas.dicke,o.glas.masse].filter(Boolean).join(', ')))}${kv('Beschläge',esc(o.glas.beschlaege))}${kv('Silikon',esc(o.glas.silikon))}
${kv('Material',o.material.filter(m=>m.bez||m.nr).map(m=>`${esc(m.menge||1)} × ${esc(m.bez)}${m.nr?' ('+esc(m.nr)+')':''}`).join('<br>'))}
${kv('Dienstleistungen',o.dienst.filter(m=>m.bez).map(m=>`${esc(m.menge||1)} × ${esc(m.bez)}`).join('<br>'))}
${kv('Bezahlung',esc(o.bezahlung))}${kv('Fotos',o.fotos.length?`${o.fotos.filter(f=>f.typ==='vorher').length} vorher, ${o.fotos.filter(f=>f.typ==='nachher').length} nachher`:'')}</div>`;
if(done){const ab=o.abgeschlossen||{};const zt=ab.zeit?new Date(ab.zeit):null;const wait=outSum[o.id]||[];const a=o.ablage;
const st=!a?'<p class="mut">Noch nicht abgelegt.</p>':wait.length?`<div class="upl">${wait.map(x=>`<div><i></i>${esc(x)}</div>`).join('')}</div><p class="note">${auth!=='ok'?'Wartet auf die Microsoft-Anmeldung.':!online()?'Wartet auf Internet – wird automatisch hochgeladen.':'Wird hochgeladen…'}</p>`
:`<div class="upl"><div class="ok"><i></i>${a.n} ${a.n===1?'Datei':'Dateien'} in OneDrive abgelegt${a.fertig?', '+dShort(iso(new Date(a.fertig))):''}</div></div>`;
return`<div class="donebox"><h2>✓ Rapport abgeschlossen</h2><p style="margin:0 0 8px">${zt?`Am ${dShort(iso(zt))} um ${pad(zt.getHours())}:${pad(zt.getMinutes())}, `:''}${ab.mitUnterschrift?'mit Unterschrift':'ohne Unterschrift'}.</p>
${folderBox(o)}<div class="mut">Dateiname</div><p style="margin:2px 0 10px;font-weight:600">${esc(pdfName(o))}</p>${st}
<div class="row" style="margin-top:10px"><button class="btn big" data-act="reablage">${IC.cloud} ${a?'Erneut in OneDrive ablegen':'In OneDrive ablegen'}</button><button class="btn big ghost" data-act="sharePdf">${IC.doc} PDF teilen / ansehen</button></div></div>
${o.unterschrift?`<h2>Unterschrift</h2><img class="sigimg" src="${esc(o.unterschrift.png)}" alt="Unterschrift"><p class="mut">${esc(o.unterschrift.name)}</p>`:''}
<h2>Zusammenfassung</h2>${sum}
<div class="row" style="margin-top:22px"><button class="btn ghost" data-act="reopen">Rapport wieder öffnen</button></div>`}
return`<h2>Zusammenfassung</h2>${sum}
${miss.length?`<div class="warn"><b>Noch nicht ausgefüllt:</b><ul>${miss.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
<h2>Abschliessen</h2>${folderBox(o)}<div class="row"><button class="btn big red" data-act="sign">${IC.pen} Mit Unterschrift abschliessen</button><button class="btn big ghost" data-act="noSign">Ohne Unterschrift abschliessen</button></div>
<p class="note">Danach wird das PDF erstellt und zusammen mit den Fotos im Kundenordner abgelegt.</p>`}
let folderLookup=null;
async function autoFolder(o){if(o.ordner||auth!=='ok'||!online()||folderLookup===o.id)return;folderLookup=o.id;
try{const s=await suggestFolder(o);const el=$('#fold');if(curId!==o.id)return;
if(s.many){if(el)el.textContent='Mehrere passende Ordner – bitte wählen'}else if(s.path){o.ordner=s.path;o.ordnerNeu=!!s.neu;save(o);if(el)el.textContent=s.path.split('/').slice(-2).join(' / ')+(s.neu?' (neu)':'')}}catch(e){const el=$('#fold');if(el)el.textContent=L.cfg.kundenPfad+' / '+folderName(o)}
folderLookup=null}
function renderOrder(){const o=cur();if(!o){view='list';return render()}
const closed=o.status==='abgeschlossen'&&tab!=='rapport';
const body={einsatz:tabEinsatz,aufwand:tabAufwand,arbeiten:tabArbeiten,fotos:tabFotos,rapport:tabRapport}[tab](o);
$('#main').innerHTML=(closed?`<div class="warn">Dieser Rapport ist abgeschlossen. Für Änderungen im Reiter „Rapport“ auf „Wieder öffnen“ tippen.</div>`:'')+`<fieldset ${closed?'disabled':''}>${body}</fieldset>`;
fillImgs();if(tab==='rapport')autoFolder(o)}
function render(){renderHeader();view==='list'?renderList():renderOrder();L.ui.view=view;L.ui.cur=curId;L.ui.tab=tab;persist()}

/* ---------- Ordnerwahl ---------- */
let pickDone=null,pickOpen={};
async function pickFolder(o,done){pickDone=done||null;pickOpen={};
modal(`<h2>Kundenordner wählen</h2><p class="mut">In „${esc(L.cfg.kundenPfad)}“. Passende Ordner stehen oben.</p><input id="pq" type="search" placeholder="Ordner suchen…" value="${esc(o.kunde.name)}"><div class="pick" id="plist"><p class="mut">Ordner werden geladen…</p></div>
<div class="row"><span class="grow"></span><button class="btn ghost" data-act="pickCancel">Abbrechen</button></div>`,'wide');
let list=[];try{list=await loadKunden(true)}catch(e){$('#plist').innerHTML='<p class="mut">OneDrive ist gerade nicht erreichbar.</p>';return}
const draw=async()=>{const q=nrm($('#pq').value);const hits=matchKunden(o,list).map(k=>k.name);
let rows=list.filter(k=>!q||nrm(k.name).includes(q));rows.sort((a,b)=>(hits.includes(b.name)-hits.includes(a.name))||a.name.localeCompare(b.name,'de'));rows=rows.slice(0,60);
const nf=folderName(o);let h=`<button class="new" data-act="pickSet" data-v="${esc(L.cfg.kundenPfad+'/'+nf)}">+ Neuer Ordner: <b>${esc(nf)}</b></button>`;
for(const k of rows){const p=L.cfg.kundenPfad+'/'+k.name;h+=`<button class="${hits.includes(k.name)?'hit':''}" data-act="pickSet" data-v="${esc(p)}"><b>${esc(k.name)}</b>${k.sub?`<small>${k.sub} Unterordner</small>`:''}</button>`;
if(k.sub&&pickOpen[p])for(const s of pickOpen[p])h+=`<button class="sub" data-act="pickSet" data-v="${esc(p+'/'+s)}">${esc(s)}</button>`;
if(k.sub&&!pickOpen[p])h+=`<button class="sub" data-act="pickSub" data-v="${esc(p)}">Unterordner anzeigen (z. B. Obj, …)</button>`}
$('#plist').innerHTML=h};
pickDraw=draw;$('#pq').addEventListener('input',draw);draw()}
let pickDraw=null;

/* ---------- Eingaben ---------- */
function setPath(o,p,v){const k=p.split('.');let t=o;for(let i=0;i<k.length-1;i++)t=t[k[i]];t[k[k.length-1]]=v}
function getPath(o,p){return p.split('.').reduce((t,k)=>t==null?t:t[k],o)}
$('#main').addEventListener('input',e=>{const el=e.target;
if(el.id==='q'){L.ui.q=el.value;persist();const pos=el.selectionStart;renderList();const q=$('#q');q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}return}
const f=el.dataset.f;if(!f||!cur())return;const o=cur();setPath(o,f,el.value);if(f.startsWith('kunde.')&&o.ordnerNeu){o.ordner='';o.ordnerNeu=false}save(o);
if(f.startsWith('aufwand.')){const t=$('#total');if(t)t.innerHTML=totalHtml(calc(o))}
if(f==='nr'||f==='kunde.name'||f==='kunde.vorname')renderHeader()});
$('#main').addEventListener('change',e=>{const el=e.target;const f=el.dataset.f;if(!f||!cur())return;const o=cur();
const m=/^material\.(\d+)\.nr$/.exec(f);if(m&&el.value){const known=Object.values(L.orders).flatMap(x=>x.material).find(x=>x.nr===el.value&&x.bez);const row=o.material[+m[1]];if(known&&row&&!row.bez){row.bez=known.bez;save(o);render()}}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const a=b.dataset.act,v=b.dataset.v,o=cur();
switch(a){
case'open':curId=b.dataset.id;view='order';tab=L.orders[curId].status==='abgeschlossen'?'rapport':'einsatz';edit=false;render();scrollTo(0,0);break;
case'back':view='list';edit=false;render();break;
case'tab':tab=v;edit=false;render();scrollTo(0,0);break;
case'filter':L.ui.filter=v;render();break;
case'day':{const d=parseD(L.ui.day)||new Date();d.setDate(d.getDate()+(+v));L.ui.day=iso(d);render();break}
case'today':L.ui.day=iso(new Date());render();break;
case'allDays':L.ui.day='';render();break;
case'sync':toast('Gleicht mit OneDrive ab…');L.kunden=null;syncAll();break;
case'login':login();break;
case'logout':ask('Abmelden?','Die Daten auf diesem iPad bleiben erhalten.','Abmelden',logout);break;
case'retryOut':processOutbox();break;
case'new':{const n=blank();const yr=new Date().getFullYear();const c=Object.values(L.orders).filter(x=>(x.nr||'').startsWith(yr+'-')).length;n.nr=`${yr}-${String(c+1).padStart(3,'0')}`;
L.orders[n.id]=n;save(n,true);curId=n.id;view='order';tab='einsatz';edit=true;render();setTimeout(()=>{const x=document.querySelector('[data-f="kunde.name"]');x&&x.focus()},50);break}
case'edit':edit=!edit;render();break;
case'delOrder':ask('Einsatz löschen?',`„${esc(nameVn(o))}“ mit allen Fotos wird auf diesem iPad und im Auftragsordner gelöscht. Bereits abgelegte Rapporte im Kundenordner bleiben erhalten.`,'Löschen',async()=>{
for(const f of o.fotos)idb.del(f.id);for(const[k,x]of await idb.all('out'))if(x.oid===o.id)await idb.del(k,'out');
delete L.orders[o.id];delete L.dirty[o.id];if(L.meta[o.id])L.gone[o.id]=1;persist();await refreshOutSum();view='list';render();syncAll();toast('Einsatz gelöscht')});break;
case'now':setPath(o,b.dataset.f,nowHM());save(o);render();break;
case'set':setPath(o,b.dataset.f,v);save(o);render();break;
case'pick':setPath(o,b.dataset.f,getPath(o,b.dataset.f)===v?'':v);save(o);render();break;
case'addMat':o.material.push({nr:'',bez:'',menge:'1'});save(o);render();{const r=document.querySelectorAll('[data-f$=".nr"]');r.length&&r[r.length-1].focus()}break;
case'addDienst':{if(v){const x=o.dienst.find(d=>d.bez===v);if(x)x.menge=String(num(x.menge)+1);else o.dienst.push({bez:v,menge:'1'})}else o.dienst.push({bez:'',menge:'1'});save(o);render();
if(!v){const r=document.querySelectorAll('[data-f^="dienst."][data-f$=".bez"]');r.length&&r[r.length-1].focus()}else toast(v+' hinzugefügt');break}
case'delRow':o[b.dataset.f].splice(+v,1);save(o);render();break;
case'fotoTyp':L.ui.fotoTyp=v;render();break;
case'fotoSet':o.fotos[+b.dataset.i].typ=v;save(o);render();break;
case'delFoto':ask('Foto löschen?','Das Foto wird aus diesem Einsatz entfernt.','Löschen',()=>{const f=o.fotos.splice(+v,1)[0];idb.del(f.id);save(o);render()});break;
case'cam':$('#camIn').click();break;
case'gal':$('#galIn').click();break;
case'sign':{const m=missing(o);if(m.length)ask('Trotzdem abschliessen?','Noch nicht ausgefüllt: '+m.join(', ')+'.','Weiter zur Unterschrift',signModal);else signModal();break}
case'noSign':ask('Ohne Unterschrift abschliessen?',(missing(o).length?'Noch nicht ausgefüllt: '+missing(o).join(', ')+'. ':'')+'Im PDF steht dann „Nicht unterschrieben“.','Abschliessen',()=>finish(null));break;
case'sigClear':sigClear&&sigClear();break;
case'sigSave':{const png=sigExport();const name=$('#sigName').value.trim();close();finish({png,name,zeit:new Date().toISOString()});break}
case'reopen':ask('Rapport wieder öffnen?','Der Einsatz wird wieder bearbeitbar.'+(o.unterschrift?' Die Unterschrift wird entfernt und muss neu eingeholt werden.':'')+' Bereits abgelegte Dateien in OneDrive bleiben, bis Sie erneut abschliessen.','Wieder öffnen',()=>{o.status='offen';o.unterschrift=null;o.abgeschlossen=null;save(o);render()});break;
case'reablage':{const blob=await pdfBlob(o);if(blob)await ablegen(o,blob);break}
case'sharePdf':sharePdf(o);break;
case'shareNow':close();shareNow(false);break;
case'pickFolder':pickFolder(o);break;
case'pickSub':{const p=v;try{const ch=await listChildren(p);pickOpen[p]=(ch||[]).filter(x=>x.folder).map(x=>x.name)}catch(_){pickOpen[p]=[]}pickDraw&&pickDraw();break}
case'pickSet':{o.ordner=v;o.ordnerNeu=false;save(o);const d=pickDone;pickDone=null;close();render();d&&d();break}
case'pickCancel':{const d=pickDone;pickDone=null;close();d&&d();break}
case'settings':settings();break;
case'saveSettings':{for(const k of['name','adresse','tel','email','web'])L.firma[k]=$('#fi-'+k).value.trim();L.firmaDirty=true;
const kp=$('#fi-kpfad').value.trim().replace(/^\/+|\/+$/g,'');if(kp&&kp!==L.cfg.kundenPfad){L.cfg.kundenPfad=kp;L.kunden=null}
persist();close();toast('Gespeichert');syncAll();break}
case'close':close();break;
case'ok':{const fn=okFn;okFn=null;close();fn&&fn();break}
}});
for(const id of['camIn','galIn'])$('#'+id).addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)addPhotos(fs)});

/* ---------- Dialoge ---------- */
let okFn=null,sigClear=null,sigExport=null;
function modal(html,cls){$('#dlg').className='dlg '+(cls||'');$('#dlg').innerHTML=html;$('#ov').classList.add('on')}
function close(){$('#ov').classList.remove('on');$('#dlg').innerHTML='';sigClear=sigExport=null;pickDraw=null}
function ask(t,txt,ok,fn){okFn=fn;modal(`<h2>${esc(t)}</h2><p>${txt}</p><div class="row"><span class="grow"></span><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn" data-act="ok">${esc(ok)}</button></div>`)}
let tt;function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2800)}
function settings(){const F=L.firma;const f=(k,l,ph)=>`<label>${l}<input id="fi-${k}" value="${esc(F[k])}" placeholder="${ph}"></label>`;
const acc=auth==='aus'?'<p>Die Verbindung zu Microsoft ist noch nicht eingerichtet (Anwendungs-ID fehlt in config.js).</p>'
:account?`<p>Angemeldet als <b>${esc(account.username||account.name||'')}</b>.</p><div class="row"><button class="btn plain" data-act="sync">Jetzt abgleichen</button><button class="btn ghost" data-act="logout">Abmelden</button></div>`
:'<p>Nicht angemeldet.</p><button class="btn" data-act="login">Mit Microsoft anmelden</button>';
modal(`<h2>Microsoft / OneDrive</h2>${acc}
<label style="margin-top:12px">Ordner mit allen Kundenordnern<input id="fi-kpfad" value="${esc(L.cfg.kundenPfad)}"></label>
<p class="note">Aufträge liegen in „${esc(ordersDir())}“.</p>
<h2>Firma für den Rapport-Kopf</h2><div class="form">${f('adresse','Adresse','Strasse, PLZ Ort')}${f('tel','Telefon','')}${f('email','E-Mail','')}${f('web','Webseite','')}<div class="full">${f('name','Firmenname (Fusszeile)','A. Corso Glas-Duschen')}</div></div>
<div class="row" style="margin-top:16px"><span class="grow"></span><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn" data-act="saveSettings">Speichern</button></div>`,'wide')}
function signModal(){const o=cur();
modal(`<h2>Unterschrift Kunde</h2><p class="mut">Mit dem Finger oder Stift im weissen Feld unterschreiben.</p><canvas id="sig"></canvas>
<label>Name des Unterzeichners<input id="sigName" value="${esc(full(o))}"></label>
<div class="row" style="margin-top:14px"><button class="btn ghost" data-act="sigClear">Löschen</button><span class="grow"></span><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn red" data-act="sigSave" id="sigSave" disabled>Speichern und abschliessen</button></div>`,'wide');
const c=$('#sig'),r=c.getBoundingClientRect(),k=window.devicePixelRatio||1;c.width=Math.round(r.width*k);c.height=Math.round(r.height*k);
const g=c.getContext('2d');g.scale(k,k);g.lineCap='round';g.lineJoin='round';g.strokeStyle='#101828';g.fillStyle='#101828';g.lineWidth=2.6;
let down=false,last=null;const pt=e=>{const bb=c.getBoundingClientRect();return{x:e.clientX-bb.left,y:e.clientY-bb.top}};
const mark=()=>{$('#sigSave').disabled=false};
c.onpointerdown=e=>{e.preventDefault();down=true;try{c.setPointerCapture(e.pointerId)}catch(_){}last=pt(e);g.beginPath();g.arc(last.x,last.y,1.3,0,7);g.fill();mark()};
c.onpointermove=e=>{if(!down)return;e.preventDefault();const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const ev of(evs.length?evs:[e])){const p=pt(ev);
g.lineWidth=e.pointerType==='pen'&&e.pressure?1.4+e.pressure*2.6:2.6;g.beginPath();g.moveTo(last.x,last.y);g.lineTo(p.x,p.y);g.stroke();last=p}};
c.onpointerup=c.onpointercancel=()=>{down=false};
sigClear=()=>{g.clearRect(0,0,c.width,c.height);$('#sigSave').disabled=true};
sigExport=()=>{const o2=document.createElement('canvas');o2.width=Math.round(r.width);o2.height=Math.round(r.height);o2.getContext('2d').drawImage(c,0,0,o2.width,o2.height);return o2.toDataURL('image/png')}}

/* ---------- Abschliessen und PDF ---------- */
async function finish(sig){const o=cur();o.unterschrift=sig;o.status='abgeschlossen';o.abgeschlossen={zeit:new Date().toISOString(),mitUnterschrift:!!sig};
if(!o.aufwand.ende)o.aufwand.ende=nowHM();
save(o,true);tab='rapport';render();scrollTo(0,0);const blob=await pdfBlob(o);if(blob)await ablegen(o,blob)}
async function pdfBlob(o){if(!window.jspdf){toast('PDF-Modul fehlt – App einmal mit Internet öffnen');return null}
try{toast('PDF wird erstellt…');return(await makePdf(o)).output('blob')}catch(e){console.error(e);toast('PDF-Fehler: '+(e&&e.message||e));return null}}
let shareFile=null;
async function sharePdf(o){const blob=await pdfBlob(o);if(!blob)return;shareFile=new File([blob],pdfName(o),{type:'application/pdf'});await shareNow(true)}
async function shareNow(first){const file=shareFile;if(!file)return;
try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:file.name});return}}
catch(e){if(e&&e.name==='AbortError')return;
/* Safari erlaubt Teilen nur direkt nach einem Tippen – das PDF ist jetzt fertig, also noch einmal tippen lassen */
if(first&&e&&e.name==='NotAllowedError'){modal(`<h2>PDF ist bereit</h2><p>${esc(file.name)}</p><div class="row"><span class="grow"></span><button class="btn ghost" data-act="close">Schliessen</button><button class="btn" data-act="shareNow">${IC.doc} Teilen / ansehen</button></div>`);return}}
const u=URL.createObjectURL(file);const w=window.open(u,'_blank');if(!w)location.href=u}
const loadImg=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src});
const b2u=b=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(b)});
let logoCache=null;
async function logoPng(){if(logoCache)return logoCache;try{const r=await fetch('logo.png');if(!r.ok)return null;const u=await b2u(await r.blob());const im=await loadImg(u);logoCache={u,r:im.naturalWidth/im.naturalHeight};return logoCache}catch(e){return null}}
async function makePdf(o){
const{jsPDF}=window.jspdf;const d=new jsPDF({unit:'mm',format:'a4'});const F=L.firma,c=calc(o);
const W=210,M=16,CW=W-2*M,BOT=278;let y=14;
const WINE=[14,95,134],RED=[62,166,200],GREY=[93,107,114],INK=[34,40,43],ROSE=[232,243,248];
const font=(s,w='normal',col=INK)=>{d.setFont('helvetica',w);d.setFontSize(s);d.setTextColor(...col)};
const need=h=>{if(y+h>BOT){d.addPage();y=16}};
const sec=t=>{need(16);y+=3;font(11.5,'bold',WINE);d.text(t,M,y);y+=2;d.setDrawColor(...RED);d.setLineWidth(.4);d.line(M,y,W-M,y);y+=5};
const para=t=>{font(10);for(const ln of d.splitTextToSize(String(t||'–'),CW)){need(5);d.text(ln,M,y);y+=4.7}};
const kvCol=(x,w,rows,y0)=>{let yy=y0;for(const[k,v]of rows){if(!v)continue;font(10);const ls=d.splitTextToSize(String(v),w-32);font(8.5,'normal',GREY);d.text(k,x,yy);font(10);d.text(ls,x+32,yy);yy+=ls.length*4.5+1.6}return yy};
const table=(head,rows,ws)=>{need(14);d.setFillColor(...ROSE);d.rect(M,y-4.2,CW,6.6,'F');font(9,'bold',WINE);let x=M+2;head.forEach((h,i)=>{d.text(h,i===head.length-1?M+CW-2:x,y,i===head.length-1?{align:'right'}:undefined);x+=ws[i]});y+=6.5;
for(const r of rows){font(10);const ls=d.splitTextToSize(String(r[1]||''),ws[1]-3);need(ls.length*4.5+2.5);x=M+2;r.forEach((v,i)=>{if(i===1)d.text(ls,x,y);else d.text(String(v||''),i===r.length-1?M+CW-2:x,y,i===r.length-1?{align:'right'}:undefined);x+=ws[i]});y+=ls.length*4.5+1.2;d.setDrawColor(220,232,238);d.setLineWidth(.2);d.line(M,y-2.6,W-M,y-2.6);y+=1.3}};
/* Kopf */
const lg=await logoPng();const LW=50,LH=lg?LW/lg.r:0;if(lg)d.addImage(lg.u,'PNG',M-2,y-4,LW,LH,'logo','FAST');
const ax=lg?M+LW+4:M;font(8.5,'normal',GREY);const fl=[F.adresse,[F.tel,F.email].filter(Boolean).join('  ·  '),F.web].filter(Boolean);
if(!lg){font(14,'bold');d.text(F.name||'A. Corso Glas-Duschen',M,y+4);font(8.5,'normal',GREY)}
fl.forEach((t,i)=>d.text(t,ax,(lg?y+LH-10:y+9)+i*3.8));
font(22,'bold',WINE);d.text('Rapport',W-M,y+5,{align:'right'});
font(9.5);d.text(`${o.art||''}  ·  ${dShort(o.datum)}`,W-M,y+10.5,{align:'right'});if(o.nr)d.text(`Einsatz ${o.nr}`,W-M,y+15,{align:'right'});
y+=Math.max(21,LH);d.setDrawColor(...RED);d.setLineWidth(.8);d.line(M,y,W-M,y);y+=8;
/* Kunde + Auftrag */
const k=o.kunde,half=(CW-8)/2;font(11.5,'bold',WINE);d.text('Kunde / Objekt',M,y);d.text('Auftrag',M+half+8,y);y+=6.5;
const y1=kvCol(M,half,[['Name',full(o)],['Adresse',[k.strasse,clean(k.plz+' '+k.ort)].filter(Boolean).join('\n')],['Telefon',k.tel],['E-Mail',k.email],['Kontakt',o.kontakt]],y);
const y2=kvCol(M+half+8,half,[['Auftragsart',o.art],['Datum',dLong(o.datum)],['Auftrags-Nr.',o.auftragsnr],['Hersteller',o.hersteller],['Modell',o.modell],['Lösung',o.loesung],['Bezahlung',o.bezahlung]],y);
y=Math.max(y1,y2)+1;
if(o.beschreibung){sec('Auftrag');para(o.beschreibung)}
sec('Arbeitszeit');need(16);
const cols=[['Ankunft',o.aufwand.ankunft||'–'],['Fertig',o.aufwand.ende||'–'],['Pause',num(o.aufwand.pause)?num(o.aufwand.pause)+' Min.':'–'],['Arbeitszeit',hf(c.arbH)],['Anfahrt',hf(c.anfH)],['Total',hf(c.tot)]];
const cw=CW/cols.length;cols.forEach(([l,v],i)=>{font(8.5,'normal',GREY);d.text(l,M+i*cw,y);font(i===5?12:11,i===5?'bold':'normal',i===5?WINE:INK);d.text(String(v),M+i*cw,y+5.5)});y+=11;
sec('Ausgeführte Arbeiten');para(o.taetigkeiten);
const g=o.glas;if(g.art||g.dicke||g.masse||g.beschlaege||g.silikon){sec('Glas & Beschläge');need(12);
const g1=kvCol(M,half,[['Glasart',g.art],['Dicke',g.dicke],['Masse',g.masse]],y),g2=kvCol(M+half+8,half,[['Beschläge',g.beschlaege],['Silikon',g.silikon]],y);y=Math.max(g1,g2)}
const mat=o.material.filter(m=>m.bez||m.nr),dn=o.dienst.filter(m=>m.bez);
if(mat.length||dn.length){sec(mat.length&&dn.length?'Material & Dienstleistungen':mat.length?'Material':'Dienstleistungen');
table(['Art.-Nr.','Bezeichnung','Menge'],[...mat.map(m=>[m.nr,m.bez,m.menge||'1']),...dn.map(m=>['',m.bez,m.menge||'1'])],[32,CW-58,26])}
/* Unterschrift */
need(40);sec('Bestätigung Kunde');
if(o.unterschrift&&o.unterschrift.png){try{const si=await loadImg(o.unterschrift.png);const sh=Math.min(21,72*si.naturalHeight/si.naturalWidth);d.addImage(o.unterschrift.png,'PNG',M,y-2,sh*si.naturalWidth/si.naturalHeight,sh,'sig','FAST')}catch(e){}
y+=20;d.setDrawColor(...GREY);d.setLineWidth(.3);d.line(M,y,M+80,y);y+=4.5;const z=new Date(o.unterschrift.zeit);
font(9,'normal',GREY);d.text(`${o.unterschrift.name||full(o)}, ${dShort(iso(z))} ${pad(z.getHours())}:${pad(z.getMinutes())}`,M,y);y+=6}
else{font(10,'italic',GREY);d.text('Nicht unterschrieben.',M,y);y+=7}
d.textEnd=y;
/* Fotos */
const fotos=[];for(const t of['vorher','nachher'])o.fotos.filter(f=>f.typ===t).forEach((f,i)=>fotos.push([f,(t==='vorher'?'Vorher ':'Nachher ')+(i+1)]));
if(fotos.length){d.addPage();y=16;sec('Fotos');const gap=5,fw=(CW-2*gap)/3,fh=fw*.75;let col=0;
for(const[f,lbl]of fotos){const b=await fotoBlob(f);if(col===0)need(fh+9);const x=M+col*(fw+gap);
if(b){try{const im=await loadImg(await b2u(b));const s=Math.min(fw/im.naturalWidth,fh/im.naturalHeight);const w=im.naturalWidth*s,h=im.naturalHeight*s;
const kk=Math.min(1,1000/Math.max(im.naturalWidth,im.naturalHeight));const cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*kk);cv.height=Math.round(im.naturalHeight*kk);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
d.setFillColor(240,246,249);d.rect(x,y,fw,fh,'F');d.addImage(cv.toDataURL('image/jpeg',.72),'JPEG',x+(fw-w)/2,y+(fh-h)/2,w,h,undefined,'FAST')}catch(e){}}
font(8.5,'normal',GREY);d.text(lbl,x,y+fh+4);col++;if(col===3){col=0;y+=fh+9}}}
/* Fusszeile */
const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);font(8,'normal',GREY);d.setDrawColor(215,230,236);d.setLineWidth(.2);d.line(M,286,W-M,286);
d.text(`${F.name||'A. Corso Glas-Duschen'}  ·  Rapport ${o.nr||''}  ·  ${full(o)}`,M,290.5);d.text(`Seite ${i} / ${n}`,W-M,290.5,{align:'right'})}
return d}

/* ---------- Start ---------- */
if(L.ui.view==='order'&&L.orders[L.ui.cur]){view='order';curId=L.ui.cur;tab=L.ui.tab||'einsatz'}
render();
(async()=>{await initAuth();await refreshOutSum();render();if(auth==='ok')syncAll();else setSync(auth==='aus'?'lokal':'login')})();
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
window.rapportDebug={L:()=>L,makePdf:id=>makePdf(L.orders[id]),inject:o=>{const n=norm(o,o.id);L.orders[n.id]=n;persist();render()},folderName:id=>folderName(L.orders[id]),match:(id,list)=>matchKunden(L.orders[id],list)};
}
