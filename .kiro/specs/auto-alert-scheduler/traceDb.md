# TRACEABILITY DB

## COVERAGE ANALYSIS

Total requirements: 20
Coverage: 55

## TRACEABILITY

### Property 1: Threshold matching

*For any* set of records and any config with `autoAlertEnabled: true` and a past `alertTime`, `evaluateScheduler` must return exactly the records whose `daysLeft` exactly matches one of the values in `autoAlertThresholds`, excluding records with `activeRenewalId` set and records already alerted today.

**Validates**
- Criteria 1.1: WHEN `autoAlertEnabled` is `true` and the current time is at or after `alertConfig.alertTime` on a given day, THE ComplianceGuard Scheduler SHALL evaluate all records and dispatch Auto-Alerts for any record whose `daysLeft` value exactly matches one of the values in `alertConfig.autoAlertThresholds`.
- Criteria 3.1: WHILE a record has a non-null `activeRenewalId`, THE ComplianceGuard Scheduler SHALL skip that record during evaluation and SHALL NOT dispatch an Auto-Alert for it.
- Criteria 2.2: WHEN the Scheduler evaluates a record and `lastAutoAlertDate` equals today's ISO date string, THE ComplianceGuard Scheduler SHALL skip that record and SHALL NOT dispatch a second Auto-Alert.

**Implementation tasks**
- Task 1.1: 1.1 Write property test: Threshold matching

**Implemented PBTs**
- No implemented PBTs found

### Property 2: Disabled guard

*For any* set of records and any config with `autoAlertEnabled: false`, `evaluateScheduler` must return an empty array regardless of record expiry state or threshold configuration.

**Validates**
- Criteria 1.3: WHEN `autoAlertEnabled` is `false`, THE ComplianceGuard Scheduler SHALL NOT dispatch any Auto-Alerts regardless of record expiry state.

**Implementation tasks**
- Task 1.2: 1.2 Write property test: Disabled guard

**Implemented PBTs**
- No implemented PBTs found

### Property 3: Time gate

*For any* set of records and any config with `autoAlertEnabled: true` and an `alertTime` set to a future time on the same day, `evaluateScheduler` must return an empty array.

**Validates**
- Criteria 1.4: WHEN the current time is before `alertConfig.alertTime` on a given day, THE ComplianceGuard Scheduler SHALL NOT dispatch any Auto-Alerts until the Evaluation Window opens.

**Implementation tasks**
- Task 1.3: 1.3 Write property test: Time gate

**Implemented PBTs**
- No implemented PBTs found

### Property 4: Active renewal exclusion

*For any* record with a non-null `activeRenewalId`, even if its `daysLeft` matches a threshold and all other conditions are met, `evaluateScheduler` must not include that record in its output.

**Validates**
- Criteria 3.1: WHILE a record has a non-null `activeRenewalId`, THE ComplianceGuard Scheduler SHALL skip that record during evaluation and SHALL NOT dispatch an Auto-Alert for it.

**Implementation tasks**
- Task 1.4: 1.4 Write property test: Active renewal exclusion

**Implemented PBTs**
- No implemented PBTs found

### Property 5: Idempotency

*For any* qualifying set of records, calling `evaluateScheduler` a second time after simulating the first run's side effects (setting `lastAutoAlertDate` = today on all returned records) must return an empty array.

**Validates**
- Criteria 2.2: WHEN the Scheduler evaluates a record and `lastAutoAlertDate` equals today's ISO date string, THE ComplianceGuard Scheduler SHALL skip that record and SHALL NOT dispatch a second Auto-Alert.

**Implementation tasks**
- Task 1.5: 1.5 Write property test: Idempotency

**Implemented PBTs**
- No implemented PBTs found

### Property 6: All channels attempted

*For any* record that qualifies for an auto-alert and any config with N channels in `autoAlertChannels`, the `runAutoAlerts` dispatcher must call exactly N delivery functions for that record.

**Validates**
- Criteria 4.1: WHEN the Scheduler dispatches an Auto-Alert, THE ComplianceGuard system SHALL attempt delivery on each channel listed in `alertConfig.autoAlertChannels`.

