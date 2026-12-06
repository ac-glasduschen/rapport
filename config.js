/* Einstellungen der Rapport-App.
   clientId: die "Anwendungs-ID (Client)" aus der Microsoft-App-Registrierung.
   Leer = die App läuft nur lokal auf dem Gerät, ohne OneDrive. */
window.RAPPORT_CONFIG = {
  clientId: '669fa91d-56da-4a4f-8140-feab32fe163e',   // App "Rapport AC", Verzeichnis infoacglasduschen.onmicrosoft.com
  authority: 'https://login.microsoftonline.com/common',
  kundenPfad: 'KUNDEN ORDNER',   // Ordner in OneDrive mit allen Kundenordnern
  appPfad: 'Rapport-App'         // Ordner in OneDrive für Aufträge (Einsaetze/*.json) und Einstellungen
};
