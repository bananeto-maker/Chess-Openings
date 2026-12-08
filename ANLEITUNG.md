# Eröffnungstrainer 1.3.1 – Anleitung

Die App hat jetzt acht Bereiche: **Heute**, **Theorie**, **Training**, **Rätsel**, **Taktik**, **Endspiele**, **Eigene** und **Statistik**.
Neben den 10 Eröffnungen (mit 55 Varianten und 17 Fallen) gibt es 60 Rätsel, 8 Taktik-Motive mit je 5 Übungen und 10 Endspiele.
Alles funktioniert ohne Internet.

## Neu in 1.3.1: Rätsel von Lichess importieren

Lichess stellt über 6 Millionen Rätsel aus echten Partien kostenlos zur Verfügung (Lizenz CC0, frei verwendbar).
Ihre Schwierigkeit ist gemessen: Jeder Lösungsversuch auf Lichess zählt wie eine Partie gegen das Rätsel.
Jeder deiner Züge wurde dort mit Stockfish geprüft und ist der einzige gute Zug (außer bei Matt in 1).
Die Rätsel werden **nicht** in die App eingebaut und nicht mit hochgeladen. Du erzeugst auf deinem PC eine Importdatei und importierst sie.

**Einmalig vorbereiten**
1. **Node.js installieren:** Auf https://nodejs.org die Version **LTS** herunterladen und mit allen Standard-Einstellungen installieren.
2. **Lichess-Datei herunterladen:** Auf https://database.lichess.org/#puzzles auf `lichess_db_puzzle.csv.zst` klicken
   (mehrere hundert MB). Die Datei im Ordner **Downloads** liegen lassen. Entpacken ist nicht nötig.

**Importdatei erstellen**
3. Im Ordner `werkzeuge` doppelt auf **`Lichess-Raetsel-erstellen.bat`** klicken.
   Falls Windows „Der Computer wurde durch Windows geschützt“ meldet: **Weitere Informationen → Trotzdem ausführen**.
4. Das Programm fragt nach Anzahl und Schwierigkeit. Einfach **Enter** drücken übernimmt den Vorschlag
   (500 Rätsel zwischen 600 und 1800, dazu 8 Taktik-Übungen pro Motiv).
5. Nach ein bis zwei Minuten steht da „Fertig“. Die Datei `Lichess-Raetsel.json` liegt im Ordner `Eroeffnungstrainer V 1.3`.

**Importieren**
6. In der App: **Eigene → Importieren → Datei wählen** → `Lichess-Raetsel.json`.
   Die Rätsel erscheinen unter **Rätsel**, die Taktik-Übungen bei den passenden Motiven (Gabel, Fesselung, Spieß, Abzug,
   Grundreihenmatt, Erstickungsmatt, ungedeckte Figur). Der Zug des Gegners vor dem Rätsel ist gelb markiert.

Gut zu wissen:
- Mehr als 3000 Rätsel auf einmal gehen nicht, weil der Speicher im Browser begrenzt ist. 500–1000 sind ein guter Wert.
- Machst du eine neue Datei mit denselben Einstellungen und importierst sie, ersetzt sie die alte (gleicher Paketname).
  Mit anderer Schwierigkeit entsteht ein zweites Paket. Pakete entfernst du unter **Eigene → Importierte Übungen**.
- Ausgewählt werden nur beliebte, oft gespielte Rätsel mit sicherer Wertung (Beliebtheit ab 80, mindestens 300 Versuche)
  und höchstens vier eigenen Zügen, gleichmäßig über die Schwierigkeit verteilt.
- Für Profis: `node lichess-raetsel.js --anzahl 1000 --min 800 --max 2000 --taktik 10`.
- Das Prüfskript ist für Lichess-Rätsel nicht nötig. Lichess hat sie mit Stockfish geprüft, und die App kontrolliert beim Import jede Stellung und jeden Zug.

## Neu in 1.3

- **Rätsel mit Wertung.** Du startest mit der Wertung 800. Löst du ein neues Rätsel ohne Fehler, Tipp oder „Lösung zeigen“,
  steigt sie; sonst sinkt sie (wie bei Lichess: Elo-Formel, in den ersten 20 Rätseln mit größeren Schritten).
  Das nächste Rätsel wird passend zu deiner Wertung ausgewählt, etwas schwerer als dein aktueller Stand.
  So werden die Rätsel mit der Zeit immer schwieriger. Gewertet wird nur der erste Versuch eines Rätsels.
  Das Thema (z. B. „Gabel“) siehst du erst nach dem Lösen, damit es nicht die Lösung verrät.
