/* Offline-Speicher der App. Bei jeder neuen Version VERSION erhöhen.
   Version 6: Reiter Arbeiten ohne Glas/Beschläge und ohne Codes, Bezahlung Bar Franken/Euro,
   Fotos in zwei Feldern (Vorher / Nachher) und sofort hochladbar.
   Version 7: mehrere Duschen pro Einsatz (gleicher Rapport) oder eigener Rapport pro Dusche.
   Version 8: beim Update immer frisch vom Server laden (nicht aus dem Browser-Cache).
   Version 9: zweiter Navigationsknopf für Apple Karten.
   Version 10: Auftragsart in der Liste als ganzes Wort, "Lieferung" heisst neu "Bringen".
   Version 11: Einsatz links, Kunde rechts; Abholung zeigt rechts den Abholort, neu Bestell-Nr. und Vorgangs-Nr.
   Version 12: Videos aufnehmen (Reiter Fotos), grosse Dateien per Upload-Sitzung nach OneDrive.
   Version 13: Nummern wie im Duschservice-PDF: Debitor-Bestell-Nr., Bestelldaten, Vg.-Nr. Ware.
   Version 14: Handy-Ansicht: Adresse über den Karten-Knöpfen statt daneben.
   Version 15: Aufwand ohne "Weitere Arbeitszeit"; nach "Arbeit beenden" nur noch "Weiterarbeiten".
   Version 16: Lösungen neu sortiert: Eckdusche, Runddusche, U-Lösung, Nische, Seitenwand, Badewannenabtrennung.
   Version 17: Duschen als Karteikarten (auch eigene Rapporte), Name der Dusche immer bearbeitbar, Dusche 2 löschen;
   bei "Fehlermeldung Hersteller" Feld "was muss noch getan werden";
   Unterschrift übernehmen / löschen; Abholung ohne Unterschrift, Arbeitszeit und Tätigkeiten.
   Version 18: Aufwand nur Start und Stopp (kein Weiterarbeiten); Duschen-Reiter als Karteikarten am Rahmen der Lösung;
   App lädt neue Versionen selbst (APPV in app.js gleich halten).
   Version 19: Anzahl Kartons / Pakete mit + und − (Abholung zählt, Montage/Service übernimmt, von Hand änderbar);
   Materialstandort nur als Stichwort; Dienstleistungen vor Material.
   Version 20: beim Ausmass kein Materialstandort und keine Kartons.
   Version 21: immer hell mit weissem Hintergrund, Logo ohne blauen Rahmen, Reiter "History" ganz rechts,
   Reiter Einsatz: Hersteller vor den Nummern, Modell, Kartons/Materialstandort zuunterst, Auftrags-PDF (auch offline);
   Entwurf Unterschrift/Anmerkung bleibt beim Schliessen der App erhalten; Startseite ohne Filter und ohne "Neuer Einsatz",
   Tage/Heute/Verlauf unten; kleines Schild "Anmelden"; Dienstleistung: freie Zeile unten, grössere Schrift.
   Version 22: Fotos auch aus dem OneDrive-Kundenordner übernehmen; Bezahlung "Abrechnung über Hersteller";
   Tagesüberschrift in der Liste grösser.
   Version 23: Verlauf = alle Einsätze nach Datum, heute oben, ältere durch Hochscrollen; 'erledigt' statt 'überfällig'.
   Version 24: im Verlauf Hinweis '▲ frühere Einsätze' über heute; Meldung nach einem Update.
   Version 25: Update-Meldung auch beim ersten Update.
   Version 26: Tagesüberschrift grösser, Wochentag ausgeschrieben (Donnerstag, 10. Dezember 2026).
   Version 27: erledigte Einsätze links/rechts grün; Handy hochkant schlankere Karten; Querformat (Handy) kompakt.
   Version 28: Wassertropfen-Animation (drops.js), Schalter in den Einstellungen.
   Version 29: Rapport an Endkunde senden (E-Mail mit PDF, E-Mail mit Link, Teilen), Signatur in den Einstellungen.
   Version 30: Wassertropfen realistischer (Tropfenform mit Schleier, schräg pendelnd, grössere ruhende Tropfen, zwei Ebenen).
   Version 31: Tropfen schlanker und spitziger, klarer wie Wasser; mehr feste Tropfen gleichmässig verteilt; Wasserfilm breiter, unregelmässig und kürzer.
   Version 32: Tropfen dezenter – ruhende klein und rund, weniger; laufende kleiner.
   Version 33: Tropfen natürlicher – ruhende rund und leicht unregelmässig; laufende rutschen ruckweise fast gerade nach unten und fliessen zusammen.
   Version 34: Wasserfilm so breit wie der Tropfen, läuft lang spitz aus; laufende Tropfen stocken fein, kommen auch von oben ins Bild. Sammel-Abholung (sammel) verteilt ihre Kartons nicht auf einzelne Aufträge.
   Version 35: Sammel-Abholung mit Ladeliste pro Kunde (kleine Zähler für Kartons und Pakete, Total automatisch); Titel 'Aufträge' statt 'Einsätze'.
   Version 36: Ladeliste – pro Zeile «Eingeladen» / «Nicht vor Ort» (zählt nicht ins Total) und Zeile entfernen (mit Rückfrage).
   Version 37: Offline – bei schwachem Empfang startet die App nach 3 s aus dem Speicher; nach einem Funkloch meldet sie sich selbst wieder an.
   Version 38: hell oder dunkel wie das iPad (Dunkelmodus), Logo im Dunkeln hell; Unterschriftfeld bleibt weiss.
   Version 39: KI-Helfer – runder Knopf unten rechts öffnet Claude, auf Wunsch mit den Angaben des offenen Auftrags.
   Version 40: Suche unten in der Mitte, Tage links schmal, Heute/Verlauf/Abgleich ganz rechts; KI-Knopf oben rechts neben dem OneDrive-Status.
   Version 41: KI-Knopf mit dem Claude-Zeichen (orange Strahlen) zum Anschauen.
   Version 42: Tages-Regler grösser, Suche schmaler; KI-Knopf wieder blau mit Sternchen, ganz rechts in der Kopfzeile.
   Version 43: Logo im Hintergrund in der Bildschirmmitte statt unten rechts.
   Version 44: Knopf «Aktualisieren» unten rechts (immer sichtbar) holt neue App-Version, lädt die App neu und gleicht ab.
   Version 45: Ladeliste – dritte Wahl «Vor Ort gelassen» (kein Platz, später abholen), zählt nicht ins Total.
   Version 46: Tropfen – Wasserfilm mit feinen Wellen und Zacken, eigenes Tempo pro Tropfen, Schub nach dem Zusammenfliessen;
   Montage/Service zeigt Kartons/Pakete aus der Ladeliste einer Sammel-Abholung (gleiche Nummer).
   Version 47: Kartons/Pakete werden fest in den Folgeauftrag (gleiche Nummer) geschrieben, nach jedem Abgleich – nicht nur grau angezeigt.
   Version 48: lose Gläser als dritter Zähler (Kartons · lose Gläser · Pakete); Sammel-Abholung mit eigener Nummer, Total klar als «alle Kunden»;
   Abholung eines Auftrags auch über die Ladeliste gefunden; Suche findet Kunden in der Ladeliste; Abspiel-Zeichen auf Videos wieder sichtbar.
   Version 49: Abholungen ausser Hornbach/OBI (z. B. eigenes Lager bei Steiner) werden im Ordner «Abgeholte Ware» abgelegt.
   Version 50: Auftrags-PDF/Kundenordner/Fotos einer Lager-Abholung kommen wieder aus dem Kundenordner (kOrdner); gleiche Dateinamen im gemeinsamen Ordner bekommen « 2».
   Version 51: kein Überschreiben zwischen Geräten (eTag + Zusammenführen), Fristen für alle OneDrive-Anfragen,
   ein abgelehnter Auftrag / eine abgelehnte Datei blockiert die anderen nicht mehr, Schutz vor Massen-Löschen.
   Version 52: Fotos pro Dusche – bei mehreren Duschen Karteikarten im Reiter Fotos; Dateiname und Unterordner mit dem Namen der Dusche,
   im Rapport-PDF nach Dusche geordnet.
   Version 53: Einsatz früher erledigt als geplant (z. B. Abholung vorgezogen) -> beim Abschliessen Datum auf heute und Zeit = Ankunft–Ende;
   Rapport-PDF, Liste und Kalender zeigen den echten Tag.
   Version 54: Rapport-PDF für den Endkunden neu: Auftrag links, Kunde rechts, Bezeichnungen fett; Techniker oben rechts, Einsatz-Nr. im Block Auftrag,
   Datum bei der Arbeitszeit; Telefonnummern +41 76 439 17 87; ohne «Duschservice»; «Auftragsstatus» statt «Weiteres Vorgehen»; keine leeren Fotostellen.
   Auswahl der Dienstleistungen neu geordnet (Schadenaufnahme, Montagen und Demontagen nach Art, Sonderbohrung Mehraufwand);
   ohne «Dichtungen ersetzen», «Rollen ersetzen», «Katalog», «Dienstleistungen der Hersteller» und «Früher verwendet».
   Version 55: Auswahl der Dienstleistungen alphabetisch; einzelne Zeile «Montage» entfernt (die Montagen nach Art bleiben).
   Version 56: Material mit «Gebraucht» / «Zurück ans Lager» und Anzahl; bei eigenen Aufträgen Ersatzteile vom Lieferschein übernehmen (teile.js);
   Bemerkung intern und Material zurück ans Lager als eigenes PDF «Interne Notiz» im Kundenordner; beim Öffnen und Anmelden die Aufträge von heute,
   Suche über alle Tage; Rapport-PDF: Techniker auf der Höhe der Webadresse.
   Version 57: Im Rapport steht immer der Tag, an dem etwas wirklich gemacht wurde: Feld «Abgeholt am» / «Ausgeführt am» beim Abschliessen,
   «Datum ändern» auch danach (Unterschrift bleibt), ein geplantes Abholdatum erscheint nie mehr als «Abgeholt am …»;
   Dienstleistungen: ohne «Demontage» allein, «Demontage Runddusche / U-Kabine» in einer Zeile, dazu «Abholung» und «Bringen».
   Version 58: Zusatzarbeit über die eigene Firma – aus einem Hersteller-Auftrag ein eigener Rapport für denselben Kunden, mit Preis pro Zeile und Total
   (nur in der App sichtbar); der Auftragstext mit den Notizen steht nicht mehr im Rapport-PDF, nur noch in der App.
   Version 59: Auftragsliste nach der wirklichen Arbeitszeit, sobald ein Auftrag abgeschlossen ist; ein Zusatz-Rapport hat von Anfang an
   eine Uhrzeit und steht vor oder nach dem Hersteller-Auftrag statt am Schluss.
   Version 60: eigene Rechnungsadresse neben der Objektadresse in jedem Rapport (App und PDF); der Zusatz-Rapport nennt den Hersteller-Auftrag nicht mehr. */
