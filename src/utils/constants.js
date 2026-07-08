// ── Colours & Visual Tokens ─────────────────────────────────────
export const V = {
    bg: "var(--bg)", sf: "var(--surface)", card: "var(--card)", card2: "var(--card2)",
    b: "var(--border)", bhi: "var(--borderHi)",
    t: "var(--text)", mid: "var(--mid)", dim: "var(--dim)",
    a: "var(--accent)", ad: "var(--accentDim)",
    g: "var(--green)", am: "var(--amber)", r: "var(--red)",
    vi: "var(--violet)", tl: "var(--teal)", or: "var(--orange)",
};

// ── Category map ───────────────────────────────────────────────
export const CATS = {
    fssai: { label: "FSSAI License", icon: "🏛", color: "#4F8EF7", group: "Government" },
    fire_noc: { label: "Fire NOC", icon: "🔥", color: "#EF4444", group: "Government" },
    shop_act: { label: "Shop & Establishment", icon: "🏪", color: "#A78BFA", group: "Government" },
    gst: { label: "GST Registration", icon: "📋", color: "#2DD4BF", group: "Government" },
    prop_tax: { label: "Property Tax", icon: "🏠", color: "#F59E0B", group: "Property" },
    lease: { label: "Lease Renewal", icon: "📜", color: "#22C55E", group: "Property" },
    ownership: { label: "Ownership Docs", icon: "🔑", color: "#38BDF8", group: "Property" },
    wifi: { label: "WiFi / Internet", icon: "📶", color: "#2DD4BF", group: "Utilities" },
    electricity: { label: "Electricity Bill", icon: "⚡", color: "#F59E0B", group: "Utilities" },
    water: { label: "Water Bill", icon: "💧", color: "#38BDF8", group: "Utilities" },
    amc: { label: "AMC Contract", icon: "🔧", color: "#FB923C", group: "Maintenance" },
    smc: { label: "SMC Contract", icon: "⚙️", color: "#A78BFA", group: "Maintenance" },
    custom: { label: "Custom", icon: "📄", color: "#6B82A8", group: "Other" },
};

export const getCat = id => CATS[id] || CATS.custom;

// ── CSV Parsing Aliases ─────────────────────────────────────────
export const CSV_ALIASES = {
    name: ["item name", "name", "record name", "title", "item", "licence name", "license name"],
    category: ["category", "type", "cat", "licence type", "license type"],
    vendor: ["vendor", "authority", "vendor/authority", "supplier", "agency", "issued by", "service provider"],
    dept: ["department", "dept", "team", "owner", "division", "responsible"],
    desc: ["description", "notes", "details", "remarks", "desc", "note"],
    issueDate: ["issue date", "start date", "issued on", "issued", "from date", "date of issue", "from"],
    expiryDate: ["expiry date", "due date", "expiry", "expire", "renewal date", "valid till", "valid upto", "due", "expires on", "valid until", "last date"],
    reminderDays: ["reminder days", "reminder", "notify before", "alert days", "days before", "alert before"],
    cost: ["cost", "amount", "price", "value", "fee", "charges", "₹", "rs", "inr", "payment"],
    cycle: ["cycle", "payment cycle", "frequency", "billing cycle", "period"],
    status: ["status", "condition"],
    paid: ["paid", "payment status", "paid?", "cleared", "settled", "payment done"],
    phone: ["phone", "whatsapp", "mobile", "contact", "phone number", "mobile number", "whatsapp number"],
    email: ["email", "email id", "email address", "mail"],
    propName: ["property", "location", "branch", "site", "unit", "place", "office", "premises"],
};

// ── Mock SaaS Data ─────────────────────────────────────────────
export const ORGS = [
    { id: "default", name: "Main HQ", icon: "🏢" },
    { id: "branch-a", name: "Gurgaon Office", icon: "🏙️" },
];

export const VENDORS_DATA = [
    { id: "bescom", name: "BESCOM", category: "electricity" },
    { id: "fssai", name: "FSSAI Authority", category: "fssai" },
];

// ── Role Permissions ───────────────────────────────────────────
export const ROLES = {
    admin: {
        label: "Admin", icon: "👑", color: "#4F8EF7",
        pages: ["dashboard", "live", "records", "renewal", "alerts", "reports", "settings"],
        can: ["addRecord", "editRecord", "deleteRecord", "markPaid", "sendAlert", "runAI", "exportCSV", "reupload", "manageRenewals", "changeSettings"],
    },
    manager: {
        label: "Manager", icon: "💼", color: "#F59E0B",
        pages: ["dashboard", "records", "renewal", "alerts", "reports"],
        can: ["addRecord", "editRecord", "markPaid", "sendAlert", "exportCSV", "manageRenewals"],
    },
    viewer: {
        label: "Viewer", icon: "👀", color: "#6B82A8",
        pages: ["dashboard", "live", "records", "renewal", "alerts", "reports"],
        can: ["addRecord", "editRecord", "markPaid", "exportCSV"],
    },
};

export const can = (role, action) => ROLES[role]?.can.includes(action);
