# pageNameExport

Ein Adobe InDesign ExtendScript (`.jsx`), das Dokumentseiten als JPEG oder PNG exportiert und dabei den Dateinamen jeder Seite aus einem Textrahmen mit dem Objektformat **"pagename"** übernimmt.

## Funktionsweise

1. Beim Start prüft das Script, ob ein Dokument geöffnet ist.
2. Es öffnet einen Dialog zur Auswahl des Zielordners für die exportierten Dateien.
3. Es fragt ab, welche Seiten exportiert werden sollen, bietet ein Textfeld für einen optionalen Dateiprefix, ein Dropdown zur Wahl des Export-Formats (JPEG oder PNG) sowie eine Checkbox an, um den Zielordner nach dem Export automatisch zu öffnen.
4. Falls vorhanden und sichtbar, wird die Ebene **"pagename"** vor dem Export ausgeblendet (damit die Namens-Textrahmen nicht mit exportiert werden).
5. Für jede zu exportierende Seite wird nach einem Textrahmen mit dem Objektformat **"pagename"** gesucht. Dessen Textinhalt wird als Dateiname verwendet (z. B. `Titelseite.jpg`/`Titelseite.png`). Wird kein solcher Textrahmen gefunden, wird ersatzweise `Seite_<Nummer>` verwendet.
6. Jede Seite wird einzeln im gewählten Format in den Zielordner exportiert. Das Script setzt dabei nur den Seitenbereich; Qualität, Auflösung, Farbraum usw. werden **nicht** überschrieben, sondern aus dem letzten manuellen Export (`Datei > Exportieren...`) übernommen, da InDesign diese Einstellungen pro Format in den Programm-Preferences speichert.
7. Am Ende erscheint eine Abschlussmeldung; optional wird der Zielordner geöffnet.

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

Prefix und Pagename werden automatisch bereinigt: Zeichen, die in Windows-/macOS-Dateinamen nicht erlaubt sind (`\ / : * ? " < > |`), sowie Zeilenumbrüche (z. B. ein Absatzumbruch, der im Textinhalt des Rahmens steckt) werden entfernt. Ist der bereinigte Pagename leer, greift der Fallback `Seite_<Seitennummer>`.

## Fehlerbehandlung

- Schlägt der Export einer einzelnen Seite fehl (z. B. wegen ungültiger Zeichen im Dateinamen), erscheint eine Fehlermeldung mit der betroffenen Seitenzahl, und das Script fährt mit der nächsten Seite fort.
- Seitenzahlen außerhalb des gültigen Bereichs werden beim Export übersprungen.

### Fehler -29 / "Uncaught exception" bei `doc.exportFile`

Erscheint statt der normalen Fehlermeldung des Scripts der native InDesign-Dialog "JavaScript Fehler! Fehlernummer: -29" direkt bei der Zeile mit `doc.exportFile(...)`, liegt das an einem Fehler auf Ebene der InDesign-Rendering-Engine selbst (nicht an JavaScript) – dieser kann vom `try/catch` des Scripts grundsätzlich nicht abgefangen werden, egal wie das Script aufgebaut ist.

Mögliche Ursachen und Abhilfen:

- **Mehrere `doc.exportFile`-Aufrufe direkt hintereinander in derselben Scriptausführung.** Das ist die häufigste Ursache: Die erste Seite wird erfolgreich exportiert, jeder weitere Export in derselben Schleife bricht unabhängig vom Seiteninhalt mit Fehler -29 ab, weil InDesigns interne Export-Engine zwischen zwei Aufrufen Zeit zum "Freigeben" braucht. Das Script fügt deshalb vor jedem Export eine kurze Pause (`$.sleep(300)`) ein, um der Engine diese Zeit zu geben.
- **Seite ist beim Export nicht die aktive Seite im Dokumentfenster.** Das Script setzt die aktive Seite deshalb vor jedem Export explizit auf die aktuell exportierte Seite.
- **Fehlender/beschädigter Verweis (Link) oder eine fehlende Schriftart auf der betroffenen Seite**, der nur beim Rastern für den Export auffällt. Prüfen über `Fenster > Hilfsprogramme > Verknüpfungen` bzw. `Schrift > Schriften suchen`.
- **Zielordner ist ein Cloud-Sync-Ordner (OneDrive, Dropbox, Netzlaufwerk)** und sperrt die Datei kurzzeitig. Testweise in einen lokalen Ordner (z. B. `C:\Temp`) exportieren.
- **Zu langer Gesamtpfad** (Ordner + Prefix + Pagename + Dateiendung), unter Windows liegt das Limit bei ca. 260 Zeichen.

Zur Eingrenzung hilft ein manueller Test: dieselbe Seite einmal ohne Script über `Datei > Exportieren... > JPEG` exportieren. Tritt der Fehler -29 auch dabei auf, liegt es am Dokument/der Umgebung und nicht am Script.

Hilft die Pause von 300ms nicht zuverlässig, kann der Wert im Script (`$.sleep(300);`) erhöht werden (z. B. auf 500–1000).

## Exporteinstellungen

- Format: wählbar zwischen **JPEG** und **PNG** (Dropdown im Dialog).
- Qualität, Auflösung, Farbraum usw.: Das Script überschreibt diese Werte nicht, sondern übernimmt die aktuellen InDesign-Programmeinstellungen (`app.jpegExportPreferences` bzw. `app.pngExportPreferences`), also die Werte aus dem zuletzt manuell über `Datei > Exportieren...` durchgeführten Export im jeweiligen Format.
- Soll eine bestimmte Qualität/Auflösung verwendet werden, einmal manuell mit den gewünschten Einstellungen im jeweiligen Format exportieren – das Script übernimmt diese danach automatisch für alle folgenden Script-Exporte in diesem Format.
