# Bausteine der Scorecard

`scorecard.html` wird aus diesen Dateien zusammengesetzt. Änderungen bitte hier machen, nicht in `scorecard.html`, und danach neu bauen:

    python3 scorecard-src/build.py

Das liest `scorecard.json` (wird als Offline-Kopie eingebettet) und schreibt `scorecard.html`. Nötig ist nur Python 3.
Zum Ausprobieren in eine andere Datei: `python3 scorecard-src/build.py /tmp/test.html`

| Datei | Inhalt |
|---|---|
| `head.html` | Kopf der Seite: Anleitung für Admins, Titel, Link-Vorschau |
| `body.html` | Grundgerüst der Karten, Admin-Bereich |
| `app1.js` | Liste der Events (`MET`) und alle Texte in Deutsch, Englisch, Französisch, Spanisch |
| `app2.js` | Zahlenformate, Einlesen der Daten, Berechnungen |
| `app3.js` | Karten der Allianz-Ansicht und Spielerkarte |
| `app3b.js` | Spaltenaufteilung, Umschalter, Vergleich, Spielerauswahl |
| `app4.js` | Laden, Admin-Import (CSV und Event-Scores), Bedienung |
| `add.css` | Gestaltung der Scorecard |
| `icons.css` | Event-Icons (eingebettet, nicht von Hand ändern) |
| `build.py` | setzt alles zusammen |

Grundgestaltung, Logo und Profilbilder übernimmt `build.py` aus `prepweek.html`. Diese Datei muss deshalb im Hauptordner bleiben.

## Bedienung

- Gold heißt immer „ausgewählt“, noch einmal tippen hebt die Auswahl auf. Die Auswahl steht in `S` (app2.js), `resetSel()` setzt sie bei neuem Event oder neuer Season zurück.
- Kacheln haben `data-st` und lösen `statGo()` aus (app4.js), Gruppen `data-g`, Tage und Ausgaben `data-d`, Seasons `data-sea`, Plätze in der Spieler-Ansicht `data-rk`.
- Die gleitende goldene Pille kommt aus `glideSync()`/`glideIn()`, das Event-Menü wächst in `evOpen()` aus seiner Pille (beides app3b.js). Bei „Bewegung reduzieren“ entfällt die Animation.
