/**
 * Property-Based Tests for AI analysis functions.
 *
 * Feature: complianceguard-features, Property 3:
 *   Anthropic API calls always include required headers when key is set
 *
 * Validates: Requirements 5.1, 7.2
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as fc from "fast-check";
import { analyzeRecordWithAI, analyzeAllRecords } from "./utils/ai-engine.js";

// ── Arbitraries ───────────────────────────────────────────────

/** Non-empty string that could be an API key */
const arbApiKey = fc.string({ minLength: 1, maxLength: 64 }).filter(s => s.trim().length > 0);

/** A minimal valid compliance record */
const arbRecord = fc.record({
  name: fc.string({ minLength: 1, maxLength: 80 }),
  category: fc.constantFrom("fssai", "fire_noc", "shop_act", "gst", "prop_tax", "lease", "custom"),
  expiryDate: fc.date({ min: new Date("2020-01-01"), max: new Date("2030-12-31") })
    .map(d => d.toISOString().slice(0, 10)),
  cost: fc.integer({ min: 0, max: 1_000_000 }),
  vendor: fc.string({ maxLength: 40 }),
  paid: fc.boolean(),
  status: fc.constantFrom("active", "expiring", "overdue"),
});

/** A small non-empty array of records */
const arbRecords = fc.array(arbRecord, { minLength: 1, maxLength: 5 });

// ── Test setup ────────────────────────────────────────────────

let capturedRequests;

beforeEach(() => {
  capturedRequests = [];
  // Mock fetch to capture calls and return a minimal valid Anthropic response
  vi.stubGlobal("fetch", vi.fn(async (url, init) => {
    capturedRequests.push({ url, init });
    return {
      json: async () => ({
        content: [{
          text: JSON.stringify({
            riskLevel: "low", riskScore: 10, summary: "ok", action: "ok",
            whatsappMessage: "ok", emailSubject: "ok", emailBody: "ok",
            predictedNextCost: 0, tags: [],
          })
        }],
      }),
    };
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  capturedRequests = [];
});

// ── Properties ────────────────────────────────────────────────

describe("Property 4: Fallback analysis is used when no API key is configured", () => {
  /**
   * Feature: complianceguard-features, Property 4:
   * Fallback analysis is used when no API key is configured
   * Validates: Requirements 5.2
   */
  it("analyzeRecordWithAI — returns all required fields from local fallback without any fetch call", async () => {
    await fc.assert(
      fc.asyncProperty(arbRecord, async (record) => {
        capturedRequests = [];
        const result = await analyzeRecordWithAI(record, "");

        // No network call should be made
        expect(capturedRequests).toHaveLength(0);

        // All required fields must be present
        expect(result).toHaveProperty("riskLevel");
        expect(result).toHaveProperty("riskScore");
        expect(result).toHaveProperty("summary");
        expect(result).toHaveProperty("action");
        expect(result).toHaveProperty("whatsappMessage");
        expect(result).toHaveProperty("emailSubject");
        expect(result).toHaveProperty("emailBody");
      }),
      { numRuns: 100 }
    );
  });
});

describe("Property 3: Anthropic API calls always include required headers when key is set", () => {
  /**
   * Feature: complianceguard-features, Property 3:
   * Anthropic API calls always include required headers when key is set
   * Validates: Requirements 5.1, 7.2
   */
  it("analyzeRecordWithAI — x-api-key and anthropic-version headers present for any non-empty key", async () => {
    await fc.assert(
      fc.asyncProperty(arbRecord, arbApiKey, async (record, apiKey) => {
        capturedRequests = [];
        await analyzeRecordWithAI(record, apiKey);

        expect(capturedRequests).toHaveLength(1);
        const headers = capturedRequests[0].init.headers;
        expect(headers["x-api-key"]).toBe(apiKey);
        expect(headers["anthropic-version"]).toBe("2023-06-01");
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: complianceguard-features, Property 3:
   * Anthropic API calls always include required headers when key is set
   * Validates: Requirements 5.1, 7.2
   */
  it("analyzeAllRecords — x-api-key and anthropic-version headers present for any non-empty key", async () => {
    await fc.assert(
      fc.asyncProperty(arbRecords, arbApiKey, async (records, apiKey) => {
        capturedRequests = [];
        await analyzeAllRecords(records, apiKey);

        expect(capturedRequests).toHaveLength(1);
        const headers = capturedRequests[0].init.headers;
        expect(headers["x-api-key"]).toBe(apiKey);
        expect(headers["anthropic-version"]).toBe("2023-06-01");
      }),
      { numRuns: 100 }
    );
  });
});
