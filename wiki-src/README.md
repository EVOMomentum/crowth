# Momentum Wiki: Quelldaten und Build

`momentum-wiki.html` (eine Ebene höher) wird aus diesem Ordner gebaut. Die Seite selbst braucht
diesen Ordner nicht; er ist nur zum Pflegen und Neu-Bauen da.

- `data/*.json`: die zusammengeführten Einträge je Bereich (Helden, Gebäude, Forschung, Events, Deals ...).
  Aufbau eines Eintrags: `id`, `cat`, `name`, `summary`, `tags`, `grp`, `facts`, `blocks`, `src`, `rel`.
- `wiki_template.html`: die App (Aussehen, Suche, Navigation, DE/EN).
- `assemble.py`: Regeln beim Zusammenbau (keine Packs, Rechner, Codes, News; Trennung Events/Deals;
  Shops als eigene Kategorie, getrennt von Deals; tote Links werden zu Text).
- `build.py`: baut die Seite. Schriften und Emblem kommen aus `crowth.html`.
- `validate.py`: prüft die Daten auf Schemafehler und tote Links.

Neu bauen (im Repo-Hauptordner):

    python3 wiki-src/build.py
    python3 wiki-src/validate.py wiki-src/data/*.json

Inhalte ändern: den Eintrag in `data/*.json` anpassen, dann neu bauen und `momentum-wiki.html` committen.
