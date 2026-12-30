/* Rapport AC – Web-App für A. Corso Glas-Duschen
   Daten: lokal auf dem Gerät (localStorage + IndexedDB) und abgeglichen mit OneDrive:
   - Aufträge:   <appPfad>/Einsaetze/<id>.json   (Claude legt neue Aufträge hier ab)
   - Ablage:     <kundenPfad>/<Kundenordner>/Rapport JJJJ-MM-TT Name Vorname.pdf + Fotos */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CFG=Object.assign({clientId:'',authority:'https://login.microsoftonline.com/common',kundenPfad:'KUNDEN ORDNER',appPfad:'Rapport-App'},window.RAPPORT_CONFIG||{});
/* Auftragsarten: [Name, Anzeige im Feld links in der Liste – ganze Wörter, \n = neue Zeile] */
const ARTEN=[['Ausmass','Ausmass'],['Service','Service'],['Montage','Montage'],['Montage mit Demontage','Montage\nDemontage'],['Abholung','Abholung'],['Bringen','Bringen'],['Erweiterung','Erweiterung']];
const LOES=['Eckdusche','Runddusche','U-Lösung','Nische','Seitenwand alleinstehend','Badewannenabtrennung'];
const ZAHL=['Twint','Bar Franken','Bar Euro','Rechnung','Abrechnung über Hersteller'];
/* Dienstleistungs-Codes wie in der Hersteller-App; die Bezeichnung lässt sich in der Zeile anpassen */
const CODES=[['ABHOLUNG','Abholung'],['AUSMASS','Ausmass'],['SCHADENAUFNAHME','Schadenaufnahme'],['SERVICEZEIT','Servicezeit','h'],['SILIKON NEU','Silikonfugen neu'],['SILIKON NEU 2','Silikonfugen neu (2)'],['FEINSTEINZEUG','Feinsteinzeug'],
['MONTAGE ECKE','Montage Eckdusche'],['MONTAGE NISCHE','Montage Nische'],['MONTAGE 5ECK','Montage Fünfeckdusche'],['MONTAGE U-LÖSUNG','Montage U-Lösung'],['MONTAGE RUND','Montage Runddusche'],['MONTAGE BW','Montage Badewannenabtrennung'],
['MONTAGE SWA','Montage Seitenwand alleinstehend'],['MONTAGE SONDER','Montage Sonderlösung'],['MONTAGE RENO','Montage RenoDeco'],['DEMONTAGE ECK','Demontage Eckdusche'],['DEMONTAGE NISCH','Demontage Nische / Seitenwand']];
const EINH=['Stk','m','m²','Set','Pack','Tube','h','Pauschal'];
const FOLGE=['Erledigt','Neuer Termin','Offerte','Bestellung','Lieferung','Fehlermeldung Hersteller'];
const FEHLER='Fehlermeldung Hersteller';   // bei dieser Wahl öffnet sich das Feld "was muss noch getan werden" (nochTun)
/* Auswahl der Dienstleistungen, Namen nach Wunsch Toni; angezeigt wird alphabetisch (dienstCatalog sortiert, Version 55). Elysion-Wasserfilter erst, wenn es dafür Aufträge gibt.
   Version 57: ohne «Demontage» allein, Runddusche und U-Kabine in einer Zeile, dazu «Abholung» und «Bringen» */
const DIENST=['Abholung','Abholung im Baumarkt','Anfahrtspauschale','Bringen','Demontage Eckdusche','Demontage Nische / Seitenwand','Demontage Runddusche / U-Kabine','Entsorgung',
'Montage Badewannenabtrennung','Montage Eckdusche','Montage Fünfeckdusche','Montage Nische','Montage RenoDeco','Montage Runddusche','Montage Seitenwand alleinstehend','Montage Sonderlösung','Montage U-Lösung',
'Schadenaufnahme','Silikonfugen ersetzen','Silikonfugen neu (ohne Ersetzen)','Sonderbohrung Mehraufwand'];
const codeVon=b=>(CODES.find(c=>c[1]===b)||[''])[0];   // Code der Hersteller-App bleibt unsichtbar in der Zeile gespeichert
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
vid:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="m15.5 10.5 6-3.5v10l-6-3.5z"/></svg>',
vplay:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="rgba(0,0,0,.55)"/><path d="M9.5 7.5v9l7.5-4.5z" fill="#fff"/></svg>',   // Abspielen auf dem Video (Version 48: eigener Name, vorher von "play" überschrieben)
up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18H6a4 4 0 0 1-.6-8A6 6 0 0 1 17 8.5h.5A4.5 4.5 0 0 1 18 18h-1"/><path d="M12 12v9m-3.5-5.5L12 12l3.5 3.5"/></svg>',
doc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 2.5h8l4 4v15H6z"/><path d="M14 2.5v4h4M9 13h6M9 17h6"/></svg>',
cloud:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z"/><path d="M12 15V10m-2.5 2.5L12 10l2.5 2.5"/></svg>',
sync:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16m0 4v-4h-4"/></svg>',
pen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21c3-1 4-4 6-4s1 3 4 3 4-2 8-2"/><path d="m14 4 4 4-8 8H6v-4z"/></svg>',
play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
stop:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/></svg>',
share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4"/><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2"/></svg>',
od:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3 19V5.5h6l2 2.5h10V19z"/><path d="m7 16 3-3 2.5 2.5L15 13l3 3"/></svg>'};
const SHAPE={
'Runddusche':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 5h22v4M5 5v22h4"/><path d="M27 9A18 18 0 0 1 9 27"/></svg>',
'Eckdusche':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 5h22v4M5 5v22h4"/><path d="M27 9v18H9"/></svg>',
'Nische':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 27V5h22v22"/><path d="M5 25h22"/></svg>',
'Seitenwand alleinstehend':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 5h22M5 5v4"/><path d="M16 5v20"/></svg>',
'Badewannenabtrennung':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="4" y="12" width="24" height="12" rx="5"/><path d="M8 12V4"/></svg>',
'U-Lösung':'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 5h26"/><path d="M7 5v20h18V5"/></svg>'};

/* ---------- Helfer ---------- */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseD=s=>{const p=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return p?new Date(+p[1],+p[2]-1,+p[3]):null};
const dLong=s=>{const d=parseD(s);return d?`${WD[d.getDay()]}, ${d.getDate()}. ${MO[d.getMonth()]} ${d.getFullYear()}`:'Ohne Datum'};
/* Tagesüberschrift in der Liste: Wochentag ausgeschrieben, z. B. "Donnerstag, 10. Dezember 2026" */
const WDL=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const dFull=s=>{const d=parseD(s);return d?`${WDL[d.getDay()]}, ${d.getDate()}. ${MO[d.getMonth()]} ${d.getFullYear()}`:'Ohne Datum'};
const dShort=s=>{const d=parseD(s);return d?`${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}`:''};
const nowHM=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const mins=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const q4=m=>Math.round(m/15)/4;
const hf=h=>h==null?'–':h.toFixed(2).replace('.',',')+' h';
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:0};
const durTxt=(a,b)=>{const s=mins(a),e=mins(b);if(s==null||e==null)return'';let d=e-s;if(d<0)d+=1440;return`${Math.floor(d/60)}:${pad(d%60)}`};
const clean=s=>String(s||'').replace(/[\/\\:*?"<>|#%]/g,'').replace(/\s+/g,' ').trim();
/* Version 54 (Wunsch Toni): Telefonnummern überall gleich schreiben, +41 76 439 17 87. Gespeichert bleibt, was eingetippt wurde.
   Nur Schweizer Nummern (0… oder +41/0041, dann 9 Ziffern); ausländische und unvollständige bleiben unverändert. */
const telCH=t=>String(t||'').replace(/(^|[^\d+])(?:(?:\+|00)\s?41[\s.\/-]*(?:\(0\)|0)?|0(?=2[12467]|3[1-4]|4[134]|5[12568]|6[12]|7[14-9]|8[0147]|9[01]))((?:[\s.\/-]*\d){9})(?!\s?\d)/g,(m,v,z)=>{const d=z.replace(/\D/g,'');
return v+'+41 '+(/^(80|84|90)/.test(d)?d.replace(/(...)(...)(...)/,'$1 $2 $3'):d.replace(/(..)(...)(..)(..)/,'$1 $2 $3 $4'))});
/* Version 54 (Wunsch Toni): Der Endkunde darf «Duschservice» im Rapport nicht sehen – im Rapport-PDF überall weglassen */
const ohneDS=s=>String(s||'').replace(/[ \t]*\(?(?:\b(?:durch|mit|von|vom|bei|beim|für|an)[ \t]+)?(?:\b(?:den|dem|der|die)[ \t]+)?\bDuschservice\b\)?:?/gi,'');
const full=o=>clean(`${o.kunde.vorname} ${o.kunde.name}`);
const nameVn=o=>clean(`${o.kunde.name} ${o.kunde.vorname}`)||'Ohne Namen';
/* Version 60 (Wunsch Toni): eigene Rechnungsadresse (o.rechnung), z. B. Eigentümer, wenn am Objekt Mieter wohnen. Leer = gleich wie Kunde / Objektadresse. */
const rgName=o=>clean(`${o.rechnung.vorname} ${o.rechnung.name}`),rgAdr=o=>[o.rechnung.strasse,clean(`${o.rechnung.plz} ${o.rechnung.ort}`)].filter(Boolean);
const hatRg=o=>Object.values(o.rechnung).some(v=>String(v||'').trim());
/* Kundenordner wie bisher in OneDrive: "Name Vorname, Strasse Nr, PLZ Ort" */
const folderName=o=>{const k=o.kunde;return[clean(`${k.name} ${k.vorname}`),clean(k.strasse),clean(`${k.plz} ${k.ort}`)].filter(Boolean).join(', ').replace(/[. ]+$/,'')||'Ohne Namen'};
const sfx=o=>(o.art==='Abholung'?' Abholung'+(n=>n>1?' '+n:'')(abhNr(o)):'')+(zus(o)?' Zusatz'+(o.zusatzNr>1?' '+o.zusatzNr:''):'')+(o.teil?' '+o.teil:'');   // Abholung, Montage und eigene Rapporte pro Dusche dürfen sich nicht überschreiben
const pdfName=o=>`Rapport ${rTag(o)||hTag()} ${nameVn(o)}${sfx(o)}.pdf`;
const internName=o=>pdfName(o).replace(/^Rapport /,'Interne Notiz ');   // Version 56: eigenes PDF nur für Toni
const stable=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((a,k2)=>(a[k2]=x[k2],a),{}):x);
const short=a=>(ARTEN.find(x=>x[0]===a)||[a,a||'–'])[1];
const kindHtml=a=>esc(short(a)).replace(/\n/g,'<br>');
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function blank(){return{id:'e'+Date.now().toString(36),nr:'',datum:iso(new Date()),zeitVon:'',zeitBis:'',art:'Service',status:'offen',
kunde:{name:'',vorname:'',strasse:'',plz:'',ort:'',tel:'',email:''},rechnung:{name:'',vorname:'',strasse:'',plz:'',ort:'',tel:'',email:''},kontakt:'',kontaktTel:'',standort:'',auftragsnr:'',meldungsnr:'',abnr:'',hersteller:'',modell:'',materialTyp:'',materialort:'',abholDatum:'',istDatum:'',startTag:'',kartons:'',glaeser:'',pakete:'',beschreibung:'',anweisungen:'',
aufwand:{ankunft:'',ende:'',weitere:[],pause:'',anfahrt:'',rueckfahrt:''},material:[],dienst:[],loesung:'',bezahlung:'',glas:{art:'',dicke:'',masse:'',beschlaege:'',silikon:''},
taetigkeiten:'',bemerkung:'',folge:[],fotos:[],unterschrift:null,abgeschlossen:null,ordner:'',ablage:null,
dname:'',duschen:[],teil:'',teilVon:'',nochTun:'',bestellnr:'',bestelldaten:'',vgnr:'',abhol:{name:'',strasse:'',plz:'',ort:'',tel:'',email:''},ladung:[]}}
/* Weitere Duschen im gleichen Rapport: Dusche 1 = Felder des Einsatzes, Dusche 2… = o.duschen[] */
const duBlank=()=>({name:'',loesung:'',taetigkeiten:'',material:[],dienst:[]});
const duList=o=>{const off=o.teil?(parseInt(String(o.teil).replace(/\D/g,''),10)||1)-1:0;   // eigener Rapport "Dusche 2" zählt ab 2
return[{name:o.dname,loesung:o.loesung,taetigkeiten:o.taetigkeiten,material:o.material,dienst:o.dienst},...o.duschen].map((u,i)=>Object.assign({},u,{nr:i+1+off,label:'Dusche '+(i+1+off)+(u.name?' – '+u.name:'')}))};
function norm(v,id){const b=blank(),o=Object.assign(blank(),v||{});o.id=id||o.id;
for(const k of['kunde','rechnung','aufwand','glas','abhol'])o[k]=Object.assign(blank()[k],(v&&v[k])||{});
for(const k of['material','dienst','fotos','folge'])if(!Array.isArray(o[k]))o[k]=[];
o.ladung=(Array.isArray(o.ladung)?o.ladung:[]).map(x=>Object.assign({txt:'',nr:'',kartons:'',glaeser:'',pakete:'',st:'',eigen:false},x||{}));
if(!Array.isArray(o.aufwand.weitere))o.aufwand.weitere=[];
o.duschen=(Array.isArray(o.duschen)?o.duschen:[]).map(u=>{const x=Object.assign(duBlank(),u||{});for(const k of['material','dienst'])if(!Array.isArray(x[k]))x[k]=[];return x});
for(const l of[o.material,...o.duschen.map(u=>u.material)])l.forEach((m,i)=>{if(m&&typeof m==='object'&&!m.id)m.id='z'+i});   // Version 56: feste id pro Materialzeile (Zusammenführen zwischen Geräten)
for(const k in b)if(typeof b[k]==='string'&&o[k]==null)o[k]='';
for(const g of['kunde','rechnung'])for(const k of Object.keys(o[g]))o[g][k]=o[g][k]==null?'':String(o[g][k]);
if(o.bezahlung==='Bar')o.bezahlung='Bar Franken';
if(o.art==='Lieferung')o.art='Bringen';
/* Abholung: alten Freitext-Abholort in Name / Strasse / PLZ Ort / Telefon aufteilen */
if(o.art==='Abholung'&&!o.abhol.name&&!o.abhol.strasse&&o.materialort){const A=o.abhol;
const ls=String(o.materialort).replace(/\(?\s*Tel\.?:?\s*([\d\s+]{7,})\)?/i,(m,t)=>{A.tel=t.trim();return''}).split(/\n|,\s*/).map(x=>x.trim()).filter(Boolean);
const i=ls.findIndex(l=>/^(CH-)?\d{4}\s/.test(l));if(i>=0){const m=/^(?:CH-)?(\d{4})\s+(.*)$/.exec(ls[i]);A.plz=m[1];A.ort=m[2];if(i>0)A.strasse=ls[i-1];if(i>1)A.name=ls.slice(0,i-1).join(', ')}else A.name=ls.join(', ')}
if(o.art==='Abholung'&&!o.teilVon&&o.teil==='Dusche 1')o.teil='';   // eine Abholung ist keine Dusche
if(o.art==='Abholung'&&o.ladung.length)ladTotal(o);   // Version 48: Total der Ladeliste immer aus den Zeilen rechnen
if(!o.materialTyp&&o.materialort&&o.art!=='Abholung')o.materialTyp=/kunde|vor ort/i.test(o.materialort)?'Kunde':/lager/i.test(o.materialort)?'Lager':'Fachmarkt';
return o}
/* Materialstandort: noch offen / beim Endkunden / im Fachmarkt (Abholung) / im eigenen Lager – angezeigt nur als Stichwort, ohne Adresse */
const MATORT=[['','noch offen'],['Kunde','Beim Endkunden'],['Fachmarkt','Im Fachmarkt (Hornbach, Obi …)'],['Lager','Im Lager']];
const lager=()=>'Im Lager '+(L.firma.name||'A. Corso Glas-Duschen');
const lines=s=>String(s||'').split(/\n|,\s*/).map(x=>x.trim()).filter(Boolean);
/* Abholung zu einem Auftrag: zuerst die eigene Abholung (gleiche Nummer), sonst eine Sammel-Abholung, in deren Ladeliste
   der Auftrag als «eingeladen» steht (Version 48 – die Sammel-Abholung hat eine eigene Nummer, z. B. «Sammel Steiner»). */
const abhOf=o=>{if(!o.nr)return null;const all=Object.values(L.orders).filter(x=>x.id!==o.id&&x.art==='Abholung');
return all.find(x=>x.nr===o.nr&&!hasLad(x))||all.find(x=>hasLad(x)&&x.ladung.some(r=>r.nr===o.nr&&r.st==='ok'))||all.find(x=>x.nr===o.nr)||null};
const montOf=o=>o.nr?Object.values(L.orders).find(x=>x.id!==o.id&&x.art!=='Abholung'&&x.nr===o.nr):null;
/* ---------- Version 57 (Regel Toni): Im Rapport steht immer der Tag, an dem etwas wirklich gemacht wurde, nie der geplante ----------
   istDatum = Tag aus dem Feld «Abgeholt am» / «Ausgeführt am» (Reiter Rapport; nach dem Abschliessen der Tag im Rapport)
   startTag = Tag, an dem die Arbeit in der App gestartet wurde · geplant = {datum,von,bis} vor dem Abschliessen, falls es ein anderer Tag war
   Ohne Wahl von Hand gilt der Tag des Starts, sonst der geplante Tag, wenn er heute oder schon vorbei ist (Rapport nachträglich geschrieben);
   bei einem künftigen Termin heute (vorgezogen). */
const hTag=()=>iso(new Date()),gTag=d=>!!parseD(d)&&d<=hTag();   // gTag = gültiger Tag, nicht in der Zukunft
const istTag=o=>[o.istDatum,o.startTag,o.datum].find(d=>gTag(d))||hTag();
const rTag=o=>o.status==='abgeschlossen'?o.datum:istTag(o);   // Tag im Rapport und in den Dateinamen
const istLbl=o=>o.art==='Abholung'?'Abgeholt am':'Ausgeführt am';
const istNote=o=>{const t=istTag(o);if(o.datum&&t!==o.datum)return`Geplant: ${dFull(o.datum)}. Im Rapport steht der Tag, an dem Sie es wirklich gemacht haben.`;
return o.datum&&o.datum<hTag()&&!gTag(o.istDatum)&&!gTag(o.startTag)?'Das ist der geplante Tag. War es ein anderer, bitte hier ändern – dieser Tag steht im Rapport.':'Dieser Tag steht im Rapport.'};
/* Einsatz auf den echten Tag setzen, mit Ankunft/Ende als Zeit (Version 53); der Kalender am PC zieht nach. Der geplante Termin bleibt in o.geplant. */
function setIst(o,t){const a=o.aufwand||{},hm=x=>/^\d{1,2}:\d{2}$/.test(x||'');
if(o.datum!==t){if(!o.geplant&&o.datum)o.geplant={datum:o.datum,von:o.zeitVon,bis:o.zeitBis};
o.datum=t;delete o.pdfNr;if(hm(a.ankunft)){o.zeitVon=a.ankunft;if(hm(a.ende))o.zeitBis=a.ende}
if(o.geplant&&o.geplant.datum===t)delete o.geplant}
o.istDatum=t}
/* Ware im Fachmarkt schon abgeholt? {weg, d}. Reihenfolge: von Hand im Auftrag eingetragen (abholHand) → Tag der abgeschlossenen Abholung →
   «eingeladen» in einer Ladeliste → Datum vom PC, aber nur wenn es in der App keine eigene Abholung gibt. Ein geplantes Abholdatum
   darf nie als «Abgeholt am …» erscheinen (DS2133549: abgeholt am 18.12.2026, im Rapport stand der geplante 28.12.). */
const abgeholt=o=>{const ab=abhOf(o),d=gTag(o.abholDatum)?o.abholDatum:'';
if(o.abholHand&&d)return{weg:true,d};if(ab&&ab.status==='abgeschlossen')return{weg:true,d:ab.datum||''};
if(ab&&hasLad(ab)&&ab.ladung.some(r=>r.nr===o.nr&&r.st==='ok'))return{weg:true,d:d||istTag(ab)};
return ab||!d?{weg:false,d:''}:{weg:true,d}};
/* Aufträge vom PC haben oft noch keinen Materialstandort: Gibt es in der App eine Abholung dazu, ist die Ware dort */
const matTyp=o=>o.materialTyp||(o.art!=='Abholung'&&o.art!=='Ausmass'&&abhOf(o)?'Fachmarkt':'');
const imMarkt=o=>o.art!=='Abholung'&&o.art!=='Ausmass'&&matTyp(o)==='Fachmarkt';
const abhAdr=o=>[o.abhol.strasse,clean(`${o.abhol.plz} ${o.abhol.ort}`)].filter(Boolean);   // Adresse des Abholorts (Einsatz Abholung)
/* Anzahl Kartons (z. B. Gläser) und Pakete (z. B. Dichtungen): bei der Abholung gezählt und in Montage/Service übernommen,
   dort jederzeit von Hand änderbar (+/− im Reiter Einsatz). Pakete gibt es beim Service (sonst nur, wenn schon eine Zahl da ist). */
/* Version 48: dazu lose Gläser (einzeln, nicht eingepackt) – z. B. Seebach: 3 Kartons und 2 lose Gläser */
const CNT={kartons:['Karton','Kartons'],glaeser:['loses Glas','lose Gläser'],pakete:['Paket','Pakete']};
const cntWort=(k,n)=>n+' '+CNT[k][+n===1?0:1];
/* Version 46: Zahl aus der Ladeliste einer Sammel-Abholung (gleiche Nummer, nicht «nicht vor Ort»; «eingeladen» zuerst),
   auch wenn der Auftrag erst später vom PC kommt. Eigene Zahl im Auftrag hat immer Vorrang. */
const ladCnt=(o,k)=>{if(!o.nr||o.art==='Abholung')return'';let best='';
for(const a of Object.values(L.orders))if(a.id!==o.id&&hasLad(a))for(const x of a.ladung)if(x.nr===o.nr&&x.st!=='fehlt'){const n=String(x[k]||'').trim();if(n&&x.st==='ok')return n;if(n&&!best)best=n}
return best};
const cntOf=(o,k)=>{const ab=o.art!=='Abholung'&&abhOf(o);return String(o[k]||'').trim()||(ab&&!ab.sammel&&!hasLad(ab)&&String(ab[k]||'').trim())||ladCnt(o,k)||''};
/* Zähler: Kartons immer; Pakete beim Service, lose Gläser bei Montage/Abholung – sonst nur, wenn schon eine Zahl da ist */
const cntKeys=o=>{const sv=o.art==='Service'||(o.art==='Abholung'&&(montOf(o)||{}).art==='Service');return Object.keys(CNT).filter(k=>k==='kartons'||(k==='pakete'?sv:!sv)||cntOf(o,k))};
const kartTxt=o=>cntKeys(o).map(k=>cntOf(o,k)?cntWort(k,cntOf(o,k)):'').filter(Boolean).join(' · ');
function kartSync(o){if(o.art!=='Abholung'||!o.nr||o.sammel||hasLad(o))return;   // Sammel-Abholung (Ware für mehrere Aufträge): Total nicht verteilen
for(const x of Object.values(L.orders))if(x.nr===o.nr&&x.art!=='Abholung'&&x.status!=='abgeschlossen'){let ch=false;
for(const k of Object.keys(CNT)){const n=String(o[k]||'').trim();if(n&&String(x[k]||'').trim()!==n){x[k]=n;ch=true}}if(ch)saveAuto(x)}}
/* Version 47: Zahlen fest in den Folgeauftrag schreiben (nicht nur grau anzeigen). Jeder offene Montage-/Service-Auftrag mit
   derselben Nummer bekommt in leere Felder die Zahl aus der Abholung bzw. aus der Zeile der Ladeliste – 1:1, auch wenn der
   Auftrag erst später vom PC kommt. Läuft nach jedem Abgleich. Eine eigene Zahl im Auftrag (auch 0) bleibt stehen. */
function cntFill(){let n=0;for(const o of Object.values(L.orders)){if(o.art==='Abholung'||!o.nr||o.status==='abgeschlossen')continue;let ch=false;
for(const k of Object.keys(CNT))if(!String(o[k]||'').trim()){const v=cntOf(o,k);if(v){o[k]=v;ch=true}}
if(ch){saveAuto(o);n++}}return n}
/* Zähler mit − / + und Zahlenfeld; leer = aus der Abholung übernommen (als graue Zahl sichtbar) */
const stepHtml=(o,k)=>{const v=String(o[k]||'').trim(),fb=v?'':cntOf(o,k);
return`<div class="kart"><button class="btn ghost" data-act="kart" data-f="${k}" data-v="-1" aria-label="Ein ${CNT[k][0]} weniger">−</button><input type="number" inputmode="numeric" min="0" data-f="${k}" value="${esc(v)}" placeholder="${esc(fb||'0')}" aria-label="Anzahl ${CNT[k][1]}"><button class="btn ghost" data-act="kart" data-f="${k}" data-v="1" aria-label="Ein ${CNT[k][0]} mehr">+</button><span class="kl">${CNT[k][1]}</span></div>`};
/* Materialstandort als Stichwort: Beim Endkunden / Im Lager … / Im Fachmarkt – noch abzuholen / Abgeholt am … */
const matOrt=o=>{const t=matTyp(o);if(t==='Kunde')return'Beim Endkunden';if(t==='Lager')return lager();
if(t==='Fachmarkt'){const{weg,d}=abgeholt(o);return weg?`Abgeholt${d?' am '+dShort(d):''}`:o.materialTyp||isBaumarkt(abhOf(o))?'Im Fachmarkt – noch abzuholen':'Noch abzuholen'}return''};
const matTxt=o=>[matOrt(o),kartTxt(o)].filter(Boolean).join(' · ');
/* Sammel-Abholung (Version 35/36): Ladeliste o.ladung [{txt, nr, kartons, pakete, st, eigen}] – pro Kunde/Objekt eine Zeile mit eigener Anzahl
   (kleine − / + Zähler im Feld Auftrag – Beschreibung). Das Total steht in o.kartons / o.pakete; Zeilen "nicht vor Ort" zählen nicht mit.
   st: '' offen · 'ok' eingeladen · 'fehlt' nicht vor Ort · 'gelassen' vor Ort gelassen (kein Platz, später abholen; ab Version 45). Jede Zeile lässt sich entfernen (der Auftrag selbst bleibt).
   Eine geänderte Zahl geht auch in den offenen Auftrag mit derselben Nummer (Montage/Service); ist das Material dort "im Fachmarkt",
   setzt "eingeladen" das Abholdatum und "nicht vor Ort" nimmt es wieder weg (noch abzuholen). eigen = von Hand hinzugefügte Zeile. */
const hasLad=o=>o.art==='Abholung'&&Array.isArray(o.ladung)&&o.ladung.length>0;
const LST={ok:'eingeladen',fehlt:'nicht vor Ort',gelassen:'vor Ort gelassen'};
const ladAus=x=>x.st==='fehlt'||x.st==='gelassen';   // zählt nicht ins Total (nicht im Fahrzeug)
const ladTxt=x=>Object.keys(CNT).filter(k=>+x[k]>0).map(k=>cntWort(k,+x[k])).join(' · ');
const ladList=o=>o.ladung.filter(x=>x.txt||ladTxt(x)).map(x=>(x.txt||'Weitere Position')+(ladTxt(x)?': '+ladTxt(x):'')+(LST[x.st]?' – '+LST[x.st]:''));
function ladTotal(o){for(const k of Object.keys(CNT)){const s=o.ladung.reduce((a,x)=>a+(ladAus(x)?0:parseInt(x[k],10)||0),0);o[k]=s?String(s):''}}
function ladSync(o,x){if(!x||!x.nr)return;for(const y of Object.values(L.orders))if(y.nr===x.nr&&y.art!=='Abholung'&&y.status!=='abgeschlossen'){let ch=false;
if(x.st!=='fehlt')for(const k of Object.keys(CNT)){const n=String(x[k]||'').trim();if(n&&String(y[k]||'').trim()!==n){y[k]=n;ch=true}}
if(imMarkt(y)&&x.st&&!y.abholHand){const d=x.st==='ok'?istTag(o):'';if((y.abholDatum||'')!==d){y.abholDatum=d;ch=true}}
if(ch)saveAuto(y)}}
const ladStep=(i,x,k)=>`<div class="kart sm"><button class="btn ghost" data-act="ladK" data-f="ladung.${i}.${k}" data-v="-1" aria-label="Ein ${CNT[k][0]} weniger">−</button><input type="number" inputmode="numeric" min="0" data-f="ladung.${i}.${k}" value="${esc(x[k]||'')}" placeholder="0" aria-label="Anzahl ${CNT[k][1]}"><button class="btn ghost" data-act="ladK" data-f="ladung.${i}.${k}" data-v="1" aria-label="Ein ${CNT[k][0]} mehr">+</button><span class="kl">${CNT[k][1]}</span></div>`;
const ladStBtn=(i,x,s,t)=>`<button class="btn ghost lst ${s}${x.st===s?' on':''}" data-act="ladSt" data-v="${i}" data-s="${s}" aria-pressed="${x.st===s}">${t}</button>`;
function ladHtml(o,closed){return`<div class="lad">${o.ladung.map((x,i)=>`<div class="ladr${x.st?' '+x.st:''}"><div class="ladt">${x.eigen&&!closed?`<input data-f="ladung.${i}.txt" value="${esc(x.txt)}" placeholder="Kunde / Objekt und was eingeladen wird" autocomplete="off">`:esc(x.txt)||'<span class="mut">–</span>'}</div>
<div class="ladc">${closed?`<b>${esc(ladTxt(x))||'–'}</b>${LST[x.st]?` <span class="lsttxt ${x.st}">${LST[x.st]}</span>`:''}`
:Object.keys(CNT).map(k=>ladStep(i,x,k)).join('')+`<div class="lsts">${ladStBtn(i,x,'ok','✓ Eingeladen')}${ladStBtn(i,x,'gelassen','Vor Ort gelassen')}${ladStBtn(i,x,'fehlt','Nicht vor Ort')}</div><button class="btn plain ladx" data-act="ladDel" data-v="${i}" aria-label="Zeile entfernen" title="Zeile entfernen">${IC.x}</button>`}</div></div>`).join('')}
<div class="ladr tot"><div class="ladt"><b>Total</b>${(()=>{const n=['gelassen','fehlt'].filter(s=>o.ladung.some(x=>x.st===s)).map(s=>'«'+LST[s]+'»');return n.length?' <span class="mut">(ohne '+n.join(' und ')+')</span>':''})()}</div><div class="ladc" id="ladTot"><b>${esc(kartTxt(o))||'–'}</b></div></div>
${closed?'':'<button class="btn ghost" data-act="ladAdd">+ Weitere Zeile</button>'}</div>`}
function ladShow(o){const t=kartTxt(o)||'–',a=document.getElementById('ladTot'),s=document.querySelector('.ladsum');if(a)a.innerHTML=`<b>${esc(t)}</b>`;if(s)s.textContent=t}
/* Arbeitszeit: nur Ankunft (Start) bis Fertig (Stopp). aufwand.weitere bleibt nur für alte Daten im Datenmodell. */
const ivs=o=>{const a=o.aufwand;return[{von:a.ankunft,bis:a.ende},...a.weitere]};
const ivMin=iv=>{const s=mins(iv.von),e=mins(iv.bis);if(s==null||e==null)return null;let d=e-s;if(d<0)d+=1440;return d};
const zwTxt=iv=>{const d=ivMin(iv||{});return d==null?'–':hf(q4(d))};
/* Version 59 (Wunsch Toni): Uhrzeit in der Auftragsliste. Abgeschlossen = wirkliche Arbeitszeit (Ankunft bis Fertig) wie im Kalender,
   sonst der geplante Termin. Die Reihenfolge am Tag geht nach dieser Uhrzeit, bei gleicher Uhrzeit Abholungen zuerst. Ein Zusatz-Rapport
   steht nie mehr ohne Uhrzeit am Schluss: Er kommt nach seiner Uhrzeit vor oder nach den Hersteller-Auftrag, ohne Uhrzeit direkt danach. */
const lz=o=>{const l=ivs(o).filter(x=>mins(x.von)!=null);
return l.length&&(o.status==='abgeschlossen'||!o.zeitVon)?{von:l[0].von,bis:l[l.length-1].bis||''}:{von:o.zeitVon,bis:o.zeitBis}};
function lKey(o){const t=x=>(v=>v?v.padStart(5,'0'):'')(lz(x).von),k=(x,r)=>(x.datum||'9')+(t(x)||'99')+r,rang=x=>x.art==='Abholung'?'0':'1';
if(!zus(o))return k(o,rang(o));
const b=L.orders[o.zusatzVon],nr='z'+(o.zusatzNr||1)+(o.teil||'');
return b&&!zus(b)&&b.datum===o.datum&&(!t(o)||t(o)===t(b))?k(b,rang(b))+nr:k(o,'0')+nr}
const runTxt=o=>{const all=ivs(o),l=all[all.length-1];return l.von&&!l.bis?durTxt(l.von,nowHM()):''};
function calc(o){const a=o.aufwand;let sum=0,any=false;for(const iv of ivs(o)){const d=ivMin(iv);if(d!=null){sum+=d;any=true}}
/* Pause und Fahrt werden nicht mehr erfasst: gezählt wird nur die Arbeitszeit (Timer bzw. Start–Ende) */
const arbH=any?q4(sum):null;return{arbH}}

/* ---------- Lokaler Speicher ---------- */
const KEY='rapport-ac-v1';
let L={orders:{},dirty:{},gone:{},meta:{},firma:{name:'A. Corso Glas-Duschen',adresse:'',tel:'',email:'',web:'',techniker:''},katalog:null,cfg:{kundenPfad:CFG.kundenPfad,appPfad:CFG.appPfad},kunden:null,ui:{filter:'offen',day:'',fotoTyp:'vorher'}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s){for(const k in s)L[k]=s[k];L.ui=Object.assign({filter:'offen',day:'',fotoTyp:'vorher'},s.ui||{});L.cfg=Object.assign({kundenPfad:CFG.kundenPfad,appPfad:CFG.appPfad},s.cfg||{});L.meta=L.meta||{}}}catch(e){}
for(const id in L.orders)L.orders[id]=norm(L.orders[id],id);
let lsWarned=false;
const persist=()=>{try{L.ui.t=Date.now();localStorage.setItem(KEY,JSON.stringify(L))}catch(e){if(!lsWarned&&e&&e.name==='QuotaExceededError'){lsWarned=true;toast('Speicher auf dem Gerät ist voll')}}};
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
let neuAn=false;   // gerade eben angemeldet -> Aufträge von heute zeigen (Version 56)
let msalApp=null,account=null,auth=CFG.clientId?'start':'aus';   // start | aus | abgemeldet | ok | erneuern
if(CFG.clientId)sync='busy';
const redirectUri=()=>location.origin+location.pathname.replace(/index\.html$/,'');
async function initAuth(){
if(!CFG.clientId||!window.msal||!/^https?:/.test(location.protocol)){auth='aus';return}
try{msalApp=new msal.PublicClientApplication({auth:{clientId:CFG.clientId,authority:CFG.authority,redirectUri:redirectUri(),navigateToLoginRequestUrl:false},cache:{cacheLocation:'localStorage',storeAuthStateInCookie:true}});
if(msalApp.initialize)await msalApp.initialize();
const r=await msalApp.handleRedirectPromise();if(r&&r.account){account=r.account;neuAn=true}}catch(e){console.warn(e);toast('Anmeldung nicht abgeschlossen: '+(e.errorCode||e.message||e))}
if(!account&&msalApp){const a=msalApp.getAllAccounts();if(a.length)account=a[0]}
auth=account?'ok':'abgemeldet'}
async function token(){
if(!msalApp||!account)throw{code:'login'};if(!online())throw{code:'net'};   // ohne Empfang nie 'Neu anmelden' auslösen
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
/* Version 51: jede Anfrage hat eine Frist – Lesen 30 s, Hochladen 2 Min. plus Zeit für die Grösse (mind. 20 KB/s).
   Vorher konnte ein hängendes Hochladen im Funkloch den ganzen Abgleich bis zum Neustart der App blockieren. */
async function gfetch(u,opt={}){const t=await token();let r;
const get=!opt.method||opt.method==='GET',sz=(opt.body&&opt.body.size)||0,ac=new AbortController(),tm=setTimeout(()=>ac.abort(),get?30000:120000+sz/20);
try{r=await fetch(u.startsWith('http')?u:G+u,Object.assign({},opt,{signal:ac.signal},{headers:Object.assign({Authorization:'Bearer '+t},opt.headers||{})}))}catch(e){throw{code:'net'}}finally{clearTimeout(tm)}
if(r.status===401){auth='erneuern';renderBanner();throw{code:'login'}}
if(r.status===429||r.status===503){throw{code:'net'}}
return r}
/* Dateien lesen nur über die downloadUrl: /content leitet um, was der Browser mit Anmeldung nicht zulässt */
async function readItem(p){const r=await gfetch(pathUrl(p));if(r.status===404)return null;if(!r.ok)throw{code:'graph',status:r.status};
const it=await r.json();const dl=it['@microsoft.graph.downloadUrl'];if(!dl)return null;const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),30000);
try{const x=await fetch(dl,{signal:ac.signal});return x.ok?{text:await x.text(),et:it.eTag||'',mod:it.lastModifiedDateTime||''}:null}catch(e){throw{code:'net'}}finally{clearTimeout(tm)}}
async function readText(p){const x=await readItem(p);return x?x.text:null}
async function listChildren(p){let u=pathUrl(p,'/children?$top=200');const out=[];
while(u){const r=await gfetch(u);if(r.status===404)return null;if(!r.ok)throw{code:'graph',status:r.status};const j=await r.json();out.push(...j.value);u=j['@odata.nextLink']||null}return out}
async function putFile(p,blob,type,lbl){if(blob.size>4e6)return putBig(p,blob,lbl);const r=await gfetch(pathUrl(p,'/content?@microsoft.graph.conflictBehavior=replace'),{method:'PUT',headers:{'Content-Type':type||'application/octet-stream'},body:blob});
if(!r.ok)throw{code:'graph',status:r.status};return r.json()}
/* Grosse Dateien (Videos): Upload-Sitzung, in Stücken von 10 MB */
async function putBig(p,blob,lbl){const r=await gfetch(pathUrl(p,'/createUploadSession'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item:{'@microsoft.graph.conflictBehavior':'replace'}})});
if(!r.ok)throw{code:'graph',status:r.status};const up=(await r.json()).uploadUrl,CH=320*1024*32;let res;
for(let s=0;s<blob.size;s+=CH){const e=Math.min(s+CH,blob.size);
const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),120000+(e-s)/20);
try{res=await fetch(up,{method:'PUT',signal:ac.signal,headers:{'Content-Range':`bytes ${s}-${e-1}/${blob.size}`},body:blob.slice(s,e)})}catch(x){throw{code:'net'}}finally{clearTimeout(tm)}
if(!res.ok)throw{code:'graph',status:res.status};if(lbl&&blob.size>2e7)toast(`${lbl}: ${Math.round(e/blob.size*100)} % hochgeladen`)}
return res.json()}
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
const el=$('#sync');if(el){el.dataset.s=sync==='login'?'offline':sync==='fehler'?'fehler':sync;
const need=sync==='login'&&auth!=='aus';el.classList.toggle('need',need);   // kleines Schild "Anmelden" statt grossem Hinweis
if(need){el.dataset.act='login';el.setAttribute('role','button')}else{el.removeAttribute('data-act');el.removeAttribute('role')}
el.querySelector('span').textContent=need?(auth==='erneuern'?'Neu anmelden':'Anmelden'):t;el.title=need?'Mit Microsoft anmelden – Abgleich mit OneDrive':t}}
let reAuthT=0;
async function syncAll(){
/* nach einem Funkloch: Anmeldung still erneuern, sobald wieder Empfang da ist (nicht dauerhaft 'Neu anmelden' zeigen) */
if(auth==='erneuern'&&msalApp&&account&&online()&&Date.now()-reAuthT>60e3){reAuthT=Date.now();try{await token()}catch(e){}}
if(auth!=='ok'){setSync(auth==='aus'?'lokal':'login');return}
if(!online()){setSync('offline');return}
if(syncing){syncAgain=true;return}
syncing=true;setSync('busy');
try{
await ensureFolder(ordersDir());mergedN=0;let bad=0;
for(const id of Object.keys(L.gone)){const r=await gfetch(pathUrl(ordersDir()+'/'+id+'.json'),{method:'DELETE'});if(r.ok||r.status===404){delete L.gone[id];delete L.meta[id];idb.del(baseKey(id))}}
/* ein Auftrag, den OneDrive gerade nicht annimmt, hält die anderen nicht mehr auf (Version 51) */
for(const id of Object.keys(L.dirty)){try{await pushOrder(id)}catch(e){if(!e||e.code!=='graph')throw e;bad++;console.warn('Push',id,e.status)}}
const items=await listChildren(ordersDir());const seen=new Set();let changed=false;
for(const it of items||[]){if(!it.file||!/\.json$/i.test(it.name))continue;const id=it.name.replace(/\.json$/i,'');seen.add(id);
if(L.dirty[id]||L.gone[id])continue;const m=L.meta[id];
if(!L.orders[id]||!m||m.mod!==it.lastModifiedDateTime){
let x;try{x=await readItem(ordersDir()+'/'+it.name)}catch(e){if(e&&(e.code==='login'||e.code==='net'))throw e;continue}
let v=null;try{v=x&&JSON.parse(x.text)}catch(e){}
/* Version 51: während des Ladens auf diesem Gerät geändert → die eigene Eingabe bleibt (wird beim Hochladen zusammengeführt) */
if(!v||typeof v!=='object'||L.dirty[id]||L.gone[id])continue;
const n=norm(v,id);L.orders[id]=n;L.meta[id]={mod:x.mod||it.lastModifiedDateTime,et:x.et||it.eTag||'',b:1};setBase(id,stable(n));changed=true}
else if(m){if(it.eTag&&m.et!==it.eTag)m.et=it.eTag;if(!m.b){setBase(id,stable(L.orders[id]));m.b=1}}}   // gleicher Stand wie in OneDrive: als Grundlage für das Zusammenführen merken
/* Aufträge, die in OneDrive gelöscht wurden, auch hier entfernen – aber nie alle auf einmal, wenn der Ordner leer oder nicht lesbar ist */
if(items&&(seen.size||Object.keys(L.meta).length<3))for(const id of Object.keys(L.orders))if(L.meta[id]&&!seen.has(id)&&!L.dirty[id]){delete L.orders[id];delete L.meta[id];idb.del(baseKey(id));changed=true}
if(cntFill())changed=true;   // Kartons/Pakete aus Abholung/Ladeliste fest übernehmen (Version 47)
await pullSettings();
persist();lastSync=Date.now();setSync(bad?'fehler':Object.keys(L.dirty).length?'busy':'ok');
if(mergedN){toast(mergedN===1?'Ein Auftrag wurde auch auf einem anderen Gerät geändert – beides ist übernommen':mergedN+' Aufträge wurden auch auf einem anderen Gerät geändert – beides ist übernommen');changed=true}
if(changed)softRender();
}catch(e){setSync(e&&e.code==='login'?'login':e&&e.code==='net'?'offline':'fehler');if(e&&e.code==='graph')console.warn('Graph',e.status)}
syncing=false;
if(syncAgain){syncAgain=false;setTimeout(syncAll,300)}else{processOutbox();prefetchPdfs()}}
/* ---------- Version 51: kein Überschreiben zwischen Geräten ----------
   Hochgeladen wird nur, wenn der Auftrag in OneDrive noch der Stand ist, den dieses Gerät kennt (eTag, «If-Match»).
   Hat ihn inzwischen ein anderes Gerät oder der PC geändert, werden beide Fassungen Feld für Feld zusammengeführt:
   was nur auf einer Seite geändert wurde, bleibt; nur wenn beide Seiten dasselbe Feld geändert haben, gilt dieses Gerät.
   Fotos (mit id) und Zeilen (gleiche Anzahl) werden einzeln zusammengeführt. Grundlage = letzter gemeinsamer Stand (IndexedDB «base:<id>»). */
