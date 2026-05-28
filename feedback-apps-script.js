/**
 * TwinMind Feedback → Google Sheets
 * ====================================
 * SETUP INSTRUCTIONS (takes ~3 minutes):
 *
 * 1. Create a new Google Sheet:
 *    → Go to sheets.google.com → Blank spreadsheet
 *    → Rename it "TwinMind Feedback"
 *    → In Row 1, add these headers (optional but helpful):
 *       A1: Timestamp  B1: Rating  C1: Message  D1: Name/Email
 *       E1: Page  F1: App Version  G1: User Agent
 *
 * 2. Open the Apps Script editor:
 *    → In the sheet: Extensions → Apps Script
 *    → Delete all existing code
 *    → Paste ALL of this file's content
 *    → Save (Ctrl+S), name the project "TwinMind Feedback"
 *
 * 3. Deploy as a Web App:
 *    → Click "Deploy" → "New deployment"
 *    → Type: Web app
 *    → Execute as: Me
 *    → Who has access: Anyone   ← IMPORTANT
 *    → Click "Deploy"
 *    → Copy the Web App URL (looks like https://script.google.com/macros/s/ABC.../exec)
 *
 * 4. Paste the URL into FeedbackWidget.tsx:
 *    const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/YOUR_ID/exec'
 *
 * NOTE: Every time you modify this script, create a NEW deployment
 *       (Deploy → New deployment) — editing the existing one doesn't update it.
 */

// ── Main handler ──────────────────────────────────────────────────────────────

function doPost(e) {
  try {
    var raw  = e.postData ? e.postData.contents : '{}'
    var data = JSON.parse(raw)

    var sheet = SpreadsheetApp
      .getActiveSpreadsheet()
      .getActiveSheet()

    // Auto-add header row if the sheet is empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Timestamp',
        'Rating (1–5)',
        'Message',
        'Name / Email',
        'Page',
        'App Version',
        'User Agent',
      ])
      // Bold + freeze the header
      var header = sheet.getRange(1, 1, 1, 7)
      header.setFontWeight('bold')
      sheet.setFrozenRows(1)
    }

    // Append the feedback row
    sheet.appendRow([
      new Date(data.timestamp || Date.now()),  // A — Timestamp
      data.rating    || '',                    // B — Star rating
      data.message   || '',                    // C — Message
      data.name      || '',                    // D — Name / Email
      data.page      || '',                    // E — Page / route
      data.version   || '',                    // F — App version
      data.userAgent || '',                    // G — User agent
    ])

    return _json({ success: true })
  } catch (err) {
    return _json({ success: false, error: err.toString() })
  }
}

// Health-check endpoint — open the URL in a browser to confirm it's alive
function doGet() {
  return ContentService
    .createTextOutput('TwinMind Feedback endpoint is alive ✓')
    .setMimeType(ContentService.MimeType.TEXT)
}

// ── Helper ────────────────────────────────────────────────────────────────────

function _json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON)
}
