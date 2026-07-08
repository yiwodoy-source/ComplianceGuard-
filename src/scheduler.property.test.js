/**
 * Property-Based Tests for the Auto-Alert Scheduler.
 *
 * Feature: auto-alert-scheduler
 * Tests Properties 1–5 and 9 against the pure `evaluateScheduler` function.
 *
 * All tests use fast-check with a minimum of 100 iterations.
 */

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { evaluateScheduler, daysLeftAt } from "./utils/scheduler-engine.js";

// ── Shared Arbitraries ────────────────────────────────────────

/** A "now" that is definitely in the past so the alertTime window is always open */
const pastAlertTime = "00:00";

/** Build an ISO date string that is exactly `daysOffset` days from `now` */
function expiryForDays(now, daysOffset) {
    const d = new Date(now);
    d.setDate(d.getDate() + daysOffset);
    return d.toISOString().slice(0, 10);
}

const arbCategory = fc.constantFrom(
    "fssai", "fire_noc", "shop_act", "gst", "prop_tax",
    "lease", "ownership", "wifi", "electricity", "water",
    "amc", "smc", "custom"
);

/** A base record that does NOT qualify by default (expiryDate far in the future) */
const arbBaseRecord = (now) => fc.record({
    id: fc.string({ minLength: 4, maxLength: 12 }),
    name: fc.string({ minLength: 1, maxLength: 40 }),
    category: arbCategory,
    expiryDate: fc.integer({ min: 60, max: 365 })
        .map(days => expiryForDays(now, days)),
    cost: fc.integer({ min: 0, max: 500_000 }),
    alertsSent: fc.constant([]),
    lastAutoAlertDate: fc.constant(null),
    activeRenewalId: fc.constant(null),
    paid: fc.boolean(),
    status: fc.constantFrom("Active", "Expiring", "Overdue"),
});

/** A record with expiryDate set exactly `threshold` days from `now` */
function makeMatchingRecord(now, threshold, overrides = {}) {
    return {
        id: "test-" + threshold,
        name: "Test Record",
        category: "custom",
        expiryDate: expiryForDays(now, threshold),
        cost: 1000,
        alertsSent: [],
        lastAutoAlertDate: null,
        activeRenewalId: null,
        paid: false,
        status: "Active",
        ...overrides,
    };
}

/** A minimal enabled config with alertTime in the past */
const enabledConfig = (thresholds = [30, 14, 7, 1]) => ({
    autoAlertEnabled: true,
    alertTime: pastAlertTime,
    autoAlertThresholds: thresholds,
    autoAlertChannels: ["email"],
});

// ── Property 2: Disabled guard ────────────────────────────────

describe("Property 2: Disabled guard", () => {
    /**
     * Feature: auto-alert-scheduler, Property 2:
     * Disabled guard — evaluateScheduler returns empty array when autoAlertEnabled is false
     * Validates: Requirements 1.3
     */
    it("returns [] for any records when autoAlertEnabled is false", () => {
        const now = new Date();
        now.setHours(10, 0, 0, 0);
        fc.assert(
            fc.property(
                fc.array(arbBaseRecord(now), { minLength: 0, maxLength: 10 }),
                fc.record({
                    autoAlertEnabled: fc.constant(false),
                    alertTime: fc.constant(pastAlertTime),
                    autoAlertThresholds: fc.constant([30, 14, 7, 1]),
                    autoAlertChannels: fc.constant(["email"]),
                }),
                (records, config) => {
                    const result = evaluateScheduler(records, config, now);
                    expect(result).toEqual([]);
                }
            ),
            { numRuns: 100 }
        );
    });
});

// ── Property 3: Time gate ─────────────────────────────────────

describe("Property 3: Time gate", () => {
    /**
     * Feature: auto-alert-scheduler, Property 3:
     * Time gate — evaluateScheduler returns [] when current time is before alertTime
     * Validates: Requirements 1.4
     */
    it("returns [] when current time is before the alertTime window", () => {
        fc.assert(
            fc.property(
                fc.integer({ min: 1, max: 30 }),
                (days) => {
                    // Build `now` with local hours=08:00, alertTime=09:00 → window not yet open
                    const now = new Date();
                    now.setHours(8, 0, 0, 0);
                    const records = [makeMatchingRecord(now, days)];
                    const config = {
                        autoAlertEnabled: true,
                        alertTime: "09:00",
                        autoAlertThresholds: [days],
                        autoAlertChannels: ["email"],
                    };
                    const result = evaluateScheduler(records, config, now);
                    expect(result).toEqual([]);
                }
            ),
            { numRuns: 100 }
        );
    });
});

// ── Property 4: Active renewal exclusion ─────────────────────

describe("Property 4: Active renewal exclusion", () => {
    /**
     * Feature: auto-alert-scheduler, Property 4:
     * Active renewal exclusion — records with non-null activeRenewalId are never in the output
     * Validates: Requirements 3.1
     */
    it("never includes records that have an activeRenewalId, even when all other conditions match", () => {
        const now = new Date();
        now.setHours(10, 0, 0, 0);
        const threshold = 30;
        fc.assert(
            fc.property(
                fc.string({ minLength: 1, maxLength: 20 }),  // any non-empty renewal id
                (renewalId) => {
                    const record = makeMatchingRecord(now, threshold, { activeRenewalId: renewalId });
                    const config = enabledConfig([threshold]);
                    const result = evaluateScheduler([record], config, now);
                    expect(result).toEqual([]);
                }
            ),
            { numRuns: 100 }
        );
    });
});