let mergedN=0;
const baseKey=id=>'base:'+id,setBase=(id,s)=>idb.put(baseKey(id),s);
const isO=x=>!!x&&typeof x==='object'&&!Array.isArray(x),sameV=(a,b)=>stable(a)===stable(b);
const leer=x=>x==null||x===''||(Array.isArray(x)&&!x.length)||(isO(x)&&!Object.keys(x).length);
function merge3(b,l,s){const hb=b!==undefined;
if(sameV(l,s))return l;if(hb&&sameV(b,l))return s;if(hb&&sameV(b,s))return l;
if(isO(l)&&isO(s)){const o={};for(const k of new Set([...Object.keys(l),...Object.keys(s)])){const v=merge3(isO(b)?b[k]:undefined,l[k],s[k]);if(v!==undefined)o[k]=v}return o}
if(Array.isArray(l)&&Array.isArray(s)){const ba=Array.isArray(b)?b:[];
if((l.length||s.length)&&[...l,...s].every(x=>isO(x)&&x.id)){const B=new Map(ba.filter(isO).map(x=>[x.id,x])),S=new Map(s.map(x=>[x.id,x])),LI=new Set(l.map(x=>x.id)),out=[];
for(const x of l){const sx=S.get(x.id),bx=B.get(x.id);if(!sx){if(bx&&sameV(bx,x))continue;out.push(x)}else out.push(merge3(bx,x,sx))}   // dort gelöscht und hier unverändert → weg
for(const x of s)if(!LI.has(x.id)&&!B.has(x.id))out.push(x);return out}   // dort neu dazugekommen
if(ba.length===l.length&&l.length===s.length&&[...l,...s].every(isO))return l.map((x,i)=>merge3(isO(ba[i])?ba[i]:undefined,x,s[i]))}
return leer(l)&&!leer(s)?s:l}
async function mergeServer(id){const x=await readItem(ordersDir()+'/'+id+'.json');if(!L.orders[id])return;
if(!x){delete L.meta[id];return}   // in OneDrive gelöscht: die Fassung dieses Geräts wird wieder hochgeladen (nichts geht verloren)
let s=null;try{s=norm(JSON.parse(x.text),id)}catch(e){}
if(!s){L.meta[id]={mod:x.mod,et:x.et};return}   // unlesbare Datei in OneDrive: Fassung dieses Geräts gilt
const bt=await idb.get(baseKey(id));let b;try{b=bt?JSON.parse(bt):undefined}catch(e){}
const l=L.orders[id];   // erst jetzt lesen: Eingaben während des Ladens gehören dazu
const m=norm(merge3(b,JSON.parse(stable(l)),JSON.parse(stable(s))),id);
L.orders[id]=m;L.meta[id]={mod:x.mod,et:x.et,b:1};setBase(id,stable(s));L.dirty[id]=1;mergedN++;persist()}
async function pushOrder(id){for(let i=0;i<3;i++){const o=L.orders[id];if(!o){delete L.dirty[id];return}const snap=stable(o),p=ordersDir()+'/'+id+'.json',m=L.meta[id];let et=m&&m.et;
if(m&&!et){const r=await gfetch(pathUrl(p));   // Stand aus einer älteren App-Version ohne eTag: zuerst nachsehen, ob OneDrive noch gleich ist
if(r.ok){const it=await r.json();if(it.lastModifiedDateTime===m.mod)et=it.eTag||'';else{await mergeServer(id);continue}}else if(r.status!==404)throw{code:'graph',status:r.status}}
const r=await gfetch(pathUrl(p,'/content?@microsoft.graph.conflictBehavior=replace'),{method:'PUT',headers:Object.assign({'Content-Type':'application/json'},et?{'If-Match':et}:{}),body:new Blob([snap],{type:'application/json'})});
if(r.status===412){await mergeServer(id);continue}   // inzwischen anderswo geändert
if(!r.ok)throw{code:'graph',status:r.status};const res=await r.json();
L.meta[id]={mod:res.lastModifiedDateTime,et:res.eTag||'',b:1};setBase(id,snap);if(stable(L.orders[id])===snap)delete L.dirty[id];persist();return}}
let setT=null;
async function pullSettings(){try{const t=await readText(L.cfg.appPfad+'/einstellungen.json');if(t){const v=JSON.parse(t);if(v&&v.firma&&!L.firmaDirty)L.firma=Object.assign(L.firma,v.firma)}}catch(e){if(e&&e.code==='login')throw e}
if(L.firmaDirty){try{await putFile(L.cfg.appPfad+'/einstellungen.json',new Blob([JSON.stringify({firma:L.firma},null,2)]),'application/json');L.firmaDirty=false}catch(e){if(e&&(e.code==='login'||e.code==='net'))throw e}}
/* Optionaler Katalog <appPfad>/katalog.json: {"material":[{"nr","bez","einheit"}],"dienst":[{"code","bez","einheit"}]} */
if(!L.katalogT||Date.now()-L.katalogT>10*60000){try{const t=await readText(L.cfg.appPfad+'/katalog.json');L.katalogT=Date.now();
if(t){const v=JSON.parse(t);if(v&&typeof v==='object')L.katalog={material:Array.isArray(v.material)?v.material:[],dienst:Array.isArray(v.dienst)?v.dienst:[],preise:isO(v.preise)?v.preise:{}}}else L.katalog=null}catch(e){if(e&&e.code==='login')throw e}}}
const timers={};
function save(o,quick){o.geaendert=new Date().toISOString();L.orders[o.id]=o;L.dirty[o.id]=1;persist();clearTimeout(timers.s);
timers.s=setTimeout(syncAll,quick?100:1500);if(auth==='ok')setSync('busy')}
/* Version 57: Anzahl oder Abholdatum übernommen – für den Abgleich am PC gilt der Auftrag weiter als «in der App unverändert»,
   damit er mitzieht, wenn der Termin im Kalender noch verschoben wird */
function saveAuto(o){const u=!!o.kalSync&&o.geaendert===o.kalSync;save(o);if(u){o.kalSync=o.geaendert;persist()}}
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
let outBusy=false,outErrT=0;
async function refreshOutSum(){const all=await idb.all('out');outSum={};for(const[,v]of all){(outSum[v.oid]=outSum[v.oid]||[]).push(v.label)}}
async function outAdd(item){await idb.put(item.key,item,'out')}
/* Version 51: eine Datei, die OneDrive ablehnt, blockiert die übrigen nicht mehr – sie bleibt in der Warteschlange und wird später nochmals versucht */
async function processOutbox(){
if(outBusy||auth!=='ok'||!online())return;outBusy=true;let bad=0,st=0;
try{const all=(await idb.all('out')).sort((a,b)=>a[1].t-b[1].t);
for(const[k,v]of all){const dir=v.path.slice(0,v.path.lastIndexOf('/'));
try{await ensureFolder(dir);await putFile(v.path,v.blob,v.type,v.label)}catch(e){if(e&&e.code==='graph'){bad++;st=e.status;continue}throw e}
await idb.del(k,'out');
const o=L.orders[v.oid];if(o&&v.foto){const f=o.fotos.find(x=>x.id===v.foto);if(f){f.up=v.path;save(o)}}
if(o&&o.ablage&&(!v.foto||v.ab)){o.ablage.ok=(o.ablage.ok||0)+1;if(o.ablage.ok>=o.ablage.n){o.ablage.status='fertig';o.ablage.fertig=new Date().toISOString()}save(o)}
await refreshOutSum();if(view==='order'&&curId===v.oid&&(tab==='rapport'||tab==='fotos'))softRender()}
if(bad&&Date.now()-outErrT>600e3){outErrT=Date.now();toast(`${bad===1?'1 Datei':bad+' Dateien'} noch nicht in OneDrive (Fehler ${st}) – wird später nochmals versucht`)}
}catch(e){if(e&&e.code==='graph')toast('Ablage in OneDrive fehlgeschlagen ('+e.status+')')}
outBusy=false;await refreshOutSum();if(view==='list')softRender()}
/* Kundenordner bestimmen (falls noch keiner gesetzt ist) */
/* Version 49: Abholungen, die nicht bei Hornbach oder OBI sind (z. B. aus dem eigenen Lager bei Steiner Homedesign), kommen in den
   Ordner «Abgeholte Ware» (bei den Kundenordnern). Hornbach/OBI: wie bisher zum Auftrag/Kunden (Duschservice-Ordner).
   Ein von Hand gewählter Ordner («Ordner ändern») bleibt. */
const ABH_DIR='Abgeholte Ware';
const isBaumarkt=o=>/hornbach|\bobi\b/i.test([o.abhol.name,o.abhol.strasse,o.materialort].join(' '));
const abhDir=()=>L.cfg.kundenPfad.replace(/\/+$/,'')+'/'+ABH_DIR;
function lagerOrdner(o){if(o.art!=='Abholung'||isBaumarkt(o)||o.ordnerWahl||o.ordner===abhDir())return false;if(o.ordner&&!o.ordnerNeu&&!o.kOrdner)o.kOrdner=o.ordner;o.ordner=abhDir();o.ordnerNeu=false;return true}
/* Version 50: Ablage (o.ordner) und Kundenordner zum Nachschlagen getrennt. Liegt eine Abholung in «Abgeholte Ware», werden Auftrags-PDF,
   Kundenordner (History) und OneDrive-Fotos im Ordner des Kunden gesucht: o.kOrdner, sonst der Ordner des Auftrags mit gleicher Nr. */
const kOrd=o=>{if(o.art!=='Abholung'||o.ordner!==abhDir())return o.ordner||'';if(o.kOrdner)return o.kOrdner;
const f=o.nr&&Object.values(L.orders).find(x=>x.id!==o.id&&x.art!=='Abholung'&&x.nr===o.nr&&x.ordner);return f?f.ordner:o.ordner};
/* Im gemeinsamen Ordner darf kein Rapport einen anderen überschreiben: zweite Abholung mit gleichem Tag und Namen → « 2» im Dateinamen.
   Die Nummer wird beim ersten Ablegen fest beim Auftrag gespeichert (o.pdfNr), damit sie sich später nicht verschiebt. */
function abhNr(o){if(o.art!=='Abholung'||o.ordner!==abhDir())return 1;if(o.pdfNr)return o.pdfNr;const k=x=>rTag(x)+'|'+nameVn(x),used=new Set();
for(const x of Object.values(L.orders))if(x.id!==o.id&&x.art==='Abholung'&&x.ordner===o.ordner&&k(x)===k(o))used.add(x.pdfNr||(x.status==='abgeschlossen'?1:0));
let n=1;while(used.has(n))n++;return n}
const fixNr=o=>{if(o.art==='Abholung'&&o.ordner===abhDir()&&!o.pdfNr)o.pdfNr=abhNr(o)};
async function ensureOrdner(o){if(lagerOrdner(o))save(o);if(o.ordner)return true;const s=auth==='ok'&&online()?await suggestFolder(o).catch(()=>null):null;
if(s&&s.many){await new Promise(res=>pickFolder(o,res));if(!o.ordner){toast('Kein Ordner gewählt');return false}}
else o.ordner=(s&&s.path)||L.cfg.kundenPfad+'/'+folderName(o);return true}
/* Dateinamen: "2026-12-04 Rudin Jens vorher 1.jpg", Videos "2026-12-04 Rudin Jens nachher video 1.mov" */
/* Fotos aus dem Kundenordner (f.od) liegen schon in OneDrive: sie werden nicht nochmals hochgeladen und nicht mitgezählt */
/* Version 52: Fotos pro Dusche. Bei mehreren Duschen im gleichen Rapport gehört jedes neue Foto zu einer Dusche (f.du: 0 = Dusche 1, 1… = o.duschen[]).
   Es bekommt den Namen der Dusche in den Dateinamen und kommt in den Unterordner mit diesem Namen, z. B.
   «Whg 4.3, DG Lx/2026-12-11 Steiner Homedesign AG Whg 4.3, DG Lx vorher 1.jpg». Ältere Fotos ohne f.du heissen und liegen wie bisher. */