- **Taktik.** 8 Motive: Gabel, Fesselung, Spieß, Abzug, Doppelangriff, Grundreihenmatt, Erstickungsmatt und Ungedeckte Figur.
  Zu jedem Motiv gibt es eine kurze Erklärung und ein Beispiel, das du mit ▶ Zug für Zug ansiehst, danach 5 Übungen von leicht nach schwer.
- **Endspiele.** 10 Endspiele in drei Gruppen:
  - *Grundmatts:* Matt mit der Dame, Patt vermeiden, Matt mit dem Turm
  - *Bauernendspiele:* Quadratregel, Opposition halten, Schlüsselfelder erobern, Randbauer, Réti-Studie
  - *Turmendspiele:* Lucena (Brückenbau), Philidor (Remis-Verteidigung)

  Bei „gegen die App spielen“ verteidigt bzw. greift die App mit einer eingebauten **Endspiel-Datenbank** an. Sie wird beim ersten
  Öffnen im Gerät berechnet (ein bis wenige Sekunden) und kennt für jede Stellung mit König + Dame, Turm oder Bauer gegen König
  das exakte Ergebnis. Machst du einen Zug, der den Gewinn (oder das Remis) verschenkt, sagt dir die App das sofort,
  und mit **Zug zurück** probierst du es noch einmal. **Tipp** zeigt einen guten Zug, **Zufallsstellung** würfelt bei Dame und Turm
  eine neue Ausgangsstellung. Optional zeigt die App die Bewertung der Datenbank an („Gewinn in höchstens n Zügen“).
  Lehrstellungen (Lucena, Philidor, Réti) gehst du Zug für Zug durch, mit Erklärung zu jedem Zug.
- **Fehler wiederholen.** Falsch gelöste Rätsel und Taktik-Übungen kommen nach **1, 3 und 7 Tagen** automatisch wieder.
  Erst wenn du sie dreimal hintereinander richtig löst, sind sie erledigt. Ein neuer Fehler beginnt wieder bei 1 Tag.
- **Tagesrätsel.** Auf **Heute** gibt es jeden Tag ein Rätsel passend zu deiner Wertung.
- **Statistik.** Neu: Rätsel-Wertung mit Verlauf, Trefferquote pro Motiv, Übungstage in Folge (zählt jedes Training,
  auch Eröffnungen) und geschaffte Endspiele.
- **Importieren.** Unter **Eigene → Importieren** liest die App jetzt auch Übungsdateien mit Rätseln, Taktik-Übungen,
  neuen Motiven und Endspielen. Sie erkennt selbst, ob eine Datei Eröffnungen oder Übungen enthält.
  Zum Ausprobieren liegt `Beispiel-Import Uebungen.json` bei. Importierte Übungen erscheinen in den passenden Bereichen
  und lassen sich unter **Eigene → Importierte Übungen** wieder entfernen.
- **Lernstand-Export** enthält jetzt auch Rätsel-Wertung, Wiederholungen, Endspiel-Fortschritt, Übungstage und importierte Übungen.
- Auf dem Handy lassen sich die Reiter oben seitlich wischen.

## Update von 1.2 auf 1.3 (Schritt für Schritt)

Dein Lernstand liegt im Browser und gehört zur **Adresse** der App. Damit er erhalten bleibt, muss die neue Version
unter **derselben Adresse** laufen wie die alte.

1. **Sichern (zur Sicherheit):** Alte App öffnen → **Statistik → Lernstand exportieren**. Die Datei gut aufheben.
2. **Hochladen:** Den Ordner `app` aus `Version 1.3` an dieselbe Stelle hochladen wie bisher
   (bei Netlify: deine Seite öffnen → **Deploys** → den Ordner `app` in das Feld ziehen).
3. **Öffnen:** Die App auf jedem Gerät einmal öffnen. Oben erscheint „Eine neue Version ist da“ → **Neu laden** tippen.
   Oben links steht dann **v1.3**.
4. **Prüfen:** Unter **Eigene** sind deine eigenen Eröffnungen noch da, unter **Statistik** dein Lernstand.
   Falls doch etwas fehlt: **Statistik → Lernstand importieren** und die Datei aus Schritt 1 wählen.