// ── Property 5: Idempotency ───────────────────────────────────

describe("Property 5: Idempotency", () => {
    /**
     * Feature: auto-alert-scheduler, Property 5:
     * Idempotency — running evaluateScheduler twice (with lastAutoAlertDate set) returns [] on second run
     * Validates: Requirements 2.2
     */
    it("second run returns [] after simulating first-run side effects on any qualifying record set", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer({ min: 1, max: 90 }), { minLength: 1, maxLength: 5 }),
                (thresholds) => {
                    const now = new Date();
                    now.setHours(10, 0, 0, 0);
                    const todayStr = now.toISOString().slice(0, 10);
                    const records = thresholds.map(t => makeMatchingRecord(now, t, { id: `rec-${t}` }));
                    const config = enabledConfig(thresholds);

                    // First run — get qualifying
                    const firstRun = evaluateScheduler(records, config, now);

                    // Simulate side effects: set lastAutoAlertDate = today on all qualifying records
                    const updatedRecords = records.map(r =>
                        firstRun.some(q => q.id === r.id)
                            ? { ...r, lastAutoAlertDate: todayStr }
                            : r
                    );

                    // Second run — must return empty
                    const secondRun = evaluateScheduler(updatedRecords, config, now);
                    expect(secondRun).toEqual([]);
                }
            ),
            { numRuns: 100 }
        );
    });
});

// ── Property 1: Threshold matching ───────────────────────────

describe("Property 1: Threshold matching", () => {
    /**
     * Feature: auto-alert-scheduler, Property 1:
     * Threshold matching — evaluateScheduler returns exactly records whose daysLeft matches a threshold
     * Validates: Requirements 1.1, 3.1, 2.2
     */
    it("returns exactly the records whose daysLeft matches a threshold (excluding active renewals and already-alerted)", () => {
        const now = new Date();
        now.setHours(10, 0, 0, 0);
        const todayStr = now.toISOString().slice(0, 10);
        fc.assert(
            fc.property(
                // Generate a mix of records: some matching, some not
                fc.array(
                    fc.record({
                        daysOffset: fc.integer({ min: -5, max: 60 }),
                        hasActiveRenewal: fc.boolean(),
                        alreadyAlertedToday: fc.boolean(),
                    }),
                    { minLength: 1, maxLength: 15 }
                ),
                fc.array(fc.integer({ min: 1, max: 60 }), { minLength: 1, maxLength: 5 }).map(arr => [...new Set(arr)]),
                (recordDefs, thresholds) => {
                    const records = recordDefs.map((def, i) => ({
                        id: `r${i}`,
                        name: `Record ${i}`,
                        category: "custom",
                        expiryDate: expiryForDays(now, def.daysOffset),
                        cost: 0,
                        alertsSent: [],
                        lastAutoAlertDate: def.alreadyAlertedToday ? todayStr : null,
                        activeRenewalId: def.hasActiveRenewal ? "some-renewal-id" : null,
                        paid: false,
                        status: "Active",
                    }));

                    const config = enabledConfig(thresholds);
                    const result = evaluateScheduler(records, config, now);
                    const resultIds = new Set(result.map(r => r.id));

                    // Every returned record must satisfy all qualifying conditions
                    for (const r of result) {
                        const dl = daysLeftAt(r.expiryDate, now);
                        expect(thresholds.some(t => t === dl)).toBe(true);
                        expect(r.activeRenewalId).toBeFalsy();
                        expect(r.lastAutoAlertDate).not.toBe(todayStr);
                    }

                    // Every record that should qualify must appear in the result
                    for (const r of records) {
                        const dl = daysLeftAt(r.expiryDate, now);
                        const shouldQualify =
                            thresholds.some(t => t === dl) &&
                            !r.activeRenewalId &&
                            r.lastAutoAlertDate !== todayStr;
                        if (shouldQualify) {
                            expect(resultIds.has(r.id)).toBe(true);
                        }
                    }
                }
            ),
            { numRuns: 100 }
        );
    });
});

// ── Property 9: Default thresholds ───────────────────────────

describe("Property 9: Default thresholds used when none configured", () => {
    /**
     * Feature: auto-alert-scheduler, Property 9:
     * Default thresholds [30, 14, 7, 1] are used when autoAlertThresholds is empty/absent
     * Validates: Requirements 5.3
     */
    it("produces same output as explicit [30,14,7,1] when thresholds is undefined, null, or []", () => {
        const now = new Date();
        now.setHours(10, 0, 0, 0);
        // Build records for every default threshold
        const defaultThresholds = [30, 14, 7, 1];
        const records = defaultThresholds.map(t => makeMatchingRecord(now, t, { id: `r${t}` }));

        const explicitConfig = enabledConfig(defaultThresholds);
        const explicitResult = evaluateScheduler(records, explicitConfig, now).map(r => r.id).sort();

        for (const badThresholds of [undefined, null, []]) {
            const config = {
                autoAlertEnabled: true,
                alertTime: pastAlertTime,
                autoAlertThresholds: badThresholds,
                autoAlertChannels: ["email"],
            };
            const result = evaluateScheduler(records, config, now).map(r => r.id).sort();
            expect(result).toEqual(explicitResult);
        }
    });
});
