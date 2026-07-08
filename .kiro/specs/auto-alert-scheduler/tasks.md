# Implementation Plan

- [x] 1. Create `scheduler-engine.js` with pure evaluation logic


  - Create `src/utils/scheduler-engine.js`
  - Export `evaluateScheduler(records, config, now = new Date())` — filters records to those that qualify for an auto-alert using: `autoAlertEnabled` check, time-of-day gate vs `alertTime`, `activeRenewalId === null`, `lastAutoAlertDate !== todayStr`, and `daysLeft` matching a threshold in `autoAlertThresholds` (default `[30, 14, 7, 1]`)
  - Export `daysLeftAt(expiryDate, now)` — a testable variant of `daysLeft` that accepts an injectable `now` Date for deterministic testing
  - Import `daysLeftAt` from this module in `evaluateScheduler` (not the global `daysLeft` from formatters)
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.2, 2.3, 3.1, 3.2, 5.3_


- [ ]* 1.1 Write property test: Threshold matching
  - **Property 1: Threshold matching — evaluateScheduler returns exactly records whose daysLeft matches a threshold**
  - Use fast-check to generate records with varying expiry dates, random threshold lists, and a past alertTime; assert the returned set equals records with matching daysLeft that are not excluded by activeRenewalId or lastAutoAlertDate
  - **Feature: auto-alert-scheduler, Property 1**

  - **Validates: Requirements 1.1, 3.1, 2.2**

- [ ]* 1.2 Write property test: Disabled guard
  - **Property 2: Disabled guard — evaluateScheduler returns empty array when autoAlertEnabled is false**
  - Use fast-check to generate arbitrary records and configs with `autoAlertEnabled: false`; assert result is always `[]`

  - **Feature: auto-alert-scheduler, Property 2**
  - **Validates: Requirements 1.3**

- [ ]* 1.3 Write property test: Time gate
  - **Property 3: Time gate — evaluateScheduler returns empty array when current time is before alertTime**

  - Use fast-check to generate records and configs with `autoAlertEnabled: true` and `alertTime` set to a future time; inject `now` as a time before the threshold; assert result is `[]`
  - **Feature: auto-alert-scheduler, Property 3**
  - **Validates: Requirements 1.4**

- [x]* 1.4 Write property test: Active renewal exclusion

  - **Property 4: Active renewal exclusion — records with non-null activeRenewalId are never in the output**
  - Use fast-check to generate records where `activeRenewalId` is a non-empty string; even with matching daysLeft and enabled config, assert they are excluded
  - **Feature: auto-alert-scheduler, Property 4**
  - **Validates: Requirements 3.1**


- [ ]* 1.5 Write property test: Idempotency
  - **Property 5: Idempotency — running evaluateScheduler twice (with lastAutoAlertDate set after first run) returns empty on second run**
  - Use fast-check; run `evaluateScheduler` to get qualifying records; set `lastAutoAlertDate = todayStr` on each; run again with same `now`; assert second result is `[]`
  - **Feature: auto-alert-scheduler, Property 5**
  - **Validates: Requirements 2.2**


- [ ]* 1.6 Write property test: Default thresholds used when none configured
  - **Property 9: Default thresholds used when autoAlertThresholds is empty or absent**
  - Generate configs with `autoAlertThresholds: undefined`, `null`, and `[]`; assert `evaluateScheduler` produces same output as config with `[30, 14, 7, 1]`
  - **Feature: auto-alert-scheduler, Property 9**
  - **Validates: Requirements 5.3**



- [ ] 2. Implement `runAutoAlerts` in `App.jsx`
  - Import `evaluateScheduler` from `scheduler-engine.js` and `apiAddAlertEntry` (already imported in `App.jsx`)
  - Replace the empty `runAutoAlerts` stub body with the full implementation:
    - Call `evaluateScheduler(currentRecords, config, new Date())` to get qualifying records
    - For each qualifying record: call `analyzeRecordWithAI` for AI message draft, then call the appropriate delivery function for each channel in `config.autoAlertChannels`
    - Collect results; for succeeded channels: update `record.lastAutoAlertDate = today`, append to `record.alertsSent`
    - Only update `lastAutoAlertDate` if at least one channel succeeded (do not update on total failure)
    - Build a log entry with `status: "auto"` and call `apiAddAlertEntry` for each entry
    - Call `setRecords` and `saveRecords` with updated records; call `setAlertLog` with merged log
    - Preserve `autoAlertRunning` ref guard to prevent concurrent runs
  - _Requirements: 1.1, 2.1, 2.2, 4.1, 4.2, 4.3, 4.4, 6.1, 6.3_

- [ ]* 2.1 Write property test: All channels attempted
  - **Property 6: All channels attempted — for each qualifying record, every channel in autoAlertChannels is dispatched**
  - Mock all four delivery functions; use fast-check to generate qualifying records and configs with varying autoAlertChannels; assert mock call counts equal `qualifying.length × channels.length`
  - **Feature: auto-alert-scheduler, Property 6**
  - **Validates: Requirements 4.1**

- [ ]* 2.2 Write property test: Post-dispatch state correctness
  - **Property 7: Post-dispatch state — after successful dispatch, alertsSent updated + lastAutoAlertDate = today + log entry status is "auto"**

  - Mock delivery functions to return `{ ok: true }`; use fast-check to generate qualifying records; call `runAutoAlerts` equivalent logic; assert all three state invariants hold
  - **Feature: auto-alert-scheduler, Property 7**
  - **Validates: Requirements 4.2, 4.4, 6.1**

- [ ]* 2.3 Write property test: lastAutoAlertDate not written on total failure
  - **Property 8: lastAutoAlertDate not written when all channels fail**

  - Mock all delivery functions to return `{ ok: false }`; use fast-check to generate qualifying records; call dispatcher; assert `lastAutoAlertDate` is unchanged for all records


  - **Feature: auto-alert-scheduler, Property 8**

  - **Validates: Requirements 4.3**


- [ ] 3. Add `autoAlertThresholds` to Settings and default config
  - In `App.jsx` `alertConfig` state initialiser, add `autoAlertThresholds: [30, 14, 7, 1]`

  - In `App.jsx` `useEffect` defaults merge object, add `autoAlertThresholds: [30, 14, 7, 1]`
  - In `SettingsPage.jsx`, add a "Scheduler Thresholds" field to the existing auto-alert section: a text input that shows the threshold array as comma-separated integers (e.g. `"30, 14, 7, 1"`), parsed on save as `value.split(",").map(s => parseInt(s.trim())).filter(n => !isNaN(n) && n >= 0)`
  - Display the current thresholds as small chips/badges below the input for visual feedback

  - _Requirements: 5.1, 5.2, 5.3, 5.4_




- [ ] 4. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Add AUTO badge to Alert Center log entries
  - In `AlertCenterPage.jsx` (or wherever the alert log list is rendered), check `entry.status === "auto"` and render an `AUTO` badge (amber colour, small, uppercase) alongside the channel chips
  - This visually distinguishes auto-dispatched alerts from manually triggered ones
  - _Requirements: 6.2_

- [ ] 6. Final Checkpoint
  - Ensure all tests pass, ask the user if questions arise.
