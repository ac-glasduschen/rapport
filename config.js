/* Einstellungen der Rapport-App.
   clientId: die "Anwendungs-ID (Client)" aus der Microsoft-App-Registrierung.
   Leer = die App läuft nur lokal auf dem Gerät, ohne OneDrive. */
window.RAPPORT_CONFIG = {
  clientId: '',
  authority: 'https://login.microsoftonline.com/common',
  kundenPfad: 'KUNDEN ORDNER',   // Ordner in OneDrive mit allen Kundenordnern
  appPfad: 'Rapport-App'         // Ordner in OneDrive für Aufträge (Einsaetze/*.json) und Einstellungen
};