const VERSION = 'rapport-ac-60';
const ASSETS = ['./', './index.html', './style.css', './app.js', './config.js', './manifest.webmanifest', './logo.png', './maps.svg', './apple-maps.svg',
  './icon-180.png', './icon-192.png', './icon-512.png', './jspdf.umd.min.js', './msal-browser.min.js', './drops.js', './teile.js'];
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const fromCache = req => caches.match(req, { ignoreSearch: req.url.startsWith(self.location.origin) }).then(hit => hit || fetch(req).then(res => {
  if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
  return res;
}));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (FONTS.includes(url.origin)) { e.respondWith(fromCache(req)); return; }   // Schriften auch offline
  if (url.origin !== location.origin) return;   // Microsoft/OneDrive nie zwischenspeichern
  if (req.mode === 'navigate') {   // schwacher Empfang (Keller): nach 3 s die gespeicherte App zeigen statt warten
    e.respondWith(new Promise(res => {
      let done = false; const give = r => { if (!done && r) { done = true; res(r); } };
      const t = setTimeout(() => caches.match('./index.html').then(give), 3000);
      fetch(req).then(r => { clearTimeout(t); give(r); })
        .catch(() => { clearTimeout(t); caches.match('./index.html').then(r => { give(r); if (!done) { done = true; res(Response.error()); } }); });
    }));
    return;
  }
  e.respondWith(fromCache(req));
});