**Implementation tasks**
- Task 2.1: 2.1 Write property test: All channels attempted

**Implemented PBTs**
- No implemented PBTs found

### Property 7: Post-dispatch state correctness

*For any* qualifying record where at least one channel returns `{ ok: true }`, after `runAutoAlerts` completes: (a) the record's `alertsSent` array contains all succeeded channels, (b) the record's `lastAutoAlertDate` equals today's ISO date string, and (c) the new alert log entry has `status: "auto"`.

**Validates**
- Criteria 4.2: WHEN a delivery function returns `{ ok: true }` for a channel, THE ComplianceGuard system SHALL add that channel to the record's `alertsSent` array and log the delivery to the Alert Log.
- Criteria 4.4: WHEN at least one channel succeeds, THE ComplianceGuard system SHALL update `lastAutoAlertDate` to today and persist the record, even if other channels failed.
- Criteria 6.1: WHEN the Scheduler successfully dispatches an Auto-Alert for a record, THE ComplianceGuard system SHALL add an entry to the Alert Log with `status: "auto"`, the record name, the channels used, and the timestamp.

**Implementation tasks**
- Task 2.2: 2.2 Write property test: Post-dispatch state correctness

**Implemented PBTs**
- No implemented PBTs found

### Property 8: lastAutoAlertDate not written on total failure

*For any* qualifying record where all channel delivery functions return `{ ok: false }`, after `runAutoAlerts` completes, the record's `lastAutoAlertDate` must remain unchanged from its pre-run value.

**Validates**
- Criteria 4.3: WHEN all delivery functions return `{ ok: false }` for every channel in `autoAlertChannels`, THE ComplianceGuard Scheduler SHALL NOT update `lastAutoAlertDate` for that record, so the Scheduler will retry on the next interval.

**Implementation tasks**
- Task 2.3: 2.3 Write property test: lastAutoAlertDate not written on total failure

**Implemented PBTs**
- No implemented PBTs found

### Property 9: Default thresholds used when none configured

*For any* config where `autoAlertThresholds` is `undefined`, `null`, or an empty array, `evaluateScheduler` must behave identically to a config with `autoAlertThresholds: [30, 14, 7, 1]`.

**Validates**
- Criteria 5.3: WHEN `autoAlertThresholds` is empty or not configured, THE ComplianceGuard Scheduler SHALL use the default thresholds `[30, 14, 7, 1]`.

**Implementation tasks**
- Task 1.6: 1.6 Write property test: Default thresholds used when none configured

**Implemented PBTs**
- No implemented PBTs found

## DATA