Die **Einzeldatei** (`Eroeffnungstrainer-Einzeldatei.html`) speichert ihren Lernstand getrennt von der installierten App.
Willst du ihn übernehmen, exportiere ihn in der alten Einzeldatei und importiere ihn in der neuen.

## Zwei Wege, die App zu nutzen

**A) Schnell ausprobieren (Windows, ohne Installation)**
Öffne `Eroeffnungstrainer-Einzeldatei.html` mit Doppelklick im Browser. Alles steckt in dieser einen Datei.
Sie funktioniert auch offline, ist aber keine installierte App.

**B) Als App installieren (Android und Windows)**
Eine PWA muss einmal über eine `https://`-Adresse aufgerufen werden. Danach läuft sie offline.
Dafür lädst du den Ordner `app` einmal kostenlos ins Netz, zum Beispiel so:

1. Gehe auf **app.netlify.com/drop** (kostenloses Konto nötig).
2. Ziehe den kompletten Ordner `app` in das Feld auf der Seite.
3. Du bekommst eine Adresse wie `https://irgendwas.netlify.app`. Die öffnest du auf deinen Geräten.

Alternative: GitHub Pages (Ordnerinhalt in ein Repository hochladen, unter *Settings → Pages* aktivieren).

### Auf Android installieren
1. Öffne die Adresse in **Chrome**.
2. Tippe auf das Menü **⋮** oben rechts.
3. Wähle **App installieren** (bei manchen Geräten: **Zum Startbildschirm hinzufügen**).

### Auf Windows installieren
1. Öffne die Adresse in **Edge** oder **Chrome**.
2. Klicke rechts in der Adressleiste auf das Symbol **App installieren**.
   In Edge geht es auch über **⋯ → Apps → Diese Website als App installieren**.

## Bedienung der neuen Bereiche

- **Rätsel:** „Rätsel lösen“ drücken. Ziehe den besten Zug (antippen oder ziehen). Ist er richtig, antwortet der Gegner
  und du ziehst weiter, bis das Rätsel gelöst ist. Bei einem falschen Zug bekommst du einen Hinweis und versuchst es noch einmal;
  nach zwei Fehlversuchen wird die richtige Figur markiert. **Tipp zeigen** markiert die Figur sofort, **Lösung zeigen** spielt die Lösung vor.
  Am Ende siehst du die Erklärung und deine neue Wertung. Bei Matt-Rätseln zählt im letzten Zug jedes Matt.
  Wandelst du einen Bauern um, fragt die App, in welche Figur.
- **Taktik:** Motiv antippen → Erklärung lesen → Beispiel mit ▶ ansehen → **Jetzt üben**. Die Übungen kommen von leicht nach schwer;
  fällige Wiederholungen zuerst. Taktik-Übungen verändern die Rätsel-Wertung nicht.
- **Endspiele:** Endspiel antippen, Einleitung lesen, losspielen. Du spielst immer die Seite, die am Zug ist.
  Ziel „Remis halten“ ist geschafft, wenn du 15 Züge lang das Remis hältst oder die letzte gegnerische Figur schlägst.
  Ziel „Gewinnen“ ist geschafft bei Matt oder (in Bauernendspielen) wenn der Bauer sicher zur Dame wird.
- **Heute:** Unter „Rätsel, Taktik und Endspiele“ findest du das Tagesrätsel, deine Wertung, fällige Wiederholungen und die Übungstage in Folge.

## Woher die Übungen kommen und wie sie geprüft sind

- Die Rätsel sind teils bekannte Eröffnungsfallen (z. B. Légal-Matt, Elefantenfalle, Kieninger-Falle, Lasker-Falle, Tennison-Falle),
  teils klassische Mattbilder (Anastasia, Boden, Opernmatt, Philidors Vermächtnis …) und teils eigens gebaute Stellungen.
  8 einfache Matt-Aufgaben mit Dame oder Turm wurden mit der Endspiel-Datenbank erzeugt.
