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
        var formatDropdown = dropdownlists.add({stringList: ["JPEG", "PNG"], selectedIndex: 0, minWidth: 200});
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
        text = text.replace(/^\s+|\s+$/g, "");
        return text;
    }

    filePrefix = sanitizeFileNamePart(filePrefix);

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
        var exportFile = new File(exportFolder.fsName + "/" + filePrefix + pageName + fileExtension);

        try {
            doc.layoutWindows[0].activePage = page;
        } catch (eActivate) {
            // Some page/window states don't allow setting the active page; export can still work.
        }

        // InDesign's export engine needs the event queue to flush between
        // consecutive exportFile calls, otherwise every export after the first
        // fails with an uncatchable engine error (-29), regardless of page content.
        $.sleep(300);

        // Only the page range is set here - quality/resolution/color space etc. are left
        // untouched so the settings from the last manual export (File > Export) are reused.
        if (exportAsPng) {
            app.pngExportPreferences.pageString = page.name;
            app.pngExportPreferences.pngExportRange = ExportRangeOrAllPages.EXPORT_RANGE;
        } else {
            app.jpegExportPreferences.pageString = page.name;
            app.jpegExportPreferences.jpegExportRange = ExportRangeOrAllPages.EXPORT_RANGE;
        }

        try {
            doc.exportFile(exportAsPng ? ExportFormat.PNG_FORMAT : ExportFormat.JPG, exportFile, false);
        } catch (e) {
            alert("Fehler beim Exportieren von Seite " + (pageIndex + 1) + ": " + e.message);
        }
    }

    if (openFolder) {
        exportFolder.execute();
    }

    alert("Export abgeschlossen!");
})();