### ACCEPTANCE CRITERIA (20 total)
- 1.1: WHEN `autoAlertEnabled` is `true` and the current time is at or after `alertConfig.alertTime` on a given day, THE ComplianceGuard Scheduler SHALL evaluate all records and dispatch Auto-Alerts for any record whose `daysLeft` value exactly matches one of the values in `alertConfig.autoAlertThresholds`. (covered)
- 1.2: WHEN a record's `daysLeft` value is negative (overdue) and `-1` is not present in `alertConfig.autoAlertThresholds`, THE ComplianceGuard Scheduler SHALL NOT dispatch an Auto-Alert for that overdue record. (not covered)
- 1.3: WHEN `autoAlertEnabled` is `false`, THE ComplianceGuard Scheduler SHALL NOT dispatch any Auto-Alerts regardless of record expiry state. (covered)
- 1.4: WHEN the current time is before `alertConfig.alertTime` on a given day, THE ComplianceGuard Scheduler SHALL NOT dispatch any Auto-Alerts until the Evaluation Window opens. (covered)
- 2.1: WHEN the Scheduler dispatches a successful Auto-Alert for a record, THE ComplianceGuard system SHALL write today's ISO date string to that record's `lastAutoAlertDate` field and persist it immediately. (not covered)
- 2.2: WHEN the Scheduler evaluates a record and `lastAutoAlertDate` equals today's ISO date string, THE ComplianceGuard Scheduler SHALL skip that record and SHALL NOT dispatch a second Auto-Alert. (covered)
- 2.3: WHEN the Scheduler evaluates a record and `lastAutoAlertDate` is a past date or null, THE ComplianceGuard Scheduler SHALL treat the record as eligible for alerting (subject to threshold matching). (not covered)
- 3.1: WHILE a record has a non-null `activeRenewalId`, THE ComplianceGuard Scheduler SHALL skip that record during evaluation and SHALL NOT dispatch an Auto-Alert for it. (covered)
- 3.2: WHEN a record's `activeRenewalId` is set to `null` (renewal completed or cancelled), THE ComplianceGuard Scheduler SHALL resume evaluating that record on subsequent scheduler runs. (not covered)
- 4.1: WHEN the Scheduler dispatches an Auto-Alert, THE ComplianceGuard system SHALL attempt delivery on each channel listed in `alertConfig.autoAlertChannels`. (covered)
- 4.2: WHEN a delivery function returns `{ ok: true }` for a channel, THE ComplianceGuard system SHALL add that channel to the record's `alertsSent` array and log the delivery to the Alert Log. (covered)
- 4.3: WHEN all delivery functions return `{ ok: false }` for every channel in `autoAlertChannels`, THE ComplianceGuard Scheduler SHALL NOT update `lastAutoAlertDate` for that record, so the Scheduler will retry on the next interval. (covered)
- 4.4: WHEN at least one channel succeeds, THE ComplianceGuard system SHALL update `lastAutoAlertDate` to today and persist the record, even if other channels failed. (covered)
- 5.1: THE ComplianceGuard Settings page SHALL include a multi-value input for `autoAlertThresholds` allowing the user to specify a list of integers (days before expiry), with a default of `[30, 14, 7, 1]`. (not covered)
- 5.2: WHEN a user saves Settings with an updated `autoAlertThresholds` list, THE ComplianceGuard system SHALL use the updated list for all subsequent Scheduler evaluation runs. (not covered)
- 5.3: WHEN `autoAlertThresholds` is empty or not configured, THE ComplianceGuard Scheduler SHALL use the default thresholds `[30, 14, 7, 1]`. (covered)
- 5.4: THE ComplianceGuard Settings page SHALL include a toggle to enable or disable the Scheduler (`autoAlertEnabled`), defaulting to `false`. (not covered)
- 6.1: WHEN the Scheduler successfully dispatches an Auto-Alert for a record, THE ComplianceGuard system SHALL add an entry to the Alert Log with `status: "auto"`, the record name, the channels used, and the timestamp. (covered)
- 6.2: WHEN the Alert Center page displays the Alert Log, THE ComplianceGuard system SHALL visually distinguish auto-sent entries from manually-sent entries using a badge or label. (not covered)
- 6.3: THE ComplianceGuard system SHALL persist each auto-alert log entry to the server via `apiAddAlertEntry` in the same manner as manual alerts. (not covered)

### IMPORTANT ACCEPTANCE CRITERIA (0 total)

### CORRECTNESS PROPERTIES (9 total)
- Property 1: Threshold matching
- Property 2: Disabled guard
- Property 3: Time gate
- Property 4: Active renewal exclusion
- Property 5: Idempotency
- Property 6: All channels attempted
- Property 7: Post-dispatch state correctness
- Property 8: lastAutoAlertDate not written on total failure
- Property 9: Default thresholds used when none configured

### IMPLEMENTATION TASKS (15 total)
1. Create `scheduler-engine.js` with pure evaluation logic
1.1 Write property test: Threshold matching
1.2 Write property test: Disabled guard
1.3 Write property test: Time gate
1.4 Write property test: Active renewal exclusion
1.5 Write property test: Idempotency
1.6 Write property test: Default thresholds used when none configured
2. Implement `runAutoAlerts` in `App.jsx`
2.1 Write property test: All channels attempted
2.2 Write property test: Post-dispatch state correctness
2.3 Write property test: lastAutoAlertDate not written on total failure
3. Add `autoAlertThresholds` to Settings and default config
4. Checkpoint — Ensure all tests pass
5. Add AUTO badge to Alert Center log entries
6. Final Checkpoint

### IMPLEMENTED PBTS (0 total)