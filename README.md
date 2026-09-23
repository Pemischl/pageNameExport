# pageNameExport

Ein Adobe InDesign ExtendScript (`.jsx`), das Dokumentseiten als JPEGs exportiert und dabei den Dateinamen jeder Seite aus einem Textrahmen mit dem Objektformat **"pagename"** übernimmt.

## Funktionsweise

1. Beim Start prüft das Script, ob ein Dokument geöffnet ist.
2. Es öffnet einen Dialog zur Auswahl des Zielordners für die exportierten JPEGs.
3. Es fragt ab, welche Seiten exportiert werden sollen, bietet ein Textfeld für einen optionalen Dateiprefix und eine Checkbox an, um den Zielordner nach dem Export automatisch zu öffnen.
4. Falls vorhanden und sichtbar, wird die Ebene **"pagename"** vor dem Export ausgeblendet (damit die Namens-Textrahmen nicht mit exportiert werden).
5. Für jede zu exportierende Seite wird nach einem Textrahmen mit dem Objektformat **"pagename"** gesucht. Dessen Textinhalt wird als Dateiname verwendet (z. B. `Titelseite.jpg`). Wird kein solcher Textrahmen gefunden, wird ersatzweise `Seite_<Nummer>.jpg` verwendet.
6. Jede Seite wird einzeln als JPEG (Auflösung 72 dpi, Qualität "Hoch") in den gewählten Ordner exportiert.
7. Am Ende erscheint eine Abschlussmeldung; optional wird der Zielordner geöffnet.

## Voraussetzungen

- Adobe InDesign (ExtendScript-fähige Version, z. B. CC).
- Im Dokument muss ein **Objektformat mit dem Namen `pagename`** existieren.
- Jede zu exportierende Seite sollte einen Textrahmen enthalten, dem dieses Objektformat zugewiesen ist. Der Textinhalt dieses Rahmens bestimmt den Export-Dateinamen (ohne Dateiendung, `.jpg` wird automatisch angehängt).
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
3. Zielordner für die JPEGs auswählen.
4. Im Dialog die zu exportierenden Seiten angeben:
   - `1-3,6,9` → exportiert Seite 1 bis 3, Seite 6 und Seite 9.
   - `3-` → exportiert alle Seiten ab Seite 3 bis zur letzten Seite.
   - Leeres Feld → exportiert alle Seiten.
5. Optional im Feld **"Filename prefix"** einen Prefix eintragen, der jedem exportierten Dateinamen vorangestellt wird (z. B. `Kunde_` → `Kunde_Titelseite.jpg`). Leer lassen, um ohne Prefix zu exportieren.
6. Optional: Checkbox **"Open folder after export"** aktiviert lassen, um den Zielordner nach Abschluss automatisch zu öffnen.
7. Auf OK klicken. Das Script exportiert die gewählten Seiten und zeigt am Ende eine Bestätigung an.

## Exportfilenamen

Der Dateiname jeder exportierten JPEG-Datei setzt sich aus dem optionalen Prefix und dem Textinhalt des ersten Textrahmens auf der jeweiligen Seite zusammen, dem das Objektformat `pagename` zugewiesen ist. Enthält eine Seite keinen solchen Textrahmen, wird als Fallback `Seite_<Seitennummer>.jpg` verwendet (mit Prefix entsprechend `<Prefix>Seite_<Seitennummer>.jpg`).

## Fehlerbehandlung

- Schlägt der Export einer einzelnen Seite fehl (z. B. wegen ungültiger Zeichen im Dateinamen), erscheint eine Fehlermeldung mit der betroffenen Seitenzahl, und das Script fährt mit der nächsten Seite fort.
- Seitenzahlen außerhalb des gültigen Bereichs werden beim Export übersprungen.

## Exporteinstellungen

- Format: JPEG
- Auflösung: 72 dpi
- Qualität: Hoch (`JPEGOptionsQuality.HIGH`)
