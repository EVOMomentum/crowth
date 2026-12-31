import re, sys, json, os
B = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(B)   # Ordner mit prepweek.html, scorecard.html und scorecard.json
out_path = sys.argv[1] if len(sys.argv) > 1 else f'{REPO}/scorecard.html'
fallback = sys.argv[2] if len(sys.argv) > 2 else f'{REPO}/scorecard.json'   # wird als Offline-Kopie eingebettet

pw = open(f'{REPO}/prepweek.html', encoding='utf-8').read()
css = re.search(r'<style[^>]*>(.*?)</style>', pw, re.S).group(1)
brand = re.search(r'<div class="brand"><img src="(data:image/webp;base64,[^"]+)"', pw).group(1)
favicon = re.search(r'<link rel="icon"[^>]*href="(data:[^"]+)"', pw).group(1)
avatars = open(f'{B}/avatars.json', encoding='utf-8').read()   # Profilbilder der Mitglieder, 128 × 128 (größer gibt es sie im Spiel nicht)
assert '</' not in avatars
# header comment of the stylesheet describes Prep Week: replace by our own
css = re.sub(r'^\s*/\* VOICE.*?\*/', '/* VOICE   the Growth page\'s quiet ledger, for the whole scorecard of a Season\n   IDEA    the same Momentum design as Crowth and Prep Week: band with the turning emblem, tiles per discipline, everything can be tapped\n   PICTURE ranked lists of the members, tap a name for the member; green always means: selected\n   COLOUR  Momentum: white ground, pale band (#f3f7fa), deep blue ink (#2b4c6f), aurora green (#3df5a6)\n   LAYOUT  laptop: discipline and top 10 side by side, table below; phone: one column */', css, count=1, flags=re.S)
# Auswahlfarbe der Scorecard: Polarlicht-Grün statt Champagner-Gold (prepweek.html bleibt, wie es ist). Die Namen --gold und --gold-bar kommen von dort
for a, z in [('--gold:#e2c98f', '--gold:#3df5a6'), ('--gold-bar:#d4b46a', '--gold-bar:#14c784'), ('--band-fill:rgba(226,201,143,.55)', '--band-fill:rgba(61,245,166,.45)'), ('--sel:#e2c98f', '--sel:#3df5a6;--sel-line:#0c8a5c;--sel-soft:#e9fdf4'),
             ('--warn:#fbf3df', '--warn:#eefdf6'), ('--warn-line:#e2c98f', '--warn-line:#14c784')]:
    assert css.count(a) == 1, a
    css = css.replace(a, z)
css = css.replace('#a3843f', 'var(--sel-line)')
add = open(f'{B}/add.css', encoding='utf-8').read() + open(f'{B}/icons.css', encoding='utf-8').read()

head = open(f'{B}/head.html', encoding='utf-8').read().replace('{{FAVICON}}', favicon)
body = open(f'{B}/body.html', encoding='utf-8').read().replace('{{BRAND}}', brand)
app = ''.join(open(f'{B}/{n}', encoding='utf-8').read() for n in ['app1.js', 'app2.js', 'app3.js', 'app3b.js', 'app3c.js', 'app4.js'])

guard = """<script>
/* Start-Wächter: Startet das Hauptscript nicht, erscheint eine Meldung statt einer leeren Seite. */
window.addEventListener('error', function () {
  if (window.__scBooted) return;
  var f = document.getElementById('fatal');
  if (f) { f.hidden = false; f.innerHTML = '<b>Die Scorecard konnte nicht gestartet werden.</b> Bitte die Seite neu laden. Bleibt der Fehler, bitte dem Admin Bescheid geben. <span lang="en">(The scorecard could not start. Please reload the page.)</span>'; }
});
</script>
"""
cfg = """<script>
/* ===================== KONFIGURATION ===================== */
const DATA_URL = 'scorecard.json';     // Datenquelle: 'scorecard.json' oder eine https-Adresse. '' = nur eingebettete Daten
const FETCH_TIMEOUT_MS = 5000;    // nach 5 Sekunden ohne Antwort: Offline-Modus mit eingebetteten Daten
const AUTO_REFRESH_MIN = 15;      // offene Seiten laden alle X Minuten neu (0 = aus)
</script>
"""
fb = open(fallback, encoding='utf-8').read().strip()
fbs = """<script>
/* Eingebettete Kopie von scorecard.json, wird ohne Verbindung angezeigt. Zum Auffrischen alles zwischen
   den beiden Markierungen durch "Für Admins" → "JSON kopieren" ersetzen. */
const FALLBACK_DATA = /* FALLBACK_DATA:START */
""" + fb + """
/* FALLBACK_DATA:END */;
</script>
"""
html = head + '<style>\n' + css.strip('\n') + '\n' + add + '</style>\n' + guard + body + '<script id="crowthAvatars" type="application/json">' + avatars + '</script>\n' + cfg + fbs + '<script>\n' + app + '\n</script>\n</body>\n</html>\n'
open(out_path, 'w', encoding='utf-8').write(html)
print(out_path, len(html))
