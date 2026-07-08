/**
 * Scheduler Engine — pure evaluation logic for the auto-alert scheduler.
 *
 * All functions are pure / side-effect-free to maximise testability with
 * fast-check property-based tests.
 */

/**
 * Returns the number of calendar days between `expiryDate` and `now`.
 * Negative values mean the record is already overdue.
 *
 * This is a testable variant of the global `daysLeft` from formatters.js
 * because it accepts an injectable `now` Date (deterministic in tests).
 *
 * @param {string} expiryDate — ISO date string (YYYY-MM-DD)
 * @param {Date}   now        — reference point (defaults to new Date())
 * @returns {number}
 */
export function daysLeftAt(expiryDate, now = new Date()) {
    if (!expiryDate) return 0;
    const expiry = new Date(expiryDate);
    if (isNaN(expiry.getTime())) return 0;
    return Math.ceil((expiry.getTime() - now.getTime()) / 86400000);
}

/**
 * Returns the subset of records that qualify for an auto-alert right now.
 *
 * A record qualifies when ALL of the following hold:
 *  1. `config.autoAlertEnabled` is true
 *  2. `now` is at or after the daily alertTime (HH:MM)
 *  3. The record has no active renewal (`activeRenewalId` is falsy)
 *  4. The record has not already been alerted today (`lastAutoAlertDate !== todayStr`)
 *  5. `daysLeftAt(record.expiryDate, now)` exactly matches one value in
 *     `config.autoAlertThresholds` (default: [30, 14, 7, 1])
 *
 * Pure function — no side effects, no async, no fetch calls.
 *
 * @param {object[]} records — full compliance record list
 * @param {object}   config  — alertConfig object
 * @param {Date}     now     — current datetime (injectable for deterministic testing)
 * @returns {object[]}       — records that should receive an auto-alert
 */
export function evaluateScheduler(records, config, now = new Date()) {
    // Guard 1: scheduler must be enabled
    if (!config || !config.autoAlertEnabled) return [];

    // Guard 2: time-of-day gate — don't fire before alertTime
    const alertTime = config.alertTime || "09:00";
    const [hh, mm] = alertTime.split(":").map(Number);
    // Compare using local-time hours/minutes to match user expectations
    const nowHours = now.getHours();
    const nowMinutes = now.getMinutes();
    if (nowHours < hh || (nowHours === hh && nowMinutes < mm)) return [];

    // Thresholds with default fallback
    const rawThresholds = config.autoAlertThresholds;
    const thresholds =
        Array.isArray(rawThresholds) && rawThresholds.length > 0
            ? rawThresholds.filter(t => typeof t === "number" && !isNaN(t))
            : [30, 14, 7, 1];

    // Today as ISO date string (YYYY-MM-DD) based on `now`
    const todayStr = now.toISOString().slice(0, 10);

    return (records || []).filter(record => {
        // Guard 3: skip records already in an active renewal workflow
        if (record.activeRenewalId) return false;

        // Guard 4: idempotency — skip if already alerted today
        if (record.lastAutoAlertDate === todayStr) return false;

        // Guard 5: days-left must exactly match one of the configured thresholds
        const dl = daysLeftAt(record.expiryDate, now);
        return thresholds.some(t => t === dl);
    });
}