const multiDu=o=>o.duschen.length>0;
const duIdx=o=>multiDu(o)?Math.min(duSel[o.id]||0,o.duschen.length):0;
const fDu=(o,f)=>Math.min(f.du||0,o.duschen.length);
const duNm=(o,j)=>{const d=duList(o)[j];return d?(String(d.name||'').trim()||'Dusche '+d.nr):''};
const safeNm=s=>String(s).replace(/[\\/:*?"<>|#%]+/g,' ').replace(/\s+/g,' ').trim().replace(/[. ]+$/,'');
function fotoNames(o){const cnt={},m={};for(const f of o.fotos){if(f.od)continue;const du=f.du!=null&&multiDu(o)?safeNm(duNm(o,fDu(o,f))):'';
const k=f.typ+(f.vid?' video':''),ck=du+'|'+k;cnt[ck]=(cnt[ck]||0)+1;m[f.id]=`${du?du+'/':''}${rTag(o)} ${nameVn(o)}${sfx(o)}${du?' '+du:''} ${k} ${cnt[ck]}.${f.vid?f.ext||'mov':'jpg'}`}return m}
const fType=f=>f.vid?f.mime||'video/quicktime':'image/jpeg';
const nVid=o=>o.fotos.filter(f=>f.vid).length;
/* Version 57: Ein Foto, das schon im Kundenordner liegt, wird nicht nochmals hochgeladen, nur weil sich der Tag im Dateinamen geändert hat */
const ohneTag=p=>String(p||'').replace(/\/\d{4}-\d{2}-\d{2} (?=[^\/]*$)/,'/');
const fotoUp=(o,f,nm)=>!!f.od||(!!o.ordner&&ohneTag(f.up)===ohneTag(o.ordner+'/'+nm[f.id]));
/* Fotos sofort in den Kundenordner hochladen (ohne Abschliessen) */
async function upFotos(o){if(!o.fotos.length)return;if(!await ensureOrdner(o))return;fixNr(o);save(o);
const nm=fotoNames(o),t=Date.now();let n=0;
for(const f of o.fotos){if(fotoUp(o,f,nm))continue;const b=await fotoBlob(f);if(!b)continue;
await outAdd({key:o.id+'|'+f.id,oid:o.id,t:t+n,path:o.ordner+'/'+nm[f.id],blob:b,type:fType(f),label:nm[f.id],foto:f.id});n++}
await refreshOutSum();if(!n){toast('Alles ist schon in OneDrive');render();return}
toast(auth!=='ok'?'Wird nach der Microsoft-Anmeldung hochgeladen':!online()?'Wird hochgeladen, sobald Internet da ist':n===1?'Wird hochgeladen…':n+' Dateien werden hochgeladen…');render();processOutbox()}
async function ablegen(o,pdfBlob){
if(!await ensureOrdner(o))return toast('Ablage später im Reiter Rapport');fixNr(o);
const all=await idb.all('out');for(const[k,v]of all)if(v.oid===o.id)await idb.del(k,'out');
const t=Date.now();let n=0;
await outAdd({key:o.id+'|pdf',oid:o.id,t:t,path:o.ordner+'/'+pdfName(o),blob:pdfBlob,type:'application/pdf',label:pdfName(o),ab:1});n++;
const ib=await internBlob(o);if(ib)await outAdd({key:o.id+'|intern',oid:o.id,t:t+.5,path:o.ordner+'/'+internName(o),blob:ib,type:'application/pdf',label:internName(o),ab:1}),n++;   // Version 56
const nm=fotoNames(o);
for(const f of o.fotos){if(fotoUp(o,f,nm))continue;const b=await fotoBlob(f);if(!b)continue;
await outAdd({key:o.id+'|'+f.id,oid:o.id,t:t+n,path:o.ordner+'/'+nm[f.id],blob:b,type:fType(f),label:nm[f.id],foto:f.id,ab:1});n++}
o.ablage={status:'wartet',n,ok:0,zeit:new Date().toISOString()};if(imMarkt(o))o.ablage.mat=matOrt(o);   /* Version 57: was im abgelegten Rapport zur Ware steht */
save(o,true);await refreshOutSum();render();
if(auth!=='ok')toast('Gespeichert – wird nach der Microsoft-Anmeldung abgelegt');else if(!online())toast('Gespeichert – wird hochgeladen, sobald Internet da ist');
processOutbox()}

/* ---------- Fotos ---------- */
function shrink(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file);const im=new Image();
im.onload=()=>{const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');
c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
c.toBlob(b=>b?res(b):rej(new Error('leer')),'image/jpeg',.82)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Bildformat'))};im.src=u})}
async function fotoBlob(f){return await idb.get(f.id)}
/* Videos werden unverändert gespeichert (iPad: .mov), Fotos verkleinert */
const isVid=f=>/^video\//.test(f.type||'')||/\.(mov|mp4|m4v|3gp)$/i.test(f.name||'');
const vidExt=f=>{const m=/\.([a-z0-9]{2,4})$/i.exec(f.name||'');return m?m[1].toLowerCase():/mp4/.test(f.type||'')?'mp4':'mov'};
async function addPhotos(files){const o=cur();if(!o)return;let n=0,nv=0;
for(const file of files){const vid=isVid(file);try{const id=(vid?'v':'f')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const blob=vid?file:await shrink(file);await idb.put(id,blob);urls[id]=URL.createObjectURL(blob);
o.fotos.push(Object.assign({id,typ:L.ui.fotoTyp,t:new Date().toISOString()},multiDu(o)?{du:duIdx(o)}:{},vid?{vid:1,ext:vidExt(file),mime:file.type||'video/quicktime',mb:Math.round(file.size/1e5)/10}:{}));vid?nv++:n++;save(o);render()}
catch(e){toast(vid?'Video konnte nicht gespeichert werden (Speicher voll?)':'Foto konnte nicht gelesen werden')}}
if(n||nv)toast([n?(n===1?'1 Foto':n+' Fotos'):'',nv?(nv===1?'1 Video':nv+' Videos'):''].filter(Boolean).join(' und ')+' hinzugefügt')}
function fillImgs(){document.querySelectorAll('img[data-foto]').forEach(async im=>{const id=im.dataset.foto;if(urls[id]){im.src=urls[id];return}
const b=await idb.get(id);if(b){urls[id]=URL.createObjectURL(b);im.src=urls[id]}else im.alt='Foto nur auf dem Aufnahme-Gerät'});
document.querySelectorAll('video[data-video]').forEach(async v=>{const id=v.dataset.video;if(!urls[id]){const b=await idb.get(id);if(!b){v.closest('.ph').classList.add('miss');return}urls[id]=URL.createObjectURL(b)}v.src=urls[id]+'#t=0.1'})}

/* ---------- Fotos aus dem Kundenordner (OneDrive) ----------
   z. B. mit dem Handy gemacht und in den Kundenordner geladen. Gesucht wird im Kundenordner samt Unterordnern;
   liegt der Einsatz in einem Unterordner wie "Montage" oder "Service", wird der ganze Kundenordner darüber durchsucht. */
const IMG=/\.(jpe?g|png|heic|heif|webp)$/i,SUBF=/^(montage|service|ausmass|aufmass|abholung|demontage|lieferung|bringen)$/i;
const odRoot=o=>{const p=String(kOrd(o)||'').split('/').filter(Boolean);return p.length>2&&SUBF.test(p[p.length-1])?p.slice(0,-1).join('/'):p.join('/')};
let odSt=null;
async function odKids(p){let u=pathUrl(p,'/children?$top=200&$expand=thumbnails');const out=[];
while(u){const r=await gfetch(u);if(r.status===404)return null;if(!r.ok)throw{code:'graph',status:r.status};const j=await r.json();out.push(...j.value);u=j['@odata.nextLink']||null}return out}
async function odScan(o){const root=odRoot(o),found=[],queue=[[root,'',0]];let n=0;
while(queue.length&&n<40){const[p,rel,d]=queue.shift();n++;const kids=await odKids(p);if(!kids)continue;
for(const it of kids){if(it.folder){if(d<3)queue.push([p+'/'+it.name,rel?rel+' / '+it.name:it.name,d+1]);continue}
if(!it.file||!(IMG.test(it.name)||/^image\//.test(it.file.mimeType||'')))continue;const th=(it.thumbnails||[])[0]||{};
found.push({id:it.id,name:it.name,dir:rel,path:p+'/'+it.name,thumb:(th.medium||th.large||th.small||{}).url||'',big:(th.large||{}).url||'',dl:it['@microsoft.graph.downloadUrl']||'',t:(it.photo&&it.photo.takenDateTime)||it.createdDateTime||it.lastModifiedDateTime||''})}}
found.sort((a,b)=>String(b.t).localeCompare(String(a.t)));return{root,items:found}}
const odVisible=()=>$('#ov').classList.contains('on')&&!!$('#odm');
async function odOpen(o,typ){
if(auth!=='ok'){toast('Bitte zuerst oben rechts bei Microsoft anmelden');return}
if(!online()){toast('Fotos aus OneDrive gibt es nur mit Empfang');return}
if(!kOrd(o)){toast('Kein Kundenordner hinterlegt – im Reiter History «Ordner ändern»');return}
const s=odSt={oid:o.id,busy:true,sel:new Set(),typ:typ==='nachher'?'nachher':'vorher',items:[],root:odRoot(o)};odDraw();
try{Object.assign(s,await odScan(o),{busy:false})}
catch(e){s.busy=false;s.err=e&&e.code==='net'?'OneDrive ist gerade nicht erreichbar.':e&&e.code==='login'?'Bitte neu anmelden.':'Der Kundenordner konnte nicht gelesen werden.'}
if(odSt===s&&odVisible())odDraw()}
function odDraw(){const s=odSt,o=s&&L.orders[s.oid];if(!o)return;
const have=new Set(o.fotos.map(f=>f.od).filter(Boolean)),upd=new Set(o.fotos.map(f=>f.up).filter(Boolean));
const seg=`<div class="seg" id="odTyp">${['vorher','nachher'].map(t=>`<button data-act="odTyp" data-v="${t}" aria-pressed="${s.typ===t}">${t==='vorher'?'Vorher':'Nachher'}</button>`).join('')}</div>`;
let body;
if(s.busy)body='<p class="mut">Kundenordner wird nach Fotos durchsucht…</p>';
else if(s.err)body=`<p class="mut">${esc(s.err)}</p>`;
else if(!s.items.length)body='<p class="mut">Im Kundenordner und in seinen Unterordnern sind keine Fotos.</p>';
else body=`<div class="odgrid">${s.items.map((it,i)=>{const got=have.has(it.id)||upd.has(it.path);
return`<button class="odp${s.sel.has(i)?' on':''}${got?' got':''}" data-act="odSel" data-v="${i}" ${got?'disabled':''} aria-pressed="${s.sel.has(i)}" aria-label="${esc(it.name)}"><img src="${esc(it.thumb)}" alt="" loading="lazy"><span class="odc">✓</span>${got?'<span class="okb">schon im Rapport</span>':''}<small>${esc([it.t?dShort(iso(new Date(it.t))):'',it.dir].filter(Boolean).join(' · ')||it.name)}</small></button>`}).join('')}</div>`;
modal(`<div id="odm"><h2>Fotos aus dem Kundenordner</h2><p class="mut" style="margin-top:0">${esc(String(s.root).split('/').pop())}</p>
<div class="row odtop"><span>Übernehmen als</span>${seg}</div>${body}
<div class="row odfoot"><span class="grow"></span><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn" id="odTake" data-act="odTake" disabled>Fotos antippen</button></div></div>`,'wide');odBtn()}
function odBtn(){const b=$('#odTake'),n=odSt?odSt.sel.size:0;if(!b)return;b.disabled=!n;b.textContent=n?(n===1?'1 Foto':n+' Fotos')+' übernehmen':'Fotos antippen'}
async function odBlob(it){const get=async u=>{let r;try{r=await fetch(u)}catch(e){throw{code:'net'}}if(!r.ok)throw{code:'dl'};return r.blob()};
let raw;try{raw=await get(it.dl)}catch(e){const r=await gfetch('/me/drive/items/'+encodeURIComponent(it.id));if(!r.ok)throw e;raw=await get((await r.json())['@microsoft.graph.downloadUrl'])}
try{return await shrink(raw)}catch(e){if(it.big)return await shrink(await get(it.big));throw e}}   // z. B. HEIC, das der Browser nicht lesen kann: grosses Vorschaubild
async function odTake(){const s=odSt,o=s&&L.orders[s.oid];if(!o||!s.sel.size)return;
const pick=[...s.sel].sort((a,b)=>a-b).map(i=>s.items[i]),b=$('#odTake');if(b)b.disabled=true;let n=0,bad=0;
for(const it of pick){if(b)b.textContent=`Wird geladen… ${n+bad+1} von ${pick.length}`;
try{const blob=await odBlob(it);const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
await idb.put(id,blob);urls[id]=URL.createObjectURL(blob);o.fotos.push(Object.assign({id,typ:s.typ,t:new Date().toISOString(),od:it.id,odName:it.name},multiDu(o)?{du:duIdx(o)}:{}));n++;save(o)}catch(e){bad++}}
L.ui.fotoTyp=s.typ;odSt=null;close();render();
toast(n?`${n===1?'1 Foto':n+' Fotos'} aus OneDrive übernommen`+(bad?` – ${bad} ging nicht`:''):'Die Fotos konnten nicht geladen werden')}

/* ---------- Ansicht: Kopf + Liste ---------- */
function renderHeader(){
const right=`<div class="hdr-r"><div class="sync" id="sync"><span></span><i></i></div><button class="ki" data-act="ki" aria-label="KI-Helfer – Fragen an Claude" title="KI-Helfer">${KI_SVG}</button></div>`;   // KI-Knopf rechts neben dem OneDrive-Status (Version 40)
if(view==='list'){$('#hd').innerHTML=`<div class="wrap bar"><button class="ib" data-act="settings" aria-label="Einstellungen"><img class="logo" src="logo.png" alt="AC Corso Glas-Duschen"></button><h1>Aufträge</h1>${right}</div>`}
else{const o=cur();const tabs=[['einsatz','Einsatz'],['aufwand','Aufwand'],['arbeiten','Arbeiten'],['fotos',`Fotos (${o.fotos.length})`],['rapport','Rapport'],['verlauf','History']];
$('#hd').innerHTML=`<div class="wrap bar"><button class="ib" data-act="back" aria-label="Zurück">${IC.back}</button><h1>${esc(o.nr||(zus(o)?'Zusatzarbeit':'Neuer Einsatz'))}<small>${esc(nameVn(o))}${o.teil?' · '+esc(o.teil)+(o.dname?' – '+esc(o.dname):''):''}</small></h1>${right}</div>
<div class="wrap tabs" role="tablist">${tabs.map(([k,t])=>`<button role="tab" data-act="tab" data-v="${k}" aria-selected="${tab===k}">${esc(t)}</button>`).join('')}</div>`}
setSync();document.documentElement.style.setProperty('--hh',$('#hd').offsetHeight+'px')}
function bannerHtml(){const wait=Object.values(outSum).reduce((a,b)=>a+b.length,0);let h='';
if(auth==='aus')h+=`<div class="banner"><p><b>Nur auf diesem Gerät.</b> Die Verbindung zu OneDrive ist noch nicht eingerichtet.</p></div>`;
/* Anmelden: nur noch das kleine Schild oben rechts (setSync) */
if(wait)h+=`<div class="banner warn2"><p>${wait} ${wait===1?'Datei wartet':'Dateien warten'} auf die Ablage in OneDrive.</p>${auth==='ok'&&online()?'<button class="btn plain" data-act="retryOut">Jetzt hochladen</button>':''}</div>`;
return h}
function renderBanner(){const b=$('#banner');if(b)b.innerHTML=bannerHtml();setSync()}
/* Verlauf: heute (oder der nächste Tag mit Einsätzen) steht oben unter der Kopfzeile, ältere Einsätze darüber */
let listY=null;
/* beim Drehen (hoch/quer) die Höhe der Kopfzeile für die mitlaufende Suche neu messen */
addEventListener('resize',()=>{const h=$('#hd');if(h)document.documentElement.style.setProperty('--hh',h.offsetHeight+'px')});
function scrollToToday(){const t=iso(new Date()),gs=[...document.querySelectorAll('#main .grp[data-d]')].filter(x=>x.dataset.d);
const el=document.querySelector('#main .older')||gs.find(x=>x.dataset.d>=t);if(!el){scrollTo(0,gs.length?document.documentElement.scrollHeight:0);return}
const tl=document.querySelector('#main>.tools'),hh=(($('#hd')||{}).offsetHeight||0)+(tl&&getComputedStyle(tl).position==='sticky'?tl.offsetHeight:0);scrollTo(0,Math.max(0,el.getBoundingClientRect().top+scrollY-hh-6))}
function renderList(onlyBody){
const today=iso(new Date());const q=(L.ui.q||'').toLowerCase().trim();
/* Version 21: kein Filter Offen/Abgeschlossen und kein "Neuer Einsatz" mehr (Einsätze kommen vom PC).
   Ein Tag: alle Einsätze dieses Tages. Tage wechseln, Heute und Verlauf stehen unten am Bildschirmrand. */
let list=Object.values(L.orders);const tag=q?'':L.ui.day;   // Version 56: die Suche geht immer über alle Tage
if(tag)list=list.filter(o=>o.datum===tag);
if(q)list=list.filter(o=>[o.nr,o.auftragsnr,o.meldungsnr,o.abnr,o.bestellnr,o.bestelldaten,o.vgnr,o.abhol.name,o.abhol.ort,o.kunde.name,o.kunde.vorname,o.kunde.ort,o.kunde.strasse,...Object.values(o.rechnung),o.beschreibung,o.modell,o.hersteller,...o.ladung.map(x=>x.txt+' '+x.nr)].join(' ').toLowerCase().includes(q));
const asc=(a,b)=>{const x=lKey(a),y=lKey(b);return x<y?-1:x>y?1:0};   // Version 59
const grp=l=>{const g=[];for(const o of l){const x=g[g.length-1];if(x&&x.d===o.datum)x.l.push(o);else g.push({d:o.datum,l:[o]})}return g};
/* Version 23: kein "überfällig" mehr – ein Tag, an dem alle Einsätze abgeschlossen sind, heisst "erledigt".
   "Verlauf": alle Einsätze in einer Liste nach Datum (ältere oben); beim Öffnen steht heute oben, ältere sieht man durch Hochscrollen. */
const done=o=>o.status==='abgeschlossen';
const gHtml=gs=>gs.map(g=>{const ok=g.l.every(done);return`<div class="grp${ok?' ok':''}" data-d="${esc(g.d||'')}">${g.d===today?'Heute · ':''}${esc(g.d?dFull(g.d):'Ohne Datum')}${ok?' · <span class="gok">✓ erledigt</span>':''}</div>${g.l.map(card).join('')}`}).join('');
/* Verlauf: zwischen den vergangenen und den heutigen/kommenden Einsätzen ein Hinweis "▲ Frühere Einsätze" (Tippen = ganz nach oben) */
const gs=grp(list.slice().sort(asc)),past=tag?[]:gs.filter(g=>g.d&&g.d<today),rest=gs.slice(past.length),nPast=past.reduce((a,g)=>a+g.l.length,0);
const body=gHtml(past)+(past.length&&rest.length?`<button class="older" data-act="olderUp">▲ ${nPast} frühere${nPast===1?'r Auftrag':' Aufträge'} – nach oben scrollen</button>`:'')+gHtml(rest);
const dayLbl=L.ui.day?(L.ui.day===today?'Heute, ':'')+dFull(L.ui.day):'Alle Aufträge';
/* Version 40: Suche unten in der Leiste (Mitte), Tage links schmal, Heute/Verlauf/Abgleich ganz rechts.
   Beim Tippen in der Suche wird nur die Liste (#lbody) neu gezeichnet – die Tastatur bleibt offen. */
const nxt=tag?Object.values(L.orders).filter(o=>o.datum>tag&&!done(o)).map(o=>o.datum).sort()[0]:'';
const inner=list.length?body:`<div class="empty">${!Object.keys(L.orders).length?'Noch keine Aufträge. Neue Aufträge kommen vom PC über OneDrive.':tag===today?'Heute sind keine Aufträge geplant.':'Keine Aufträge für diese Auswahl.'}${nxt?`<br><button class="btn plain" style="margin-top:14px" data-act="dayGo" data-v="${esc(nxt)}">Nächste Aufträge: ${esc(dFull(nxt))}</button>`:''}</div>`;
if(onlyBody&&$('#lbody')){$('#lbody').innerHTML=inner;return}
const dd=parseD(L.ui.day),short=!L.ui.day?'Alle':L.ui.day===today?'Heute':dd?`${WD[dd.getDay()].slice(0,2)} ${dd.getDate()}.${dd.getMonth()+1}.`:'–';
$('#main').innerHTML=`<div id="banner">${bannerHtml()}</div><div id="lbody">${inner}</div>
<nav class="daybar" aria-label="Tage und Suche"><div class="dbar">
<div class="dnav"><button class="sq" data-act="day" data-v="-1" aria-label="Vorheriger Tag">${IC.l}</button><span class="lbl" title="${esc(dayLbl)}" aria-label="${esc(dayLbl)}">${esc(short)}</span><button class="sq" data-act="day" data-v="1" aria-label="Nächster Tag">${IC.r}</button></div>
<label class="search" aria-label="Suchen">${IC.search}<input id="q" type="search" placeholder="Name, Ort, Nummer, Modell…" value="${esc(L.ui.q||'')}" enterkeyhint="search"></label>
<div class="dright"><button class="chip" data-act="today" aria-pressed="${L.ui.day===today}">Heute</button><button class="chip" data-act="allDays" aria-pressed="${!L.ui.day}">Verlauf</button><button class="sq" data-act="refresh" aria-label="Aktualisieren – App und Aufträge neu laden" title="Aktualisieren">${IC.sync}</button></div>
</div></nav>`}
function card(o){const done=o.status==='abgeschlossen';const adr=o.art==='Abholung'?[o.abhol.name,...abhAdr(o)].filter(Boolean).join(', '):[o.kunde.strasse,clean(`${o.kunde.plz} ${o.kunde.ort}`)].filter(Boolean).join(', ');
const wait=(outSum[o.id]||[]).length,fl=o.folge.filter(x=>x!=='Erledigt'),z=lz(o);
return`<button class="card ${done?'done':''}" data-act="open" data-id="${esc(o.id)}"><span class="kind">${kindHtml(o.art)}</span>
<span class="mid"><span class="meta">${esc(o.nr||(zus(o)?'Zusatzarbeit · eigene Rechnung':'ohne Nr.'))}${o.teil?' · '+esc(o.teil)+(o.dname?' – '+esc(o.dname):''):o.duschen.length?' · '+(o.duschen.length+1)+' Duschen':''}${o.meldungsnr?' · M: '+esc(o.meldungsnr):o.auftragsnr?' · Auftr. '+esc(o.auftragsnr):''}${o.hersteller?' · '+esc(o.hersteller):''}</span><b>${esc(nameVn(o))}</b>
<span class="desc">${esc(o.beschreibung||o.modell||'')}</span><span class="ort">${esc(adr)}</span>${done?`<span class="ok">✓ erledigt${o.abgeschlossen&&!o.abgeschlossen.mitUnterschrift?' (ohne Unterschrift)':''}${wait?' · Ablage ausstehend':o.ablage&&o.ablage.status==='fertig'?' · in OneDrive':''}${fl.length?`<span class="todo"> · Noch offen: ${esc(fl.join(', '))}</span>`:''}</span>`:''}<span class="dur">${durTxt(z.von,z.bis)}</span></span>
<span class="time"><span>${esc(z.von||'–:–')}</span><i></i><span>${esc(z.bis||'')}</span></span></button>`}

/* ---------- Ansicht: Einsatz ---------- */
const kv=(k,v)=>v?`<div class="kv"><span>${k}</span><div>${v}</div></div>`:'';
/* Adresse zweizeilig (Strasse / PLZ Ort) mit zwei Knöpfen für die Navigation: Google Maps und Apple Karten.
   Bei Schweizer PLZ (4 Ziffern) wird ", Schweiz" angehängt, damit die Karten die richtige Adresse finden. */
const adrHtml=a=>{if(!a.length)return'';const s=a.join(', '),q=encodeURIComponent(/\b\d{4}\b/.test(s)&&!/schweiz|suisse|svizzera|switzerland/i.test(s)?s+', Schweiz':s);
return`<div class="adr"><span>${a.map(esc).join('<br>')}</span><span class="navs">
<a class="nav" href="https://www.google.com/maps/dir/?api=1&destination=${q}" target="_blank" rel="noopener" title="In Google Maps öffnen" aria-label="Navigation mit Google Maps"><img src="maps.svg" alt=""></a>
<a class="nav" href="https://maps.apple.com/?daddr=${q}&dirflg=d" target="_blank" rel="noopener" title="In Apple Karten öffnen" aria-label="Navigation mit Apple Karten"><img src="apple-maps.svg" alt=""></a></span></div>`};
const inp=(f,lbl,v,attr='')=>`<label>${lbl}<input data-f="${f}" value="${esc(v)}" ${attr}></label>`;
function tabEinsatz(o){
if(edit)return`<div class="form">
<label>Auftragsart<select data-f="art">${ARTEN.map(([a])=>`<option ${o.art===a?'selected':''}>${a}</option>`).join('')}</select></label>
${inp('nr','Einsatz-Nr.',o.nr,'placeholder="z. B. 2026-014"')}
${inp('datum','Datum',o.datum,'type="date"')}
<div class="row" style="gap:12px">${inp('zeitVon','Zeit von',o.zeitVon,'type="time"')}${inp('zeitBis','bis',o.zeitBis,'type="time"')}</div>
${o.art==='Abholung'?`<h2 class="full">Abholort</h2>
<div class="full">${inp('abhol.name','Name (z. B. Hornbach 756)',o.abhol.name,'autocomplete="off"')}</div>
<div class="full">${inp('abhol.strasse','Strasse, Nr.',o.abhol.strasse,'autocomplete="off"')}</div>
${inp('abhol.plz','PLZ',o.abhol.plz,'inputmode="numeric" autocomplete="off"')}${inp('abhol.ort','Ort',o.abhol.ort,'autocomplete="off"')}
${inp('abhol.tel','Telefon',o.abhol.tel,'type="tel" autocomplete="off"')}${inp('abhol.email','E-Mail',o.abhol.email,'type="email" autocomplete="off"')}`:''}
<h2 class="full">${o.art==='Abholung'?'Kunde (für die Ablage)':'Kunde / Objektadresse'}</h2>
${inp('kunde.name','Name',o.kunde.name,'autocomplete="off"')}${inp('kunde.vorname','Vorname',o.kunde.vorname,'autocomplete="off"')}
<div class="full">${inp('kunde.strasse','Strasse, Nr.',o.kunde.strasse,'autocomplete="off"')}</div>
${inp('kunde.plz','PLZ',o.kunde.plz,'inputmode="numeric" autocomplete="off"')}${inp('kunde.ort','Ort',o.kunde.ort,'autocomplete="off"')}
${inp('kunde.tel','Telefon',o.kunde.tel,'type="tel" autocomplete="off"')}${inp('kunde.email','E-Mail',o.kunde.email,'type="email" autocomplete="off"')}
${inp('kontakt','Kontaktperson vor Ort',o.kontakt,'placeholder="falls nicht der Kunde selbst"')}${inp('kontaktTel','Telefon Kontaktperson',o.kontaktTel,'type="tel" autocomplete="off"')}
<h2 class="full">Kunde / Rechnungsadresse</h2>
<p class="note full" style="margin:-6px 0 0">Nur ausfüllen, wenn die Rechnung an jemand anderen geht, z. B. an den Eigentümer. Leer = gleich wie Objektadresse.</p>
${inp('rechnung.name','Name / Firma',o.rechnung.name,'autocomplete="off"')}${inp('rechnung.vorname','Vorname',o.rechnung.vorname,'autocomplete="off"')}
<div class="full">${inp('rechnung.strasse','Strasse, Nr.',o.rechnung.strasse,'autocomplete="off"')}</div>
${inp('rechnung.plz','PLZ',o.rechnung.plz,'inputmode="numeric" autocomplete="off"')}${inp('rechnung.ort','Ort',o.rechnung.ort,'autocomplete="off"')}
${inp('rechnung.tel','Telefon',o.rechnung.tel,'type="tel" autocomplete="off"')}${inp('rechnung.email','E-Mail',o.rechnung.email,'type="email" autocomplete="off"')}
<h2 class="full">Auftrag</h2>
${inp('auftragsnr','Auftragsnummer',o.auftragsnr)}${inp('meldungsnr','Meldungs-Nr. (Hersteller)',o.meldungsnr)}
${inp('bestellnr','Debitor-Bestell-Nr.',o.bestellnr)}${inp('bestelldaten','Bestelldaten',o.bestelldaten)}
${inp('vgnr','Vg.-Nr. Ware',o.vgnr)}${inp('abnr','AB-Nummer (Auftragsbestätigung)',o.abnr)}
<div class="full">${inp('hersteller','Hersteller / Auftraggeber',o.hersteller,'placeholder="leer = Direktauftrag"')}</div>
<div class="full">${inp('modell','Modell der Duschkabine',o.modell)}</div>
${o.art==='Ausmass'?'':o.art==='Abholung'?(hasLad(o)?'':cntKeys(o).map(k=>inp(k,`Anzahl ${CNT[k][1]} (eingeladen)`,o[k],'type="number" inputmode="numeric" min="0" placeholder="0"')).join(''))
:`<label>Materialstandort<select data-f="materialTyp">${MATORT.map(([v,l])=>`<option value="${v}" ${o.materialTyp===v?'selected':''}>${v==='Lager'?esc(lager()):l}</option>`).join('')}</select></label>
${cntKeys(o).map(k=>{const n=String(o[k]||'').trim()?'':cntOf(o,k);return inp(k,'Anzahl '+CNT[k][1],o[k],`type="number" inputmode="numeric" min="0" placeholder="${n?'von der Abholung: '+esc(n):'falls bekannt'}"`)}).join('')}
${o.materialTyp==='Fachmarkt'?`${inp('abholDatum','Abgeholt am (leer = Tag der Abholung aus der App)',abgeholt(o).d,`type="date" max="${hTag()}"`)}<label class="full">Fachmarkt (Name und Adresse)<textarea data-f="materialort" style="min-height:84px" placeholder="z. B. Hornbach 756&#10;Obfelderstrasse 37&#10;8910 Affoltern am Albis">${esc(o.materialort)}</textarea></label>`:''}`}
<label class="full">Auftrag – Beschreibung<textarea data-f="beschreibung">${esc(o.beschreibung)}</textarea></label>
<label class="full">Auftrag – Anweisungen<textarea data-f="anweisungen">${esc(o.anweisungen)}</textarea></label>
<div class="full row"><button class="btn" data-act="edit">Fertig</button><span class="grow"></span><button class="btn ghost" data-act="delOrder">${IC.x} Einsatz löschen</button></div></div>`;
const k=o.kunde,adr=[k.strasse,clean(`${k.plz} ${k.ort}`)].filter(Boolean);
const telA=t=>t?`<a href="tel:${esc(t.replace(/[^\d+]/g,''))}">${esc(telCH(t))}</a>`:'',mailA=m=>m?`<a href="mailto:${esc(m)}">${esc(m)}</a>`:'';
const nums=kv('Einsatz-Nr.',esc(o.nr))+kv('Debitor-Bestell-Nr.',esc(o.bestellnr))+kv('Bestelldaten',esc(o.bestelldaten))+kv('Vg.-Nr. Ware',esc(o.vgnr))+kv('Meldungs-Nr.',esc(o.meldungsnr))+kv('Auftragsnummer',esc(o.auftragsnr))+kv('AB-Nummer',esc(o.abnr));
let cols;const closed=o.status==='abgeschlossen',R=o.rechnung;
const rgBox=`<h2 style="margin-top:22px">Kunde / Rechnungsadresse</h2>${hatRg(o)?kv('Name',esc(rgName(o))||'–')+kv('Adresse',rgAdr(o).map(esc).join('<br>'))+kv('Telefon',telA(R.tel))+kv('E-Mail',mailA(R.email)):'<p class="mut" style="margin:0">Gleich wie Objektadresse</p>'}`;
const pdfBox=o=>`<h2 style="margin-top:22px">Auftrag (PDF)</h2><div id="apdf">${apdfHtml(o)}</div>`;
if(o.art==='Abholung'){   // Abholung: links der Einsatz, rechts nur der Abholort (Fachmarkt)
const A=o.abhol;
// Reihenfolge (Wunsch Toni): Auftragsart, Hersteller, Nummern, Modell (leer = noch offen), Anzahl Kartons zuunterst
cols=`<div><h2>Einsatz</h2>${kv('Auftragsart','Abholung')}${kv('Hersteller',esc(o.hersteller))}${nums}${kv('Modell',esc(o.modell)||'<span class="mut">noch offen</span>')}${hasLad(o)?kv('Eingeladen',`<b class="ladsum">${esc(kartTxt(o))||'–'}</b> <span class="mut">(Total für alle Kunden der Ladeliste – pro Kunde siehe unten)</span>`):cntKeys(o).map(k=>kv('Anzahl '+CNT[k][1],closed?(o[k]?`<b>${esc(cntWort(k,o[k]))}</b>`:''):`<div class="karts">${stepHtml(o,k)}</div>`)).join('')}</div>
<div><h2>Abholort</h2>${kv('Name',esc(A.name)||'<span class="mut">noch offen</span>')}${kv('Adresse',adrHtml(abhAdr(o)))}${kv('Telefon',telA(A.tel))}${kv('E-Mail',mailA(A.email))}${hatRg(o)?rgBox:''}${pdfBox(o)}</div>`}
else{   // links der Einsatz, rechts Kunde / Objektadresse
const ab=abhOf(o),mo=matOrt(o),kt=kartTxt(o);
const openBtn=(x,t)=>x?` <button class="lnk" data-act="open" data-id="${esc(x.id)}">${t}</button>`:'';
const mat=kv('Materialstandort',(mo?`<span class="v" id="matOrt"${!closed&&imMarkt(o)&&abgeholt(o).weg?' hidden':''}>${esc(mo)}</span>`:'<span class="mut">noch offen</span>')
+(imMarkt(o)&&!closed?`<label class="abam">Abgeholt am<input type="date" data-f="abholDatum" value="${esc(abgeholt(o).d)}" max="${hTag()}"></label>`:'')
+(closed?(kt?` · <b>${esc(kt)}</b>`:''):`<div class="karts">${cntKeys(o).map(k=>stepHtml(o,k)).join('')}</div>`)
+(imMarkt(o)&&ab?`<div class="abd">${openBtn(ab,'Einsatz Abholung öffnen')}</div>`:''));
const kon=[esc(o.kontakt),telA(o.kontaktTel)].filter(Boolean).join(' · ');
cols=`<div><h2>Einsatz</h2>${kv('Auftragsart',esc(o.art))}${kv('Hersteller',esc(o.hersteller)||'Direktauftrag')}${nums}${kv('Modell',esc(o.modell)||'<span class="mut">noch offen</span>')}${o.art==='Ausmass'||zus(o)?'':mat}</div>
<div><h2>Kunde / Objektadresse</h2>${kv('Name',esc(full(o))||'–')}${kv('Adresse',adrHtml(adr))}${kv('Telefon',telA(k.tel))}${kv('E-Mail',mailA(k.email))}${kv('Kontaktperson',kon)}${rgBox}${pdfBox(o)}</div>`}
return`<div class="info">${cols}</div>
<hr class="rule"><h2>Auftrag – Beschreibung <span class="mut" style="font:400 15px 'Source Sans 3',sans-serif">– nur für Sie, steht nicht im Rapport</span></h2><p class="txt">${esc(o.beschreibung)||(hasLad(o)?'':'<span class="mut">–</span>')}</p>${hasLad(o)?ladHtml(o,closed):''}
<h2>Auftrag – Anweisungen</h2><p class="txt">${esc(o.anweisungen)||'<span class="mut">–</span>'}</p>
<div class="row" style="margin-top:24px"><button class="btn" data-act="edit">Einsatzdaten bearbeiten</button></div>`}
/* ---------- Verlauf: frühere Einsätze + Kundenordner ---------- */
const sameKunde=(a,b)=>{const n=nrm(a.kunde.name);if(!n||n!==nrm(b.kunde.name))return false;const v1=nrm(a.kunde.vorname),v2=nrm(b.kunde.vorname);if(v1&&v2&&v1!==v2)return false;
const s1=nrm(a.kunde.strasse).split(' ')[0],s2=nrm(b.kunde.strasse).split(' ')[0];return!(s1&&s2&&s1!==s2)};
const akten={};
const ext=n=>{const i=String(n).lastIndexOf('.');return i>0?n.slice(i+1).toUpperCase().slice(0,4):'Datei'};
function tabVerlauf(o){const same=Object.values(L.orders).filter(x=>x.id!==o.id&&sameKunde(x,o)).sort((a,b)=>(b.datum||'').localeCompare(a.datum||''));
return`<h2>Frühere Einsätze bei diesem Kunden</h2>${same.length?`<div class="hist">${same.map(x=>`<button class="hrow${x.status==='abgeschlossen'?' done':''}" data-act="open" data-id="${esc(x.id)}"><span class="kind">${kindHtml(x.art)}</span><span class="hm"><span><b>${esc(dShort(x.datum)||'ohne Datum')}</b> · ${esc(x.art)}${x.nr?' · '+esc(x.nr):''}${(t=>t?' · '+esc(t):'')(x.art==='Abholung'?kartTxt(x):matTxt(x))}${x.status==='abgeschlossen'?' · <span class="okc">✓ erledigt</span>':''}</span><span class="mut">${esc(String(x.taetigkeiten||x.beschreibung||'').replace(/\s+/g,' ').slice(0,160))}</span></span></button>`).join('')}</div>`:'<p class="mut">Keine früheren Einsätze in der App.</p>'}
<h2>Kundenordner in OneDrive</h2><div id="akten">${aktenHtml(o)}</div>`}
function aktenHtml(o){if(auth!=='ok')return'<p class="mut">Sichtbar, sobald Sie mit Microsoft angemeldet sind.</p>';
if(!online())return'<p class="mut">Offline – der Kundenordner ist nur mit Internet sichtbar.</p>';
const a=akten[o.id];if(!a||(a.path&&kOrd(o)&&a.path!==kOrd(o))){loadAkten(o);return'<p class="mut">Kundenordner wird gelesen…</p>'}
if(a.busy)return'<p class="mut">Kundenordner wird gelesen…</p>';
if(a.err)return`<p class="mut">${esc(a.err)}</p><button class="btn plain" data-act="aktenReload">Nochmals versuchen</button>`;
if(a.many)return`<p class="mut">Es gibt mehrere passende Kundenordner.</p><button class="btn plain" data-act="pickFolder">Ordner wählen</button>`;
if(a.neu)return`<p class="mut">Für diesen Kunden gibt es noch keinen Ordner. Er wird beim Abschliessen angelegt: <b>${esc(a.path.split('/').pop())}</b></p><button class="btn plain" data-act="pickFolder">Anderen Ordner wählen</button>`;
const it=a.items.slice().sort((x,y)=>(!!y.folder-!!x.folder)||String(y.lastModifiedDateTime).localeCompare(String(x.lastModifiedDateTime)));
return`<div class="folder"><code>${esc(a.path.split('/').slice(-2).join(' / '))}</code>${a.url?`<a class="btn plain" href="${esc(a.url)}" target="_blank" rel="noopener">In OneDrive öffnen</a>`:''}<button class="btn plain" data-act="pickFolder">Ordner ändern</button></div>
${it.length?`<div class="files">${it.slice(0,80).map(f=>`<a class="fl" href="${esc(f.webUrl)}" target="_blank" rel="noopener"><span class="ft">${f.folder?'Ordner':esc(ext(f.name))}</span><span class="fn">${esc(f.name)}</span><small>${f.lastModifiedDateTime?esc(dShort(iso(new Date(f.lastModifiedDateTime)))):''}</small></a>`).join('')}</div>${it.length>80?`<p class="note">und ${it.length-80} weitere – in OneDrive öffnen.</p>`:''}`:'<p class="mut">Der Ordner ist leer.</p>'}`}
async function loadAkten(o){const id=o.id;if(akten[id]&&akten[id].busy)return;akten[id]={busy:true};let res=null;
try{let p=kOrd(o);
if(!p){const s=await suggestFolder(o);if(s.many)res={many:true};else p=s.path}
if(!res){const r=await gfetch(pathUrl(p));if(r.status===404)res={neu:true,path:p};else if(!r.ok)throw{code:'graph',status:r.status};
else{const item=await r.json();res={path:p,url:item.webUrl||'',items:(await listChildren(p))||[]}}}}
catch(e){res={err:e&&e.code==='net'?'OneDrive ist gerade nicht erreichbar.':e&&e.code==='login'?'Bitte neu anmelden.':'Der Kundenordner konnte nicht gelesen werden.'}}
akten[id]=res;const el=$('#akten');if(el&&curId===id&&tab==='verlauf')el.innerHTML=aktenHtml(o)}
/* ---------- Auftrags-PDF im Reiter Einsatz ----------
   Wird im Kundenordner gesucht ("Auftrag …pdf" oder mit der Einsatz-Nr. im Namen) und auf dem iPad gespeichert,
   damit es auch im Keller ohne Empfang geöffnet werden kann. */
const isAuftragPdf=(o,n)=>/\.pdf$/i.test(n)&&!/^rapport/i.test(n)&&(/^auftrag/i.test(n)||[o.nr,o.abnr,o.vgnr,o.auftragsnr].some(x=>x&&String(x).trim().length>=4&&n.includes(String(x).trim())));
const apdfBusy={};
async function loadAuftragPdf(o){const id=o.id,p=kOrd(o);if(!p||auth!=='ok'||!online()||apdfBusy[id])return;apdfBusy[id]=1;
try{const items=(await listChildren(p))||[];const old=(L.apdf||{})[id]||[],list=[];
for(const f of items.filter(f=>f.file&&isAuftragPdf(o,f.name)).slice(0,4)){const key='apdf:'+f.id,was=old.find(x=>x.key===key);
if(!was||was.mod!==f.lastModifiedDateTime||!(await idb.get(key))){const dl=f['@microsoft.graph.downloadUrl'];if(dl){try{const r=await fetch(dl);if(r.ok)await idb.put(key,await r.blob())}catch(e){}}}
list.push({key,name:f.name,url:f.webUrl||'',mod:f.lastModifiedDateTime})}
for(const x of old)if(!list.some(y=>y.key===x.key))idb.del(x.key);
L.apdf=L.apdf||{};L.apdf[id]=list;L.apdfT=L.apdfT||{};L.apdfT[id]=Date.now();persist();teileAuto(id,items)}catch(e){}
delete apdfBusy[id];const el=$('#apdf');if(el&&curId===id&&view==='order'&&tab==='einsatz')el.innerHTML=apdfHtml(o)}
/* nach dem Abgleich: PDFs aller offenen Einsätze vorsorglich aufs iPad holen (höchstens alle 6 Stunden je Einsatz) */
async function prefetchPdfs(){for(const o of Object.values(L.orders)){if(o.status==='abgeschlossen'||!kOrd(o))continue;
if(Date.now()-((L.apdfT||{})[o.id]||0)<6*3600e3)continue;if(!online()||auth!=='ok')return;await loadAuftragPdf(o)}}
function apdfHtml(o){const l=(L.apdf||{})[o.id]||[],t=(L.apdfT||{})[o.id]||0;
if(kOrd(o)&&auth==='ok'&&online()&&Date.now()-t>10*60e3)setTimeout(()=>loadAuftragPdf(o),0);   // im Hintergrund auffrischen
if(l.length)return`<div class="files">${l.map((f,i)=>`<button class="fl" data-act="apdf" data-v="${i}"><span class="ft pdf">PDF</span><span class="fn">${esc(f.name)}</span></button>`).join('')}</div>`;
if(!kOrd(o))return'<p class="mut">Kein Kundenordner hinterlegt.</p>';
if(!t)return`<p class="mut">${auth==='ok'&&online()?'Auftrag wird im Kundenordner gesucht…':'Wird geladen, sobald Empfang da ist.'}</p>`;
return'<p class="mut">Kein Auftrags-PDF im Kundenordner gefunden.</p>'}
let apdfUrl=null;
async function openAuftragPdf(o,i){const f=((L.apdf||{})[o.id]||[])[i];if(!f)return;
let blob=await idb.get(f.key);
if(!blob&&online()&&auth==='ok'){toast('PDF wird geladen…');if(L.apdfT)delete L.apdfT[o.id];await loadAuftragPdf(o);const g=((L.apdf||{})[o.id]||[]).find(x=>x.name===f.name);if(g)blob=await idb.get(g.key)}
if(!blob){toast('Das PDF ist erst mit Empfang verfügbar');return}
if(apdfUrl)URL.revokeObjectURL(apdfUrl);apdfUrl=URL.createObjectURL(blob.type==='application/pdf'?blob:new Blob([blob],{type:'application/pdf'}));
modal(`<div class="row" style="margin:0 0 10px;flex-wrap:wrap"><h2 style="margin:0;flex:1 1 260px;overflow-wrap:anywhere">${esc(f.name)}</h2>
<a class="btn plain" href="${apdfUrl}" target="_blank" download="${esc(f.name)}">Als Datei öffnen</a>${f.url&&online()?`<a class="btn plain" href="${esc(f.url)}" target="_blank" rel="noopener">In OneDrive öffnen</a>`:''}<button class="btn" data-act="close">Schliessen</button></div>
<iframe class="pdfv" src="${apdfUrl}" title="${esc(f.name)}"></iframe>`,'wide pdf')}

/* ---------- Aufwand ---------- */
function tabAufwand(o){const a=o.aufwand,c=calc(o);
const tin=(f,v,id)=>`<div class="row"><input id="${id}" type="time" data-f="${f}" value="${esc(v)}"><button class="btn" data-act="now" data-f="${f}">Jetzt</button></div>`;
const all=ivs(o),last=all[all.length-1],run=!!(last.von&&!last.bis);
const plan=o.zeitVon&&!zus(o)?`<p class="plan">Geplant: <b>${esc(o.zeitVon)}${o.zeitBis?'–'+esc(o.zeitBis):''}</b>${o.zeitBis?' · Dauer '+esc(durTxt(o.zeitVon,o.zeitBis))+' h':''}</p>`:'';
const timer=!a.ankunft?`<button class="btn big" data-act="tStart">${IC.play} Arbeit starten</button>`
:run?`<div class="run"><span>Arbeit läuft seit <b id="run">${runTxt(o)}</b> h</span><button class="btn big red" data-act="tStop">${IC.stop} Arbeit beenden</button></div>`
:`<div class="run done"><span>✓ Arbeit beendet</span></div>`;   // nur Start und Stopp: keine Pausen, kein Weiterarbeiten
return`<h2>Arbeitszeit</h2>${plan}<div class="timer">${timer}</div>
<div class="times"><div class="tbox"><label for="t1">Ankunft beim Kunden</label>${tin('aufwand.ankunft',a.ankunft,'t1')}</div>
<div class="tbox"><label for="t2">Fertig (Rapport)</label>${tin('aufwand.ende',a.ende,'t2')}</div></div>
<div class="total" id="total">${totalHtml(c)}</div>`}
const totalHtml=c=>`<div><span>Arbeitszeit total</span><b>${hf(c.arbH)}</b></div>`;
function updAufwand(o){const t=$('#total');if(t)t.innerHTML=totalHtml(calc(o));const all=ivs(o);document.querySelectorAll('[data-zw]').forEach(el=>{el.textContent=zwTxt(all[+el.dataset.zw])})}
/* Dienstleistungen: Bezeichnung | Menge (ohne Code, ohne Einheit). Material: siehe matHtml */
function linesHtml(o,k){if(k.endsWith('material'))return matHtml(o,k);if(zus(o))return zDienst(o,k);const rows=getPath(o,k);
return`<div class="lines d">${rows.length?'<div class="lh"><span>Bezeichnung</span><span>Menge</span><span></span></div>':''}
${rows.map((m,i)=>`<div class="li"><input data-f="${k}.${i}.bez" value="${esc(m.bez||m.code)}" aria-label="Dienstleistung"><input data-f="${k}.${i}.menge" inputmode="decimal" value="${esc(m.menge)}" aria-label="Menge"><button class="del" data-act="delRow" data-f="${k}" data-v="${i}" aria-label="Zeile löschen">${IC.x}</button></div>`).join('')}</div>`}
/* ---------- Material: gebraucht / zurück ans Lager (Version 56, Wunsch Toni) ----------
   Zeile {id, nr, bez, menge, einheit, gel, st}: menge = gebraucht; gel = geliefert laut Lieferschein (nur bei übernommenen Zeilen).
   st: 'offen' (geliefert, noch nicht angetippt) · 'lager' (ganz zurück ans Lager, menge 0) · sonst gebraucht; vor = Anzahl vor
   «Zurück ans Lager» bei Zeilen ohne Lieferschein. Im Rapport für den Kunden steht nur, was gebraucht wurde; was zurückgeht, steht in der internen Notiz. */
const rid=()=>'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const n2s=x=>String(Math.round(x*1000)/1000).replace('.',',');   // Komma wie bei den Stunden: 1,5
const matDa=m=>!!(m.bez||m.nr),mtQ=m=>Math.max(0,num(m.menge))||1;
const mtNull=m=>{const s=String(m.menge??'').trim();return/^[-0.,]+$/.test(s)&&/0/.test(s)};
const mtSt=m=>m.st==='offen'?'offen':m.st==='lager'||mtNull(m)?'lager':'ok';
const matUsed=m=>matDa(m)&&mtSt(m)==='ok',matOffen=m=>matDa(m)&&m.st==='offen';
const matZur=m=>!matDa(m)||m.st==='offen'?0:mtSt(m)==='lager'?num(m.gel)||num(m.vor)||1:Math.max(0,num(m.gel)-mtQ(m));
const matAlle=o=>duList(o).flatMap(u=>u.material);
/* ---------- Zusatzarbeit über die eigene Firma (Version 58, Wunsch Toni) ----------
   Aus einem Auftrag für den Hersteller entsteht ein eigener Rapport nur mit Kunde, Adresse, Modell und Lösung – ohne Hersteller, Nummern und Notizen.
   zusatzVon = id des Hersteller-Auftrags, zusatzNr = 1, 2 … Jede Zeile hat dazu preis (CHF pro Einheit). Die Preise sieht nur Toni in der App,
   sie sind die Grundlage für die Rechnung und stehen nicht im Rapport-PDF. Vorschlag beim Hinzufügen: der zuletzt verwendete Preis,
   sonst katalog.json in OneDrive {"preise":{"<Bezeichnung>":"<CHF>"}} – nie Preise in den Programmcode schreiben (er ist öffentlich). */
const zus=o=>!!o.zusatzVon,SZEIT='Servicezeit';
const fuerHerst=o=>!zus(o)&&o.art!=='Abholung'&&(/duschservice/i.test(o.hersteller||'')||/^DS\d/i.test(o.nr||'')||o.bezahlung==='Abrechnung über Hersteller');
const zusOf=o=>Object.values(L.orders).filter(x=>x.zusatzVon===o.id&&!x.teilVon).sort((a,b)=>(a.zusatzNr||1)-(b.zusatzNr||1));
const chf=v=>{const n=parseFloat(String(v??'').replace(/['’\s]/g,'').replace(',','.'));return isFinite(n)?n:0};
const fr=n=>(Math.round(n*100)/100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,'’');
const hatPreis=m=>/\d/.test(String(m.preis??''));
const zMenge=m=>String(m.menge??'').trim()===''?1:Math.max(0,num(m.menge));
const zBetrag=m=>Math.round(zMenge(m)*chf(m.preis)*100)/100;
const zZeilen=o=>duList(o).flatMap(u=>[...u.dienst.filter(m=>m.bez||m.code),...u.material.filter(matUsed)]);
const zTotal=o=>zZeilen(o).reduce((s,m)=>s+zBetrag(m),0);
function zVorschlag(k,m){const key=rowKey(k,m),f=k.endsWith('material')?'material':'dienst';
for(const x of Object.values(L.orders).filter(zus).sort((a,b)=>String(b.geaendert).localeCompare(String(a.geaendert)))){const r=duList(x).flatMap(u=>u[f]).find(y=>rowKey(k,y)===key&&hatPreis(y));if(r)return String(r.preis)}
return String(((L.katalog||{}).preise||{})[m.bez]??'')}
/* neue Zeile: feste id (Zusammenführen zwischen Geräten), Preis-Vorschlag, Servicezeit mit den Stunden aus dem Aufwand */
function zNeu(o,k,r){if(!zus(o))return r;if(!r.id)r.id=rid();if(!hatPreis(r))r.preis=zVorschlag(k,r);
if(r.bez===SZEIT&&!k.endsWith('material')){r.einheit='h';const h=calc(o).arbH;if(h)r.menge=n2s(h)}return r}
const zPreis=(p,m)=>`<label class="zp"><span>CHF</span><input data-f="${p}.preis" inputmode="decimal" value="${esc(m.preis)}" placeholder="Preis" aria-label="Preis pro Einheit in Franken" autocomplete="off"></label><span class="zt" data-zt="${p}">${zZt(m)}</span>`;
const zZt=m=>m.st==='offen'||mtNull(m)?'–':hatPreis(m)?'= '+fr(zBetrag(m)):'<span class="zf">Preis fehlt</span>';
const zTotHtml=o=>`<div><span>Total für die Rechnung</span><b>CHF ${fr(zTotal(o))}</b></div>`;
function zShow(o){if(!zus(o))return;document.querySelectorAll('[data-zt]').forEach(e=>{const m=getPath(o,e.dataset.zt);if(m)e.innerHTML=zZt(m)});const t=$('#zTot');if(t)t.innerHTML=zTotHtml(o)}
const zDienst=(o,k)=>`<div class="mats">${getPath(o,k).map((m,i)=>{const p=`${k}.${i}`;return`<div class="mat"><div class="m1 z"><input data-f="${p}.bez" value="${esc(m.bez||m.code)}" placeholder="Bezeichnung" aria-label="Dienstleistung" autocomplete="off"><button class="del" data-act="delRow" data-f="${k}" data-v="${i}" aria-label="Zeile löschen">${IC.x}</button></div>
<div class="m2"><label class="zp zm"><input data-f="${p}.menge" inputmode="decimal" value="${esc(m.menge)}" aria-label="Menge" autocomplete="off"><span>${esc(m.einheit||'×')}</span></label>${zPreis(p,m)}</div></div>`}).join('')}</div>`;
function zusNeu(o){const n=blank(),alt=zusOf(o);for(const f of['modell','loesung','kontakt','kontaktTel'])n[f]=o[f];
n.kunde=Object.assign({},o.kunde);n.rechnung=Object.assign({},o.rechnung);if(!n.kunde.email&&o.unterschrift&&o.unterschrift.email)n.kunde.email=o.unterschrift.email;
n.id=o.id+'-z'+Date.now().toString(36);n.zusatzVon=o.id;n.zusatzNr=alt.reduce((a,x)=>Math.max(a,x.zusatzNr||1),0)+1;
n.bezahlung='Rechnung';
/* Version 59: gleicher Tag wie der Hersteller-Auftrag, auch wenn dessen Termin erst noch kommt, und von Anfang an mit Uhrzeit –
   vorläufig das Ende der letzten Arbeit bei diesem Kunden (Fertig, sonst das geplante Ende) */
n.datum=o.datum>hTag()&&!gTag(o.istDatum)&&!gTag(o.startTag)?o.datum:rTag(o);
n.zeitVon=[o,...alt.filter(x=>x.datum===n.datum)].map(x=>mins(x.aufwand.ende)!=null?x.aufwand.ende:x.datum===n.datum?x.zeitBis:'').filter(Boolean).sort().pop()||'';
save(n,true);return n}
/* Version 59: Ein Zusatz-Rapport hat keinen Termin im Kalender. Ankunft und Fertig werden darum direkt als seine Uhrzeit gespeichert */
function zZeit(o){const a=o.aufwand;if(!zus(o)||mins(a.ankunft)==null)return;o.zeitVon=a.ankunft;o.zeitBis=mins(a.ende)==null?'':a.ende}
/* Kasten im Reiter Rapport des Hersteller-Auftrags. Version 60 (Wunsch Toni): Der Zusatz-Rapport ist eigenständig und nennt den Hersteller-Auftrag und dessen Nummer nicht mehr */
function zusBox(o){if(zus(o))return`<div class="intern zus"><h2>Zusatzarbeit über meine Firma</h2><p class="note" style="margin:0">Eigener Rapport mit eigener Rechnung. Die Preise stehen nicht im Rapport für den Kunden.</p></div>`;
if(!fuerHerst(o))return'';const l=zusOf(o);
return`<div class="intern zus"><h2>Zusatzarbeit über meine Firma</h2><p class="note" style="margin:0 0 10px">Etwas gemacht, das nicht der Hersteller bezahlt? Eigener Rapport mit Preisen für denselben Kunden.</p>
${l.map(x=>`<button class="btn plain zl" data-act="open" data-id="${esc(x.id)}"><span>Zusatz-Rapport${l.length>1?' '+(x.zusatzNr||1):''}${x.status==='abgeschlossen'?' ✓':' – offen'}</span><b>CHF ${fr(zTotal(x))}</b></button>`).join('')}
<button class="btn ${l.length?'ghost':''}" data-act="zusNeu">+ ${l.length?'Weiterer Zusatz-Rapport':'Zusatz-Rapport eröffnen'}</button></div>`}
/* gebrauchte Anzahl setzen; 0 = alles zurück ans Lager */
function mtSet(m,n){if(n>0){m.menge=n2s(n);m.st='';delete m.vor}else{if(mtSt(m)!=='lager'&&!num(m.gel))m.vor=n2s(mtQ(m));m.menge='0';m.st='lager'}}
const mtN=(n,m)=>n2s(n)+' '+(m.einheit||'Stk');
const mtHint=m=>{if(!matDa(m))return'';const g=num(m.gel),z=matZur(m),s=mtSt(m);
return s==='offen'?`Geliefert: ${mtN(g||mtQ(m),m)} – bitte antippen`:s==='lager'?mtN(z,m)+' zurück ans Lager – steht nicht im Rapport':[g?'Geliefert: '+mtN(g,m):'',z?mtN(z,m)+' zurück ans Lager':''].filter(Boolean).join(' · ')};
const mtBtn=(p,s,x,t)=>`<button class="btn ghost lst ${x==='ok'?'ok':'gelassen'}${s===x?' on':''}" data-act="matSt" data-f="${p}" data-s="${x}" aria-pressed="${s===x}">${t}</button>`;
function matHtml(o,k){return`<div class="mats">${getPath(o,k).map((m,i)=>{const p=`${k}.${i}`,s=mtSt(m);
return`<div class="mat ${s}" data-mat="${p}"><div class="m1"><input data-f="${p}.nr" value="${esc(m.nr)}" placeholder="Art.-Nr." aria-label="Artikelnummer" autocomplete="off"><input class="mbez" data-f="${p}.bez" value="${esc(m.bez)}" placeholder="Bezeichnung" aria-label="Bezeichnung" autocomplete="off"><button class="del" data-act="delRow" data-f="${k}" data-v="${i}" aria-label="Zeile löschen">${IC.x}</button></div>
<div class="m2"><span class="mst">${mtBtn(p,s,'ok','✓ Gebraucht')}${mtBtn(p,s,'lager','Zurück ans Lager')}</span><span class="mn"><span class="kart sm"><button class="btn ghost" data-act="matK" data-f="${p}" data-v="-1" aria-label="Eins weniger">−</button><input data-f="${p}.menge" inputmode="decimal" value="${esc(m.menge)}" aria-label="Gebrauchte Menge" autocomplete="off"><button class="btn ghost" data-act="matK" data-f="${p}" data-v="1" aria-label="Eins mehr">+</button></span><input class="meh" data-f="${p}.einheit" list="einhL" value="${esc(m.einheit)}" placeholder="Stk" aria-label="Einheit" autocomplete="off"></span>${zus(o)?zPreis(p,m):''}<span class="mh">${esc(mtHint(m))}</span></div></div>`}).join('')}</div>`}
/* Zeile an Ort und Stelle auffrischen (kein Neuzeichnen, damit Tippen und Tastatur nicht gestört werden) */
function matShow(o,p,tippt){const m=getPath(o,p),el=document.querySelector(`[data-mat="${p}"]`);if(!m||!el)return;const s=mtSt(m);
if(tippt&&s==='lager')return;   // «0» kann der Anfang von «0,5» sein – erst nach der Eingabe umstellen
el.className='mat '+s;el.querySelectorAll('.lst').forEach(b=>{const on=b.dataset.s===s;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
el.querySelector('.mh').textContent=mtHint(m);const q=el.querySelector('.kart input');if(q&&!tippt&&q.value!==String(m.menge))q.value=m.menge}
/* ---------- Ersatzteile vom Lieferschein (Version 56, Wunsch Toni) ----------
   Nur eigene Aufträge (nicht Duschservice). Gelesen werden PDF aus dem Kundenordner (Lieferschein, Auftragsbestätigung, Ersatzteile …) mit teile.js,
   ganz auf dem Gerät. Bei einem eigenen Service ohne Material übernimmt die App den neusten Lieferschein selbst (höchstens 120 Tage alt).
   Die Teile stehen zuerst auf 'offen' und kommen erst nach dem Antippen von «Gebraucht» in den Rapport. o.teileQ = übernommene PDF. */
const direkt=o=>!zus(o)&&!/^(Abholung|Ausmass|Bringen)$/.test(o.art)&&!/duschservice/i.test(o.hersteller||'')&&!/^DS\d/i.test(o.nr||'');
const istPdf=f=>!!f.file&&/\.pdf$/i.test(f.name)&&!/^(rapport|interne notiz)/i.test(f.name),istLS=f=>istPdf(f)&&/liefer|auftragsbest|ersatzteil|bestell|packliste|pickliste/i.test(f.name);
const lsNeu=(a,b)=>String(b.lastModifiedDateTime).localeCompare(String(a.lastModifiedDateTime));
async function teileAus(id,f,k){let blob;try{const r=await fetch(f['@microsoft.graph.downloadUrl']);if(!r.ok)throw 0;blob=await r.blob()}catch(e){throw{code:'net'}}
const T=await import('./teile.js'),rows=T.teileLesen(await T.pdfZeilen(blob)),o=L.orders[id];if(!o||!rows.length)return{n:0,ges:0};   // Auftrag erst jetzt lesen: der Abgleich kann ihn inzwischen ersetzt haben
const arr=getPath(o,k)||o.material,da=new Set(matAlle(o).map(m=>nrm(m.nr||m.bez)));let n=0;
rows.forEach((x,i)=>{if(da.has(nrm(x.nr||x.bez)))return;arr.push({id:`ls-${String(f.id).slice(-10)}-${i}`,nr:x.nr,bez:x.bez,menge:x.menge,einheit:x.einheit,gel:x.menge,st:'offen'});n++});
o.teileQ=[...(o.teileQ||[]).filter(q=>q.id!==f.id),{id:f.id,name:f.name}];save(o);return{n,ges:rows.length}}
const teilWort=n=>n===1?'1 Ersatzteil':n+' Ersatzteile';
async function teileAuto(id,items){const o=L.orders[id];if(!o||o.art!=='Service'||!direkt(o)||o.status==='abgeschlossen'||famOf(o).some(x=>(x.teileQ||[]).length||matAlle(x).some(matDa)))return;
const weg=new Set(Object.values(L.orders).flatMap(x=>(x.teileQ||[]).map(q=>q.id)));
for(const f of items.filter(istLS).filter(x=>Date.now()-Date.parse(x.lastModifiedDateTime)<120*864e5).sort(lsNeu).slice(0,3)){if(weg.has(f.id))return;   // gehört schon zu einem früheren Einsatz
try{const r=await teileAus(id,f,'material');if(!r.ges)continue;if(r.n&&view==='order'&&curId===id){toast(teilWort(r.n)+' vom Lieferschein übernommen');softRender()}return}
catch(e){console.warn('Lieferschein',f.name,e&&e.code||e);if(e&&e.code==='net')return}}}
let tlSt=null;
async function teileOpen(o,k){if(auth!=='ok'){toast('Bitte zuerst oben rechts bei Microsoft anmelden');return}
if(!online()){toast('Den Lieferschein lesen geht nur mit Empfang');return}
const s=tlSt={id:o.id,k,busy:true,items:[],err:''};teileDraw();
try{let p=kOrd(o);if(!p){const g=await suggestFolder(o);p=g&&!g.many&&!g.neu?g.path:''}
if(!p)s.err='Für diesen Auftrag gibt es noch keinen Kundenordner. Im Reiter Rapport «Ordner ändern» antippen.';
else{const l=((await listChildren(p))||[]).filter(istPdf).sort(lsNeu);s.items=[...l.filter(istLS),...l.filter(f=>!istLS(f))].slice(0,40);s.ord=p.split('/').pop()}}
catch(e){s.err=e&&e.code==='login'?'Bitte neu anmelden.':'Der Kundenordner konnte nicht gelesen werden.'}
s.busy=false;if(tlSt===s)teileDraw()}
function teileDraw(){const s=tlSt;if(!s)return;const o=L.orders[s.id],q=new Set(((o&&o.teileQ)||[]).map(x=>x.id)),n=s.items.filter(istLS).length;
const row=(f,i)=>`<button class="fl" data-act="teilNimm" data-v="${i}"><span class="ft pdf">PDF</span><span class="fn">${esc(f.name)}</span><small>${q.has(f.id)?'schon übernommen':esc(dShort(iso(new Date(f.lastModifiedDateTime))))}</small></button>`;
modal(`<h2>Ersatzteile vom Lieferschein</h2>${s.busy?`<p class="mut">${esc(s.txt||'Kundenordner wird gelesen…')}</p>`:`${s.err?`<p class="warn">${esc(s.err)}</p>`:''}
${s.items.length?`<p class="mut" style="margin-top:0">PDF antippen – Artikelnummer, Bezeichnung und Anzahl kommen unter Material.</p>${n?`<div class="files">${s.items.slice(0,n).map(row).join('')}</div>`:''}${s.items.length>n?`<h3 class="sdh">${n?'Andere PDF im Kundenordner':'PDF im Kundenordner'}</h3><div class="files">${s.items.slice(n).map((f,i)=>row(f,i+n)).join('')}</div>`:''}`
:s.err?'':`<p>Im Kundenordner${s.ord?` «${esc(s.ord)}»`:''} liegt noch kein PDF. Den Lieferschein oder die Auftragsbestätigung dort ablegen, dann nochmals antippen.</p>`}`}
<div class="row" style="margin-top:14px"><span class="grow"></span><button class="btn ghost" data-act="close">Schliessen</button></div>`,'wide');tlSt=s}
async function teileNimm(i){const s=tlSt,f=s&&s.items[i];if(!f||s.busy)return;s.busy=true;s.err='';s.txt='Lieferschein wird gelesen…';teileDraw();
try{const r=await teileAus(s.id,f,s.k);if(tlSt!==s){softRender();return}
if(r.ges){close();render();toast(r.n?teilWort(r.n)+' übernommen':'Diese Ersatzteile stehen schon in der Liste');return}
s.err='In diesem PDF sind keine Zeilen mit Artikelnummer und Anzahl zu finden. Bitte von Hand eintragen.'}
catch(e){const c=e&&e.code;s.err=c==='bild'?'Dieses PDF ist ein Scan (Bild), darin kann die App keinen Text lesen. Tipp: die Auftragsbestätigung aus der E-Mail in den Kundenordner legen und hier antippen.':c==='schutz'?'Dieses PDF ist geschützt und lässt sich nicht lesen. Bitte von Hand eintragen.':c==='alt'?'Dafür braucht das Gerät iOS/iPadOS 16.4 oder neuer.':c==='net'?'Das PDF konnte nicht geladen werden. Bitte nochmals versuchen.':'Dieses PDF kann die App nicht lesen. Bitte von Hand eintragen.';console.warn(e)}
s.busy=false;if(tlSt===s)teileDraw()}
const lineKey=m=>nrm(m.nr||m.code||'')+'|'+nrm(m.bez);
const rowKey=(k,m)=>k.endsWith('material')?lineKey(m):nrm(m.bez||m.code);
const allRows=k=>Object.values(L.orders).flatMap(x=>[...(x[k]||[]),...(x.duschen||[]).flatMap(u=>u[k]||[])]);   // Dienstleistungen: nur nach Bezeichnung
function matCatalog(){const seen=new Set(),out=[];const add=(m,gr)=>{if(!m||!(m.bez||m.nr))return;const x={nr:String(m.nr||''),bez:String(m.bez||''),einheit:String(m.einheit||''),gr};const k=lineKey(x);if(seen.has(k))return;seen.add(k);out.push(x)};
((L.katalog||{}).material||[]).forEach(m=>add(m,'Katalog'));
allRows('material').slice().sort((a,b)=>String(a.bez).localeCompare(String(b.bez),'de')).forEach(m=>add(m,'Früher verwendet'));return out}
function dienstCatalog(){const seen=new Set(),out=[];const add=(code,bez,einheit,gr)=>{const x={code:String(code||''),bez:String(bez||''),einheit:'',gr};if(!x.bez&&!x.code)return;const k=rowKey('dienst',x);if(seen.has(k))return;seen.add(k);out.push(x)};
/* Version 54 (Wunsch Toni): nur noch eine Liste, ohne «Katalog», «Dienstleistungen der Hersteller» und «Früher verwendet» */
DIENST.forEach(b=>add(codeVon(b),b,'','Dienstleistungen'));
if(cur()&&zus(cur()))add(codeVon(SZEIT),SZEIT,'h','Dienstleistungen');   // Version 58: Arbeitszeit verrechnen, nur im Zusatz-Rapport
((L.katalog||{}).dienst||[]).forEach(d=>d&&add(d.code,d.bez,d.einheit,'Dienstleistungen'));
return out.sort((a,b)=>(a.bez||a.code).localeCompare(b.bez||b.code,'de'))}   // Version 55: alphabetisch, auch die Einträge aus katalog.json
let pickItems=[];
function catModal(k){const o=cur(),isM=k.endsWith('material'),all=isM?matCatalog():dienstCatalog();
modal(`<h2>${isM?'Material':'Dienstleistung'} hinzufügen</h2><input id="cq" type="search" placeholder="${isM?'Art.-Nr. oder Bezeichnung suchen…':'Dienstleistung suchen…'}" autocomplete="off"><div class="pick" id="clist"></div>
<div class="row"><span class="mut">Tippen fügt eine Zeile hinzu, nochmals tippen erhöht die Menge.</span><span class="grow"></span><button class="btn" data-act="close">Fertig</button></div>`,'wide');
const draw=()=>{const q=$('#cq').value.trim(),ws=nrm(q).split(' ').filter(Boolean);
pickItems=all.filter(m=>ws.every(w=>nrm((m.nr||m.code)+' '+m.bez).includes(w))).slice(0,120);
const have=new Set(getPath(o,k).filter(m=>!isM||matUsed(m)).map(m=>rowKey(k,m)));let gr='';
let h='';
pickItems.forEach((m,i)=>{if(!q&&m.gr!==gr){gr=m.gr;h+=`<h3>${esc(gr)}</h3>`}const c=isM?m.nr:'',on=have.has(rowKey(k,m));
h+=`<button class="${on?'hit':''}" data-act="catPick" data-f="${k}" data-i="${i}">${c?`<code>${esc(c)}</code>`:''}<span>${esc(m.bez||m.code)}</span><small>${on?'✓ im Rapport':isM?esc(m.einheit):''}</small></button>`});
if(!pickItems.length)h+=`<p class="mut">${q?'Nichts gefunden – unten als neue Zeile übernehmen.':'Noch keine Einträge. Oben eingeben und unten als neue Zeile übernehmen; sie steht danach hier zur Auswahl.'}</p>`;
// freie Zeile (von Hand ausfüllen) immer zuunterst
h+=`<button class="new" data-act="catNew" data-f="${k}">+ ${q?`Neue Zeile: <b>${esc(q)}</b>`:'Freie Zeile (von Hand ausfüllen)'}</button>`;
$('#clist').innerHTML=h};
pickDraw=draw;$('#cq').addEventListener('input',draw);draw()}
const duSel={};   // gewählte Dusche pro Einsatz (0 = Dusche 1)
/* Duschen als Karteikarten: Duschen im gleichen Rapport und eigene Rapporte desselben Auftrags (teilVon) */
/* Reiter-Text: "Dusche 1" immer, der Name dahinter nur wo Platz ist (auf dem Handy ausgeblendet) */
const dLbl=l=>{const[a,...r]=String(l).split(' – ');return esc(a)+(r.length?`<span class="dl"> – ${esc(r.join(' – '))}</span>`:'')};
const tNr=x=>parseInt(String(x.teil||'').replace(/\D/g,''),10)||1;
const famOf=o=>{const base=o.teilVon||o.id;return Object.values(L.orders).filter(x=>x.id===base||x.teilVon===base).sort((a,b)=>tNr(a)-tNr(b))};
/* Nummern "Dusche 1, 2, 3 …" nach Löschen oder Hinzufügen wieder lückenlos (abgeschlossene Rapporte bleiben wie sie sind) */
function renumFam(base){if(!base)return;const fam=famOf(base);
if(fam.length<2){if(base.teil&&base.status!=='abgeschlossen'){base.teil='';save(base)}return}
let k=1;for(const x of fam){const t='Dusche '+k;if(x.teil!==t&&x.status!=='abgeschlossen'){x.teil=t;save(x)}k+=1+x.duschen.length}}
function tabArbeiten(o){const n=o.duschen.length,i=Math.min(duSel[o.id]||0,n),p=i?`duschen.${i-1}.`:'',u=i?o.duschen[i-1]:o;
const fam=famOf(o),eigen=fam.length>1;
const tabs=`<div class="dtabs">${fam.flatMap(x=>duList(x).map((d,j)=>{const me=x.id===o.id;
return`<button class="dtab" data-act="${me?'duSel':'duGo'}" data-v="${me?j:esc(x.id)}" data-j="${j}" aria-pressed="${me&&j===i}"${me?'':' title="Eigener Rapport"'}>${dLbl(d.label)}${x.status==='abgeschlossen'?' ✓':''}</button>`})).join('')}<button class="dtab add2" data-act="duAdd" aria-label="Weitere Dusche">+ <span class="dl">Weitere </span>Dusche</button></div>`;
const dn=duList(o)[i].nr;
const head=`<div class="form dhead"><label>Name Dusche ${dn}<input data-f="${i?p+'name':'dname'}" value="${esc(i?u.name:o.dname)}" placeholder="z. B. 1. OG, 2. OG, Bad Eltern" autocomplete="off"></label>
<div class="row">${eigen&&!i?'<span class="mut">Eigener Rapport</span>':''}<span class="grow"></span>${i?`<button class="btn ghost" data-act="duDel" data-v="${i}">${IC.x} Dusche ${dn} entfernen</button>`:o.teilVon?`<button class="btn ghost" data-act="duDelEigen">${IC.x} Dusche ${dn} löschen</button>`:''}</div></div>`;
return`<div class="dcard">${tabs}<div class="dpanel">${head}<div class="dbody">
<h2>Lösung</h2><div class="opts">${LOES.map(x=>`<button class="opt" data-act="pick" data-f="${p}loesung" data-v="${esc(x)}" aria-pressed="${u.loesung===x}">${SHAPE[x]}${esc(x)}</button>`).join('')}</div>
<h2>Tätigkeiten <span class="mut" style="font:400 15px 'Source Sans 3',sans-serif">– steht im Rapport</span></h2><textarea data-f="${p}taetigkeiten" placeholder="Was wurde gemacht?" style="min-height:140px">${esc(u.taetigkeiten)}</textarea>
<h2>Dienstleistungen</h2>${linesHtml(o,p+'dienst')}
<button class="add" data-act="catOpen" data-f="${p}dienst">+ Dienstleistung hinzufügen</button>
<h2>Material</h2><p class="note" id="matNote" style="margin:0 0 4px"${u.material.some(matOffen)?'':' hidden'}>Vom Lieferschein übernommen. Bei jedem Teil «Gebraucht» oder «Zurück ans Lager» antippen. Was nicht angetippt ist, steht nicht im Rapport.</p>${linesHtml(o,p+'material')}
<button class="add" data-act="catOpen" data-f="${p}material">+ Material hinzufügen</button>${direkt(o)?`<button class="add" data-act="teilOpen" data-f="${p}material">+ Ersatzteile vom Lieferschein übernehmen</button>`:''}</div></div></div>
${zus(o)?`<div class="total" id="zTot" style="margin-top:22px">${zTotHtml(o)}</div><p class="note">Preise und Total sehen nur Sie. Im Rapport für den Kunden stehen sie nicht.</p>`:''}
<h2>Bezahlung${n?' <span class="mut" style="font:400 15px \'Source Sans 3\',sans-serif">– für den ganzen Einsatz</span>':''}</h2><div class="opts">${ZAHL.filter(x=>!zus(o)||x!=='Abrechnung über Hersteller').map(x=>`<button class="opt" data-act="pick" data-f="bezahlung" data-v="${x}" aria-pressed="${o.bezahlung===x}">${x}</button>`).join('')}</div>
<div class="intern"><h2>Bemerkung – intern</h2><p class="note" style="margin:0 0 8px">Nur für Sie, steht nicht im Rapport für den Kunden. Beim Abschliessen kommt sie als eigenes PDF «Interne Notiz» in den Kundenordner.</p><textarea data-f="bemerkung" placeholder="z. B. Wand nicht im Lot, Nachbestellung nötig…">${esc(o.bemerkung)}</textarea></div>
<datalist id="einhL">${EINH.map(x=>`<option value="${x}"></option>`).join('')}</datalist>`}
/* Fotos: zwei Felder nebeneinander – links Vorher, rechts Nachher – je mit Kamera und Galerie */
/* Version 52: bei mehreren Duschen oben Karteikarten (gleiche Auswahl wie im Reiter Arbeiten); gezeigt und aufgenommen wird für die gewählte Dusche */
function tabFotos(o){const nm=fotoNames(o),wait=new Set(outSum[o.id]||[]),multi=multiDu(o),di=duIdx(o),mine=f=>!multi||fDu(o,f)===di;
const col=t=>{const lbl=t==='vorher'?'Vorher':'Nachher',fs=o.fotos.map((f,i)=>[f,i]).filter(([f])=>f.typ===t&&mine(f));
const nf=fs.filter(([f])=>!f.vid).length,nv=fs.length-nf;
const tile=(f,i)=>f.vid?`<div class="ph vid"><button class="vplay" data-act="playVid" data-v="${esc(f.id)}" aria-label="${lbl}-Video abspielen"><video data-video="${esc(f.id)}" muted playsinline preload="metadata"></video>${IC.vplay}<span class="vmiss">Video nur auf dem Aufnahme-Gerät</span></button><span class="vtag">${IC.vid} Video${f.mb?' · '+f.mb+' MB':''}</span>`
:`<div class="ph"><img data-foto="${esc(f.id)}" alt="${lbl}-Foto">`;
return`<section class="fcol"><div class="fhead"><h3>${lbl}</h3><span class="mut">${[nf?nf+(nf===1?' Foto':' Fotos'):'',nv?nv+(nv===1?' Video':' Videos'):''].filter(Boolean).join(' · ')}</span></div>
<div class="fbtn"><button class="btn" data-act="cam" data-v="${t}">${IC.cam} Foto aufnehmen</button><button class="btn" data-act="vid" data-v="${t}">${IC.vid} Video aufnehmen</button><button class="btn ghost" data-act="gal" data-v="${t}">${IC.gal} Galerie</button><button class="btn ghost" data-act="odFotos" data-v="${t}">${IC.od} OneDrive</button></div>
${fs.length?`<div class="photos">${fs.map(([f,i])=>`${tile(f,i)}${fotoUp(o,f,nm)?'<span class="okb">✓ OneDrive</span>':wait.has(nm[f.id])?'<span class="okb w">wird hochgeladen</span>':''}<button class="del" data-act="delFoto" data-v="${i}" aria-label="${f.vid?'Video':'Foto'} löschen">${IC.x}</button></div>`).join('')}</div>`:''}</section>`};
const todo=o.fotos.filter(f=>!fotoUp(o,f,nm)).length;
const cols=`<div class="fcols">${col('vorher')}${col('nachher')}</div>`;
const dtabs=multi?`<div class="dtabs">${duList(o).map((d,j)=>{const k=o.fotos.filter(f=>fDu(o,f)===j).length;
return`<button class="dtab" data-act="duSel" data-v="${j}" aria-pressed="${j===di}">${dLbl(d.label)}${k?` <span class="fcnt">(${k})</span>`:''}</button>`}).join('')}</div>`:'';
return`<h2>Fotos und Videos</h2>${multi?`<div class="dcard fdu">${dtabs}<div class="dpanel"><p class="note fdunote">Fotos für <b>${esc(duNm(o,di))}</b> – sie kommen im Kundenordner in den Ordner «${esc(safeNm(duNm(o,di)))}».</p>${cols}</div></div>`:cols}
${o.fotos.length?`<div class="row" style="margin-top:18px"><button class="btn" data-act="upFotos" ${todo?'':'disabled'}>${IC.up} ${todo?'Jetzt in OneDrive hochladen':'Alles ist in OneDrive'}</button>${o.ordner?`<span class="mut">${esc(o.ordner.split('/').slice(-2).join(' / '))}</span>`:''}</div>`:''}`}
/* Weitere Dusche: im gleichen Rapport oder als eigener Einsatz mit eigenem Rapport */
function duAddModal(){modal(`<h2>Weitere Dusche</h2><p class="mut" style="margin-top:0">Wie soll die weitere Dusche rapportiert werden?</p>
<div class="dchoice"><button data-act="duNew" data-v="gleich"><b>Im gleichen Rapport</b><span>Alle Duschen stehen zusammen in einem Rapport – eine Arbeitszeit, eine Unterschrift.</span></button>
<button data-act="duNew" data-v="eigen"><b>Als eigener Rapport</b><span>Neuer Einsatz mit den gleichen Kunden- und Auftragsdaten – eigene Arbeitszeit, Fotos, Unterschrift und eigenes PDF.</span></button></div>
<div class="row" style="margin-top:14px"><span class="grow"></span><button class="btn ghost" data-act="close">Abbrechen</button></div>`)}
/* Einsatz mit Fotos und Warteschlange entfernen (Datei in OneDrive wird beim nächsten Abgleich gelöscht) */
async function dropOrder(o){for(const f of o.fotos)idb.del(f.id);for(const[k,x]of await idb.all('out'))if(x.oid===o.id)await idb.del(k,'out');
delete L.orders[o.id];delete L.dirty[o.id];if(L.meta[o.id])L.gone[o.id]=1;idb.del(baseKey(o.id));persist();await refreshOutSum()}
function duCopy(o){const base=o.teilVon||o.id,k=famOf(o).reduce((s,x)=>s+1+x.duschen.length,0)+1,n=blank();
for(const f of['nr','datum','istDatum','startTag','zeitVon','zeitBis','art','kontakt','kontaktTel','auftragsnr','meldungsnr','abnr','hersteller','materialTyp','materialort','abholDatum','abholHand','kartons','glaeser','pakete','beschreibung','anweisungen','ordner','ordnerNeu','bestellnr','bestelldaten','vgnr'])n[f]=o[f];
if(zus(o)){n.zusatzVon=o.zusatzVon;n.zusatzNr=o.zusatzNr;n.bezahlung=o.bezahlung}
n.kunde=Object.assign({},o.kunde);n.rechnung=Object.assign({},o.rechnung);n.abhol=Object.assign({},o.abhol);n.id=base+'-d'+k;while(L.orders[n.id])n.id+='x';n.teil='Dusche '+k;n.teilVon=base;
if(!o.teil&&o.status!=='abgeschlossen'){o.teil='Dusche 1';save(o)}
save(n);return n}
function missing(o){const m=[];const a=o.aufwand;if(o.art==='Abholung'){if(!kartTxt(o))m.push('Anzahl Kartons (im Reiter Einsatz)');return m}   // Abholung ist pauschal: nur die Kartons
if(!a.ankunft||!a.ende)m.push('Arbeitszeit (Ankunft und Fertig)');
const dl=duList(o);for(const u of dl){const sx=dl.length>1?` (Dusche ${u.nr})`:'';if(!String(u.taetigkeiten||'').trim())m.push('Tätigkeiten'+sx);if(!u.loesung&&!zus(o))m.push('Lösung'+sx);const mo=u.material.filter(matOffen).length;if(mo)m.push(`Material${sx}: ${mo===1?'1 Teil':mo+' Teile'} noch nicht angetippt (gebraucht oder zurück ans Lager)`)}if(!o.bezahlung)m.push('Bezahlung');
if(zus(o)){const z=zZeilen(o),f=z.filter(x=>!hatPreis(x));if(!z.length)m.push('Dienstleistung oder Material mit Preis');else if(f.length)m.push('Preis bei: '+f.map(x=>esc(x.bez||x.nr||x.code)).join(', '))}
if(imMarkt(o)&&!abgeholt(o).weg)m.push('Abholdatum der Ware (im Reiter Einsatz)');
if(o.folge.includes(FEHLER)&&!String(o.nochTun||'').trim())m.push('Anmerkung zur Fehlermeldung');if(o.art==='Ausmass'){if(!o.fotos.some(f=>f.typ==='vorher'&&!f.vid))m.push('Vorher-Foto')}else if(!o.fotos.some(f=>f.typ==='nachher'&&!f.vid))m.push('Nachher-Foto');if(!o.kunde.name)m.push('Kundenname');return m}
function folderBox(o){const f=o.ordner;const shown=f?f.split('/').slice(-2).join(' / '):'';
return`<div class="mut">Ablage in OneDrive</div><div class="folder"><code id="fold">${f?esc(shown):(auth==='ok'?'wird gesucht…':esc(L.cfg.kundenPfad+' / '+folderName(o)))}</code>${auth==='ok'?'<button class="btn plain" data-act="pickFolder">Ordner ändern</button>':''}</div>`}
function tabRapport(o){const c=calc(o),done=o.status==='abgeschlossen',miss=missing(o),isAb=o.art==='Abholung';
const sum=`<div class="sum">${o.art==='Abholung'?kv('Abholort',[o.abhol.name,abhAdr(o).join(', ')].filter(Boolean).map(esc).join('<br>')):kv('Kunde / Objekt',esc(full(o))+(o.kunde.strasse?'<br>'+esc(o.kunde.strasse)+', '+esc(clean(o.kunde.plz+' '+o.kunde.ort)):''))}${hatRg(o)?kv('Rechnung an',[rgName(o),rgAdr(o).join(', ')].filter(Boolean).map(esc).join('<br>')):zus(o)?kv('Rechnung an','<span class="mut">gleich wie Objektadresse</span>'):''}
${kv('Auftrag',esc(o.art)+(o.teil?' · '+esc(o.teil):'')+(o.modell?' · '+esc(o.modell):''))}${kv(isAb?'Abgeholt am':'Datum',`<span class="v" id="sumDat">${esc(dFull(rTag(o)))}</span>${done&&o.geplant?` <span class="mut">(geplant war ${esc(dShort(o.geplant.datum))})</span>`:''}`)}${isAb?kv('Eingeladen',esc(kartTxt(o))+(hasLad(o)?'<br>'+ladList(o).map(esc).join('<br>'):'')):''}
${isAb?'':kv('Arbeitszeit',esc(ivs(o).filter(iv=>iv.von).map(iv=>iv.von+'–'+(iv.bis||'…')).join(', '))+(o.aufwand.ankunft?' · ':'')+hf(c.arbH))}
${duList(o).map((u,j,all)=>(all.length>1?`<h3 class="dsum">${esc(u.label)}</h3>`:kv('Dusche',esc(u.name)))+kv('Lösung',esc(u.loesung))+kv('Tätigkeiten',u.taetigkeiten?'<span class="txt">'+esc(u.taetigkeiten)+'</span>':'')
+kv('Dienstleistungen',u.dienst.filter(m=>m.bez||m.code).map(m=>`${esc(m.menge||1)} × ${esc(m.bez||m.code)}`).join('<br>'))
+kv('Material',u.material.filter(matUsed).map(m=>`${esc(m.menge||1)} ${esc(m.einheit||'Stk')} ${esc(m.bez)}${m.nr?' ('+esc(m.nr)+')':''}`).join('<br>'))).join('')}
${zus(o)?kv('Betrag',zZeilen(o).map(m=>`${esc(m.bez||m.nr||m.code)}: ${hatPreis(m)?fr(zBetrag(m)):'<span class="zf">Preis fehlt</span>'}`).join('<br>')+`${zZeilen(o).length?'<br>':''}<b>Total CHF ${fr(zTotal(o))}</b> <span class="mut">(nur für Sie)</span>`):''}${kv('Bezahlung',esc(o.bezahlung))}${kv('Techniker',esc(L.firma.techniker))}${kv('Fotos',o.fotos.length?`${o.fotos.filter(f=>f.typ==='vorher'&&!f.vid).length} vorher, ${o.fotos.filter(f=>f.typ==='nachher'&&!f.vid).length} nachher${nVid(o)?' · '+nVid(o)+(nVid(o)===1?' Video':' Videos'):''}`:'')}
${done?kv('Auftragsstatus',esc(o.folge.join(', ')))+(o.folge.includes(FEHLER)&&o.nochTun?kv('Anmerkung zur Fehlermeldung','<span class="txt">'+esc(o.nochTun)+'</span>'):''):''}${done&&o.unterschrift&&o.unterschrift.bemerkung?kv(isAb?'Anmerkung':'Bemerkung Kunde','<span class="txt">'+esc(o.unterschrift.bemerkung)+'</span>'):''}</div>`;
if(done){const ab=o.abgeschlossen||{};const zt=ab.zeit?new Date(ab.zeit):null;const wait=outSum[o.id]||[];const a=o.ablage;
const st=!a?'<p class="mut">Noch nicht abgelegt.</p>':wait.length?`<div class="upl">${wait.map(x=>`<div><i></i>${esc(x)}</div>`).join('')}</div><p class="note">${auth!=='ok'?'Wartet auf die Microsoft-Anmeldung.':!online()?'Wartet auf Internet – wird automatisch hochgeladen.':'Wird hochgeladen…'}</p>`
:`<div class="upl"><div class="ok"><i></i>${a.n} ${a.n===1?'Datei':'Dateien'} in OneDrive abgelegt${a.fertig?', '+dShort(iso(new Date(a.fertig))):''}</div></div>`;
return`<div class="donebox"><h2>✓ Rapport abgeschlossen</h2><p style="margin:0 0 8px">${zt?`Am ${dShort(iso(zt))} um ${pad(zt.getHours())}:${pad(zt.getMinutes())}`:''}${isAb?'':(zt?', ':'')+(ab.mitUnterschrift?'mit Unterschrift':'ohne Unterschrift')}.</p>
<div class="mut">Datum im Rapport</div><div class="folder"><code>${istLbl(o)} ${esc(dFull(o.datum))}${imMarkt(o)?'<br>Ware '+esc(matOrt(o).replace(/^./,c=>c.toLowerCase())):''}</code><button class="btn plain" data-act="datOpen">Datum ändern</button></div>
${folderBox(o)}<div class="mut">Dateiname</div><p style="margin:2px 0 10px;font-weight:600">${esc(pdfName(o))}</p>${internDa(o)?`<p class="note" style="margin:-4px 0 10px">Dazu, nur für Sie: ${esc(internName(o))}</p>`:''}${o.pdfAlt&&o.pdfAlt!==pdfName(o)?`<p class="note" style="margin:-4px 0 10px">Der frühere Rapport «${esc(o.pdfAlt)}» liegt noch im Kundenordner.</p>`:''}${st}
${isAb?'':`<div class="sendbox"><button class="btn big" data-act="sendOpen">${IC.mail} Rapport an Endkunde senden</button>${versandHtml(o)}</div>`}
<div class="row" style="margin-top:10px"><button class="btn big ${isAb?'':'plain'}" data-act="reablage">${IC.cloud} ${a?'Erneut in OneDrive ablegen':'In OneDrive ablegen'}</button><button class="btn big ghost" data-act="sharePdf">${IC.doc} PDF ansehen / teilen</button></div></div>
${o.unterschrift&&o.unterschrift.png?`<h2>Unterschrift</h2><img class="sigimg" src="${esc(o.unterschrift.png)}" alt="Unterschrift"><p class="mut">${esc(o.unterschrift.name)}</p>`:''}
${zusBox(o)}<h2>Zusammenfassung</h2>${sum}
<div class="row" style="margin-top:22px"><button class="btn ghost" data-act="reopen">Rapport wieder öffnen</button></div>`}
return`${zus(o)?zusBox(o):''}<h2>Zusammenfassung</h2>${sum}
${miss.length?`<div class="warn"><b>Noch nicht ausgefüllt:</b><ul>${miss.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
<h2>Auftragsstatus</h2><div class="opts">${FOLGE.map(x=>`<button class="chip" data-act="folge" data-v="${esc(x)}" aria-pressed="${o.folge.includes(x)}">${esc(x)}</button>`).join('')}</div>
${o.folge.includes(FEHLER)?`<div class="nochtun"><h3>Fehlermeldung Hersteller – was muss noch getan werden?</h3><textarea id="nochTun" data-f="nochTun" placeholder="z. B. Glas beschädigt geliefert, Ersatzglas beim Hersteller bestellt, Montage Seitenwand folgt" style="min-height:110px">${esc(o.nochTun)}</textarea></div>`:''}
<p class="note">Für die Nachbearbeitung im Büro; steht auch im Rapport. Offene Punkte erscheinen in der Einsatzliste.</p>
${sigBox(o)}
<h2>Abschliessen</h2><div class="form istd"><label>${istLbl(o)}<input type="date" data-f="istDatum" value="${esc(istTag(o))}" max="${hTag()}"></label></div><p class="note" id="istNote" style="margin:4px 0 14px">${esc(istNote(o))}</p>${folderBox(o)}<div class="row"><button class="btn big red" data-act="finish">${IC.pen} Abschliessen</button>${isAb?'':`<button class="btn big" data-act="finishSend">${IC.mail} Abschliessen und an Kunde senden</button>`}</div>
<p class="note">${isAb?'Danach wird das PDF erstellt und zusammen mit den Fotos im Kundenordner abgelegt.':'Geht mit oder ohne Unterschrift. Danach wird das PDF erstellt und zusammen mit den Fotos im Kundenordner abgelegt. Mit «Abschliessen und an Kunde senden» geht danach gleich das Fenster zum Versenden auf (E-Mail, Nachrichten, AirDrop).'}</p>${zus(o)?'':zusBox(o)}`}
/* ---------- Unterschrift direkt im Reiter Rapport (freiwillig) ---------- */
/* Entwurf Unterschrift / Anmerkung je Einsatz: sofort auf dem Gerät gespeichert, damit nichts verloren geht,
   wenn die App aus Versehen geschlossen wird, abstürzt oder kein Empfang da ist */
const SIGKEY='rapport-ac-sig';
const sigDraft=(()=>{try{const v=JSON.parse(localStorage.getItem(SIGKEY)||'{}');return v&&typeof v==='object'?v:{}}catch(e){return{}}})();   // Einsatz-ID -> {png,w,h,ok,name,email,bemerkung}
const sigSave=()=>{try{for(const id in sigDraft)if(!L.orders[id])delete sigDraft[id];localStorage.setItem(SIGKEY,JSON.stringify(sigDraft))}catch(e){}};
const sd=o=>sigDraft[o.id]||(sigDraft[o.id]={});
addEventListener('pagehide',()=>{persist();sigSave()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){persist();sigSave()}});
/* Abholung: keine Unterschrift, nur eine Bemerkung (Zusatzinfo) für den Rapport */
function sigBox(o){const s=sd(o);
if(o.art==='Abholung')return`<h2>Anmerkung <span class="mut" style="font:400 15px 'Source Sans 3',sans-serif">– optional, steht im Rapport</span></h2>
<textarea data-sig="bemerkung" style="min-height:80px" placeholder="z. B. Ware vollständig abgeholt, Verpackung beschädigt">${esc(s.bemerkung||'')}</textarea>`;
return`<h2>Unterschrift Kunde <span class="mut" style="font:400 15px 'Source Sans 3',sans-serif">– freiwillig</span></h2>
<label>Bemerkung Kunde (optional)<textarea data-sig="bemerkung" style="min-height:64px">${esc(s.bemerkung||'')}</textarea></label>
<p class="mut" style="margin:12px 0 0">Mit dem Finger oder Stift im weissen Feld unterschreiben. Leer lassen, wenn der Kunde nicht unterschreibt.</p>
<canvas id="sig" class="${s.ok?'ok':''}" aria-label="Unterschriftsfeld"></canvas>
<div class="sigbar" id="sigbar">${sigBar(s)}</div>
<div class="form" style="margin-top:12px"><label>Vorname und Name<input data-sig="name" value="${esc(s.name??full(o))}"></label><label>E-Mail für die Rapport-Kopie<input data-sig="email" type="email" autocomplete="off" value="${esc(s.email??o.kunde.email)}"></label></div>`}
/* links: Unterschrift übernehmen (danach gesperrt), Mitte: löschen und neu unterschreiben */
const sigBar=s=>`<span class="l">${s.ok?'<span class="sigok">✓ Unterschrift übernommen</span>':`<button class="btn" data-act="sigOk">✓ Unterschrift übernehmen</button>`}</span>
<span class="m"><button class="btn ghost" data-act="sigClear">Unterschrift löschen</button></span><span></span>`;
const sigRefresh=s=>{const b=$('#sigbar');if(b)b.innerHTML=sigBar(s);const c=$('#sig');if(c)c.classList.toggle('ok',!!s.ok)};
function setupSig(o){const c=$('#sig');if(!c)return;const r=c.getBoundingClientRect();if(!r.width)return;const s=sd(o),k=window.devicePixelRatio||1;
c.width=Math.round(r.width*k);c.height=Math.round(r.height*k);
const g=c.getContext('2d');g.scale(k,k);g.lineCap='round';g.lineJoin='round';g.strokeStyle='#101828';g.fillStyle='#101828';g.lineWidth=2.6;
if(s.png){const im=new Image();im.onload=()=>{const f=Math.min(r.width/s.w,r.height/s.h);g.drawImage(im,0,0,s.w*f,s.h*f)};im.src=s.png}
let down=false,last=null;const pt=e=>{const bb=c.getBoundingClientRect();return{x:e.clientX-bb.left,y:e.clientY-bb.top}};
const keep=()=>{const o2=document.createElement('canvas');o2.width=Math.round(r.width);o2.height=Math.round(r.height);o2.getContext('2d').drawImage(c,0,0,o2.width,o2.height);s.png=o2.toDataURL('image/png');s.w=o2.width;s.h=o2.height;sigSave()};
c.onpointerdown=e=>{e.preventDefault();if(s.ok){toast('Zum Ändern zuerst „Unterschrift löschen“');return}down=true;try{c.setPointerCapture(e.pointerId)}catch(_){}last=pt(e);g.beginPath();g.arc(last.x,last.y,1.3,0,7);g.fill()};
c.onpointermove=e=>{if(!down)return;e.preventDefault();const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const ev of(evs.length?evs:[e])){const p=pt(ev);
g.lineWidth=e.pointerType==='pen'&&e.pressure?1.4+e.pressure*2.6:2.6;g.beginPath();g.moveTo(last.x,last.y);g.lineTo(p.x,p.y);g.stroke();last=p}};
c.onpointerup=c.onpointercancel=()=>{if(down){down=false;keep()}}}
function closeOrder(o,send){const s=sd(o),bemerkung=String(s.bemerkung||'').trim();
if(o.art==='Abholung'){delete sigDraft[o.id];sigSave();return finish({png:null,name:'',email:'',bemerkung,zeit:new Date().toISOString()})}
const name=String(s.name??full(o)).trim(),email=String(s.email??o.kunde.email).trim();
if(email&&!o.kunde.email)o.kunde.email=email;delete sigDraft[o.id];sigSave();
const id=o.id;
return finish({png:s.png||null,name,email,bemerkung,zeit:new Date().toISOString()}).then(b=>{if(send&&b&&curId===id&&cur())openSend(cur(),b)})}
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{const o=cur();if(o&&view==='order'&&$('#sig'))setupSig(o)},200)});
let folderLookup=null;
async function autoFolder(o){if(lagerOrdner(o)){save(o);const el=$('#fold');if(el)el.textContent=o.ordner.split('/').slice(-2).join(' / ');return}
if(o.ordner||auth!=='ok'||!online()||folderLookup===o.id)return;folderLookup=o.id;
try{const s=await suggestFolder(o);const el=$('#fold');if(curId!==o.id)return;
if(s.many){if(el)el.textContent='Mehrere passende Ordner – bitte wählen'}else if(s.path){o.ordner=s.path;o.ordnerNeu=!!s.neu;save(o);if(el)el.textContent=s.path.split('/').slice(-2).join(' / ')+(s.neu?' (neu)':'')}}catch(e){const el=$('#fold');if(el)el.textContent=L.cfg.kundenPfad+' / '+folderName(o)}
folderLookup=null}
/* Version 60: Zusatz-Rapport geht an die Rechnungsadresse, wenn dort eine E-Mail steht und bei der Unterschrift keine andere angegeben wurde */
const anRg=o=>zus(o)&&!!o.rechnung.email&&!(o.unterschrift&&o.unterschrift.email&&o.unterschrift.email!==o.rechnung.email);
const mailTo=o=>anRg(o)?o.rechnung.email:(o.unterschrift&&o.unterschrift.email)||o.kunde.email||'';
function renderOrder(){const o=cur();if(!o){view='list';return render()}
const closed=o.status==='abgeschlossen'&&tab!=='rapport'&&tab!=='verlauf';
const body={einsatz:tabEinsatz,verlauf:tabVerlauf,aufwand:tabAufwand,arbeiten:tabArbeiten,fotos:tabFotos,rapport:tabRapport}[tab](o);
$('#main').innerHTML=(closed?`<div class="warn">Dieser Rapport ist abgeschlossen. Für Änderungen im Reiter „Rapport“ auf „Wieder öffnen“ tippen.</div>`:'')+`<fieldset ${closed?'disabled':''}>${body}</fieldset>`;
fillImgs();if(tab==='rapport'){autoFolder(o);if(o.status!=='abgeschlossen')setupSig(o)}}
/* ---------- KI-Helfer (Version 39; ab Version 42 drei KI-Sternchen, weiss auf Blau): Knopf unten rechts öffnet Claude (App oder claude.ai), auf Wunsch mit den Angaben des offenen Auftrags ---------- */
const KI_URL='https://claude.ai/new',KI_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4.5Q11 12 18.5 13Q11 14 10 21.5Q9 14 1.5 13Q9 12 10 4.5Z" fill="currentColor"/><path d="M18.5 1.5Q19 5 22.5 5.5Q19 6 18.5 9.5Q18 6 14.5 5.5Q18 5 18.5 1.5Z" fill="currentColor"/><path d="M19.8 16Q20.1 18.2 22.3 18.5Q20.1 18.8 19.8 21Q19.5 18.8 17.3 18.5Q19.5 18.2 19.8 16Z" fill="currentColor"/></svg>';
function kiTxt(o){const k=o.kunde||{},z=[o.zeitVon,o.zeitBis].filter(Boolean).join('–'),ort=[k.plz,k.ort].filter(Boolean).join(' ');
const l=[`Auftrag ${o.nr||''} – ${o.art||''}`.replace(/\s+–\s*$/,''),o.datum?`Termin: ${dShort(o.datum)}${z?', '+z+' Uhr':''}`:'',
full(o)?`Kunde: ${full(o)}${ort?', '+ort:''}`:'',o.hersteller?'Hersteller: '+o.hersteller:'',o.modell?'Modell: '+o.modell:'',
!hasLad(o)&&kartTxt(o)?'Material: '+kartTxt(o):'',o.beschreibung?'Beschreibung: '+o.beschreibung:'',
hasLad(o)?'Ladeliste:\n'+ladList(o).map(t=>'• '+t).join('\n')+'\nTotal: '+(kartTxt(o)||'–'):'',o.anweisungen?'Anweisungen: '+o.anweisungen:''].filter(Boolean);
return'Ich bin Monteur bei A. Corso Glas-Duschen und habe eine Frage zu diesem Auftrag:\n\n'+l.join('\n')+'\n\nMeine Frage: '}
function copyOld(t){const x=document.createElement('textarea');x.value=t;x.setAttribute('readonly','');x.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.appendChild(x);x.select();try{document.execCommand('copy')}catch(e){}x.remove()}
function copyTxt(t){try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).catch(()=>copyOld(t));return}}catch(e){}copyOld(t)}
function kiSheet(o){modal(`<h2>KI-Helfer</h2><p>Fragen stellen – sprechen oder schreiben – mit Claude.</p>
<a class="btn big" href="${KI_URL}" target="_blank" rel="noopener" data-act="kiGo">${KI_SVG} Mit Claude sprechen</a>
${o?`<a class="btn ghost big" href="${KI_URL}" target="_blank" rel="noopener" data-act="kiCtx">Mit diesem Auftrag fragen</a>
<p class="note">Nimmt die Angaben von «${esc(o.nr||nameVn(o))}» mit (ohne Telefon und E-Mail). In Claude ins Textfeld tippen, «Einsetzen» wählen und die Frage dazu sagen oder schreiben.</p>`:''}
<p class="note">Zum Sprechen in Claude auf das Sprach-Symbol beim Textfeld tippen. ${online()?'Claude braucht Internet.':'<b>Im Moment ist kein Empfang da</b> – Claude braucht Internet.'}</p>
<div class="row"><span class="grow"></span><button class="btn plain" data-act="close">Schliessen</button></div>`,'kisheet')}
function render(){document.body.classList.toggle('vlist',view==='list');renderHeader();view==='list'?renderList():renderOrder();L.ui.view=view;L.ui.cur=curId;L.ui.tab=tab;persist()}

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
if(el.id==='q'){L.ui.q=el.value;persist();const pos=el.selectionStart;renderList(true);const q=$('#q');q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}return}
if(el.dataset.sig&&cur()){sd(cur())[el.dataset.sig]=el.value;sigSave();return}
const f=el.dataset.f;if(!f||!cur())return;const o=cur();
if((f==='istDatum'||f==='abholDatum')&&el.value>hTag())return;   // Zukunft: nicht übernehmen (Meldung bei «change»)
setPath(o,f,el.value);if(f==='abholDatum'){o.abholHand=!!el.value;saveAuto(o)}
if(f==='datum')o.istDatum=o.startTag='';   // geplanten Tag geändert
if(f==='aufwand.ankunft'){if(!el.value)o.startTag='';else if(o.datum>=hTag())o.startTag=hTag()}
if(f.startsWith('aufwand.'))zZeit(o);   // Version 59
if(f.startsWith('kunde.')&&o.ordnerNeu){o.ordner='';o.ordnerNeu=false}if(f!=='abholDatum')save(o);
if(f==='dname'||/^duschen\.\d+\.name$/.test(f)){const t=document.querySelector('.dtab[aria-pressed="true"]');if(t)t.innerHTML=dLbl(duList(o)[Math.min(duSel[o.id]||0,o.duschen.length)].label)+(o.status==='abgeschlossen'?' ✓':'')}
if(f.startsWith('kunde.'))delete akten[o.id];
if(CNT[f]){if(el.value&&+el.value<0){o[f]='0';el.value='0';save(o)}kartSync(o)}
if(/^ladung\.\d+\.(kartons|glaeser|pakete)$/.test(f)){if(el.value&&+el.value<0){setPath(o,f,'0');el.value='0'}ladTotal(o);ladSync(o,o.ladung[+f.split('.')[1]]);save(o);ladShow(o)}
{const mm=/^((?:duschen\.\d+\.)?material\.\d+)\.(nr|bez|menge|einheit)$/.exec(f);if(mm){const r=getPath(o,mm[1]);if(mm[2]==='menge'&&r.st&&num(el.value)>0){r.st='';delete r.vor;save(o)}matShow(o,mm[1],true)}}   // Version 56
if(/^(?:duschen\.\d+\.)?(?:dienst|material)\.\d+\.(?:menge|preis)$/.test(f))zShow(o);   // Version 58
if(f.startsWith('aufwand.'))updAufwand(o);
if(f==='abholDatum'){const t=$('#matOrt');if(t){t.textContent=matOrt(o);t.hidden=abgeholt(o).weg}}
if(f==='istDatum'){const n=$('#istNote'),s=$('#sumDat');if(n)n.textContent=istNote(o);if(s)s.textContent=dFull(istTag(o))}
if(f==='nr'||f==='kunde.name'||f==='kunde.vorname')renderHeader();
if((f==='art'||f==='materialTyp')&&edit)render();
if(f==='dname'||/^duschen\.\d+\.name$/.test(f)){const j=f==='dname'?0:+f.split('.')[1]+1,t=document.querySelector(`.dtab[data-v="${j}"]`);if(t)t.innerHTML=dLbl(duList(o)[j].label)}});
$('#main').addEventListener('change',e=>{const el=e.target;const f=el.dataset.f;if(!f||!cur())return;const o=cur();
if(f==='istDatum'||f==='abholDatum'){const z=el.value>hTag();if(z||!el.value)el.value=f==='istDatum'?istTag(o):abgeholt(o).d;if(z)toast('Der Tag liegt in der Zukunft – bitte den Tag wählen, an dem es wirklich war')}
const q=/^((?:duschen\.\d+\.)?material\.\d+)\.menge$/.exec(f);if(q){const r=getPath(o,q[1]);if(r&&mtNull(r)&&r.st!=='lager'){mtSet(r,0);save(o)}matShow(o,q[1]);zShow(o)}
const m=/^((?:duschen\.\d+\.)?material)\.(\d+)\.nr$/.exec(f);if(m&&el.value){const known=matCatalog().find(x=>nrm(x.nr)===nrm(el.value)&&x.bez);const row=getPath(o,m[1])[+m[2]];if(known&&row&&!row.bez){row.bez=known.bez;if(!row.einheit)row.einheit=known.einheit;save(o);render()}}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const a=b.dataset.act,v=b.dataset.v,o=cur();
switch(a){
case'open':if(view==='list')listY=scrollY;curId=b.dataset.id;view='order';tab=L.orders[curId].status==='abgeschlossen'?'rapport':'einsatz';edit=false;render();scrollTo(0,0);break;
case'back':view='list';edit=false;render();if(listY!=null)scrollTo(0,listY);break;   // zurück an die gleiche Stelle in der Liste
case'tab':tab=v;edit=false;render();scrollTo(0,0);break;
case'filter':L.ui.filter=v;render();break;
case'day':{const d=parseD(L.ui.day)||new Date();d.setDate(d.getDate()+(+v));L.ui.day=iso(d);L.ui.q='';render();break}
case'today':L.ui.day=iso(new Date());L.ui.q='';render();scrollTo(0,0);break;
case'dayGo':L.ui.day=v;L.ui.q='';render();scrollTo(0,0);break;
case'allDays':L.ui.day='';L.ui.q='';render();scrollToToday();break;
case'olderUp':scrollTo({top:0,behavior:'smooth'});break;
case'fx':if(window.rapportFx){const nv=!rapportFx.on();rapportFx.set(nv);b.setAttribute('aria-pressed',nv);const x=b.querySelector('b');if(x)x.textContent=nv?'ein':'aus'}break;
case'sync':toast('Gleicht mit OneDrive ab…');L.kunden=null;syncAll();break;
case'refresh':refreshAll();break;
case'login':login();break;
case'logout':ask('Abmelden?','Die Daten auf diesem iPad bleiben erhalten.','Abmelden',logout);break;
case'retryOut':processOutbox();break;
case'new':{const n=blank();const yr=new Date().getFullYear();const c=Object.values(L.orders).filter(x=>(x.nr||'').startsWith(yr+'-')).length;n.nr=`${yr}-${String(c+1).padStart(3,'0')}`;
L.orders[n.id]=n;save(n,true);curId=n.id;view='order';tab='einsatz';edit=true;render();setTimeout(()=>{const x=document.querySelector('[data-f="kunde.name"]');x&&x.focus()},50);break}
case'edit':edit=!edit;render();break;
case'delOrder':ask('Einsatz löschen?',`„${esc(nameVn(o))}“ mit allen Fotos wird auf diesem iPad und im Auftragsordner gelöscht. Bereits abgelegte Rapporte im Kundenordner bleiben erhalten.`,'Löschen',async()=>{
await dropOrder(o);if(o.teilVon)renumFam(L.orders[o.teilVon]);view='list';render();syncAll();toast('Einsatz gelöscht')});break;
case'duGo':curId=v;duSel[v]=+b.dataset.j||0;tab='arbeiten';edit=false;render();scrollTo(0,0);break;
case'duDelEigen':{const base=L.orders[o.teilVon],t=o.teil||'Dusche';
ask(`${t} löschen?`,`Der eigene Rapport für ${esc(t)}${o.dname?' ('+esc(o.dname)+')':''} wird mit Zeiten, Arbeiten und Fotos gelöscht.${o.status==='abgeschlossen'?' Das bereits abgelegte PDF im Kundenordner bleibt erhalten.':''}`,'Löschen',async()=>{
await dropOrder(o);renumFam(base);if(base){curId=base.id;duSel[base.id]=0;tab='arbeiten'}else view='list';render();syncAll();toast(t+' gelöscht')});break}
case'now':setPath(o,b.dataset.f,nowHM());if(b.dataset.f==='aufwand.ankunft'){o.startTag=hTag();o.istDatum=''}zZeit(o);save(o);render();break;
case'set':setPath(o,b.dataset.f,v);save(o);render();break;
case'pick':setPath(o,b.dataset.f,getPath(o,b.dataset.f)===v?'':v);save(o);render();break;
case'catOpen':catModal(b.dataset.f);break;
case'catPick':{const m=pickItems[+b.dataset.i],k=b.dataset.f;if(!m)break;const arr=getPath(o,k),ex=arr.find(r=>rowKey(k,r)===rowKey(k,m));
if(ex&&k.endsWith('material'))mtSet(ex,mtSt(ex)==='ok'?mtQ(ex)+1:1);else if(ex)ex.menge=String(num(ex.menge||1)+1);else arr.push(zNeu(o,k,k.endsWith('material')?{id:rid(),nr:m.nr,bez:m.bez,menge:'1',einheit:m.einheit}:{code:m.code,bez:m.bez||m.code,menge:'1',einheit:''}));
save(o);render();pickDraw&&pickDraw();toast((ex?'Menge erhöht: ':'Hinzugefügt: ')+(m.bez||m.nr||m.code));break}
case'catNew':{const k=b.dataset.f,t=(($('#cq')||{}).value||'').trim(),isM=k.endsWith('material'),isNr=isM&&/\d/.test(t)&&!/\s/.test(t);
const row=isM?{id:rid(),nr:isNr?t:'',bez:isNr?'':t,menge:'1',einheit:''}:{code:'',bez:t,menge:'1',einheit:''};const arr=getPath(o,k);arr.push(zNeu(o,k,row));save(o);close();render();
const i=arr.length-1;setTimeout(()=>{const x=document.querySelector(`[data-f="${k}.${i}.${row.bez?'menge':'bez'}"]`);if(x){x.focus();x.scrollIntoView({block:'center'})}},60);break}
case'matSt':case'matK':{const p=b.dataset.f,m=o&&getPath(o,p);if(!m)break;   // Version 56: gebraucht / zurück ans Lager, Anzahl
if(a==='matK')mtSet(m,Math.max(0,(mtSt(m)==='lager'?0:mtQ(m))+(+v)));else if(b.dataset.s==='lager')mtSet(m,0);else if(mtSt(m)!=='ok')mtSet(m,num(m.menge)||num(m.gel)||num(m.vor)||1);
save(o);matShow(o,p);zShow(o);break}
case'zusNeu':{if(!o)break;const n=zusNeu(o);curId=n.id;tab='arbeiten';edit=false;render();scrollTo(0,0);toast('Zusatz-Rapport eröffnet – Kunde und Adresse sind übernommen');break}
case'teilOpen':if(o)teileOpen(o,b.dataset.f);break;
case'teilNimm':teileNimm(+v);break;
case'delRow':getPath(o,b.dataset.f).splice(+v,1);save(o);render();break;
case'tStart':{const a2=o.aufwand;if(!a2.ankunft){a2.ankunft=nowHM();o.startTag=hTag();o.istDatum=''}zZeit(o);save(o);render();break}
case'tStop':{const a2=o.aufwand,w=a2.weitere;if(w.length)w[w.length-1].bis=nowHM();else a2.ende=nowHM();zZeit(o);save(o);render();break}
case'folge':{const i=o.folge.indexOf(v);if(i<0)o.folge.push(v);else o.folge.splice(i,1);save(o);render();
if(v===FEHLER&&i<0){const t=$('#nochTun');if(t){t.scrollIntoView({block:'center',behavior:'smooth'});t.focus({preventScroll:true})}}break}
case'aktenReload':delete akten[o.id];render();break;
case'sendPdf':case'sendOpen':if(o)openSend(o);break;
case'finishSend':{const m=missing(o),go=()=>closeOrder(o,true);if(m.length)ask('Trotzdem abschliessen?','Noch nicht ausgefüllt: '+m.join(', ')+'.','Abschliessen',go);else go();break}
case'sendMail':case'sendShare':if(o)sendVia(o,a==='sendMail');break;
case'linkMake':if(o)linkMake(o);break;
case'sendLink':{const st=sendSt;if(o&&st&&st.url){logSend(o,'E-Mail mit Link',st.to);setTimeout(()=>{if(sendSt===st)close();render()},500)}break}
case'fotoTyp':L.ui.fotoTyp=v;render();break;
case'fotoSet':o.fotos[+b.dataset.i].typ=v;save(o);render();break;
case'vid':if(v)L.ui.fotoTyp=v;$('#vidIn').click();break;
case'playVid':{let u=urls[v];if(!u){const bl=await idb.get(v);if(!bl){toast('Video nur auf dem Aufnahme-Gerät');break}u=urls[v]=URL.createObjectURL(bl)}
modal(`<video class="vbig" src="${u}" controls playsinline autoplay></video><div class="row" style="margin-top:14px"><span class="grow"></span><button class="btn ghost" data-act="close">Schliessen</button></div>`,'wide');break}
case'delFoto':ask(o.fotos[+v]&&o.fotos[+v].vid?'Video löschen?':'Foto löschen?',o.fotos[+v]&&o.fotos[+v].vid?'Das Video wird aus diesem Einsatz entfernt.':'Das Foto wird aus diesem Einsatz entfernt.','Löschen',()=>{const f=o.fotos.splice(+v,1)[0];idb.del(f.id);save(o);render()});break;
case'cam':if(v)L.ui.fotoTyp=v;$('#camIn').click();break;
case'gal':if(v)L.ui.fotoTyp=v;$('#galIn').click();break;
case'upFotos':upFotos(o);break;
case'odFotos':if(o)odOpen(o,v);break;
case'odSel':{const s=odSt;if(!s)break;const i=+v;if(s.sel.has(i))s.sel.delete(i);else s.sel.add(i);b.classList.toggle('on',s.sel.has(i));b.setAttribute('aria-pressed',s.sel.has(i));odBtn();break}
case'odTyp':if(odSt){odSt.typ=v;document.querySelectorAll('#odTyp button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===v))}break;
case'odTake':odTake();break;
case'duSel':duSel[o.id]=+v;render();break;
case'duAdd':duAddModal();break;
case'duNew':if(v==='gleich'){o.duschen.push(duBlank());duSel[o.id]=o.duschen.length;save(o);renumFam(L.orders[o.teilVon||o.id]);close();render();toast('Dusche '+duList(o).slice(-1)[0].nr+' hinzugefügt')}
else{close();const n=duCopy(o);curId=n.id;tab='arbeiten';edit=false;render();scrollTo(0,0);toast(`Eigener Einsatz für ${n.teil} angelegt`)}break;
case'duDel':{const j=+v;ask(`Dusche ${duList(o)[j].nr} entfernen?`,'Lösung, Tätigkeiten, Material und Dienstleistungen dieser Dusche werden gelöscht.'+(o.fotos.some(f=>f.du===j)?' Ihre Fotos kommen zu Dusche '+duList(o)[0].nr+'.':''),'Entfernen',()=>{o.duschen.splice(j-1,1);
for(const f of o.fotos)if(f.du!=null){if(f.du===j)f.du=0;else if(f.du>j)f.du--;if(!o.duschen.length)delete f.du}   /* Version 52: Fotos bleiben, Zuordnung rückt nach */duSel[o.id]=0;save(o);renumFam(L.orders[o.teilVon||o.id]);render()});break}
case'finish':{const m=missing(o);if(m.length)ask('Trotzdem abschliessen?','Noch nicht ausgefüllt: '+m.join(', ')+'.','Abschliessen',()=>closeOrder(o));else closeOrder(o);break}
case'sigClear':{const s=sd(o);delete s.png;delete s.ok;sigSave();const c=$('#sig');if(c)c.getContext('2d').clearRect(0,0,c.width,c.height);sigRefresh(s);break}
case'ladK':{if(!o)break;const f=b.dataset.f,n=Math.max(0,(parseInt(getPath(o,f),10)||0)+(+v));setPath(o,f,String(n));ladTotal(o);ladSync(o,o.ladung[+f.split('.')[1]]);save(o);const y=scrollY;render();scrollTo(0,y);break}
case'ladAdd':{if(!o)break;o.ladung.push({txt:'',nr:'',kartons:'',glaeser:'',pakete:'',st:'',eigen:true});save(o);const y=scrollY;render();scrollTo(0,y);const t=document.querySelector(`[data-f="ladung.${o.ladung.length-1}.txt"]`);if(t)t.focus();break}
case'ladSt':{if(!o)break;const x=o.ladung[+v];if(!x)break;const s=b.dataset.s;x.st=x.st===s?'':s;if(x.st==='ok'&&o.datum>=hTag())o.startTag=hTag();/* heute wird geladen, auch wenn später geplant */ladTotal(o);ladSync(o,x);save(o);const y=scrollY;render();scrollTo(0,y);break}
case'ladDel':{if(!o)break;const i=+v,x=o.ladung[i];if(!x)break;const del=()=>{o.ladung.splice(i,1);ladTotal(o);save(o);const y=scrollY;render();scrollTo(0,y)};
if(x.eigen&&!x.txt&&!ladTxt(x))del();else ask('Zeile entfernen?',`«${esc(x.txt||'Weitere Position')}» wird aus der Ladeliste genommen. Der Auftrag selbst bleibt bestehen.`,'Entfernen',del);break}
case'kart':{const k=b.dataset.f;if(!o||!CNT[k])break;const n=Math.max(0,(parseInt(cntOf(o,k),10)||0)+(+v));o[k]=String(n);save(o);kartSync(o);const y=scrollY;render();scrollTo(0,y);break}
case'sigOk':{const s=sd(o);if(!s.png){toast('Bitte zuerst im weissen Feld unterschreiben');break}s.ok=true;sigSave();sigRefresh(s);toast('Unterschrift übernommen');break}
case'reopen':ask('Rapport wieder öffnen?','Der Einsatz wird wieder bearbeitbar.'+(o.unterschrift&&o.unterschrift.png?' Die Unterschrift wird entfernt und muss neu eingeholt werden.':'')+' Bereits abgelegte Dateien in OneDrive bleiben, bis Sie erneut abschliessen.','Wieder öffnen',()=>{const u=o.unterschrift;if(u){sigDraft[o.id]={name:u.name,email:u.email,bemerkung:u.bemerkung};sigSave()}if(o.ablage)o.pdfAlt=pdfName(o);if(o.geplant){o.datum=o.geplant.datum;o.zeitVon=o.geplant.von;o.zeitBis=o.geplant.bis;delete o.geplant}o.status='offen';o.unterschrift=null;o.abgeschlossen=null;save(o);render()});break;
case'reablage':{const blob=await pdfBlob(o);if(blob)await ablegen(o,blob);break}
case'datOpen':datOpen(o);break;
case'datOk':await datOk(o);break;
case'sharePdf':sharePdf(o);break;
case'shareNow':close();shareNow(false);break;
case'pickFolder':pickFolder(o);break;
case'pickSub':{const p=v;try{const ch=await listChildren(p);pickOpen[p]=(ch||[]).filter(x=>x.folder).map(x=>x.name)}catch(_){pickOpen[p]=[]}pickDraw&&pickDraw();break}
case'pickSet':{o.ordner=v;o.ordnerNeu=false;o.ordnerWahl=true;delete o.kOrdner;delete akten[o.id];save(o);const d=pickDone;pickDone=null;close();render();d&&d();break}
case'pickCancel':{const d=pickDone;pickDone=null;close();d&&d();break}
case'settings':settings();break;
case'saveSettings':{for(const k of['name','adresse','tel','email','web','techniker'])L.firma[k]=$('#fi-'+k).value.trim();
{const sg=$('#fi-signatur');if(sg){const v=sg.value.replace(/[ \t]+$/gm,'').trim();L.firma.signatur=v===sigDefault()?'':v}}L.firmaDirty=true;
const kp=$('#fi-kpfad').value.trim().replace(/^\/+|\/+$/g,'');if(kp&&kp!==L.cfg.kundenPfad){L.cfg.kundenPfad=kp;L.kunden=null}
persist();close();toast('Gespeichert');syncAll();break}
case'close':close();break;
case'ki':kiSheet(view==='order'?o:null);break;
case'kiGo':setTimeout(close,300);break;   // Link öffnet Claude, Fenster danach zu
case'kiCtx':if(o)copyTxt(kiTxt(o));setTimeout(close,300);toast('Auftrag kopiert – in Claude einsetzen');break;
case'apdf':if(o)openAuftragPdf(o,+v);break;
case'ok':{const fn=okFn;okFn=null;close();fn&&fn();break}
}});
for(const id of['camIn','vidIn','galIn'])$('#'+id).addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)addPhotos(fs)});

/* ---------- Dialoge ---------- */
let okFn=null;
function modal(html,cls){$('#dlg').className='dlg '+(cls||'');$('#dlg').innerHTML=html;$('#ov').classList.add('on')}
function close(){$('#ov').classList.remove('on');$('#dlg').innerHTML='';pickDraw=null;sendSt=null;tlSt=null}
function ask(t,txt,ok,fn){okFn=fn;modal(`<h2>${esc(t)}</h2><p>${txt}</p><div class="row"><span class="grow"></span><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn" data-act="ok">${esc(ok)}</button></div>`)}
let tt;function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2800)}
function settings(){const F=L.firma;const f=(k,l,ph)=>`<label>${l}<input id="fi-${k}" value="${esc(F[k])}" placeholder="${ph}"></label>`;
const acc=auth==='aus'?'<p>Die Verbindung zu Microsoft ist noch nicht eingerichtet (Anwendungs-ID fehlt in config.js).</p>'
:account?`<p>Angemeldet als <b>${esc(account.username||account.name||'')}</b>.</p><div class="row"><button class="btn plain" data-act="sync">Jetzt abgleichen</button><button class="btn ghost" data-act="logout">Abmelden</button></div>`
:'<p>Nicht angemeldet.</p><button class="btn" data-act="login">Mit Microsoft anmelden</button>';
modal(`<h2>Microsoft / OneDrive</h2>${acc}
<label style="margin-top:12px">Ordner mit allen Kundenordnern<input id="fi-kpfad" value="${esc(L.cfg.kundenPfad)}"></label>
<p class="note">Aufträge liegen in „${esc(ordersDir())}“.</p>
<h2>Firma für den Rapport-Kopf</h2><div class="form">${f('adresse','Adresse','Strasse, PLZ Ort')}${f('tel','Telefon','')}${f('email','E-Mail','')}${f('web','Webseite','')}${f('name','Firmenname (Fusszeile)','A. Corso Glas-Duschen')}${f('techniker','Techniker (Name im Rapport)','')}</div>
<h2>E-Mail an Kunden</h2><label>Signatur unter jeder E-Mail (wie in Outlook)<textarea id="fi-signatur" style="min-height:150px">${esc(mailSig())}</textarea></label>
<h2>Darstellung</h2><div class="opts"><button class="opt" data-act="fx" aria-pressed="${!!(window.rapportFx&&rapportFx.on())}">Wassertropfen-Animation <b>${window.rapportFx&&rapportFx.on()?'ein':'aus'}</b></button></div>
<div class="row" style="margin-top:16px"><span class="note" style="margin:0">App-Version ${APPV}</span><span class="grow"></span><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn" data-act="saveSettings">Speichern</button></div>`,'wide')}

/* ---------- Abschliessen und PDF ---------- */
async function finish(sig){const o=cur();
setIst(o,istTag(o));   // Version 53/57: an einem anderen Tag erledigt als geplant -> der Einsatz bekommt den echten Tag
o.unterschrift=sig;o.status='abgeschlossen';o.abgeschlossen={zeit:new Date().toISOString(),mitUnterschrift:!!(sig&&sig.png)};
{const a=o.aufwand,w=a.weitere;if(w.length){const l=w[w.length-1];if(l.von&&!l.bis)l.bis=nowHM()}else if(!a.ende)a.ende=nowHM()}
zZeit(o);save(o,true);tab='rapport';render();scrollTo(0,0);const blob=await pdfBlob(o);if(blob)await ablegen(o,blob);abhFolge(o);return blob}
/* ---------- Version 57: Datum nach dem Abschliessen ändern (die Unterschrift bleibt) ---------- */
function datOpen(o){const dt=(id,l,v)=>`<label>${l}<input type="date" id="${id}" value="${esc(v)}" max="${hTag()}"></label>`;
modal(`<h2>Datum ändern</h2><p class="mut" style="margin-top:0">Im Rapport steht der Tag, an dem Sie es wirklich gemacht haben.</p>
<div class="form istd">${dt('dmI',istLbl(o),o.datum)}${imMarkt(o)?dt('dmA','Ware abgeholt am',abgeholt(o).d):''}</div>
<p class="note">Der Rapport wird neu erstellt und im Kundenordner abgelegt.${o.unterschrift&&o.unterschrift.png?' Die Unterschrift bleibt.':''}</p>
<div class="row"><span class="grow"></span><button class="btn ghost" data-act="close">Abbrechen</button><button class="btn" data-act="datOk">Übernehmen</button></div>`)}
async function datOk(o){const t=$('#dmI').value,ae=$('#dmA'),a=ae?ae.value:'';
if(!gTag(t)||(a&&!gTag(a))){toast('Bitte einen Tag wählen, der nicht in der Zukunft liegt');return}
const alt=pdfName(o),neuT=t!==o.datum,neuA=!!ae&&a!==abgeholt(o).d;close();if(!neuT&&!neuA)return;
if(neuT){setIst(o,t);o.abgeschlossen=Object.assign({},o.abgeschlossen,{korr:new Date().toISOString()})}   // korr: der Kalender am PC zieht auch die Korrektur nach
if(neuA){o.abholDatum=a;o.abholHand=!!a}
if(o.ablage&&pdfName(o)!==alt)o.pdfAlt=alt;save(o,true);render();if(await neuAblegen(o))abhFolge(o)}
/* Nach einer Korrektur neu erstellen und ablegen. Fotos liegen nur auf dem Gerät, das sie aufgenommen hat: fehlen hier welche, zuerst fragen –
   sonst würde ein Rapport ohne Fotos den vollständigen ersetzen. */
async function neuAblegen(o){const b=await pdfBlob(o);if(!b)return false;if(!b.fotoFehlt){await ablegen(o,b);return true}
ask('Ohne Fotos ablegen?',`Auf diesem Gerät ${b.fotoFehlt===1?'fehlt 1 Foto':'fehlen '+b.fotoFehlt+' Fotos'} für «${esc(pdfName(o))}». Besser auf dem Gerät mit den Fotos im Reiter Rapport «Erneut in OneDrive ablegen» antippen. Das neue Datum ist schon gespeichert.`,'Trotzdem ablegen',()=>ablegen(o,b));return false}
/* Abholung erst nach der Montage abgeschlossen oder ihr Tag korrigiert: im schon abgelegten Rapport der Montage steht noch der alte Stand */
function abhFolge(o){if(o.art!=='Abholung')return;const nrs=new Set(hasLad(o)?o.ladung.filter(r=>r.st==='ok').map(r=>r.nr):[o.nr]);
const ys=Object.values(L.orders).filter(y=>y.nr&&nrs.has(y.nr)&&imMarkt(y)&&y.status==='abgeschlossen'&&y.ablage&&y.ablage.mat!==matOrt(y));if(!ys.length)return;
ask(ys.length===1?'Auch den anderen Rapport neu ablegen?':'Auch die anderen Rapporte neu ablegen?',`${ys.map(y=>`«${esc(pdfName(y))}»`).join('<br>')}<br>Neu steht dort «${esc(matOrt(ys[0]))}». Der bisherige Rapport im Kundenordner wird ersetzt, eine Unterschrift bleibt.`,'Neu ablegen',async()=>{for(const y of ys)if(!await neuAblegen(y))break})}
async function pdfBlob(o){if(!window.jspdf){toast('PDF-Modul fehlt – App einmal mit Internet öffnen');return null}
try{toast('PDF wird erstellt…');const d=await makePdf(o),b=d.output('blob');b.fotoFehlt=d.fotoFehlt||0;if(b.fotoFehlt)toast(fehltTxt(b.fotoFehlt));return b}catch(e){console.error(e);toast('PDF-Fehler: '+(e&&e.message||e));return null}}
/* ---------- Interne Notiz (Version 56, Wunsch Toni) ----------
   Eigenes PDF nur für Toni: Bemerkung – intern und Material, das zurück ans Lager geht. Liegt nach dem Abschliessen neben dem Rapport im
   Kundenordner. Steht nie im Rapport und wird nie mitgeschickt. Nichts notiert = keine Datei. */
const internDa=o=>!!String(o.bemerkung||'').trim()||matAlle(o).some(m=>matOffen(m)||matZur(m)>0);
async function internBlob(o){if(!internDa(o)||!window.jspdf)return null;
try{return(await makeIntern(o)).output('blob')}catch(e){console.error(e);toast('Die interne Notiz konnte nicht erstellt werden');return null}}
async function makeIntern(o){const{jsPDF}=window.jspdf,d=new jsPDF({unit:'mm',format:'a4'}),F=L.firma,k=o.kunde,ab=o.abgeschlossen&&new Date(o.abgeschlossen.zeit);
const W=210,M=16,CW=W-2*M,BOT=278,WINE=[14,95,134],GREY=[93,107,114],INK=[34,40,43];let y=14;
const font=(s,w='normal',col=INK)=>{d.setFont('helvetica',w);d.setFontSize(s);d.setTextColor(...col)};
const need=h=>{if(y+h>BOT){d.addPage();y=18}};
const sec=t=>{need(18);y+=3;font(11.5,'bold',WINE);d.text(t,M,y);y+=2;d.setDrawColor(62,166,200);d.setLineWidth(.4);d.line(M,y,W-M,y);y+=5.5};
const row=(t,v)=>{if(!v)return;need(6);font(9.5,'bold');d.text(t,M,y);font(10,'normal',GREY);const ls=d.splitTextToSize(String(v),CW-34);d.text(ls,M+34,y);y+=ls.length*4.5+1.6};
const lg=await logoPng(),LH=lg?50/lg.r:0;if(lg)d.addImage(lg.u,'PNG',M-2,y-4,50,LH,'logo','FAST');else{font(14,'bold');d.text(F.name||'A. Corso Glas-Duschen',M,y+4)}
font(22,'bold',WINE);d.text('Interne Notiz',W-M,y+5,{align:'right'});y+=Math.max(21,LH);
font(9.5);d.text('Nur für das Büro – nicht für den Kunden',W-M,y-2.4,{align:'right'});d.setDrawColor(62,166,200);d.setLineWidth(.8);d.line(M,y,W-M,y);y+=8;
row('Kunde',[full(o),[k.strasse,clean(k.plz+' '+k.ort)].filter(Boolean).join(', ')].filter(Boolean).join('\n'));
row('Auftrag',[o.nr,o.teil,o.art].filter(Boolean).join('  ·  '));row('Hersteller',o.hersteller);row('Modell',o.modell);
row(o.art==='Abholung'?'Abgeholt am':'Datum',dLong(rTag(o))+(ab?`, abgeschlossen am ${dShort(iso(ab))} um ${pad(ab.getHours())}:${pad(ab.getMinutes())}`:''));
const bem=String(o.bemerkung||'').trim();if(bem){sec('Bemerkung');font(10.5);for(const ln of d.splitTextToSize(bem,CW)){need(5.2);d.text(ln,M,y);y+=5}}
const liste=(t,rows)=>{if(!rows.length)return;sec(t);d.setFillColor(232,243,248);d.rect(M,y-4.2,CW,6.6,'F');font(9,'bold',WINE);d.text('Art.-Nr.',M+2,y);d.text('Bezeichnung',M+46,y);d.text('Menge',W-M-2,y,{align:'right'});y+=6.5;
for(const[nr,bez,n]of rows){font(10);const a=d.splitTextToSize(nr||'–',42),b=d.splitTextToSize(bez||'–',CW-74),h=Math.max(a.length,b.length)*4.5;need(h+2.5);d.text(a,M+2,y);d.text(b,M+46,y);d.text(n,W-M-2,y,{align:'right'});y+=h+1.2;d.setDrawColor(220,232,238);d.setLineWidth(.2);d.line(M,y-2.6,W-M,y-2.6);y+=1.3}};
const dl=duList(o),zeilen=(fn,nz)=>dl.flatMap(u=>u.material.filter(fn).map(m=>[m.nr,m.bez+(dl.length>1?` (${u.label})`:''),mtN(nz(m),m)]));
liste('Zurück ans Lager',zeilen(m=>matZur(m)>0,matZur));
liste('Vom Lieferschein, nicht zugeordnet',zeilen(matOffen,m=>num(m.gel)||mtQ(m)));
const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);font(8,'normal',GREY);d.setDrawColor(215,230,236);d.setLineWidth(.2);d.line(M,286,W-M,286);
d.text(`${F.name||'A. Corso Glas-Duschen'}  ·  Interne Notiz ${o.nr||''}${o.teil?' '+o.teil:''}  ·  ${full(o)}`,M,290.5);d.text(`Seite ${i} / ${n}`,W-M,290.5,{align:'right'})}
return d}
const fehltTxt=n=>(n===1?'1 Foto fehlt':n+' Fotos fehlen')+' im PDF (nur auf dem Aufnahme-Gerät)';
let shareFile=null;
async function sharePdf(o){const blob=await pdfBlob(o);if(!blob)return;shareFile=new File([blob],pdfName(o),{type:'application/pdf'});await shareNow(true)}
async function shareNow(first){const file=shareFile;if(!file)return;
try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:file.name});return}}
catch(e){if(e&&e.name==='AbortError')return;
/* Safari erlaubt Teilen nur direkt nach einem Tippen – das PDF ist jetzt fertig, also noch einmal tippen lassen */
if(first&&e&&e.name==='NotAllowedError'){modal(`<h2>PDF ist bereit</h2><p>${esc(file.name)}</p><div class="row"><span class="grow"></span><button class="btn ghost" data-act="close">Schliessen</button><button class="btn" data-act="shareNow">${IC.doc} Teilen / ansehen</button></div>`);return}}
const u=URL.createObjectURL(file);const w=window.open(u,'_blank');if(!w)location.href=u}

/* ---------- Rapport an Endkunde senden ----------
   Drei Wege:
   1. E-Mail mit PDF: Teilen-Menü mit PDF, Betreff und Text. Mail wählen, die kopierte Adresse bei «An» einsetzen.
   2. E-Mail mit Link: Mail-App öffnet sich mit Adresse, Betreff, Text und OneDrive-Link zum PDF (braucht Internet).
   3. Nachrichten, AirDrop, WhatsApp …: Teilen-Menü mit PDF und kurzem Text.
   Absender ist das Mailkonto des Geräts. Die Signatur kommt aus den Einstellungen (wie in Outlook, als Text). */
const sigDefault=()=>{const F=L.firma;return['Freundliche Grüsse',F.techniker||'','',F.name||'',[F.tel,F.email].filter(Boolean).join('  |  '),F.web||''].join('\n').replace(/\n{3,}/g,'\n\n').trim()};
const mailSig=()=>String(L.firma.signatur||'').trim()||sigDefault();
const sendSubj=o=>`Rapport ${o.art||'Einsatz'}${o.nr?' '+o.nr:''}${o.teil?' ('+o.teil+')':''} – ${L.firma.name||'A. Corso Glas-Duschen'}`;
const sendMsg=o=>{const n=clean(String((anRg(o)&&rgName(o))||(o.unterschrift&&o.unterschrift.name)||full(o)));
return`Guten Tag${n?' '+n:''}\n\nVielen Dank für Ihren Auftrag. Gerne senden wir Ihnen den Rapport zu unserem Einsatz${o.datum?' vom '+dFull(o.datum):''}.\n\nBei Fragen sind wir gerne für Sie da.`};
const sendBody=(st,url)=>st.msg.trim()+(url?`\n\nRapport (PDF) ansehen und herunterladen:\n${url}`:'')+'\n\n'+mailSig();
const mailtoUrl=(st,url)=>`mailto:${st.to.split(/[,;\s]+/).filter(Boolean).map(x=>encodeURIComponent(x).replace(/%40/g,'@')).join(',')}?subject=${encodeURIComponent(st.subj)}&body=${encodeURIComponent(sendBody(st,url).replace(/\r?\n/g,'\r\n'))}`;
const fmtMB=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';
const versandHtml=o=>{const vs=(o.versand||[]).slice(-4);return vs.length?`<div class="upl">${vs.map(x=>{const d=new Date(x.t);return`<div class="ok"><i></i>${dShort(iso(d))}, ${pad(d.getHours())}:${pad(d.getMinutes())} · ${esc(x.wie)}${x.an?' an '+esc(x.an):''}</div>`}).join('')}</div>`:''};
let sendSt=null;
function openSend(o,blob){const st=sendSt={id:o.id,to:mailTo(o),msg:sendMsg(o),subj:sendSubj(o),file:null,url:'',urlInfo:'',err:''};
const sg=mailSig().split('\n').map(x=>x.trim()).filter(Boolean);
modal(`<h2>Rapport an Endkunde senden</h2>
<label>E-Mail des Kunden<input id="sdTo" type="email" autocomplete="off" placeholder="name@beispiel.ch" value="${esc(st.to)}"></label>
<div id="sdFile" class="sdfile"></div>
<label style="margin-top:12px">Nachricht<textarea id="sdMsg" style="min-height:150px">${esc(st.msg)}</textarea></label>
<p class="note" style="margin-top:4px">Darunter kommt Ihre Signatur: ${esc(sg.slice(0,3).join(' · '))} … – ändern unter Einstellungen (Logo antippen).</p>
<h3 class="sdh">Wie senden?</h3><div class="sendopts" id="sdOpts"></div>
<div class="row" style="margin-top:14px"><span class="grow"></span><button class="btn ghost" data-act="close">Schliessen</button></div>`,'wide');
sendSt=st;updSend(o);
(async()=>{const b=blob||await pdfBlob(o);if(sendSt!==st)return;
if(!b){st.err='Das PDF konnte nicht erstellt werden.';return updSend(o)}
st.fehlt=b.fotoFehlt||0;st.file=new File([b],pdfName(o),{type:'application/pdf'});updSend(o);linkPrep(o,st)})()}
function updSend(o){const st=sendSt;if(!st)return;const f=$('#sdFile'),op=$('#sdOpts');if(!f||!op)return;
const nF=o.fotos.filter(x=>!x.vid).length-(st.fehlt||0),sig=o.unterschrift&&o.unterschrift.png;
f.innerHTML=st.err?`${IC.doc}<span class="err">${esc(st.err)}</span>`:st.file?`${IC.doc}<span><b>${esc(st.file.name)}</b><small>${fmtMB(st.file.size)}${nF?' · mit '+nF+(nF===1?' Foto':' Fotos'):''}${sig?' · mit Unterschrift':''}</small>${st.fehlt?`<small class="err">${esc(fehltTxt(st.fehlt))}</small>`:''}</span>`:`${IC.doc}<span class="mut">PDF wird vorbereitet…</span>`;
const ok=!!st.file;
op.innerHTML=`<button class="sendopt" data-act="sendMail" ${ok?'':'disabled'}>${IC.mail}<b>E-Mail mit PDF</b><span>PDF im Anhang. ${st.to?'Die Adresse wird kopiert: im Mail bei «An» tippen › Einsetzen.':'Adresse im Mail eintragen.'}</span></button>
${st.url?`<a class="sendopt ready" href="${esc(mailtoUrl(st,st.url))}" data-act="sendLink">${IC.link}<b>E-Mail mit Link öffnen</b><span>Link ist bereit. Adresse, Betreff und Text sind schon drin – jetzt tippen.</span></a>`
:st.linkOk?`<button class="sendopt" data-act="linkMake">${IC.link}<b>E-Mail mit Link</b><span>Adresse, Betreff und Text sind schon drin. Der Kunde öffnet das PDF über einen Link.</span></button>`
:`<button class="sendopt" disabled>${IC.link}<b>E-Mail mit Link</b><span>${esc(st.urlInfo||'Wird geprüft…')}</span></button>`}
<button class="sendopt" data-act="sendShare" ${ok?'':'disabled'}>${IC.share}<b>Nachrichten, AirDrop, WhatsApp …</b><span>Öffnet das Teilen-Menü mit dem PDF.</span></button>`}
/* OneDrive-Link (nur ansehen) zum abgelegten PDF: geht erst, wenn das PDF hochgeladen ist.
   Der Link wird erst beim Antippen erstellt (nicht schon beim Öffnen des Fensters). */
function linkPrep(o,st){if(sendSt!==st||st.url||st.linkBusy)return;const wait=(outSum[o.id]||[]).length;
st.linkOk=false;st.urlInfo=auth!=='ok'?'Nur mit Microsoft-Anmeldung möglich.':!online()?'Nur mit Internet möglich.':(!o.ablage||wait)?'Geht, sobald der Rapport in OneDrive abgelegt ist…':'';
if(!st.urlInfo)st.linkOk=true;updSend(o);
if(!st.linkOk&&auth==='ok'&&online())setTimeout(()=>linkPrep(L.orders[st.id]||o,st),4000)}
async function linkMake(o){const st=sendSt;if(!st||!st.linkOk||st.linkBusy||st.url)return;st.linkBusy=true;st.urlInfo='Link wird erstellt…';updSend(o);
try{const r=await gfetch(pathUrl(o.ordner+'/'+pdfName(o),'/createLink'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'view',scope:'anonymous'})});
const j=r.ok?await r.json():null;if(j&&j.link&&j.link.webUrl)st.url=j.link.webUrl;else st.urlInfo='Link nicht möglich (OneDrive '+r.status+').'}
catch(e){st.urlInfo=e&&e.code==='login'?'Bitte bei Microsoft neu anmelden.':'Keine Verbindung zu OneDrive.'}
st.linkBusy=false;if(st.url)st.linkOk=false;if(sendSt===st)updSend(o)}
function logSend(o,wie,an){if(an){if(o.unterschrift)o.unterschrift.email=an;if(!o.kunde.email&&an!==o.rechnung.email)o.kunde.email=an}
(o.versand||(o.versand=[])).push({t:new Date().toISOString(),wie,an:an||''});save(o)}
/* Teilen muss direkt im Tippen aufgerufen werden (Safari) – darum hier kein await davor */
function sendVia(o,mail){const st=sendSt;if(!st||!st.file||st.id!==o.id)return;
if(mail&&st.to){try{navigator.clipboard&&navigator.clipboard.writeText(st.to).catch(()=>{})}catch(_){}}
const data={files:[st.file],title:st.subj,text:mail?sendBody(st,''):st.msg.trim()};
let can=false;try{can=!!(navigator.canShare&&navigator.canShare(data))}catch(_){}
if(!can){/* Gerät ohne Teilen-Menü (z. B. PC): PDF speichern und Mail mit Text öffnen */
const u=URL.createObjectURL(st.file),a=document.createElement('a');a.href=u;a.download=st.file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
toast(mail?'PDF gespeichert – bitte im Mail anhängen':'PDF gespeichert');if(mail)setTimeout(()=>{location.href=mailtoUrl(st,'')},400);return}
navigator.share(data).then(()=>{logSend(o,mail?'E-Mail mit PDF':'Geteilt',mail?st.to:'');if(sendSt===st)close();render();toast(mail?'✓ An Mail übergeben':'✓ Geteilt')})
.catch(e=>{if(e&&e.name==='AbortError')return;console.warn(e);toast('Teilen nicht möglich: '+(e&&e.message||e))});
if(mail&&st.to)toast('E-Mail-Adresse kopiert: '+st.to)}
document.addEventListener('input',e=>{const st=sendSt,t=e.target;if(!st||!t||(t.id!=='sdTo'&&t.id!=='sdMsg'))return;
if(t.id==='sdTo')st.to=t.value.trim();else st.msg=t.value;const o=L.orders[st.id];if(o)updSend(o)});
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
/* Version 54 (Wunsch Toni): Bezeichnung fett und schwarz, die Angabe dahinter dünner und heller */
const kvCol=(x,w,rows,y0)=>{let yy=y0;for(const[k,v]of rows){if(!v)continue;font(9.5,'bold');d.text(k,x,yy);font(10,'normal',GREY);const ls=d.splitTextToSize(String(v),w-32);d.text(ls,x+32,yy);yy+=ls.length*4.5+1.6}return yy};
/* Tabelle mit drei Spalten: Nr./Code | Bezeichnung | Menge */
const table=(head,rows,ws)=>{need(14);d.setFillColor(...ROSE);d.rect(M,y-4.2,CW,6.6,'F');font(9,'bold',WINE);if(ws[0])d.text(head[0],M+2,y);d.text(head[1],M+2+ws[0],y);d.text(head[2],M+CW-2,y,{align:'right'});y+=6.5;
for(const r of rows){font(9);const l0=ws[0]?d.splitTextToSize(String(r[0]||''),ws[0]-3):[];font(10);const l1=d.splitTextToSize(String(r[1]||''),ws[1]-3);const nl=Math.max(l0.length,l1.length);need(nl*4.5+2.5);
font(9);d.text(l0,M+2,y);font(10);d.text(l1,M+2+ws[0],y);d.text(String(r[2]||''),M+CW-2,y,{align:'right'});
y+=nl*4.5+1.2;d.setDrawColor(220,232,238);d.setLineWidth(.2);d.line(M,y-2.6,W-M,y-2.6);y+=1.3}};
/* Kopf */
const lg=await logoPng();const LW=50,LH=lg?LW/lg.r:0;if(lg)d.addImage(lg.u,'PNG',M-2,y-4,LW,LH,'logo','FAST');
const ax=lg?M+LW+4:M;font(8.5,'normal',GREY);const fl=[F.adresse,[telCH(F.tel),F.email].filter(Boolean).join('  ·  '),F.web].filter(Boolean);
if(!lg){font(14,'bold');d.text(F.name||'A. Corso Glas-Duschen',M,y+4);font(8.5,'normal',GREY)}
fl.forEach((t,i)=>d.text(t,ax,(lg?y+LH-10:y+9)+i*3.8));
font(22,'bold',WINE);d.text('Rapport',W-M,y+5,{align:'right'});
/* Version 54/56 (Wunsch Toni): rechts nur der Techniker, auf der Höhe der Webadresse gleich über der blauen Linie; Einsatz-Nr. und Auftragsart stehen im Block Auftrag, das Datum bei der Arbeitszeit */
if(F.techniker){font(9.5);d.text('Techniker: '+F.techniker,W-M,(lg?y+LH-10:y+9)+Math.max(0,fl.length-1)*3.8,{align:'right'})}
const dl=duList(o),multi=dl.length>1;
y+=Math.max(21,LH);d.setDrawColor(...RED);d.setLineWidth(.8);d.line(M,y,W-M,y);y+=8;
/* Auftrag links, Kunde rechts (Version 54, Wunsch Toni) */
const k=o.kunde,A=o.abhol,isAb=o.art==='Abholung',half=(CW-8)/2,xR=M+half+8;font(11.5,'bold',WINE);d.text('Auftrag',M,y);d.text(isAb?'Abholort':'Kunde / Objekt',xR,y);y+=6.5;
let y1=kvCol(xR,half,isAb?[['Name',A.name],['Adresse',abhAdr(o).join('\n')],['Telefon',telCH(A.tel)],['E-Mail',A.email],['Für Kunde',full(o)]]
:[['Name',full(o)],['Adresse',[k.strasse,clean(k.plz+' '+k.ort)].filter(Boolean).join('\n')],['Telefon',telCH(k.tel)],['E-Mail',k.email],['Kontakt',[o.kontakt,telCH(o.kontaktTel)].filter(Boolean).join('\n')]],y);
if(hatRg(o)){y1+=3;font(11.5,'bold',WINE);d.text('Rechnungsadresse',xR,y1);y1=kvCol(xR,half,[['Name',rgName(o)],['Adresse',rgAdr(o).join('\n')],['Telefon',telCH(o.rechnung.tel)],['E-Mail',o.rechnung.email]],y1+6.5)}   // Version 60
const y2=kvCol(M,half,[['Einsatz-Nr.',[o.nr,o.teil].filter(Boolean).join('  ·  ')],['Auftragsart',o.art],isAb?['Eingeladen',kartTxt(o)]:['Material',matTxt(o)],[isAb?'Abgeholt am':'Datum',dLong(rTag(o))],['Debitor-Best.-Nr.',o.bestellnr],['Bestelldaten',o.bestelldaten],['Vg.-Nr. Ware',o.vgnr],['Auftrags-Nr.',o.auftragsnr],['Meldungs-Nr.',o.meldungsnr],['AB-Nr.',o.abnr],['Hersteller',ohneDS(o.hersteller)],['Modell',o.modell],['Dusche',multi?'':o.dname],['Lösung',multi?'':o.loesung],['Duschen',multi?String(dl.length):''],['Bezahlung',o.bezahlung]],y);
y=Math.max(y1,y2)+1;
/* Version 58 (Wunsch Toni): Der Auftragstext (o.beschreibung) mit den Notizen bleibt in der App; im Rapport steht nur, was gemacht wurde. Die Ladeliste bleibt. */
if(hasLad(o)){sec('Ladeliste');para(ladList(o).map(t=>'• '+t).join('\n')+'\nTotal: '+(kartTxt(o)||'–'))}
if(!isAb){   // Abholung ist pauschal: ohne Arbeitszeit
sec('Arbeitszeit');need(16);
const zs=ivs(o).filter(iv=>iv.von||iv.bis),z0=zs[0]||{},zN=zs[zs.length-1]||{};
const cols=[['Datum',dShort(rTag(o))||'–'],['Ankunft',z0.von||'–'],['Fertig',zN.bis||'–'],['Arbeitszeit total',hf(c.arbH)]];
const cw=CW/4,lst=cols.length-1;cols.forEach(([l,v],i)=>{font(8.5,'normal',GREY);d.text(l,M+i*cw,y);font(i===lst?12:11,i===lst?'bold':'normal',i===lst?WINE:INK);d.text(String(v),M+i*cw,y+5.5)});y+=11;
if(zs.length>1){font(9,'normal',GREY);d.text('Arbeitszeiten: '+zs.map(iv=>`${iv.von||'?'}–${iv.bis||'?'}`).join(',  '),M,y);y+=5.5}}
/* Ausgeführte Arbeiten – bei mehreren Duschen ein Abschnitt pro Dusche */
const mg=m=>(m.menge||'1')+' '+(m.einheit||'Stk');
for(const u of dl){const mat=u.material.filter(matUsed),dn=u.dienst.filter(m=>m.bez||m.code);
if(multi){sec(u.label);if(u.loesung)y=kvCol(M,CW,[['Lösung',u.loesung]],y);
need(10);font(9.5,'bold');d.text('Ausgeführte Arbeiten',M,y);y+=4.7;para(ohneDS(u.taetigkeiten))}
else if(!isAb||String(u.taetigkeiten||'').trim()){sec('Ausgeführte Arbeiten');para(ohneDS(u.taetigkeiten))}
if(mat.length||dn.length){if(multi)y+=4;else sec(mat.length&&dn.length?'Dienstleistungen & Material':mat.length?'Material':'Dienstleistungen');
const hasNr=mat.some(m=>m.nr);   // Codes der Dienstleistungen erscheinen nicht im Rapport; Dienstleistungen vor Material
table(['Art.-Nr.','Bezeichnung','Menge'],[...dn.map(m=>['',m.bez||m.code,(m.menge||'1')+(zus(o)&&m.einheit?' '+m.einheit:'')]),...mat.map(m=>[m.nr,m.bez||m.nr,mg(m)])],hasNr?[38,CW-64,26]:[0,CW-26,26])}}
if(o.folge.length){sec('Auftragsstatus');para(o.folge.join(', '));
if(o.nochTun&&o.folge.includes(FEHLER)){y+=2;need(10);font(8.5,'normal',GREY);d.text('Anmerkung zur Fehlermeldung',M,y);y+=4.7;para(ohneDS(o.nochTun))}}
/* Unterschrift (bei Abholung nur die Bemerkung) */
if(isAb){if(o.unterschrift&&o.unterschrift.bemerkung){need(20);sec('Anmerkung');para(o.unterschrift.bemerkung)}}else{
need(40);sec('Bestätigung Kunde');
if(o.unterschrift&&o.unterschrift.bemerkung){font(8.5,'normal',GREY);d.text('Bemerkung Kunde',M,y);y+=4.5;para(o.unterschrift.bemerkung);y+=3;need(30)}
if(o.unterschrift&&o.unterschrift.png){try{const si=await loadImg(o.unterschrift.png);const sh=Math.min(21,72*si.naturalHeight/si.naturalWidth);d.addImage(o.unterschrift.png,'PNG',M,y-2,sh*si.naturalWidth/si.naturalHeight,sh,'sig','FAST')}catch(e){}
y+=20;d.setDrawColor(...GREY);d.setLineWidth(.3);d.line(M,y,M+80,y);y+=4.5;const z=new Date(o.unterschrift.zeit);
font(9,'normal',GREY);d.text(`${o.unterschrift.name||full(o)}, ${dShort(iso(z))} ${pad(z.getHours())}:${pad(z.getMinutes())}`,M,y);y+=6}
else{font(10,'italic',GREY);d.text('Nicht unterschrieben.',M,y);y+=7}}
d.textEnd=y;
/* Fotos */
/* Version 52: bei Fotos pro Dusche nach Dusche geordnet, mit dem Namen der Dusche unter jedem Bild
   Version 54 (Wunsch Toni): nur Fotos, deren Bild wirklich da ist – keine leere Stelle «Vorher 1». Fehlende werden gezählt (fotoFehlt) und beim Senden gemeldet. */
const fotos=[],fpd=multiDu(o)&&o.fotos.some(f=>f.du!=null);d.fotoFehlt=0;
for(const j of fpd?duList(o).map((x,j)=>j):[0])for(const t of['vorher','nachher']){let i=0;
for(const f of o.fotos.filter(f=>f.typ===t&&!f.vid&&(!fpd||fDu(o,f)===j))){const b=await fotoBlob(f);if(!b){d.fotoFehlt++;continue}
fotos.push([b,(fpd?duNm(o,j)+' – ':'')+(t==='vorher'?'Vorher ':'Nachher ')+(++i)])}}
const nv=nVid(o),vnote=()=>{if(!nv)return;font(9.5,'normal',GREY);d.text(`Dazu ${nv===1?'1 Video':nv+' Videos'} im Kundenordner in OneDrive.`,M,y);y+=7};
if(!fotos.length&&nv){sec('Fotos');vnote()}
if(fotos.length){d.addPage();y=16;sec('Fotos');vnote();const gap=5,fw=(CW-2*gap)/3,fh=fw*.75;let col=0;
for(const[b,lbl]of fotos){let im;try{im=await loadImg(await b2u(b))}catch(e){d.fotoFehlt++;continue}
if(col===0)need(fh+9);const x=M+col*(fw+gap);
{try{const s=Math.min(fw/im.naturalWidth,fh/im.naturalHeight);const w=im.naturalWidth*s,h=im.naturalHeight*s;
const kk=Math.min(1,1000/Math.max(im.naturalWidth,im.naturalHeight));const cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*kk);cv.height=Math.round(im.naturalHeight*kk);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
d.setFillColor(240,246,249);d.rect(x,y,fw,fh,'F');d.addImage(cv.toDataURL('image/jpeg',.72),'JPEG',x+(fw-w)/2,y+(fh-h)/2,w,h,undefined,'FAST')}catch(e){}}
font(8.5,'normal',GREY);let tl=lbl;while(tl.length>4&&d.getTextWidth(tl)>fw)tl=tl.slice(0,-1);d.text(tl===lbl?lbl:tl.slice(0,-1)+'…',x,y+fh+4);col++;if(col===3){col=0;y+=fh+9}}}
/* Fusszeile */
const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);font(8,'normal',GREY);d.setDrawColor(215,230,236);d.setLineWidth(.2);d.line(M,286,W-M,286);
d.text(`${F.name||'A. Corso Glas-Duschen'}  ·  Rapport ${o.nr||''}${o.teil?' '+o.teil:''}  ·  ${full(o)}`,M,290.5);d.text(`Seite ${i} / ${n}`,W-M,290.5,{align:'right'})}
return d}

