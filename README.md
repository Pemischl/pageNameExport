# pageNameExport

Ein Adobe InDesign ExtendScript (`.jsx`), das Dokumentseiten als JPEG oder PNG exportiert und dabei den Dateinamen jeder Seite aus einem Textrahmen mit dem Objektformat **"pagename"** übernimmt.

## Funktionsweise

1. Beim Start prüft das Script, ob ein Dokument geöffnet ist.
2. Es öffnet einen Dialog zur Auswahl des Zielordners für die exportierten Dateien.
3. Es fragt ab, welche Seiten exportiert werden sollen, bietet ein Textfeld für einen optionalen Dateiprefix, ein Dropdown zur Wahl des Export-Formats (JPEG oder PNG) sowie eine Checkbox an, um den Zielordner nach dem Export automatisch zu öffnen.
4. Falls vorhanden und sichtbar, wird die Ebene **"pagename"** vor dem Export ausgeblendet (damit die Namens-Textrahmen nicht mit exportiert werden).
5. Während des Exports zeigt das Script ein kleines Fortschrittsfenster mit Fortschrittsbalken und der aktuell exportierten Seite/Dateiname.
6. Für jede zu exportierende Seite wird nach einem Textrahmen mit dem Objektformat **"pagename"** gesucht. Dessen Textinhalt wird als Dateiname verwendet (z. B. `Titelseite.jpg`/`Titelseite.png`). Wird kein solcher Textrahmen gefunden, wird ersatzweise `Seite_<Nummer>` verwendet. Ergibt sich für mehrere Seiten derselbe Dateiname, wird er automatisch um `_2`, `_3`, … eindeutig gemacht, damit sich Seiten nicht gegenseitig überschreiben.
7. Jede Seite wird zunächst unter einem eindeutigen temporären Dateinamen exportiert und danach auf den endgültigen Dateinamen umbenannt (siehe [Exportablauf](#exportablauf)). Das Script setzt dabei nur den Seitenbereich (anhand der absoluten Seitenposition, siehe unten); Qualität, Auflösung, Farbraum usw. werden **nicht** überschrieben, sondern aus dem letzten manuellen Export (`Datei > Exportieren...`) übernommen, da InDesign diese Einstellungen pro Format in den Programm-Preferences speichert.
8. Während des Exports werden InDesign-eigene Dialoge (z. B. fehlende Schriften/Links) unterdrückt, damit sie den Scriptlauf nicht unterbrechen; danach wird die ursprüngliche Einstellung wiederhergestellt.
9. Am Ende erscheint – falls Fehler aufgetreten sind – eine Sammelmeldung mit allen betroffenen Seiten, danach eine Abschlussmeldung; optional wird der Zielordner geöffnet.

## Voraussetzungen

- Adobe InDesign (ExtendScript-fähige Version, z. B. CC).
- Im Dokument muss ein **Objektformat mit dem Namen `pagename`** existieren.
- Jede zu exportierende Seite sollte einen Textrahmen enthalten, dem dieses Objektformat zugewiesen ist. Der Textinhalt dieses Rahmens bestimmt den Export-Dateinamen (ohne Dateiendung, `.jpg` bzw. `.png` wird je nach gewähltem Format automatisch angehängt).
- Empfehlenswert: Diesen Textrahmen auf einer eigenen Ebene namens `pagename` platzieren – das Script blendet diese Ebene vor dem Export automatisch aus, damit sie nicht mit exportiert wird.

## Installation

1. Datei [`pageNameExport.jsx`](./pageNameExport.jsx) herunterladen.
2. In den InDesign-Skripte-Ordner kopieren:
   - **Windows:** `%APPDATA%\Adobe\InDesign\Version <XX>\<Sprache>\Scripts\Scripts Panel`
   - **macOS:** `~/Library/Preferences/Adobe InDesign/Version <XX>/<Sprache>/Scripts/Scripts Panel`
3. InDesign neu starten oder das Skripte-Bedienfeld (`Fenster > Werkzeuge/Dienstprogramme > Skripte`) aktualisieren.

## Verwendung

1. Dokument in InDesign öffnen.
2. Skripte-Bedienfeld öffnen (`Fenster > Werkzeuge/Dienstprogramme > Skripte`) und `pageNameExport.jsx` doppelklicken.
3. Zielordner für die exportierten Dateien auswählen.
4. Im Dialog die zu exportierenden Seiten angeben:
   - `1-3,6,9` → exportiert Seite 1 bis 3, Seite 6 und Seite 9.
   - `3-` → exportiert alle Seiten ab Seite 3 bis zur letzten Seite.
   - Leeres Feld → exportiert alle Seiten.
5. Optional im Feld **"Filename prefix"** einen Prefix eintragen, der jedem exportierten Dateinamen vorangestellt wird (z. B. `Kunde_` → `Kunde_Titelseite.jpg`). Leer lassen, um ohne Prefix zu exportieren.
6. Im Dropdown **"Export format"** zwischen **JPEG** und **PNG** wählen.
7. Optional: Checkbox **"Open folder after export"** aktiviert lassen, um den Zielordner nach Abschluss automatisch zu öffnen.
8. Auf OK klicken. Das Script exportiert die gewählten Seiten und zeigt am Ende eine Bestätigung an.

## Exportfilenamen

Der Dateiname jeder exportierten Datei setzt sich aus dem optionalen Prefix und dem Textinhalt des ersten Textrahmens auf der jeweiligen Seite zusammen, dem das Objektformat `pagename` zugewiesen ist. Enthält eine Seite keinen solchen Textrahmen, wird als Fallback `Seite_<Seitennummer>` verwendet (mit Prefix entsprechend `<Prefix>Seite_<Seitennummer>`). Die Dateiendung (`.jpg` oder `.png`) richtet sich nach dem im Dialog gewählten Format.

Prefix und Pagename werden automatisch bereinigt: Zeichen, die in Windows-/macOS-Dateinamen nicht erlaubt sind (`\ / : * ? " < > |`), unsichtbare Steuerzeichen sowie Zeilenumbrüche (z. B. ein Absatzumbruch oder ein erzwungener Zeilenumbruch, der im Textinhalt des Rahmens steckt) werden entfernt. Ist der bereinigte Pagename leer, greift der Fallback `Seite_<Seitennummer>`.

Erzeugen mehrere Seiten denselben bereinigten Dateinamen (z. B. zwei Seiten mit identischem `pagename`-Text), wird ab der zweiten Seite automatisch `_2`, `_3`, … angehängt, statt die zuvor exportierte Datei zu überschreiben.

## Exportablauf

Jede Seite wird zunächst unter einem eindeutigen temporären Namen (`~idexport_<Zeitstempel>_<Index>.jpg`/`.png`) im Zielordner exportiert. Erst danach wird diese temporäre Datei auf den endgültigen Dateinamen umbenannt (eine evtl. bereits vorhandene Datei mit diesem Namen wird vorher gelöscht). Dieser Umweg vermeidet, dass InDesign direkt in eine gerade erst geschriebene oder durch ein anderes Programm (Virenscanner, Explorer-Vorschau, Cloud-Sync) kurzzeitig gesperrte Datei schreiben muss.

Die zu exportierende Seite wird dem Export über ihre **absolute Seitenposition** (`"+<Seitenzahl>"`, z. B. `"+3"`) mitgeteilt statt über den Seitennamen. Das macht den Export unabhängig von benutzerdefinierten Abschnitten/Seitennummerierungen, bei denen der Seitenname (z. B. `A-1`) nicht der tatsächlichen Position entspricht.

## Fehlerbehandlung

- Schlägt der Export oder das Umbenennen einer einzelnen Seite fehl, wird dies gesammelt und am Ende in einer einzigen Meldung mit allen betroffenen Seiten angezeigt; das Script fährt mit den übrigen Seiten fort.
- Seitenzahlen außerhalb des gültigen Bereichs werden beim Export übersprungen.
- Während des Exports werden InDesigns eigene Rückfrage-/Warnmeldungen unterdrückt (`app.scriptPreferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT`), da ein aufpoppender Dialog mitten im Scriptlauf selbst zu einem nicht abfangbaren Engine-Fehler führen kann. Die ursprüngliche Einstellung wird nach dem Export wiederhergestellt.

### Fehler -29 / "Uncaught exception" bei `doc.exportFile`

Erscheint statt der normalen Fehlermeldung des Scripts der native InDesign-Dialog "JavaScript Fehler! Fehlernummer: -29" direkt bei der Zeile mit `doc.exportFile(...)`, liegt das an einem Fehler auf Ebene der InDesign-Rendering-Engine selbst (nicht an JavaScript) – dieser kann vom `try/catch` des Scripts grundsätzlich nicht abgefangen werden, egal wie das Script aufgebaut ist.

Das typische Muster "erste Seite klappt, jede weitere bricht unabhängig vom Seiteninhalt ab" wird durch folgende Maßnahmen im Script adressiert:

- **Unterdrückte Dialoge** während des Exports (siehe oben) – ein von InDesign selbst ausgelöster Dialog (z. B. wegen fehlender Schrift) mitten im Scriptlauf ist eine häufige Ursache für genau diesen Fehler.
- **Export über temporäre Datei + Umbenennen** statt direkt in den Zielnamen zu schreiben (siehe [Exportablauf](#exportablauf)).
- **Adressierung über die absolute Seitenposition** (`"+N"`) statt über den (ggf. mehrdeutigen) Seitennamen.

Tritt der Fehler dennoch auf, helfen folgende weitere Prüfungen:

- **Fehlender/beschädigter Verweis (Link) oder eine fehlende Schriftart auf der betroffenen Seite**, der nur beim Rastern für den Export auffällt. Prüfen über `Fenster > Hilfsprogramme > Verknüpfungen` bzw. `Schrift > Schriften suchen`.
- **Zielordner ist ein Cloud-Sync-Ordner (OneDrive, Dropbox, Netzlaufwerk)** und sperrt die Datei kurzzeitig. Testweise in einen lokalen Ordner (z. B. `C:\Temp`) exportieren.
- **Zu langer Gesamtpfad** (Ordner + Prefix + Pagename + Dateiendung), unter Windows liegt das Limit bei ca. 260 Zeichen.

Zur Eingrenzung hilft ein manueller Test: dieselbe Seite einmal ohne Script über `Datei > Exportieren...` exportieren. Tritt der Fehler -29 auch dabei auf, liegt es am Dokument/der Umgebung und nicht am Script.

### Debug-Logging

Im Script ist ein optionales Datei-Logging vorbereitet, standardmäßig aber deaktiviert (die `log()`-Funktion ist ein No-op). Zum Debuggen kann der auskommentierte Block am Scriptanfang (unterhalb von `// --- Debug log: ...`) einkommentiert werden; er schreibt dann bei jedem Schritt eine Zeile (Dokumentname, gewählte Seiten, Format, pro Seite die verwendete `pageString`, die JPEG-Preferences, Erfolg/Fehler von `exportFile` usw.) fortlaufend nach `%TEMP%/pageNameExport.log` (bzw. das Äquivalent unter macOS), damit der Ablauf auch nach einem Absturz nachvollziehbar bleibt.

## Exporteinstellungen

- Format: wählbar zwischen **JPEG** und **PNG** (Dropdown im Dialog).
- Qualität, Auflösung, Farbraum usw.: Das Script überschreibt diese Werte nicht, sondern übernimmt die aktuellen InDesign-Programmeinstellungen (`app.jpegExportPreferences` bzw. `app.pngExportPreferences`), also die Werte aus dem zuletzt manuell über `Datei > Exportieren...` durchgeführten Export im jeweiligen Format.
- Soll eine bestimmte Qualität/Auflösung verwendet werden, einmal manuell mit den gewünschten Einstellungen im jeweiligen Format exportieren – das Script übernimmt diese danach automatisch für alle folgenden Script-Exporte in diesem Format.