- **Jede eingebaute Aufgabe wurde mit dem Prüfskript `werkzeuge/pruefe-uebungen.js` kontrolliert:** Stellung legal, alle Züge legal,
  Matt wirklich erzwungen bzw. Materialgewinn von mindestens 1,5 Bauern, und jeder deiner Züge ist der **einzige** gute Zug
  (Ausnahme: im letzten Zug zählt jedes Matt, gleichwertige Schlusszüge stehen im Feld `alt`). Die Materialprüfung ist eine eigene
  Rechensuche (bis 6 Halbzüge plus Schlagzüge), keine große Engine wie Stockfish. Wenn du magst, kannst du schwere Rätsel zusätzlich
  mit deiner Engine nachprüfen.
- Die Endspiele „gegen die App“ sind mit der Datenbank exakt geprüft. Lucena, Philidor und Réti sind bekannte Lehrbuchstellungen;
  hier sind die Züge auf Legalität geprüft (die Datenbank deckt nur 3 Steine ab).
- Die Schwierigkeitswerte (500–1800) sind geschätzt: nach Länge der Lösung, Art der Taktik und wie versteckt der erste Zug ist.

## Importformat für Übungen (Rätsel, Taktik, Endspiele)

Eine Übungsdatei ist eine `.json`-Datei mit diesem Aufbau. Alle Listen sind freiwillig, es muss aber mindestens eine Übung drin sein.

```json
{
  "format": "eroeffnungstrainer-uebungen",
  "version": 1,
  "name": "Meine Rätsel November",
  "motifs": [
    { "id": "hinlenkung", "name": "Hinlenkung", "explain": "Kurze Erklärung …",
      "example": { "fen": "…", "moves": ["Rh8+", "Kxh8", "Nxf7+"], "explain": "…" } }
  ],
  "puzzles": [
    { "id": "nov-01", "fen": "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1", "moves": ["Re8#"],
      "rating": 600, "motif": "grundreihe", "title": "Grundreihe", "hint": "Der König hat keine Luft.",
      "explain": "Te8 ist matt …", "alt": [] }
  ],
  "tactics": [
    { "id": "nov-t-01", "motif": "gabel", "fen": "…", "moves": ["Nc7+", "Kd7", "Nxa8"], "rating": 800, "hint": "…", "explain": "…" }
  ],
  "endgames": [
    { "id": "nov-e-01", "name": "Turmmatt üben", "group": "Grundmatts", "stufe": "anfaenger",
      "type": "spielen", "goal": "gewinn", "fen": "8/8/4k3/8/3K4/8/7R/8 w - - 0 1",
      "intro": "Text vor dem Start", "explain": "Text nach dem Erfolg" },
    { "id": "nov-e-02", "name": "Lehrstellung", "type": "lehrzug", "goal": "gewinn", "fen": "…",
      "moves": ["Kd6", "Kd8", "e6"], "comments": { "1": "Erklärung zum 1. Zug", "3": "…" }, "intro": "…", "explain": "…" }
  ]
}
```

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `format` | ja | immer `"eroeffnungstrainer-uebungen"` |
| `name` | nein | Name des Pakets. Importierst du eine Datei mit demselben Namen erneut, wird das alte Paket ersetzt |
| `id` | ja | eindeutige Kennung (kleine Buchstaben, Zahlen, Bindestriche); darf es in der App noch nicht geben |
| `fen` | ja | Ausgangsstellung als FEN. **Die Seite am Zug bist du** |
| `moves` | ja (nicht bei `spielen`) | Lösung in englischer Notation (K, Q, R, B, N; Rochade `O-O`): dein Zug, Gegenzug, dein Zug … – ungerade Anzahl, der letzte Zug ist deiner |
| `rating` | nein | Schwierigkeit 300–3000 (Rätsel ohne Angabe: 1200, Taktik: 1000) |
| `motif` | bei Taktik ja | eingebaut: `gabel`, `fesselung`, `spiess`, `abzug`, `doppelangriff`, `grundreihe`, `erstickt`, `ungedeckt`, außerdem `matt`, `ablenkung`, `umwandlung`, `endspiel` – oder ein eigenes aus `motifs` |
| `title`, `hint`, `explain` | nein | Überschrift (wird im Rätselmodus erst nach dem Lösen gezeigt), Tipp bei Fehlern, Erklärung nach dem Lösen |
| `alt` | nein | weitere Züge, die im **letzten** Zug ebenfalls als richtig gelten (gleichwertige Schlagzüge) |
| `motifs` | nein | neue Motive mit `id`, `name`, `explain` und optional `example` (`fen`, `moves`, `explain`) |
| `type` | Endspiel: ja | `"spielen"` (gegen die App, nur König + Dame/Turm/Bauer gegen König) oder `"lehrzug"` (feste Zugfolge) |
| `goal` | Endspiel: ja | `"gewinn"` oder `"remis"` |
| `group`, `stufe`, `intro`, `comments` | nein | Gruppe in der Liste, `anfaenger`/`fortgeschritten`/`profi`, Einleitung, Erklärungen pro Halbzug (1 = dein erster Zug) |

