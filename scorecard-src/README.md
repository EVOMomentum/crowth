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
| `app3c.js` | Reiter „Hall of Fame“: Medaillen und Top 10 je Event über alle Seasons |
| `app4.js` | Laden, Admin-Import (CSV und Event-Scores), Bedienung |
| `add.css` | Gestaltung der Scorecard |
| `avatars.json` | Profilbilder: `n` = Name (klein geschrieben) → Nummer in `img` (WebP, 128 × 128, Originalgröße im Spiel) |
| `icons.css` | Event-Icons (eingebettet, nicht von Hand ändern) |
| `build.py` | setzt alles zusammen |

Grundgestaltung und Logo übernimmt `build.py` aus `prepweek.html`. Diese Datei muss deshalb im Hauptordner bleiben.

## Bedienung

- Grün (`--sel`, Polarlicht-Grün #3DF5A6, gesetzt in build.py) heißt immer „ausgewählt“, noch einmal tippen hebt die Auswahl auf. Die Auswahl steht in `S` (app2.js), `resetSel()` setzt sie bei neuem Event oder neuer Season zurück.
- Kacheln haben `data-st` und lösen `statGo()` aus (app4.js), Tage und Ausgaben `data-d`, Seasons `data-sea` (Reihe aus `seaRow()`), Plätze in der Spieler-Ansicht `data-rk`.
- Die Überschrift `#evHd` ist die Auswahl des Events. Sie steht mit Seasons und Legionen (`renderPick()`) in der eigenen Karte `#eCard`, die beide Ansichten teilen.
- Hat das gewählte Event in der Season keine Punkte, nimmt `seaFor()` (app2.js) die jüngste Season mit Punkten. `S.want` merkt sich die selbst gewählte Season.
- Die gleitende grüne Pille kommt aus `glideSync()`/`glideIn()`, Event-Menü, Spielerauswahl und Anleitung wachsen über `popFrom()`/`popOut()` aus dem Schalter, der sie öffnet (beides app3b.js). Bei „Bewegung reduzieren“ entfällt die Animation.

## Legionen und KvK-Plätze

- `lg: true` in `MET`: Das Event kennt Legion 1 und 2 (Tri-Alliance Clash, Swordland Showdown). In `scorecard.json` steht je Spieler `g: [Punkte Legion 1, Punkte Legion 2]`, je Season `lg: {event: [Tage mit bekannter Legion]}`. `legRow()` zeigt „Alle | Legion 1 | Legion 2“, `S.lg` ist die Auswahl, `viewC()` liefert die Zahlen, die die Allianz-Ansicht gerade zeigt (gesamt oder aus `legionC()`).
- `kd: true`: Platz im Königreich je Tag (Kingdom of Power, Vorbereitung), `kr` = Platz, `kv` = Punkte zum Stand der Rangliste.
- Beides kommt über dasselbe Admin-Feld wie der Scorecard-Export: `battlesToData()` liest die Kampfliste, `kvkToData()` die KvK-Rangliste, erkannt an den Spaltenköpfen.
