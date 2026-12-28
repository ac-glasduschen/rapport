/* Rapport AC – Ersatzteile aus Lieferschein / Auftragsbestätigung (PDF) lesen (Version 56)
   Läuft ganz auf dem Gerät, ohne fremde Dienste: pdfZeilen() holt den Text samt Position aus dem PDF,
   teileLesen() sucht darin die Zeilen mit Artikelnummer, Bezeichnung und Anzahl. Preise werden nie übernommen.
   Fehler: {code:'schutz'} = PDF mit Schutz, {code:'bild'} = nur ein Bild (Scan), {code:'alt'} = Browser zu alt. */

/* ---------- PDF-Grundlagen ---------- */
const lat=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return s};
const roh=s=>{const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;return u};
async function entpacken(s){
if(typeof DecompressionStream==='undefined')throw{code:'alt'};
const lauf=async(art,d)=>{const r=new Blob([d]).stream().pipeThrough(new DecompressionStream(art)).getReader(),out=[];
try{for(;;){const x=await r.read();if(x.done)break;out.push(x.value)}}catch(e){if(!out.length)throw e}   // Rest nach dem Ende stört nicht
let n=0;for(const x of out)n+=x.length;const u=new Uint8Array(n);let p=0;for(const x of out){u.set(x,p);p+=x.length}return lat(u)};
const d=roh(s);try{return await lauf('deflate',d)}catch(e){try{return await lauf('deflate-raw',d.subarray(2))}catch(_){return''}}}
/* Leser für PDF-Werte: Name '/X', Text {t}, Verweis {r}, Befehl {k}, Zahl, Liste, Wörterbuch */
class Leser{
constructor(s,p=0){this.s=s;this.p=p}
ws(){const s=this.s;for(;;){const c=s.charCodeAt(this.p);if(c===37){while(this.p<s.length&&s[this.p]!=='\n'&&s[this.p]!=='\r')this.p++}else if(c===0||c===9||c===10||c===12||c===13||c===32)this.p++;else return}}
nimm(re){re.lastIndex=this.p;const m=re.exec(this.s);if(m)this.p+=m[0].length;return m}
wert(){this.ws();const s=this.s,c=s[this.p];if(c===undefined)return undefined;
if(c==='/')return this.nimm(/\/[^\x00\t\n\f\r ()<>[\]{}\/%]*/y)[0].replace(/#([0-9A-Fa-f]{2})/g,(a,h)=>String.fromCharCode(parseInt(h,16)));
if(c==='(')return this.text();
if(c==='<'){if(s[this.p+1]==='<'){this.p+=2;const d={};for(;;){this.ws();if(s.startsWith('>>',this.p)){this.p+=2;return d}const k=this.wert();if(k===undefined)return d;const v=this.wert();if(typeof k==='string')d[k.slice(1)]=v}}
const e=s.indexOf('>',this.p);if(e<0){this.p=s.length;return undefined}let h=s.slice(this.p+1,e).replace(/[^0-9A-Fa-f]/g,'');if(h.length%2)h+='0';this.p=e+1;let o='';for(let i=0;i<h.length;i+=2)o+=String.fromCharCode(parseInt(h.substr(i,2),16));return{t:o}}
if(c==='['){this.p++;const a=[];for(;;){this.ws();if(s[this.p]===']'){this.p++;return a}const v=this.wert();if(v===undefined)return a;a.push(v)}}
let m=this.nimm(/(\d+)\s+(\d+)\s+R(?![A-Za-z0-9])/y);if(m)return{r:+m[1]};
m=this.nimm(/[+-]*(?:\d+\.?\d*|\.\d+)/y);if(m)return parseFloat(m[0].replace(/^[+-]*-/,'-').replace(/^\+/,''))||0;
m=this.nimm(/[^\x00\t\n\f\r ()<>[\]{}\/%]+/y);if(m)return{k:m[0]};
this.p++;return{k:c}}
text(){const s=this.s;let o='',n=0;this.p++;for(;this.p<s.length;this.p++){const c=s[this.p];
if(c==='\\'){const d=s[++this.p];const m={n:'\n',r:'\r',t:'\t',b:'\b',f:'\f'}[d];if(m)o+=m;else if(d>='0'&&d<='7'){let z=d;while(z.length<3&&s[this.p+1]>='0'&&s[this.p+1]<='7')z+=s[++this.p];o+=String.fromCharCode(parseInt(z,8)&255)}else if(d==='\r'){if(s[this.p+1]==='\n')this.p++}else if(d!=='\n')o+=d}
else if(c==='('){n++;o+=c}else if(c===')'){if(!n){this.p++;break}n--;o+=c}else o+=c}return{t:o}}}
class Pdf{
constructor(s){this.s=s;this.o=new Map()}
async laden(){const s=this.s;if(/\/Encrypt\s+\d+\s+\d+\s+R|\/Encrypt\s*<</.test(s))throw{code:'schutz'};
const re=/(\d+)\s+(\d+)\s+obj\b/g;let m;const strs=[];
while((m=re.exec(s))){const l=new Leser(s,re.lastIndex),v=l.wert();l.ws();const o={v};
if(v&&typeof v==='object'&&s.startsWith('stream',l.p)){let a=l.p+6;if(s[a]==='\r')a++;if(s[a]==='\n')a++;
let e=typeof v.Length==='number'&&/^\s*endstream/.test(s.substr(a+v.Length,24))?a+v.Length:s.indexOf('endstream',a);if(e<0)e=s.length;o.a=a;o.e=e;re.lastIndex=e;strs.push(o)}
else re.lastIndex=l.p;this.o.set(+m[1],o)}
for(const o of strs){const L=o.v.Length&&o.v.Length.r!=null?this.d(o.v.Length):null;if(typeof L==='number'&&/^\s*endstream/.test(s.substr(o.a+L,24)))o.e=o.a+L}
for(const o of strs)if(o.v.Type==='/ObjStm'){const t=await this.strom(o),n=this.d(o.v.N)||0,f=this.d(o.v.First)||0,l=new Leser(t),k=[];
for(let i=0;i<n;i++)k.push([l.wert(),l.wert()]);for(const[nr,off]of k)if(typeof nr==='number'&&!this.o.has(nr))this.o.set(nr,{v:new Leser(t,f+off).wert()})}
return this}
obj(x){return x&&typeof x==='object'&&x.r!=null?this.o.get(x.r):{v:x}}
d(x){let n=0;while(x&&typeof x==='object'&&x.r!=null&&n++<20){const o=this.o.get(x.r);x=o?o.v:undefined}return x}
async strom(o){if(!o||o.a==null)return'';if(o.t!=null)return o.t;let t=this.s.slice(o.a,o.e);const f=[].concat(this.d(o.v.Filter)||[]).map(x=>this.d(x));
for(const x of f){if(x==='/FlateDecode'||x==='/Fl')t=await entpacken(t);else return o.t=''}return o.t=t}
seiten(){const out=[],seen=new Set();let kat;for(const o of this.o.values())if(o.v&&o.v.Type==='/Catalog')kat=o.v;
const geh=(ref,res)=>{const p=this.d(ref);if(!p||typeof p!=='object'||seen.has(p)||out.length>=12)return;seen.add(p);const r=p.Resources||res;if(Array.isArray(this.d(p.Kids)))for(const k of this.d(p.Kids))geh(k,r);else out.push({p,res:r})};
if(kat)geh(kat.Pages);if(!out.length)for(const o of this.o.values())if(o.v&&o.v.Type==='/Page')out.push({p:o.v,res:o.v.Resources});return out}}

/* ---------- Schriften ---------- */
const W1252={128:8364,130:8218,131:402,132:8222,133:8230,134:8224,135:8225,137:8240,138:352,139:8249,140:338,142:381,145:8216,146:8217,147:8220,148:8221,149:8226,150:8211,151:8212,153:8482,154:353,155:8250,156:339,158:382,159:376};
const NAMEN={space:' ',period:'.',comma:',',hyphen:'-',minus:'-',endash:'–',emdash:'—',slash:'/',colon:':',semicolon:';',parenleft:'(',parenright:')',plus:'+',percent:'%',degree:'°',ampersand:'&',at:'@',numbersign:'#',asterisk:'*',equal:'=',quotesingle:"'",quotedbl:'"',quoteright:'’',quoteleft:'‘',underscore:'_',bullet:'•',multiply:'×',diameter:'ø',oslash:'ø',Oslash:'Ø',Euro:'€',section:'§',
zero:'0',one:'1',two:'2',three:'3',four:'4',five:'5',six:'6',seven:'7',eight:'8',nine:'9',adieresis:'ä',odieresis:'ö',udieresis:'ü',Adieresis:'Ä',Odieresis:'Ö',Udieresis:'Ü',germandbls:'ß',eacute:'é',egrave:'è',ecircumflex:'ê',agrave:'à',acircumflex:'â',ccedilla:'ç',ocircumflex:'ô',ucircumflex:'û',ugrave:'ù',icircumflex:'î',onehalf:'½',twosuperior:'²',threesuperior:'³',nbspace:' ',fi:'fi',fl:'fl'};
const u16=t=>{let o='';for(let i=0;i+1<t.length;i+=2)o+=String.fromCharCode(t.charCodeAt(i)*256+t.charCodeAt(i+1));return o};
const zahl=t=>{let n=0;for(let i=0;i<t.length;i++)n=n*256+t.charCodeAt(i);return n};
function cmap(t){const m=new Map();let len=0;const cs=/begincodespacerange\s*<([0-9A-Fa-f\s]+)>/.exec(t);if(cs)len=cs[1].replace(/\s/g,'').length/2;
for(const b of t.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)){const l=new Leser(b[1]);for(;;){const a=l.wert(),z=l.wert();if(!a||!z||a.t==null)break;m.set(zahl(a.t),u16(z.t||''));len=len||a.t.length}}
for(const b of t.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)){const l=new Leser(b[1]);for(;;){const a=l.wert(),e=l.wert(),z=l.wert();if(!a||!e||!z||a.t==null)break;len=len||a.t.length;const x=zahl(a.t),y=Math.min(zahl(e.t),x+65535);
if(Array.isArray(z))z.forEach((q,i)=>m.set(x+i,u16(q.t||'')));else{const u=u16(z.t),k=u.slice(0,-1),c=u.charCodeAt(u.length-1);for(let i=x;i<=y;i++)m.set(i,k+String.fromCharCode(c+i-x))}}}
return{m,len}}
async function schrift(pdf,ref){const f=pdf.d(ref)||{},o={b:1,m:new Map(),w:new Map(),dw:500};
const tu=f.ToUnicode&&pdf.obj(f.ToUnicode),cm=tu&&tu.a!=null?cmap(await pdf.strom(tu)):null;
if(f.Subtype==='/Type0'){o.b=2;const k=pdf.d((pdf.d(f.DescendantFonts)||[])[0])||{};o.dw=typeof pdf.d(k.DW)==='number'?pdf.d(k.DW):1000;const w=pdf.d(k.W)||[];
for(let i=0;i<w.length;){const a=pdf.d(w[i]),b=pdf.d(w[i+1]);if(Array.isArray(b)){b.forEach((x,j)=>o.w.set(a+j,pdf.d(x)));i+=2}else{const c=pdf.d(w[i+2]);for(let j=a;j<=b&&j-a<65536;j++)o.w.set(j,c);i+=3}}}
else{const fc=pdf.d(f.FirstChar)||0;(pdf.d(f.Widths)||[]).forEach((x,i)=>o.w.set(fc+i,pdf.d(x)));if(f.Subtype==='/Type3'){const fm=pdf.d(f.FontMatrix);if(fm)o.mul=pdf.d(fm[0])*1000}
for(let i=32;i<256;i++)o.m.set(i,String.fromCharCode(W1252[i]||i));
const en=pdf.d(f.Encoding);if(en&&en.Differences){let c=0;for(const x of pdf.d(en.Differences)||[]){const v=pdf.d(x);if(typeof v==='number')c=v;else if(typeof v==='string'){const n=v.slice(1),u=/^uni([0-9A-F]{4})$/.exec(n);o.m.set(c++,NAMEN[n]||(u?String.fromCharCode(parseInt(u[1],16)):n.length===1?n:NAMEN[n.replace(/\..*$/,'')]||''))}}}}
if(cm){for(const[k,v]of cm.m)o.m.set(k,v)}
return o}

