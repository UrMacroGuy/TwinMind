/**
 * TwinMind License Auto-Responder
 * Google Apps Script — runs in your Gmail account.
 *
 * SETUP (one-time, ~3 minutes):
 * ─────────────────────────────────────────────────────────────────
 * 1. Go to https://script.google.com  →  New Project
 * 2. Paste this entire file, replacing the default code
 * 3. Click the gear icon (Project Settings) → Script Properties → Add:
 *      WORKER_URL   = https://twinmind.<your-subdomain>.workers.dev
 *      ADMIN_SECRET = <same value you set with: wrangler secret put ADMIN_SECRET>
 * 4. Run setUpTrigger() once (Run menu → Run function → setUpTrigger)
 * 5. Grant the permissions Gmail asks for
 *
 * From that point forward, any email to pratyushdave80@gmail.com with
 * "TwinMind Pro" in the subject will:
 *   → generate a fresh TWIN-XXXX-XXXX-XXXX-XXXX key in your D1 database
 *   → reply to the sender with their key + activation instructions
 *   → mark the thread as read
 *
 * The trigger runs every 5 minutes. To stop it, go to
 * Triggers (clock icon on the left sidebar) and delete it.
 */

var PROPS       = PropertiesService.getScriptProperties()
var WORKER_URL  = PROPS.getProperty('WORKER_URL')  || ''
var ADMIN_SECRET = PROPS.getProperty('ADMIN_SECRET') || ''
var MY_EMAIL    = 'pratyushdave80@gmail.com'
var SEARCH_QUERY = 'to:' + MY_EMAIL + ' subject:"TwinMind Pro" is:unread'

// ── Detect plan from email subject / body ─────────────────────────────────────

function detectPlan(subject, body) {
  var text = (subject + ' ' + body).toLowerCase()
  if (text.indexOf('lifetime') !== -1) return 'lifetime'
  if (text.indexOf('monthly')  !== -1) return 'monthly'
  return 'yearly' // default
}

// ── Generate a key via the Cloudflare Worker ──────────────────────────────────

function createKey(plan, email) {
  if (!WORKER_URL || !ADMIN_SECRET) {
    Logger.log('ERROR: WORKER_URL or ADMIN_SECRET not set in Script Properties')
    return null
  }

  var response = UrlFetchApp.fetch(WORKER_URL + '/api/admin/keys', {
    method:           'post',
    contentType:      'application/json',
    headers:          { 'X-Admin-Secret': ADMIN_SECRET },
    payload:          JSON.stringify({ plan: plan, email: email }),
    muteHttpExceptions: true,
  })

  if (response.getResponseCode() !== 200) {
    Logger.log('Worker error (' + response.getResponseCode() + '): ' + response.getContentText())
    return null
  }

  return JSON.parse(response.getContentText()).key
}

// ── Reply email template ──────────────────────────────────────────────────────

function buildReplyBody(key, plan) {
  var planLabel = plan === 'lifetime' ? 'Lifetime'
                : plan === 'monthly'  ? 'Pro Monthly'
                :                      'Pro Yearly'

  return [
    'Hi,',
    '',
    'Thanks for your purchase! Here is your TwinMind Pro license key:',
    '',
    '  ' + key,
    '',
    'Plan: ' + planLabel,
    '',
    'How to activate:',
    '  1. Open TwinMind',
    '  2. Click "Upgrade to Pro" (or go to the Pricing page)',
    '  3. Enter your key: ' + key,
    '  4. Click Redeem',
    '',
    'Your key is single-use and tied to one device.',
    'If you ever reinstall or switch computers, just reply to this email and I\'ll sort you out.',
    '',
    'Welcome to TwinMind Pro!',
    '',
    '– Pratyush',
  ].join('\n')
}

// ── Main trigger function ─────────────────────────────────────────────────────

function checkNewPurchaseEmails() {
  var threads = GmailApp.search(SEARCH_QUERY, 0, 20)

  for (var i = 0; i < threads.length; i++) {
    var thread  = threads[i]
    var message = thread.getMessages()[0]

    // Extract sender email from "Name <email>" or plain "email"
    var from        = message.getFrom()
    var emailMatch  = from.match(/<(.+?)>/)
    var senderEmail = emailMatch ? emailMatch[1] : from.trim()

    var subject = message.getSubject()
    var body    = message.getPlainBody()
    var plan    = detectPlan(subject, body)

    Logger.log('Processing purchase from: ' + senderEmail + '  plan: ' + plan)

    var key = createKey(plan, senderEmail)
    if (!key) {
      Logger.log('Skipping — could not generate key for ' + senderEmail)
      continue
    }

    // Reply to the sender
    GmailApp.sendEmail(senderEmail, 'Re: ' + subject, buildReplyBody(key, plan), {
      from:    MY_EMAIL,
      replyTo: MY_EMAIL,
    })

    thread.markRead()
    Logger.log('Sent key ' + key + ' (' + plan + ') to ' + senderEmail)
  }
}

// ── One-time setup ────────────────────────────────────────────────────────────

function setUpTrigger() {
  // Delete any existing triggers for this function first
  var existing = ScriptApp.getProjectTriggers()
  for (var i = 0; i < existing.length; i++) {
    if (existing[i].getHandlerFunction() === 'checkNewPurchaseEmails') {
      ScriptApp.deleteTrigger(existing[i])
    }
  }

  // Create a new trigger that runs every 5 minutes
  ScriptApp.newTrigger('checkNewPurchaseEmails')
    .timeBased()
    .everyMinutes(5)
    .create()

  Logger.log('Trigger created — checking for purchase emails every 5 minutes.')
}
