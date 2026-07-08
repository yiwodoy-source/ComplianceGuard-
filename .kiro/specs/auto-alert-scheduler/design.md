# Design Document — Auto-Alert Scheduler

## Overview

This document describes the design for implementing the automated alert scheduler in ComplianceGuard. The scheduler evaluates all compliance records on a 60-second polling interval, identifies records that have reached a user-configured day threshold before expiry, and dispatches alerts via the configured channels — without any user interaction required.

The core components affected are:
1. **`src/utils/scheduler-engine.js`** — New module containing the pure scheduling logic (extracted for testability)
2. **`src/App.jsx`** — Wire the real `runAutoAlerts` implementation using `scheduler-engine.js`
3. **`src/components/Pages/SettingsPage.jsx`** — Add `autoAlertThresholds` multi-value input and `autoAlertEnabled` toggle (already exists, may need `autoAlertThresholds` field)
4. **`src/components/Pages/AlertCenterPage.jsx`** — Visual badge distinguishing auto-sent vs manual alert log entries

---

## Architecture

The scheduler is entirely client-side. It runs inside the React app as a `setInterval` callback already wired in `App.jsx`. The goal is to replace the empty `runAutoAlerts` stub with a real implementation backed by a pure, testable function in a dedicated module.

```
App.jsx
└── useEffect — setInterval(60s)
    └── runAutoAlerts(records, alertLog, alertConfig)
        └── evaluateScheduler(records, alertConfig, now)  ← new: scheduler-engine.js
            ├── filter: autoAlertEnabled check
            ├── filter: time-of-day check vs alertTime
            ├── filter: activeRenewalId == null
            ├── filter: lastAutoAlertDate != today
            └── filter: daysLeft matches autoAlertThresholds
        → returns: qualifyingRecords[]
        
        for each qualifying record:
            analyzeRecordWithAI(record, anthropicKey)  ← existing: ai-engine.js
            for each ch in autoAlertChannels:
                sendXxxAlert(record, message, config)  ← existing: alert-engine.js
            
            if any success:
                update record.lastAutoAlertDate = today
                update record.alertsSent += succeededChannels
                saveRecords(updatedRecords)
                apiAddAlertEntry({ status: "auto", ... })
                setAlertLog(newLog)
```

The key design decision is extracting `evaluateScheduler` as a pure, synchronous function that takes `(records, config, now)` and returns the list of records that should receive an auto-alert. This makes it trivially testable with fast-check without any mocking of timers or React state.

---

## Components and Interfaces

### 1. `scheduler-engine.js` — Pure Evaluation Logic

```js
/**
 * Returns the subset of records that qualify for an auto-alert right now.
 * Pure function — no side effects, no async, no fetch.
 *
 * @param {object[]} records       — full record list
 * @param {object}   config        — alertConfig
 * @param {Date}     now           — current datetime (injectable for testing)
 * @returns {object[]}             — records that should receive an auto-alert
 */
export function evaluateScheduler(records, config, now = new Date())
```

Internal logic:
```
if (!config.autoAlertEnabled) return []

// Time-of-day gate
const [hh, mm] = (config.alertTime || "09:00").split(":").map(Number)
const threshold = new Date(now); threshold.setHours(hh, mm, 0, 0)
if (now < threshold) return []

// Thresholds with default fallback
const thresholds = config.autoAlertThresholds?.length
  ? config.autoAlertThresholds
  : [30, 14, 7, 1]

const todayStr = now.toISOString().slice(0, 10)

return records.filter(r =>
  !r.activeRenewalId &&
  r.lastAutoAlertDate !== todayStr &&
  thresholds.some(t => daysLeft(r.expiryDate, now) === t)
)
```

`daysLeft` is extended to accept an optional `now` parameter for testability:
```js
export function daysLeftAt(expiryDate, now = new Date()) {
  return Math.ceil((new Date(expiryDate) - now) / 86400000)
}
```

### 2. `App.jsx` — `runAutoAlerts` Implementation

