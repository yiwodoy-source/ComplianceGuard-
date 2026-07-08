# Design Document — ComplianceGuard Feature Activation

## Overview

This document describes the design for making all non-functional features in ComplianceGuard fully operational. The app is a single-file React SaaS (`complianceguard-production.jsx`) that currently simulates alert delivery and has broken AI API calls. The changes are entirely client-side and confined to that single file.

The four areas of work are:
1. **Alert delivery** — Wire WhatsApp (Twilio), Email (SendGrid/SMTP), SMS (Twilio), and Push (Web Notifications API) to real delivery endpoints
2. **AI analysis** — Fix missing `x-api-key` and `anthropic-version` headers on all Anthropic API calls
3. **PDF export** — Implement client-side PDF generation using jsPDF
4. **Settings** — Add Anthropic API key field to the config form

---

## Architecture

The app is a single React component tree with no build step (it runs directly in Kiro's preview). All logic lives in `complianceguard-production.jsx`. There is no backend — all API calls are made directly from the browser.

```
complianceguard-production.jsx
├── Utility functions (CSV, date, formatting)
├── API functions (analyzeRecordWithAI, analyzeAllRecords, generateAIChecklist)
│   └── [FIX] Add x-api-key + anthropic-version headers; read key from config
├── Alert delivery functions  [NEW]
│   ├── sendWhatsAppAlert(record, message, config) → Twilio WhatsApp API
│   ├── sendEmailAlert(record, subject, body, config) → SendGrid or SMTP relay
│   ├── sendSMSAlert(record, message, config) → Twilio SMS API
│   └── sendPushAlert(record, message) → Web Notifications API
├── Page components (Dashboard, Records, AlertCenter, Reports, Settings, ...)
│   ├── SettingsPage [MODIFY] — add anthropicKey field
│   ├── AlertModal [MODIFY] — show config warnings, call real delivery fns
│   └── ReportsPage [MODIFY] — implement PDF export with jsPDF
└── App (root) — confirmSendAlert [MODIFY] — call delivery fns, handle errors
```

---

## Components and Interfaces

### 1. Alert Delivery Functions

Four new async functions added at the module level, each returning `{ ok: boolean, error?: string }`.

**`sendWhatsAppAlert(record, message, config)`**
- Calls `https://api.twilio.com/2010-04-01/Accounts/{SID}/Messages.json` via POST with Basic Auth (SID:Token)
- Body: `To=whatsapp:+{phone}`, `From=whatsapp:{twilioFrom}`, `Body={message}`
- Uses `record.phone || config.adminPhone` as the recipient
- Returns `{ ok: true }` on 2xx, `{ ok: false, error: "..." }` otherwise

**`sendEmailAlert(record, subject, body, config)`**
- If `config.sendgridKey` is set: POST to `https://api.sendgrid.com/v3/mail/send` with Bearer auth
- Else if SMTP fields are set: POST to a configurable SMTP relay endpoint (`config.smtpHost`) — since browsers cannot open raw TCP sockets, SMTP is proxied via a user-supplied HTTP relay URL stored as `config.smtpRelayUrl`; if no relay URL is set, falls back to opening a `mailto:` link
- Uses `record.email || config.adminEmail` as the recipient
- Returns `{ ok: true }` on success

**`sendSMSAlert(record, message, config)`**
- Same Twilio endpoint as WhatsApp but without the `whatsapp:` prefix
- Uses `record.phone || config.adminPhone` as the recipient

**`sendPushAlert(record, message)`**
- Calls `Notification.requestPermission()` if permission is not yet granted
- Creates `new Notification(title, { body, icon })` on grant
- Returns `{ ok: false, error: "Permission denied" }` if denied or API unsupported

### 2. AI API Fix

All three Anthropic fetch calls (`analyzeRecordWithAI`, `analyzeAllRecords`, `generateAIChecklist`) need two additional headers:
```js
"x-api-key": config.anthropicKey || "",
"anthropic-version": "2023-06-01",
```
Since these functions are module-level (not inside React components), the API key must be passed as a parameter or read from a module-level config ref. The cleanest approach: add an `anthropicKey` parameter to each function and thread it from the call sites in the App component.

### 3. PDF Export (jsPDF)

jsPDF is loaded via a dynamic `<script>` tag injected into `<head>` on first use (CDN: `https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js`). The `ReportsPage` PDF button calls a new `exportPDF(records, orgName)` function that:
- Creates a `jsPDF` instance (A4, portrait)
- Draws a header with org name, date, and record count
- Renders a table with columns: Name, Category, Expiry, Days Left, Status, Cost
- Colour-codes rows by risk (red = overdue, amber = ≤30d, green = active)
- Triggers `doc.save(filename)`

### 4. Settings — Anthropic API Key

Add a new `Section` in `SettingsPage` for "AI Configuration" with:
- `anthropicKey` password input (masked, with show/hide toggle)
- Stored in `cfg` alongside existing credentials
- Passed through `handleSaveConfig` → `alertConfig` state → all AI call sites

---

## Data Models

No new data models. Existing `config` object gains one new field:

```js
{
  // existing fields...
  whatsapp: bool, email: bool, sms: bool, push: bool,
  twilioSid: string, twilioToken: string, twilioFrom: string,
  smtpHost: string, smtpPort: string, smtpUser: string, smtpPass: string,
  smtpRelayUrl: string,   // NEW — optional HTTP relay for SMTP
  sendgridKey: string, fromEmail: string,
  anthropicKey: string,   // NEW — Anthropic API key
  orgName: string, adminPhone: string, adminEmail: string,
  defaultReminder: number, alertTime: string,
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Successful send marks channel in alertsSent

*For any* compliance record and any alert channel (whatsapp, email, sms, push), when the delivery function for that channel returns `{ ok: true }`, the record's `alertsSent` array in the updated state must contain that channel name.

**Validates: Requirements 1.2, 2.3, 3.2, 4.2**

---

### Property 2: Failed send does not mark channel in alertsSent

*For any* compliance record and any alert channel, when the delivery function returns `{ ok: false }`, the record's `alertsSent` array must NOT contain that channel name after the attempt.

**Validates: Requirements 1.3, 2.4, 3.3, 4.3**

---

### Property 3: Anthropic API calls always include required headers when key is set

*For any* Anthropic API call made when `config.anthropicKey` is a non-empty string, the outgoing fetch request must include both `x-api-key: {config.anthropicKey}` and `anthropic-version: 2023-06-01` headers.

**Validates: Requirements 5.1, 7.2**

---

### Property 4: Fallback analysis is used when no API key is configured

*For any* record analysis call where `config.anthropicKey` is empty or absent, the system must return a result produced by the local fallback logic (not a network call), and the result must contain all required fields (`riskLevel`, `riskScore`, `summary`, `action`, `whatsappMessage`, `emailSubject`, `emailBody`).

**Validates: Requirements 5.2**

---

### Property 5: PDF export contains all required fields for every record

*For any* non-empty list of compliance records, the PDF document generated by `exportPDF` must contain each record's name, category label, expiry date, days-left value, status, and cost.

**Validates: Requirements 6.1**

---

### Property 6: Email channel is disabled when no recipient is available

*For any* record with an empty `email` field and any config with an empty `adminEmail`, the email channel toggle in the Alert Modal must be rendered as disabled.

**Validates: Requirements 2.5**

---

### Property 7: Push channel is disabled when Notifications API is unsupported

*For any* environment where `typeof Notification === "undefined"`, the push channel toggle in the Alert Modal must be rendered as disabled.

**Validates: Requirements 4.4**

---

## Error Handling

| Scenario | Behaviour |
|---|---|
| Twilio returns non-2xx | Show error toast with HTTP status + Twilio error message; do not mark channel sent |
| SendGrid returns non-2xx | Show error toast with SendGrid error; do not mark channel sent |
| No email credentials at all | Fall back to `mailto:` link; show info toast |
| Push permission denied | Show error toast "Push notifications blocked in browser settings" |
| Anthropic API error | Fall back to local analysis; show warning toast "AI offline — using local analysis" |
| jsPDF script fails to load | Show error toast "PDF library failed to load — try again" |
| No records to export | Show info toast "No records to export" |

---

## Testing Strategy

### Property-Based Testing

**Library:** [fast-check](https://github.com/dubzzz/fast-check) — a mature JavaScript PBT library with excellent React/DOM support.

Each property-based test runs a minimum of **100 iterations** with randomly generated inputs.

Each test is tagged with the format: `**Feature: complianceguard-features, Property {N}: {property_text}**`

### Unit Testing

**Framework:** Vitest (or Jest) with `@testing-library/react` for component tests.

Unit tests cover:
- `sendWhatsAppAlert` with mocked fetch — verifies correct URL, auth header, body params
- `sendEmailAlert` SendGrid path — verifies correct endpoint and Bearer token
- `sendEmailAlert` SMTP relay path — verifies relay URL is used when sendgridKey is absent
- `sendPushAlert` — verifies `Notification` constructor is called with correct title/body
- `exportPDF` — verifies jsPDF `text()` calls include record fields
- Settings form — verifies `anthropicKey` field renders and saves correctly

### Dual Coverage

Unit tests catch concrete integration bugs (wrong URL, missing header). Property tests verify universal invariants (any record + any channel → correct state transition). Together they provide comprehensive coverage.
