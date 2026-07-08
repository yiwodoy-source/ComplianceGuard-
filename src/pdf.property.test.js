/**
 * Property-Based Tests for PDF export.
 *
 * Feature: complianceguard-features, Property 5:
 *   PDF export contains all required fields for every record
 *
 * Validates: Requirements 6.1
 */

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { buildPDF } from "./utils/pdf-engine.js";

// ── Mock jsPDF constructor ────────────────────────────────────

/**
 * Returns a minimal jsPDF-compatible mock whose text() calls are captured.
 * All other methods are no-ops so buildPDF can run without a real DOM/CDN.
 */
function makeMockJsPDF() {
  const captured = [];
  const noop = () => mockDoc;
  const mockDoc = {
    _captured: captured,
    setFillColor: noop,
    setTextColor: noop,
    setFont: noop,
    setFontSize: noop,
    rect: noop,
    addPage: noop,
    save: noop,
    text: (str) => { captured.push(String(str)); return mockDoc; },
  };
  function MockJsPDF() { return mockDoc; }
  MockJsPDF._doc = mockDoc;
  return MockJsPDF;
}

// ── Arbitraries ───────────────────────────────────────────────

const arbCategory = fc.constantFrom(
  "fssai", "fire_noc", "shop_act", "gst", "prop_tax",
  "lease", "ownership", "wifi", "electricity", "water",
  "amc", "smc", "custom"
);

const arbRecord = fc.record({
  name: fc.string({ minLength: 1, maxLength: 22 }),
  category: arbCategory,
  expiryDate: fc.date({ min: new Date("2020-01-01"), max: new Date("2030-12-31") })
    .map(d => d.toISOString().slice(0, 10)),
  cost: fc.integer({ min: 0, max: 10_000_000 }),
  status: fc.constantFrom("active", "expiring", "overdue"),
});

/** Non-empty array of records (1–10 items) */
const arbRecords = fc.array(arbRecord, { minLength: 1, maxLength: 10 });

// ── Helper: expected field values for a record ────────────────

const today = new Date();
const fmtDate = d => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const daysLeft = d => Math.ceil((new Date(d) - today) / 86400000);
const fmtINR = v => `₹${Number(v || 0).toLocaleString("en-IN")}`;

const CATS = {
  fssai: "FSSAI License",
  fire_noc: "Fire NOC",
  shop_act: "Shop & Establ",   // sliced to 12 chars in buildPDF
  gst: "GST Registrat",
  prop_tax: "Property Tax",
  lease: "Lease Renewal",
  ownership: "Ownership Doc",
  wifi: "WiFi / Intern",
  electricity: "Electricity B",
  water: "Water Bill",
  amc: "AMC Contract",
  smc: "SMC Contract",
  custom: "Custom",
};

function expectedFields(r) {
  const d = daysLeft(r.expiryDate);
  return {
    name: r.name.slice(0, 22),
    cat: CATS[r.category] || "Custom",
    expiry: fmtDate(r.expiryDate),
    daysStr: d < 0 ? `${Math.abs(d)}d ago` : `${d}d`,
    status: r.status,
    cost: fmtINR(r.cost),
  };
}

// ── Tests ─────────────────────────────────────────────────────

describe("Property 5: PDF export contains all required fields for every record", () => {
  /**
   * Feature: complianceguard-features, Property 5:
   * PDF export contains all required fields for every record
   * Validates: Requirements 6.1
   */
  it("buildPDF — for any non-empty list of records, all required fields appear in the captured text output", () => {
    fc.assert(
      fc.property(
        arbRecords,
        fc.string({ maxLength: 40 }),   // orgName
        (records, orgName) => {
          const MockJsPDF = makeMockJsPDF();
          buildPDF(records, orgName, MockJsPDF);
          const captured = MockJsPDF._doc._captured;

          for (const r of records) {
            const fields = expectedFields(r);

            // Each required field must appear somewhere in the captured text calls
            expect(captured).toContain(fields.name);
            expect(captured.some(t => t.startsWith(fields.cat.slice(0, 8)))).toBe(true);
            expect(captured).toContain(fields.expiry);
            expect(captured).toContain(fields.daysStr);
            expect(captured).toContain(fields.status);
            expect(captured).toContain(fields.cost);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