Die App prüft beim Import jede Stellung und jeden Zug. Fehlerhafte Einträge werden übersprungen, und du siehst, welche und warum.
Die inhaltliche Prüfung (eindeutige Lösung, wirklich Matt oder Materialgewinn) macht das Prüfskript:

```
node werkzeuge/pruefe-uebungen.js "Meine Rätsel.json" --details
```

Es braucht nur Node.js und den Ordner `app` daneben. „Keine Fehler gefunden“ heißt: Die Datei ist importfertig.
Am einfachsten lässt du solche Dateien von Claude mit **/eroeffnung** erstellen (der Skill kann jetzt auch Rätsel, Taktik und Endspiele).

## Werkzeuge im Ordner `werkzeuge`

- `pruefe-uebungen.js` – prüft Übungsdateien (siehe oben).
- `lichess-raetsel.js` und `Lichess-Raetsel-erstellen.bat` – erstellen eine Importdatei aus der Lichess-Rätseldatenbank (siehe oben).
- `einzeldatei-bauen.js` – baut `Eroeffnungstrainer-Einzeldatei.html` neu aus dem Ordner `app`: `node werkzeuge/einzeldatei-bauen.js`

## Neu in 1.2 (zur Erinnerung)

- **Stufen: Anfänger, Fortgeschritten, Profi.** Jede Eröffnung hat einen Punktwert von 0 bis 100:
  - *Merkschwierigkeit* (bis 50 Punkte): 50 % Anzahl eigener Züge, 20 % Länge der längsten Variante, 30 % Schärfe (1–5).
  - *Seltenheit* (bis 50 Punkte): aus der Häufigkeit auf Amateurniveau (1 = selten … 5 = sehr häufig); je seltener, desto mehr Punkte.
  - Unter 40 Punkten: Anfänger · 40–59: Fortgeschritten · ab 60: Profi.
  In der Theorie-Liste filterst und sortierst du nach Stufe, im Training wählst du eine Stufe aus.
  In der Ansicht einer Eröffnung kannst du die Stufe ändern („zurücksetzen“ stellt die berechnete wieder her).
  Eigene und importierte Eröffnungen werden mit derselben Formel eingestuft (Schärfe und Häufigkeit sind dann 3, wenn nichts angegeben ist).
- **Eröffnungen importieren.** Unter **Eigene → Eröffnungen importieren** wählst du eine `.json`-Datei oder fügst ihren Text ein.
  Vor dem Import prüft die App jeden Zug, die Regel „ein eigener Zug pro Stellung“ und die Pflichtfelder.
  Bei Fehlern wird nichts importiert, und du siehst Eröffnung, Variante und Zugnummer.
  Gibt es eine Eröffnung schon, wählst du „Ersetzen“ oder „Als Kopie importieren“.
  Zum Ausprobieren liegt `Beispiel-Import Italienisch.json` bei.
- **Eröffnungen erweitern.** In der Theorie-Ansicht jeder eingebauten Eröffnung gibt es den Knopf **Erweitern**.
  Eingebaute Züge sind gesperrt, du hängst eigene Züge an oder fügst neue Gegnerzüge samt deiner besten Antwort hinzu
  (zum Beispiel aus einer Engine-Analyse) und schreibst optional einen Warum-Satz dazu.
  Deine Ergänzungen sind grün markiert, einzeln löschbar und werden getrennt gespeichert:
  Sie bleiben bei Updates der App-Daten und bei Importen erhalten. Verlängerte Varianten behalten ihren Namen
  und ihren Lernstand, neue Abzweigungen heißen „Ergänzung: Mit …“. Bei eigenen und importierten Eröffnungen heißt der Knopf **Bearbeiten**.
- **Lernstand-Export** enthält jetzt auch Stufen-Änderungen, importierte Eröffnungen und Ergänzungen.

