/**
 * Property-Based Tests for alert delivery functions.
 *
 * Feature: complianceguard-features, Property 6:
 *   Email channel is disabled when no recipient is available
 *
 * Feature: complianceguard-features, Property 7:
 *   Push channel is disabled when Notifications API is unsupported
 *
 * Validates: Requirements 2.5, 4.4
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as fc from "fast-check";
import { sendEmailAlert, sendPushAlert } from "./utils/alert-engine.js";

// ── Arbitraries ───────────────────────────────────────────────

/** A record with no email address */
const arbRecordNoEmail = fc.record({
  name: fc.string({ minLength: 1, maxLength: 80 }),
  category: fc.constantFrom("fssai", "fire_noc", "shop_act", "gst", "custom"),
  expiryDate: fc.date({ min: new Date("2020-01-01"), max: new Date("2030-12-31") })
    .map(d => d.toISOString().slice(0, 10)),
  cost: fc.integer({ min: 0, max: 1_000_000 }),
  email: fc.constant(""),   // always empty
  phone: fc.string({ maxLength: 15 }),
});

/** A config with no email credentials and no adminEmail */
const arbConfigNoEmail = fc.record({
  sendgridKey: fc.constant(""),
  smtpRelayUrl: fc.constant(""),
  smtpHost: fc.constant(""),
  smtpPort: fc.constant(""),
  smtpUser: fc.constant(""),
  smtpPass: fc.constant(""),
  fromEmail: fc.constant(""),
  adminEmail: fc.constant(""),   // always empty
});

// ── Tests ─────────────────────────────────────────────────────

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Property 6: Email channel is disabled when no recipient is available", () => {
  /**
   * Feature: complianceguard-features, Property 6:
   * Email channel is disabled when no recipient is available
   * Validates: Requirements 2.5
   */
  it("sendEmailAlert — returns { ok: false } for any record with no email and any config with no adminEmail", async () => {
    await fc.assert(
      fc.asyncProperty(
        arbRecordNoEmail,
        arbConfigNoEmail,
        fc.string({ minLength: 1, maxLength: 100 }),  // subject
        fc.string({ minLength: 1, maxLength: 500 }),  // body
        async (record, config, subject, body) => {
          const result = await sendEmailAlert(record, subject, body, config);

          // No fetch should be called — there is no recipient to send to
          expect(fetch).not.toHaveBeenCalled();

          // The channel must be reported as unavailable
          expect(result.ok).toBe(false);
          expect(result.error).toBeTruthy();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ── Property 7 ────────────────────────────────────────────────

/** A minimal compliance record for push tests */
const arbRecord = fc.record({
  name: fc.string({ minLength: 1, maxLength: 80 }),
  expiryDate: fc.date({ min: new Date("2020-01-01"), max: new Date("2030-12-31") })
    .map(d => d.toISOString().slice(0, 10)),
});

describe("Property 7: Push channel is disabled when Notifications API is unsupported", () => {
  /**
   * Feature: complianceguard-features, Property 7:
   * Push channel is disabled when Notifications API is unsupported
   * Validates: Requirements 4.4
   */
  it("sendPushAlert — returns { ok: false } for any record when Notification API is absent", async () => {
    // Remove the Notification API to simulate an unsupported browser
    const original = globalThis.Notification;
    delete globalThis.Notification;

    try {
      await fc.assert(
        fc.asyncProperty(
          arbRecord,
          fc.string({ minLength: 1, maxLength: 200 }),  // message
          async (record, message) => {
            const result = await sendPushAlert(record, message);

            expect(result.ok).toBe(false);
            expect(result.error).toBeTruthy();
          }
        ),
        { numRuns: 100 }
      );
    } finally {
      // Restore original value (may be undefined in jsdom — that's fine)
      if (original !== undefined) {
        globalThis.Notification = original;
      }
    }
  });
});
