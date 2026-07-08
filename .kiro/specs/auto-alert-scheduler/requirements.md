# Requirements Document

## Introduction

ComplianceGuard tracks business compliance records (licenses, NOCs, bills, contracts) and currently supports manual alert sending across WhatsApp, Email, SMS, and Push channels. However, the automated alert scheduler — the feature users rely on to never miss a deadline — is a non-functional stub. The `autoAlertEnabled` toggle exists in Settings and `runAutoAlerts` fires on a 60-second interval in `App.jsx`, but the function body contains only a comment and returns immediately.

This document specifies the requirements for a fully functional automated alert scheduler that evaluates records against configurable day-threshold triggers, sends alerts via the user's chosen channels, enforces idempotency so no record is double-alerted on the same day, and persists delivery state back to the database.

## Glossary

- **ComplianceGuard**: The compliance tracking SaaS application
- **Scheduler**: The automated background process that evaluates records and dispatches alerts without user interaction
- **Auto-Alert**: An alert dispatched automatically by the Scheduler (as opposed to a manually triggered alert)
- **Threshold**: A number of days before a record's expiry at which an Auto-Alert is triggered (e.g., 30, 14, 7, 1)
- **Alert Thresholds**: The user-configurable list of `[number]` day values stored in `alertConfig.autoAlertThresholds`
- **Evaluation Window**: The daily time-of-day window defined by `alertConfig.alertTime` (HH:MM, 24-hour) before which the Scheduler will not fire
- **Last Auto-Alert Date**: The ISO date string stored on a record as `lastAutoAlertDate`, indicating when the most recent Auto-Alert was dispatched for that record
- **Idempotency Guard**: The check that prevents a second Auto-Alert for the same record on the same calendar day
- **Auto-Alert Channels**: The subset of delivery channels (`email`, `whatsapp`, `sms`, `push`) enabled for automated alerts, stored in `alertConfig.autoAlertChannels`
- **Active Renewal**: A record whose `activeRenewalId` field is non-null, indicating it is already progressing through the renewal workflow
- **Alert Log**: The persisted in-app history of sent alerts
- **Config**: The user-saved settings object containing credentials, toggles, and scheduler parameters
- **Record**: A single compliance item tracked in the system
- **daysLeft**: The number of calendar days between today and a record's `expiryDate` (negative = overdue)
- **Delivery Function**: One of `sendWhatsAppAlert`, `sendEmailAlert`, `sendSMSAlert`, or `sendPushAlert` from `alert-engine.js`

---

## Requirements

### Requirement 1

**User Story:** As a compliance manager, I want the scheduler to automatically send alerts when a record reaches a configured day threshold, so that I never miss a deadline even if I forget to log in.

#### Acceptance Criteria

1. WHEN `autoAlertEnabled` is `true` and the current time is at or after `alertConfig.alertTime` on a given day, THE ComplianceGuard Scheduler SHALL evaluate all records and dispatch Auto-Alerts for any record whose `daysLeft` value exactly matches one of the values in `alertConfig.autoAlertThresholds`.
2. WHEN a record's `daysLeft` value is negative (overdue) and `-1` is not present in `alertConfig.autoAlertThresholds`, THE ComplianceGuard Scheduler SHALL NOT dispatch an Auto-Alert for that overdue record.
3. WHEN `autoAlertEnabled` is `false`, THE ComplianceGuard Scheduler SHALL NOT dispatch any Auto-Alerts regardless of record expiry state.
4. WHEN the current time is before `alertConfig.alertTime` on a given day, THE ComplianceGuard Scheduler SHALL NOT dispatch any Auto-Alerts until the Evaluation Window opens.

---

### Requirement 2

**User Story:** As a compliance manager, I want the scheduler to respect idempotency so that I don't receive duplicate alerts for the same record on the same day.

#### Acceptance Criteria

1. WHEN the Scheduler dispatches a successful Auto-Alert for a record, THE ComplianceGuard system SHALL write today's ISO date string to that record's `lastAutoAlertDate` field and persist it immediately.
2. WHEN the Scheduler evaluates a record and `lastAutoAlertDate` equals today's ISO date string, THE ComplianceGuard Scheduler SHALL skip that record and SHALL NOT dispatch a second Auto-Alert.
3. WHEN the Scheduler evaluates a record and `lastAutoAlertDate` is a past date or null, THE ComplianceGuard Scheduler SHALL treat the record as eligible for alerting (subject to threshold matching).

---

### Requirement 3

**User Story:** As a compliance manager, I want records that are already in an active renewal workflow to be excluded from auto-alerts, so that I don't receive redundant notifications for records already being managed.

#### Acceptance Criteria

1. WHILE a record has a non-null `activeRenewalId`, THE ComplianceGuard Scheduler SHALL skip that record during evaluation and SHALL NOT dispatch an Auto-Alert for it.
2. WHEN a record's `activeRenewalId` is set to `null` (renewal completed or cancelled), THE ComplianceGuard Scheduler SHALL resume evaluating that record on subsequent scheduler runs.

---

### Requirement 4

**User Story:** As a compliance manager, I want auto-alerts to be delivered on the same channels I've configured, so that the automated behaviour is consistent with my manual alert preferences.

#### Acceptance Criteria

1. WHEN the Scheduler dispatches an Auto-Alert, THE ComplianceGuard system SHALL attempt delivery on each channel listed in `alertConfig.autoAlertChannels`.
2. WHEN a delivery function returns `{ ok: true }` for a channel, THE ComplianceGuard system SHALL add that channel to the record's `alertsSent` array and log the delivery to the Alert Log.
3. WHEN all delivery functions return `{ ok: false }` for every channel in `autoAlertChannels`, THE ComplianceGuard Scheduler SHALL NOT update `lastAutoAlertDate` for that record, so the Scheduler will retry on the next interval.
4. WHEN at least one channel succeeds, THE ComplianceGuard system SHALL update `lastAutoAlertDate` to today and persist the record, even if other channels failed.

---

### Requirement 5

**User Story:** As a compliance manager, I want to configure which day thresholds trigger automatic alerts, so that I control how far in advance I receive warnings.

#### Acceptance Criteria

1. THE ComplianceGuard Settings page SHALL include a multi-value input for `autoAlertThresholds` allowing the user to specify a list of integers (days before expiry), with a default of `[30, 14, 7, 1]`.
2. WHEN a user saves Settings with an updated `autoAlertThresholds` list, THE ComplianceGuard system SHALL use the updated list for all subsequent Scheduler evaluation runs.
3. WHEN `autoAlertThresholds` is empty or not configured, THE ComplianceGuard Scheduler SHALL use the default thresholds `[30, 14, 7, 1]`.
4. THE ComplianceGuard Settings page SHALL include a toggle to enable or disable the Scheduler (`autoAlertEnabled`), defaulting to `false`.

---

### Requirement 6

**User Story:** As a compliance manager, I want auto-alert activity to be visible in the Alert Log, so that I have an auditable record of what was sent automatically.

#### Acceptance Criteria

1. WHEN the Scheduler successfully dispatches an Auto-Alert for a record, THE ComplianceGuard system SHALL add an entry to the Alert Log with `status: "auto"`, the record name, the channels used, and the timestamp.
2. WHEN the Alert Center page displays the Alert Log, THE ComplianceGuard system SHALL visually distinguish auto-sent entries from manually-sent entries using a badge or label.
3. THE ComplianceGuard system SHALL persist each auto-alert log entry to the server via `apiAddAlertEntry` in the same manner as manual alerts.