## Neu in 1.1

- **Weniger, aber bessere Eröffnungen.** Statt 30 gibt es jetzt 10 Eröffnungen, ausgewählt nach dem Erfolg auf
  Amateurniveau (Auswertung von 49,8 Mio. Lichess-Partien, Wertungsbänder 1000 und 1400, The Opening Club, Mai 2026):
  - **Weiß:** Schottisch, Damengambit, Königsgambit, Londoner System, Spanisch
  - **Schwarz gegen 1.e4:** Sizilianisch (Najdorf-System), Caro-Kann, Französisch
  - **Schwarz gegen 1.d4:** Nimzowitsch-/Damenindisch, Slawisch
  Jede Eröffnung hat 5 Varianten und zu jedem eigenen Zug einen Warum-Satz.
- **Haupt- und Nebenvarianten.** Häufige Gegnerantworten sind als „Haupt“ markiert und kommen im Training öfter dran.
- **Heute trainieren.** Ein Knopf auf dem Startbildschirm stellt die Tageseinheit zusammen: fällige Varianten
  (zuletzt fehlerhafte zuerst), neue Hauptvarianten und eine Falle. An der Stelle, an der du zuletzt
  danebengegriffen hast, erscheint ein Warnhinweis.
- **Fallen-Modus.** Der Gegner macht einen typischen Amateurfehler, du findest den Zug, der ihn bestraft.
  Alle Fallen sind mit einer Rechensuche geprüft.
- **Gegenseite.** Du spielst die andere Farbe gegen eine Eröffnung und übst die beste Reaktion.
  Die empfohlene Antwort zählt als richtig, andere Varianten werden mit Hinweis akzeptiert.
  Nach jedem Zug siehst du die Idee und ob es eine Haupt- oder Nebenvariante ist. Das Brett lässt sich überall drehen (⇅).
- **Eigene Eröffnungen.** Unter **Eigene** ziehst du die Züge auf dem Brett, zweigst an Gegnerzügen Varianten ab,
  ergänzt auf Wunsch Warum-Sätze und speicherst. Eigene Eröffnungen erscheinen in Theorie und Training
  und werden genauso wiederholt.
- **Lernstand sichern.** Export und Import enthalten jetzt auch deine eigenen Eröffnungen.
  Ein Lernstand aus Version 1.0 lässt sich importieren; Einträge zu Eröffnungen, die es nicht mehr gibt, werden still verworfen.

## Bedienung der Eröffnungs-Bereiche

- **Heute:** „Heute trainieren“ drücken und die Aufgaben nacheinander lösen. Darunter kommst du direkt zu
  freiem Training, Fallen und Gegenseite.
- **Theorie:** Eröffnung wählen, mit ▶ / ◀ durch die Züge gehen (am PC auch mit den Pfeiltasten).
  An Verzweigungen wählst du die Antwort des Gegners. Von hier startest du auch „Gegen diese Eröffnung üben“ und „Fallen üben“.
- **Training:** *Zufall*, *Gezielt*, *Gegenseite* oder *Fallen* wählen. Ziehe per Antippen (Figur, dann Zielfeld)
  oder per Ziehen. Bei einem Fehler zeigt ein Pfeil den richtigen Zug plus Begründung.
  Fehlerhafte Aufgaben kommen sofort wieder dran, fehlerfreie erst nach 4 h, 1 Tag, 3 Tagen, 1 Woche …
- **Eigene:** „Neue Eröffnung eintragen“, Namen und Farbe wählen, Züge ziehen. Für eine Variante zu einem
  Gegnerzug zurückspringen und dort eine andere Gegnerantwort ziehen. Für deine Seite gibt es pro Stellung
  nur einen richtigen Zug; „Zug löschen“ entfernt einen Zug samt allem danach.
- **Statistik:** Eine Variante „sitzt“, wenn du sie zweimal hintereinander fehlerfrei gespielt hast.

## Hinweise zu den Daten

- Die Auswahl der Eröffnungen beruht auf der genannten Auswertung der Lichess-Datenbank. Die einzelnen Züge
  stammen aus der Eröffnungstheorie und sind auf Legalität geprüft, aber **nicht einzeln** mit dem
  Lichess-Eröffnungsexplorer abgeglichen (der war beim Erstellen nur mit Konto erreichbar). Jede Variante
  trägt deshalb in `openings.json` das Feld `"dbChecked": false`.