Replace the empty stub with:
```js
const runAutoAlerts = useCallback(async (currentRecords, currentAlertLog, config) => {
  if (!config.autoAlertEnabled || !currentRecords.length || autoAlertRunning.current) return
  autoAlertRunning.current = true

  const qualifying = evaluateScheduler(currentRecords, config, new Date())
  if (!qualifying.length) { autoAlertRunning.current = false; return }

  const today = new Date().toISOString().slice(0, 10)
  let updatedRecords = [...currentRecords]
  let newLogEntries = []

  for (const record of qualifying) {
    const ai = await analyzeRecordWithAI(record, config.anthropicKey)
    const message = ai.whatsappMessage || fallbackMessage(record)
    const emailSubject = ai.emailSubject || fallbackSubject(record)
    const emailBody = ai.emailBody || fallbackBody(record)

    const results = await Promise.all(
      (config.autoAlertChannels || ["email"]).map(async ch => ({
        ch,
        result: await dispatchChannel(ch, record, message, emailSubject, emailBody, config)
      }))
    )

    const succeeded = results.filter(r => r.result.ok).map(r => r.ch)
    if (succeeded.length > 0) {
      updatedRecords = updatedRecords.map(r =>
        r.id === record.id
          ? { ...r, lastAutoAlertDate: today, alertsSent: [...(r.alertsSent || []), ...succeeded] }
          : r
      )
      newLogEntries.push({
        id: uid(), recordId: record.id, recordName: record.name,
        channels: succeeded, status: "auto",
        preview: `[Auto] ${record.name} — ${daysLeft(record.expiryDate)}d left`,
        time: new Date().toLocaleString("en-IN"),
      })
    }
  }

  if (updatedRecords !== currentRecords) {
    setRecords(updatedRecords)
    saveRecords(updatedRecords)
  }
  if (newLogEntries.length) {
    const merged = [...newLogEntries, ...currentAlertLog]
    setAlertLog(merged)
    for (const entry of newLogEntries) await apiAddAlertEntry(entry)
  }

  autoAlertRunning.current = false
}, [alertConfig, records, alertLog])
```

### 3. `SettingsPage.jsx` — Threshold Configuration

Add to the "Alert Channels" or a new "Scheduler" section:
- **Auto-Alert Enabled** toggle (already exists as `autoAlertEnabled`)
- **Alert Time** time input (already exists as `alertTime`)
- **Auto-Alert Thresholds** — a tag-input or comma-separated text field for `autoAlertThresholds`, displayed as chips (e.g. `30d · 14d · 7d · 1d`). Parsed on save as `string.split(",").map(Number).filter(n => !isNaN(n) && n >= 0)`
- **Auto-Alert Channels** — checkboxes for `email`, `whatsapp`, `sms`, `push` (already exists as `autoAlertChannels`)

### 4. `AlertCenterPage.jsx` — Auto Badge

In the alert log table/list, for entries where `entry.status === "auto"`, render a small `AUTO` badge (e.g. amber colour) next to the channel chips so users can distinguish scheduled from manual sends.

---

## Data Models

No schema changes. The existing fields on `records` (`lastAutoAlertDate`, `activeRenewalId`, `alertsSent`) and `config` (`autoAlertEnabled`, `autoAlertChannels`, `alertTime`) are sufficient.

One new config field is added:

```js
alertConfig = {
  // ... existing fields ...
  autoAlertThresholds: [30, 14, 7, 1],  // NEW — days before expiry that trigger auto-alerts
}
```

Default config initialiser in `App.jsx` gains `autoAlertThresholds: [30, 14, 7, 1]`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Threshold matching

*For any* set of records and any config with `autoAlertEnabled: true` and a past `alertTime`, `evaluateScheduler` must return exactly the records whose `daysLeft` exactly matches one of the values in `autoAlertThresholds`, excluding records with `activeRenewalId` set and records already alerted today.

**Validates: Requirements 1.1, 3.1, 2.2**

---

### Property 2: Disabled guard

