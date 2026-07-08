# Implementation Plan

- [x] 1. Fix Anthropic AI API headers and add API key to Settings


  - Add `anthropicKey` and `smtpRelayUrl` fields to the default config object in `SettingsPage` and in `App`'s `alertConfig` state initialiser
  - Add an "AI Configuration" section to `SettingsPage` with a masked password input for `anthropicKey` (with show/hide toggle)
  - Add `anthropicKey` parameter to `analyzeRecordWithAI`, `analyzeAllRecords`, and `generateAIChecklist` functions
  - Update all three Anthropic `fetch` calls to include `"x-api-key": anthropicKey` and `"anthropic-version": "2023-06-01"` headers
  - When `anthropicKey` is empty, skip the fetch and return fallback analysis directly; show a toast "AI running in offline mode"
  - Thread `alertConfig.anthropicKey` from `App` through to all AI call sites (`handleRunAI`, `handleSendAlert`, renewal checklist generation)
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 7.1, 7.2, 7.3_

- [x] 1.1 Write property test: Anthropic headers always present when key is set






  - **Property 3: Anthropic API calls always include required headers when key is set**
  - Mock `fetch`; use fast-check to generate arbitrary non-empty API keys and record objects; assert headers on every call
  - **Validates: Requirements 5.1, 7.2**

- [x] 1.2 Write property test: Fallback used when no API key






  - **Property 4: Fallback analysis is used when no API key is configured**
  - Use fast-check to generate arbitrary records; call `analyzeRecordWithAI(record, "")` and assert result has all required fields without any fetch call
  - **Validates: Requirements 5.2**

- [x] 2. Implement real WhatsApp and SMS alert delivery via Twilio





  - Add `sendWhatsAppAlert(record, message, config)` function: POST to `https://api.twilio.com/2010-04-01/Accounts/{SID}/Messages.json` with Basic Auth, `To=whatsapp:+{phone}`, `From=whatsapp:{twilioFrom}`, `Body={message}`; return `{ ok, error }`
  - Add `sendSMSAlert(record, message, config)` function: same Twilio endpoint without `whatsapp:` prefix
  - Use `record.phone || config.adminPhone` as recipient; if both are empty return `{ ok: false, error: "No phone number configured" }`
  - _Requirements: 1.1, 1.2, 1.3, 3.1, 3.2, 3.3_

- [ ]* 2.1 Write property test: Successful send marks channel in alertsSent
  - **Property 1: Successful send marks channel in alertsSent**
  - Use fast-check to generate arbitrary records and channel names; mock delivery functions to return `{ ok: true }`; assert channel appears in `alertsSent` after `confirmSendAlert`
  - **Validates: Requirements 1.2, 2.3, 3.2, 4.2**

- [ ]* 2.2 Write property test: Failed send does not mark channel in alertsSent
  - **Property 2: Failed send does not mark channel in alertsSent**
  - Use fast-check; mock delivery functions to return `{ ok: false }`; assert channel does NOT appear in `alertsSent`
  - **Validates: Requirements 1.3, 2.4, 3.3, 4.3**

- [x] 3. Implement real Email alert delivery via SendGrid and SMTP fallback



  - Add `sendEmailAlert(record, subject, body, config)` function
  - If `config.sendgridKey` is set: POST to `https://api.sendgrid.com/v3/mail/send` with `Authorization: Bearer {sendgridKey}` and JSON body `{ personalizations, from, subject, content }`
  - Else if `config.smtpRelayUrl` is set: POST to that URL with `{ to, from, subject, body, smtpHost, smtpPort, smtpUser, smtpPass }`
  - Else: open `mailto:{email}?subject={subject}&body={body}` as a fallback; return `{ ok: true, fallback: "mailto" }`
  - Use `record.email || config.adminEmail` as recipient
  - Add `smtpRelayUrl` input field to the SMTP section in `SettingsPage`
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 3.1 Write property test: Email channel disabled when no recipient






  - **Property 6: Email channel is disabled when no recipient is available**
  - Use fast-check to generate records with empty `email` and configs with empty `adminEmail`; render `AlertModal` and assert email toggle is disabled
  - **Validates: Requirements 2.5**

- [x] 4. Implement browser Push Notification delivery





  - Add `sendPushAlert(record, message)` function: check `typeof Notification !== "undefined"`; call `Notification.requestPermission()`; on grant create `new Notification(record.name, { body: message, icon: "..." })`; return `{ ok, error }`
  - In `AlertModal`, check `typeof Notification === "undefined"` and disable the push toggle with a tooltip if unsupported
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 4.1 Write property test: Push channel disabled when Notifications API unsupported






  - **Property 7: Push channel is disabled when Notifications API is unsupported**
  - Delete `window.Notification` in test environment; use fast-check to generate arbitrary records; render `AlertModal` and assert push toggle is disabled
  - **Validates: Requirements 4.4**

- [x] 5. Wire all delivery functions into confirmSendAlert in App





  - Modify `confirmSendAlert(record, channels)` in `App` to call the appropriate delivery function for each selected channel
  - Collect results; for each `{ ok: true }` channel add it to `alertsSent`; for each `{ ok: false }` channel show an error toast with the error message
  - Only log channels that actually succeeded to the Alert Log
  - Pass `alertConfig` (with all credentials) to each delivery function
  - Update `AlertModal` to show a warning banner when Twilio credentials are missing (for whatsapp/sms) or email credentials are missing
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.3, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2_

- [x] 6. Implement PDF export in ReportsPage





  - Dynamically load jsPDF from CDN (`https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js`) via a `<script>` tag injected into `document.head` on first use; wait for load before proceeding
  - Add `exportPDF(records, orgName)` function: create `jsPDF` A4 portrait instance; draw header (org name, date, record count); render a table with columns Name, Category, Expiry, Days Left, Status, Cost; colour-code rows by risk; call `doc.save(filename)`
  - Replace the "PDF coming soon" toast in `ReportsPage` with a call to `exportPDF(filtered, alertConfig.orgName)`
  - Show a toast "No records to export" when the filtered list is empty
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 6.1 Write property test: PDF contains all required fields for every record






  - **Property 5: PDF export contains all required fields for every record**
  - Use fast-check to generate arbitrary arrays of records; mock jsPDF `text()` calls to capture output; assert each record's name, category, expiry, days-left, status, and cost appear in the captured text
  - **Validates: Requirements 6.1**

- [x] 7. Final Checkpoint





  - Ensure all tests pass, ask the user if questions arise.
