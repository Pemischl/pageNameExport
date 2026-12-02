(function () {
    /*
    Usage Instructions:
    1. Open an InDesign document.
    2. Run this script.
    3. Select a folder where the exported JPEGs will be saved.
    4. Enter the pages to export in the prompt:
       - Example inputs:
         - "1-3,6,9" → Exports pages 1 to 3, page 6, and page 9.
         - "3-" → Exports all pages from page 3 to the last page.
         - "" (empty input) → Exports all pages.
    5. The script will hide the "pagename" layer if visible before exporting.
    6. Each page is saved as a JPEG or PNG with a filename from the text frame using the "pagename" object style.
    7. The export name for each page must be specified inside a text frame on the "pagename" layer.
    8. Optionally enter a filename prefix that is prepended to every exported filename.
    9. Choose the export format (JPEG or PNG). Quality/resolution settings are NOT overridden by
       this script - whatever was used in InDesign's own last manual export (File > Export) is reused.
    10. You can enable "Open folder after export" to automatically open the export folder after the process is completed.
    */

    // --- Debug log: each line is flushed immediately so it survives a crash ---
    // (deaktiviert - zum Debuggen wieder einkommentieren)
    /*
    var logFile = new File(Folder.temp.fsName + "/pageNameExport.log");
    logFile.encoding = "UTF-8";
    logFile.open("w");
    logFile.close();
    function log(msg) {
        var line = new Date().toTimeString().substr(0, 8) + "  " + msg;
        $.writeln(line);
        logFile.open("a");
        logFile.writeln(line);
        logFile.close();
    }
    log("Start. InDesign " + app.version + ", Script-Version " + app.scriptPreferences.version);
    */
    function log(msg) {} // No-op, solange das Logging deaktiviert ist

    if (app.documents.length === 0) {
        alert("Bitte ein Dokument öffnen, um das Script auszuführen.");
        return;
    }

    var doc = app.activeDocument;
    var exportFolder = Folder.selectDialog("Wähle einen Ordner zum Speichern der exportierten JPEGs");
    if (exportFolder === null) {
        return;
    }

    var currentPageNumber = doc.layoutWindows[0].activePage.documentOffset + 1;

    var dialog = app.dialogs.add({name: "Export Options"});
    with (dialog.dialogColumns.add()) {
        staticTexts.add({staticLabel: "Pages to export (e.g. 1-3,6,9 or 3-). Leave empty to export all."});
        staticTexts.add({staticLabel: "Example inputs:"});
        staticTexts.add({staticLabel: "  - '1-3,6,9' → Exports pages 1 to 3, page 6, and page 9."});
        staticTexts.add({staticLabel: "  - '3-' → Exports all pages from page 3 to the last page."});
        staticTexts.add({staticLabel: "  - '' (empty input) → Exports all pages."});
        var pageInputField = textEditboxes.add({editContents: currentPageNumber.toString(), minWidth: 200});
        staticTexts.add({staticLabel: "Filename prefix (optional):"});
        var prefixInputField = textEditboxes.add({editContents: "", minWidth: 200});
        staticTexts.add({staticLabel: "Export format:"});
        var formatDropdown = dropdowns.add({stringList: ["JPEG", "PNG"], selectedIndex: 0, minWidth: 200});
        var openFolderCheckbox = checkboxControls.add({checkedState: true, staticLabel: "Open folder after export"});
    }
    var dialogResult = dialog.show();
    var pageInput = "";
    var filePrefix = "";
    var openFolder = false;
    var exportAsPng = false;

    if (dialogResult) {
        pageInput = pageInputField.editContents;
        filePrefix = prefixInputField.editContents;
        exportAsPng = (formatDropdown.selectedIndex === 1);
        openFolder = openFolderCheckbox.checkedState;
        dialog.destroy();
    } else {
        dialog.destroy();
        return;
    }

    var pagesToExport = [];

    if (!pageInput) {
        for (var i = 1; i <= doc.pages.length; i++) {
            pagesToExport.push(i);
        }
    } else {
        var ranges = pageInput.split(",");
        for (var r = 0; r < ranges.length; r++) {
            var range = ranges[r].split("-");
            if (range.length === 2) {
                var start = parseInt(range[0], 10);
                var end = range[1] ? parseInt(range[1], 10) : doc.pages.length;
                for (var p = start; p <= end; p++) {
                    pagesToExport.push(p);
                }
            } else {
                pagesToExport.push(parseInt(range[0], 10));
            }
        }
    }

    var layer = doc.layers.itemByName("pagename");
    if (layer.isValid && layer.visible) {
        layer.visible = false;
    }

    function sanitizeFileNamePart(text) {
        // Remove characters that are invalid in Windows/macOS filenames and
        // strip line breaks that InDesign text frame contents can include.
        text = text.replace(/[\\\/:*?"<>|\r\n]/g, "");
        // Strip InDesign special/control characters (e.g. forced line break, tabs, markers).
        text = text.replace(/[\u0000-\u001F\u007F﻿­​-‍]/g, "");
        text = text.replace(/^\s+|\s+$/g, "");
        return text;
    }

    filePrefix = sanitizeFileNamePart(filePrefix);

    // Suppress warning dialogs (missing fonts/links, overwrite etc.) during export -
    // a dialog popping up inside a scripted export can cause the uncatchable -29 error.
    var oldInteractionLevel = app.scriptPreferences.userInteractionLevel;
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.NEVER_INTERACT;
    var exportErrors = [];
    log("Dokument='" + doc.name + "', Seiten=" + doc.pages.length + ", Auswahl=[" + pagesToExport.join(",") +
        "], PNG=" + exportAsPng + ", Ordner='" + exportFolder.fsName + "'");
    var usedNames = {};
    var runStamp = new Date().getTime();

    // Fortschrittsanzeige
    var progressWin = new Window("palette", "Export");
    progressWin.orientation = "column";
    progressWin.alignChildren = "fill";
    var progressText = progressWin.add("statictext", undefined, "Exportiert: 0/" + pagesToExport.length);
    progressText.characters = 45;
    var progressBar = progressWin.add("progressbar", undefined, 0, pagesToExport.length);
    progressBar.preferredSize.width = 300;
    progressWin.show();

    for (var i = 0; i < pagesToExport.length; i++) {
        var pageIndex = pagesToExport[i] - 1;
        if (pageIndex < 0 || pageIndex >= doc.pages.length) {
            continue;
        }

        var page = doc.pages[pageIndex];
        var pageName = "Seite_" + (pageIndex + 1);
        var textFrames = page.textFrames;
        for (var j = 0; j < textFrames.length; j++) {
            if (textFrames[j].appliedObjectStyle.name === "pagename") {
                pageName = textFrames[j].contents;
                break;
            }
        }
        pageName = sanitizeFileNamePart(pageName);
        if (!pageName) {
            pageName = "Seite_" + (pageIndex + 1);
        }

        var fileExtension = exportAsPng ? ".png" : ".jpg";

        progressText.text = "Exportiert: " + (i + 1) + "/" + pagesToExport.length + "  (" + pageName + ")";
        progressBar.value = i;
        progressWin.update();

        // Make the final name unique within this run (two pages with the same pagename
        // would otherwise overwrite each other).
        var baseName = filePrefix + pageName;
        var finalName = baseName + fileExtension;
        var dupCounter = 2;
        while (usedNames[finalName.toLowerCase()]) {
            finalName = baseName + "_" + dupCounter + fileExtension;
            dupCounter++;
        }
        usedNames[finalName.toLowerCase()] = true;

        // Export to a fresh, unique temp name first, then rename. This avoids InDesign
        // writing onto an existing / just-written (possibly locked) file.
        var exportFile = new File(exportFolder.fsName + "/~idexport_" + runStamp + "_" + i + fileExtension);

        // Only the page range is set here - quality/resolution/color space etc. are left
        // untouched so the settings from the last manual export (File > Export) are reused.
        // "+N" addresses the page by absolute position (independent of sections/page names).
        var absolutePageString = "+" + (pageIndex + 1);
        if (exportAsPng) {
            app.pngExportPreferences.pngExportRange = ExportRangeOrAllPages.EXPORT_RANGE;
            app.pngExportPreferences.pageString = absolutePageString;
        } else {
            app.jpegExportPreferences.jpegExportRange = ExportRangeOrAllPages.EXPORT_RANGE;
            app.jpegExportPreferences.pageString = absolutePageString;
        }

        log("Seite " + (pageIndex + 1) + " (name='" + page.name + "'), pageString=" + absolutePageString +
            ", Ziel='" + finalName + "', Temp='" + exportFile.fsName + "', tempExists=" + exportFile.exists);
        if (!exportAsPng) {
            var jp = app.jpegExportPreferences;
            log("  JPEG-Prefs: range=" + jp.jpegExportRange + ", res=" + jp.exportResolution +
                ", quality=" + jp.jpegQuality + ", spread=" + jp.exportingSpread +
                ", colorSpace=" + jp.jpegColorSpace + ", bleed=" + jp.useDocumentBleeds);
        }

        try {
            log("  exportFile START");
            doc.exportFile(exportAsPng ? ExportFormat.PNG_FORMAT : ExportFormat.JPG, exportFile, false);
            log("  exportFile OK, tempExists=" + exportFile.exists);

            var targetFile = new File(exportFolder.fsName + "/" + finalName);
            if (targetFile.exists && !targetFile.remove()) {
                exportErrors.push("Seite " + (pageIndex + 1) + ": '" + finalName +
                    "' ist gesperrt, Export liegt als " + exportFile.name);
            } else if (!exportFile.rename(finalName)) {
                exportErrors.push("Seite " + (pageIndex + 1) + ": Umbenennen nach '" + finalName +
                    "' fehlgeschlagen, Export liegt als " + exportFile.name);
            }
        } catch (e) {
            log("  CATCH: " + e.number + " " + e.message);
            exportErrors.push("Seite " + (pageIndex + 1) + ": " + e.message);
        }
    }

    progressWin.close();
    app.scriptPreferences.userInteractionLevel = oldInteractionLevel;

    if (exportErrors.length > 0) {
        alert("Fehler beim Exportieren:\n" + exportErrors.join("\n"));
    }

    if (openFolder) {
        exportFolder.execute();
    }

    alert("Export abgeschlossen!");
})();