*For any* set of records and any config with `autoAlertEnabled: false`, `evaluateScheduler` must return an empty array regardless of record expiry state or threshold configuration.

**Validates: Requirements 1.3**

---

### Property 3: Time gate

*For any* set of records and any config with `autoAlertEnabled: true` and an `alertTime` set to a future time on the same day, `evaluateScheduler` must return an empty array.

**Validates: Requirements 1.4**

---

### Property 4: Active renewal exclusion

*For any* record with a non-null `activeRenewalId`, even if its `daysLeft` matches a threshold and all other conditions are met, `evaluateScheduler` must not include that record in its output.

**Validates: Requirements 3.1**

---

### Property 5: Idempotency

*For any* qualifying set of records, calling `evaluateScheduler` a second time after simulating the first run's side effects (setting `lastAutoAlertDate` = today on all returned records) must return an empty array.

**Validates: Requirements 2.2**

---

### Property 6: All channels attempted

*For any* record that qualifies for an auto-alert and any config with N channels in `autoAlertChannels`, the `runAutoAlerts` dispatcher must call exactly N delivery functions for that record.

**Validates: Requirements 4.1**

---

### Property 7: Post-dispatch state correctness

*For any* qualifying record where at least one channel returns `{ ok: true }`, after `runAutoAlerts` completes: (a) the record's `alertsSent` array contains all succeeded channels, (b) the record's `lastAutoAlertDate` equals today's ISO date string, and (c) the new alert log entry has `status: "auto"`.

**Validates: Requirements 4.2, 4.4, 6.1**

---

### Property 8: lastAutoAlertDate not written on total failure

*For any* qualifying record where all channel delivery functions return `{ ok: false }`, after `runAutoAlerts` completes, the record's `lastAutoAlertDate` must remain unchanged from its pre-run value.

**Validates: Requirements 4.3**

---

### Property 9: Default thresholds used when none configured

*For any* config where `autoAlertThresholds` is `undefined`, `null`, or an empty array, `evaluateScheduler` must behave identically to a config with `autoAlertThresholds: [30, 14, 7, 1]`.

**Validates: Requirements 5.3**

---

## Error Handling

| Scenario | Behaviour |
|---|---|
| All delivery channels fail for a record | `lastAutoAlertDate` NOT updated; retry on next interval |
| `analyzeRecordWithAI` throws or returns incomplete data | Fall back to local message templates; continue with dispatch |
| `saveRecords` fails (network error) | Log to console; do not crash scheduler; retry on next interval |
| `apiAddAlertEntry` fails | Log to console; in-memory alert log still updated |
| `autoAlertThresholds` contains non-integers | Filter out NaN values; use remaining valid integers |
| Scheduler fires while a previous run is still in progress | `autoAlertRunning` ref prevents concurrent runs |

---

## Testing Strategy

### Property-Based Testing

**Library:** [fast-check](https://github.com/dubzzz/fast-check) — already installed in `package.json`.

Each property-based test runs a minimum of **100 iterations** with randomly generated inputs.

Each test is tagged: `**Feature: auto-alert-scheduler, Property {N}: {property_text}**`

The key insight is that `evaluateScheduler` is a pure function, making Properties 1–5 and 9 testable without any mocking — just call the function with generated inputs and assert on the output.

Properties 6, 7, and 8 require mocking the delivery functions and `saveRecords`/`apiAddAlertEntry`, but since `runAutoAlerts` is a plain async function (not a React hook), it can be imported and called directly in tests.

### Unit Testing

Unit tests cover:
- `evaluateScheduler` with boundary cases: exactly at threshold, one day off, alertTime exactly now
- `runAutoAlerts` with mocked delivery — verifies `saveRecords` is called with updated `lastAutoAlertDate`
- Settings threshold input — parses comma-separated string to integer array correctly
- Alert log entry shape — `status: "auto"` is present and `channels` matches successful channels

### Dual Coverage

Pure-function property tests handle the combinatorial space of records × thresholds × time conditions. Unit tests handle concrete boundary cases and integration with persistence layer.