/* ---------- Text einer Seite mit Position ---------- */
const mal=(a,b)=>[a[0]*b[0]+a[1]*b[2],a[0]*b[1]+a[1]*b[3],a[2]*b[0]+a[3]*b[2],a[2]*b[1]+a[3]*b[3],a[4]*b[0]+a[5]*b[2]+b[4],a[4]*b[1]+a[5]*b[3]+b[5]];
async function inhalt(pdf,t,res,ctm,out,tief){const R=pdf.d(res)||{},F=pdf.d(R.Font)||{},X=pdf.d(R.XObject)||{},l=new Leser(t);let a=[],st=[],g={c:ctm,f:null,s:1,tc:0,tw:0,tz:1,tl:0,ts:0},tm=[1,0,0,1,0,0],tl=tm;
const zeig=s=>{const f=g.f;if(!f||s==null)return;let txt='',w=0;for(let i=0;i+f.b<=s.length;i+=f.b){const c=f.b===2?s.charCodeAt(i)*256+s.charCodeAt(i+1):s.charCodeAt(i);txt+=f.m.get(c)||'';const cw=f.w.has(c)?f.w.get(c):f.dw;w+=((cw||0)*(f.mul||1)/1000*g.s+g.tc+(f.b===1&&c===32?g.tw:0))*g.tz}
const m=mal([1,0,0,1,0,g.ts],mal(tm,g.c)),e=mal([1,0,0,1,w,0],mal(tm,g.c)),h=Math.abs(g.s)*Math.hypot(m[2],m[3]);if(txt.trim()&&Math.abs(m[1])<=Math.abs(m[0]))out.push({x:m[4],y:m[5],x2:e[4],h:h||8,t:txt});tm=mal([1,0,0,1,w,0],tm)};
const nl=()=>{tl=mal([1,0,0,1,0,-g.tl],tl);tm=tl};let n=0;
for(;;){const v=l.wert();if(v===undefined||n++>400000)break;if(!v||typeof v!=='object'||v.k===undefined){a.push(v);if(a.length>60)a.shift();continue}
const q=a;a=[];switch(v.k){
case'q':st.push(Object.assign({},g));break;case'Q':if(st.length)g=st.pop();break;case'cm':if(q.length>5)g.c=mal(q.slice(-6),g.c);break;
case'BT':tm=tl=[1,0,0,1,0,0];break;case'Tf':{const nm=String(q[0]).slice(1),ref=F[nm];if(ref!==undefined){const key=ref&&ref.r!=null?ref.r:ref;if(!pdf.fs)pdf.fs=new Map();if(!pdf.fs.has(key))pdf.fs.set(key,await schrift(pdf,ref));g.f=pdf.fs.get(key)}g.s=+q[1]||1;break}
case'Td':tl=mal([1,0,0,1,+q[0]||0,+q[1]||0],tl);tm=tl;break;case'TD':g.tl=-(+q[1]||0);tl=mal([1,0,0,1,+q[0]||0,+q[1]||0],tl);tm=tl;break;case'Tm':if(q.length>5)tm=tl=q.slice(-6);break;case'T*':nl();break;
case'Tc':g.tc=+q[0]||0;break;case'Tw':g.tw=+q[0]||0;break;case'Tz':g.tz=(+q[0]||100)/100;break;case'TL':g.tl=+q[0]||0;break;case'Ts':g.ts=+q[0]||0;break;
case'Tj':zeig(q[0]&&q[0].t);break;case"'":nl();zeig(q[0]&&q[0].t);break;case'"':g.tw=+q[0]||0;g.tc=+q[1]||0;nl();zeig(q[2]&&q[2].t);break;
case'TJ':for(const x of Array.isArray(q[0])?q[0]:[]){if(typeof x==='number')tm=mal([1,0,0,1,-x/1000*g.s*g.tz,0],tm);else if(x&&x.t!=null)zeig(x.t)}break;
case'BI':{const e=/\sEI(?=\s)/g;e.lastIndex=l.p;const m=e.exec(t);l.p=m?m.index+3:t.length;break}
case'Do':{const o=pdf.obj(X[String(q[0]).slice(1)]);if(o&&o.v&&o.v.Subtype==='/Form'&&tief<6){const mx=(pdf.d(o.v.Matrix)||[1,0,0,1,0,0]).map(z=>pdf.d(z));await inhalt(pdf,await pdf.strom(o),o.v.Resources||res,mal(mx,g.c),out,tief+1)}break}}}}
/* Textstücke zu Zeilen: gleiche Höhe = eine Zeile; grosse Lücke = neue Spalte. Zeile = [{x,t}, …] */
function zeilen(it){it=it.filter((a,i)=>!it.slice(Math.max(0,i-4),i).some(b=>b.t===a.t&&Math.abs(a.x-b.x)<a.h*.12&&Math.abs(a.y-b.y)<a.h*.12)).sort((a,b)=>b.y-a.y||a.x-b.x);
const rs=[];for(const i of it){const r=rs[rs.length-1];if(r&&Math.abs(r.y-i.y)<=Math.max(1.5,Math.min(r.h,i.h)*.35))r.l.push(i);else rs.push({y:i.y,h:i.h,l:[i]})}
return rs.map(r=>{const c=[];let p=null;for(const i of r.l.sort((a,b)=>a.x-b.x)){const lu=p?i.x-p.x2:1e9;if(!p||lu>i.h*.95)c.push({x:i.x,t:i.t});else c[c.length-1].t+=(lu>i.h*.16&&!/\s$/.test(c[c.length-1].t)&&!/^\s/.test(i.t)?' ':'')+i.t;p={x2:Math.max(i.x2,i.x)}}
return c.map(x=>({x:Math.round(x.x),t:x.t.replace(/[\s\u00a0]+/g,' ').trim()})).filter(x=>x.t)}).filter(r=>r.length)}
export async function pdfZeilen(blob){const u=new Uint8Array(await blob.arrayBuffer());const pdf=await new Pdf(lat(u)).laden(),out=[];
for(const s of pdf.seiten()){let t='';for(const c of[].concat(Array.isArray(pdf.d(s.p.Contents))?pdf.d(s.p.Contents):s.p.Contents||[]))t+=await pdf.strom(pdf.obj(c))+'\n';
const it=[];await inhalt(pdf,t,s.res,[1,0,0,1,0,0],it,0);out.push(zeilen(it))}
if(!out.some(s=>s.length>3))throw{code:'bild'};return out}