- Die „empfohlene Antwort“ im Gegenseite-Modus ist die theoretische Hauptantwort (Feld `"rec": true`),
  nicht aus einer Statistik berechnet.

## Importformat für Eröffnungen

Eine Importdatei enthält eine oder mehrere Eröffnungen, am besten so:

```json
{
  "openings": [
    {
      "id": "italienisch",
      "name": "Italienische Partie",
      "side": "w",
      "eco": "C50–C54",
      "group": "1.e4 e5",
      "idea": "Worum es geht (1–3 Sätze).",
      "schaerfe": 2,
      "haeufigkeit": 5,
      "stufe": "anfaenger",
      "lines": [
        {
          "name": "Giuoco Pianissimo (3…Lc5)",
          "freq": "haupt",
          "rec": true,
          "dbChecked": false,
          "moves": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3"],
          "comments": { "1": "Besetzt das Zentrum.", "3": "Greift e5 an.", "5": "Zielt auf f7.", "7": "Bereitet d4 vor." }
        }
      ],
      "traps": [
        { "name": "Légals Matt", "moves": ["e4", "…", "Bh5"], "solution": ["Nxe5", "Bxd1", "Bxf7+", "Ke7", "Nd5#"], "explain": "…" }
      ]
    }
  ]
}
```

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `name` | ja | Name der Eröffnung |
| `side` | ja | `"w"` = du spielst Weiß, `"b"` = du spielst Schwarz |
| `lines` | ja | Varianten; jede mit `name` (eindeutig) und `moves` (englische Notation: K, Q, R, B, N; Rochade `O-O`) |
| `comments` | nein | Warum-Sätze; Schlüssel = Halbzug-Nummer (1 = erster weißer Zug) |
| `freq` | nein | `"haupt"` oder `"neben"`; Hauptvarianten kommen öfter dran |
| `rec` | nein | `true` bei der Variante, die im Gegenseite-Modus als beste Antwort gilt |
| `traps` | nein | Fallen: `moves` endet mit dem Fehler des Gegners, `solution` abwechselnd dein Zug und die Antwort |
| `schaerfe`, `haeufigkeit` | nein | je 1–5, für den Punktwert |
| `stufe` | nein | `"anfaenger"`, `"fortgeschritten"` oder `"profi"`; fehlt sie, rechnet die App |
| `id`, `eco`, `group`, `idea`, `dbChecked` | nein | Kennung, ECO-Code, Gruppe, Beschreibung, gegen Datenbank geprüft ja/nein |

Wichtig: Für deine Seite darf es in jeder Stellung nur **einen** Zug geben. Verzweigungen gibt es nur bei Gegnerzügen.

## Eröffnungen in der Datei erweitern

Die Daten stehen in `openings.json`. Neu in 1.1 sind die Felder `freq` (`"haupt"`/`"neben"`), `rec`,
`score`, `traps` und `dbChecked`:

```json
{
  "id": "schottisch", "name": "Schottische Partie", "side": "w", "eco": "C44–C45", "group": "1.e4 e5",
  "idea": "Kurze Erklärung …", "score": "Weiß-Score …",
  "lines": [
    { "name": "Klassische Variante (4…Lc5)", "freq": "haupt", "rec": true, "dbChecked": false,
      "moves": ["e4", "e5", "Nf3", "Nc6"], "comments": { "3": "Kommentar zum 3. Halbzug" } }
  ],
  "traps": [
    { "name": "…", "moves": ["e4", "…", "Fehlerzug"], "solution": ["dein Zug", "Antwort", "dein Zug"], "explain": "…" }
  ]
}
```

- `moves`: englische Notation (K, Q, R, B, N; Rochade `O-O`). Angezeigt wird automatisch deutsch.
- An jeder Stellung darf es für deine Seite nur **einen** richtigen Zug geben. Verzweigungen nur bei Gegnerzügen.
- Einfacher geht es über den Bereich **Eigene** direkt in der App.

Nach einer Änderung in `sw.js` die Zeile `const VERSION = 'v1.3.1'` hochzählen und neu hochladen.
Die Einzeldatei-Version enthält die Daten fest eingebaut; Änderungen an `openings.json` oder `uebungen.json` wirken dort erst, wenn du sie neu baust (`node werkzeuge/einzeldatei-bauen.js`).