/* ---------- Start ---------- */
/* Version 56 (Wunsch Toni): Beim Öffnen und nach dem Anmelden erscheinen die Aufträge von heute. Ein Auftrag bleibt nur offen, wenn die Seite
   am gleichen Tag bloss neu geladen wurde (Update, «Aktualisieren», iPad hat die App im Hintergrund ausgelagert) oder seine Arbeitszeit läuft. */
const DAKEY='rapport-ac-da',daSave=t=>{try{sessionStorage.setItem(DAKEY,t)}catch(e){}};
let tagDa=iso(new Date());   // Tag, für den zuletzt auf heute gestellt wurde
const laeuft=o=>!!o&&o.status!=='abgeschlossen'&&!!runTxt(o);
function aufHeute(){tagDa=iso(new Date());daSave(tagDa);view='list';edit=false;listY=null;L.ui.day=tagDa;L.ui.q=''}
{let da='';try{da=sessionStorage.getItem(DAKEY)||''}catch(e){}
const o=L.ui.view==='order'&&L.orders[L.ui.cur],heute=iso(new Date(+L.ui.t||0))===tagDa;
if(o&&heute&&(da===tagDa||laeuft(o))){view='order';curId=L.ui.cur;tab=L.ui.tab||'einsatz';daSave(tagDa)}else if(o||da!==tagDa)aufHeute()}
/* neuer Tag, während die App im Hintergrund war (oder am PC offen blieb) */
function neuerTag(nurListe){const a=document.activeElement,tippt=!!(a&&a.matches&&a.matches('input,textarea,select'));
if(iso(new Date())===tagDa||$('#ov').classList.contains('on')||(nurListe&&(view!=='list'||tippt)))return;if(tippt)a.blur();aufHeute();render();scrollTo(0,0)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')neuerTag()});
setInterval(()=>{if(document.visibilityState==='visible')neuerTag(true)},30000);
try{history.scrollRestoration='manual'}catch(e){}
render();if(view==='list'&&!L.ui.day)scrollToToday();
setInterval(()=>{const el=$('#run'),o=cur();if(el&&o)el.textContent=runTxt(o)},15000);   // laufende Arbeitszeit
(async()=>{await initAuth();if(neuAn&&!(view==='order'&&laeuft(cur())))aufHeute();await refreshOutSum();render();if(view==='list'&&!L.ui.day)scrollToToday();if(auth==='ok')syncAll();else setSync(auth==='aus'?'lokal':'login')})();
/* Neue App-Version selbst laden: beim Zurückholen der App nach Updates fragen und neu laden, sobald nichts in Arbeit ist
   (keine Eingabe, kein offenes Fenster, keine ungespeicherte Unterschrift, kein Abgleich). APPV = Nummer in sw.js */
const APPV=60;
/* nach einem Update kurz melden, welche Version jetzt läuft (auch beim ersten Update aus einer Version ohne diese Meldung);
   nach dem Knopf «Aktualisieren» melden, dass neu geladen wurde */
try{const pv=+localStorage.getItem('rapport-ac-appv')||0,rf=sessionStorage.getItem('rapport-ac-refresh');sessionStorage.removeItem('rapport-ac-refresh');
if(pv<APPV&&(pv||rf||(navigator.serviceWorker&&navigator.serviceWorker.controller)))setTimeout(()=>toast('App aktualisiert – Version '+APPV),700);
else if(rf)setTimeout(()=>toast(rf==='off'?'Kein Empfang – Aufträge gleichen ab, sobald Empfang da ist':'Aktualisiert – Version '+APPV),700);
localStorage.setItem('rapport-ac-appv',String(APPV))}catch(e){}
/* Knopf «Aktualisieren» (unten rechts, Version 44): neue App-Version holen und die ganze App neu laden.
   Beim Neustart gleicht die App die Aufträge mit OneDrive ab. Ein laufender Abgleich darf zuerst fertig werden (max. 15 s);
   was noch nicht hochgeladen ist, bleibt gespeichert und geht nach dem Neuladen weiter. */
let swReg=null,refreshing=false;
async function refreshAll(){if(refreshing)return;refreshing=true;
const off=!online();toast(off?'Kein Empfang – App wird aus dem Speicher neu geladen…':'Wird aktualisiert…');
try{sessionStorage.setItem('rapport-ac-refresh',off?'off':'1')}catch(e){}
if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
for(let i=0;i<30&&syncing;i++)await new Promise(r=>setTimeout(r,500));
if(swReg&&!off){try{await Promise.race([swReg.update(),new Promise(r=>setTimeout(r,6000))])}catch(e){}
const w=swReg.installing||swReg.waiting;   // neue Version gefunden: warten, bis sie bereit ist
if(w)await new Promise(r=>{const t=setTimeout(r,15000),chk=()=>{if(w.state==='activated'||w.state==='redundant'){clearTimeout(t);r()}};w.addEventListener('statechange',chk);chk()})}
location.reload()}
if('serviceWorker' in navigator&&location.protocol==='https:'){
const hadSW=!!navigator.serviceWorker.controller;let newV=false;
const idle=()=>!syncing&&!$('#ov').classList.contains('on')&&   // Entwürfe (Unterschrift, Anmerkung) sind gespeichert und überstehen das Neuladen
!(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
const tryReload=()=>{if(newV&&(document.visibilityState==='hidden'||idle())){location.reload();return true}return false};
navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadSW||newV)return;newV=true;if(!tryReload())toast('Neue App-Version bereit – wird nach dieser Eingabe geladen')});
navigator.serviceWorker.register('sw.js').then(reg=>{swReg=reg;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{});tryReload()});
setInterval(()=>{reg.update().catch(()=>{});tryReload()},5*60e3)}).catch(()=>{})}
window.rapportDebug={L:()=>L,fill:()=>cntFill(),merge3:(b,l,s)=>merge3(b,l,s),sync:()=>syncAll(),edit:(id,fn)=>{const o=L.orders[id];fn(o);save(o)},out:it=>outAdd(it),outRun:()=>processOutbox(),outAll:()=>idb.all('out'),kOrd:o=>kOrd(o),pdfName:o=>pdfName(o),ki:id=>kiTxt(L.orders[id]),makePdf:id=>makePdf(L.orders[id]),makeIntern:id=>makeIntern(L.orders[id]),send:()=>sendSt,mailto:url=>sendSt&&mailtoUrl(sendSt,url),sig:()=>mailSig(),inject:o=>{const n=norm(o,o.id);L.orders[n.id]=n;persist();render()},folderName:id=>folderName(L.orders[id]),match:(id,list)=>matchKunden(L.orders[id],list),put:(p,b,t)=>putFile(p,b,t),del:p=>gfetch(pathUrl(p),{method:'DELETE'}).then(r=>r.status),g:(u,opt)=>gfetch(u,opt),path:pathUrl,list:p=>listChildren(p),odScan:id=>odScan(L.orders[id]),odShow:(id,items)=>{odSt={oid:id,busy:false,sel:new Set(),typ:'vorher',items,root:odRoot(L.orders[id])};odDraw()}};
}
