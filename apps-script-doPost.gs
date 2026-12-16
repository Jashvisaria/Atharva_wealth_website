// =====================================================
// Atharva Wealth - Google Apps Script (lead capture)
// Deploy at script.google.com as a Web App (Execute as: Me, Access: Anyone).
// The website never calls this from the browser: /api/submit-lead on Vercel posts here with
// GOOGLE_APPS_SCRIPT_URL and FORM_SECRET (set the same secret below under Project Settings > Script Properties
// as FORM_SECRET).
//
// Sheet columns, in this exact order (row 1 headers):
//   A Timestamp | B Full Name | C WhatsApp (country code + number) | D Portfolio Size |
//   E Message | F Investor Profile | G Calculator Data | H Source
//
// JSON keys received:  formToken, timestamp, name, whatsapp, portfolio, message,
//                      investorProfile, calculatorData, source
// =====================================================

var SHEET_ID = "YOUR_ACTUAL_SHEET_ID_HERE";

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    var secret = PropertiesService.getScriptProperties().getProperty("FORM_SECRET");
    if (secret && data.formToken !== secret) {
      return json_({ status: "error", message: "unauthorized" });
    }

    var sheet = SpreadsheetApp.openById(SHEET_ID).getActiveSheet();
    var row = [
      data.timestamp, data.name, data.whatsapp, data.portfolio,
      data.message, data.investorProfile, data.calculatorData, data.source
    ];

    // Write as plain text so "+91 90290 05170" is never parsed as a formula or number,
    // and so text such as "=SUM(...)" typed by a visitor cannot run as a formula.
    var target = sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length);
    target.setNumberFormat("@");
    // The website prefixes values starting with + = - @ with an apostrophe (for scripts that append rows directly).
    // These cells are plain text, so drop that single leading apostrophe or it would show up literally.
    target.setValues([row.map(function (v) { return v == null ? "" : String(v).replace(/^'(?=[=+\-@\t\r])/, ""); })]);

    return json_({ status: "success" });
  } catch (error) {
    return json_({ status: "error", message: String(error) });
  }
}

function doGet() {
  return ContentService.createTextOutput("OK");
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
