import { addDays, today, uid } from "./formatters.js";

export function buildDemoRecords() {
    const r = (name, category, vendor, dept, propName, daysFromNow, cost, paid, phone, email, cycle) => ({
        id: uid(), source: "demo", alertsSent: [], _edited: false,
        name, category, vendor, dept, propName,
        description: "",
        issueDate: addDays(today(), -365).toISOString().slice(0, 10),
        expiryDate: addDays(today(), daysFromNow).toISOString().slice(0, 10),
        reminderDays: 30, cost, cycle: cycle || "Yearly",
        status: daysFromNow < 0 ? "Overdue" : daysFromNow <= 30 ? "Expiring" : "Active",
        paid, phone, email,
    });
    return [
        r("FSSAI Food License", "fssai", "FSSAI Authority", "Compliance", "Main Branch", -12, 7500, false, "+91-9876543210", "compliance@company.com", "Yearly"),
        r("Fire NOC Certificate", "fire_noc", "Fire Brigade Dept", "Admin", "Main Branch", 18, 3200, false, "+91-9876543210", "admin@company.com", "Yearly"),
        r("Shop & Establishment Cert", "shop_act", "Labour Department", "HR", "Main Branch", 45, 1800, true, "", "hr@company.com", "Yearly"),
        r("GST Registration", "gst", "GST Department", "Finance", "Main Branch", 180, 0, true, "", "finance@company.com", "Yearly"),
        r("Property Tax Q3", "prop_tax", "Municipal Corporation", "Finance", "Main Branch", 8, 42000, false, "", "finance@company.com", "Quarterly"),
        r("Office Lease Agreement", "lease", "Prestige Properties", "Admin", "Main Branch", 92, 85000, true, "+91-9123456789", "admin@company.com", "Yearly"),
        r("Electricity Bill", "electricity", "BESCOM", "Admin", "Main Branch", -3, 6800, false, "", "admin@company.com", "Monthly"),
        r("WiFi / Internet Plan", "wifi", "Airtel Business", "IT", "Main Branch", 22, 4200, true, "", "it@company.com", "Monthly"),
        r("Water Bill", "water", "BWSSB", "Admin", "Main Branch", 11, 980, false, "", "admin@company.com", "Monthly"),
        r("AC Maintenance Contract", "amc", "Blue Star Services", "Facilities", "Main Branch", 210, 18000, true, "+91-9000000001", "facilities@company.com", "Yearly"),
        r("CCTV Service Contract", "smc", "Securitas India", "Security", "Main Branch", 155, 24000, true, "+91-9000000002", "security@company.com", "Yearly"),
        r("Ownership Deed", "ownership", "Sub-Registrar Office", "Legal", "Main Branch", 1200, 0, true, "", "legal@company.com", "One-time"),
    ];
}