/* ---------- Artikelzeilen erkennen ----------
   Duscholux:  001  251018.01.000.1050  2  ST  31.40  62.80      (Bezeichnung auf der nächsten Zeile)
   Schulte:    10   1 D708299 41 500  Schiebetür als Eckeinstieg  1.283,40  1.283,40
   Galvolux:   001  1  1140.0 x 2156.0  475.20  475.20           (Glas, Bezeichnung auf den Zeilen davor)
   andere:     Pos. Art.-Nr. Bezeichnung Menge Einheit / Menge Einheit Art.-Nr. Bezeichnung */
const EH='(ST|Stk|STK|Stck|Stück|Stueck|St|PCE|PCS|Pce|Pcs|pcs|SET|Set|PAAR|Paar|M|m|LFM|lfm|PACK|Pack|TUBE|Tube|VPE|Rolle|Krt)\\.?';
const EINH=u=>{u=String(u||'').toLowerCase();return /^(st|stk|stck|stück|stueck|pce|pcs)$/.test(u)||!u?'Stk':u==='lfm'||u==='m'?'m':u[0].toUpperCase()+u.slice(1)};
const Z='(\\d{1,5}(?:[.,]\\d{1,3})?)',A='([A-Za-z0-9][A-Za-z0-9.\\/-]*)';
const R_GLAS=new RegExp('^(\\d{1,4}) '+Z+' (\\d{2,4}(?:[.,]\\d+)?) ?[x×] ?(\\d{2,4}(?:[.,]\\d+)?)(?: (.*))?$');
const R_ANE=new RegExp('^(?:(\\d{1,4}) )?'+A+' '+Z+' '+EH+'(?: (.*))?$');
const R_ABNE=new RegExp('^(?:(\\d{1,4}) )?'+A+' (\\S.*?) '+Z+' '+EH+'(?: .*)?$');
const R_NAB=new RegExp('^(\\d{1,4}) '+Z+' (?:'+EH+' )?'+A+' (\\S.*)$');
const R_NEAB=new RegExp('^'+Z+' '+EH+' '+A+' (\\S.*)$');
const R_LS=new RegExp('^(\\d{1,4}) (\\d{6,}) '+A+' '+Z+' '+EH+' '+Z+' '+EH+'(?: \\d+)?$');   // Lieferschein: Pos. Auftragsnr. Art.-Nr. bestellt geliefert Packstücke
const istArt=t=>/\d/.test(t)&&!/^\d+[.,]\d{1,2}$/.test(t)&&!/^\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})$/.test(t)&&(t.length>=5||(t.length>=4&&/[A-Za-z]/.test(t)));
const PREIS=/(?:\s+(?:CHF|EUR|€)?\s*-?\d{1,3}(?:[.'’]?\d{3})*[.,]\d{2}(?:\s*(?:%|CHF|EUR|€))?)+\s*$/;
const NEBEN=/verpackung|\bporto\b|versand|fracht|transport|\bLSVA\b|zuschlag|mindermenge|rabatt|mehrwertsteuer|\bmwst\b|bearbeitungsgeb/i;
const KEINBEZ=/^(liefer(woche|datum|termin)|bruttopreis|nettopreis|grundrabatt|total|seite|blatt|länge|breite|höhe|farbe|variante|kunststofffarbe|profilfarbe|pos\b|\d{1,4} )/i;
const mass=t=>String(parseFloat(String(t).replace(',','.')));
/* Bezeichnung auf den nächsten Zeilen: zuerst genau unter der Artikelnummer, sonst die ganze Zeile (ohne Pos.-Nr. davor) */
const unter=(s,i,nr)=>{const c0=s[i].find(c=>c.t===nr)||s[i].find(c=>c.t.includes(nr));
for(let j=i+1;j<Math.min(i+3,s.length);j++){const c=c0&&s[j].find(x=>Math.abs(x.x-c0.x)<4),q=(c?c.t:s[j].map(x=>x.t).join(' ')).replace(/^\d{1,4} (?=[A-ZÄÖÜ])/,'').trim();
if(KEINBEZ.test(q))return'';if(/[A-Za-zÄÖÜäöü]{3}/.test(q))return q}return''};
export function teileLesen(seiten){const out=[];let glas='';
const dazu=(nr,bez,n,e)=>{bez=String(bez||'').replace(PREIS,'').replace(/\s+/g,' ').trim();n=parseFloat(String(n).replace(',','.'));if(!(n>0)||(!nr&&!bez)||NEBEN.test(bez))return;
const da=nr&&out.find(x=>x.nr===nr&&x.bez===bez);if(da)da.menge=String(+da.menge+n);else out.push({nr:nr||'',bez,menge:String(n),einheit:EINH(e)})};
for(const s of seiten){let vor=[];
for(let i=0;i<s.length;i++){const t=s[i].map(c=>c.t).join(' ').replace(/\s+/g,' ').trim();let m;
if((m=R_GLAS.exec(t))){const v=vor.filter(x=>/\d\s?mm|ESG|VSG|TVG|float|glas|clean/i.test(x)&&!/kante|poliert|gestossen/i.test(x));if(v.length)glas=v.join(' ');
const zusatz=String(m[5]||'').replace(PREIS,'').replace(/^[\d.,\s]+$/,'').trim();dazu('',[glas||'Glas',`${mass(m[3])} x ${mass(m[4])} mm`,zusatz].filter(Boolean).join(', '),m[2],'');vor=[];continue}
if((m=R_LS.exec(t))&&istArt(m[3])){dazu(m[3],unter(s,i,m[3]),m[6],m[7]);vor=[];continue}
if((m=R_ANE.exec(t))&&istArt(m[2])){dazu(m[2],unter(s,i,m[2]),m[3],m[4]);vor=[];continue}
if((m=R_NAB.exec(t))&&istArt(m[4])){const k=/^((?:\d{2,3} )+)(?=[A-ZÄÖÜ])(.*)$/.exec(m[5]);dazu(m[4]+(k?' '+k[1].trim():''),k?k[2]:m[5],m[2],m[3]);vor=[];continue}
if((m=R_NEAB.exec(t))&&istArt(m[3])){dazu(m[3],m[4],m[1],m[2]);vor=[];continue}
if((m=R_ABNE.exec(t))&&istArt(m[2])&&/[A-Za-zÄÖÜäöü]{3}/.test(m[3])){dazu(m[2],m[3],m[4],m[5]);vor=[];continue}
if(/^pos\b/i.test(t))vor=[];else{vor.push(t);if(vor.length>8)vor.shift()}}}
return out}