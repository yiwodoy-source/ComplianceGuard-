import { CSV_ALIASES } from "./constants";
import { uid, today, addDays, fmtDate } from "./formatters";

export function detectCsvCols(headers) {
    const map = {};
    for (const [key, aliases] of Object.entries(CSV_ALIASES)) {
        map[key] = -1;
        for (const alias of aliases) {
            const idx = headers.findIndex(h => h?.toString().trim().toLowerCase() === alias);
            if (idx !== -1) { map[key] = idx; break; }
        }
    }
    return map;
}

export function parseCSVLine(line) {
    const cells = []; let cur = ""; let inQ = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { inQ = !inQ; }
        else if (ch === ',' && !inQ) { cells.push(cur.trim()); cur = ""; }
        else cur += ch;
    }
    cells.push(cur.trim());
    return cells;
}

export function parseCsvDate(val) {
    if (!val) return null;
    const s = val.toString().trim();
    if (!s || s === "-" || s.toLowerCase() === "n/a") return null;
    // DD/MM/YYYY or DD-MM-YYYY
    const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
    if (dmy) {
        const y = dmy[3].length === 2 ? "20" + dmy[3] : dmy[3];
        return `${y}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    return null;
}

export function inferCategoryFromText(text = "", vendor = "") {
    const t = (text + " " + vendor).toLowerCase();
    if (t.match(/fssai|food safety|food licen/)) return "fssai";
    if (t.match(/fire noc|fire safety/)) return "fire_noc";
    if (t.match(/shop act|shop.*est|establishment/)) return "shop_act";
    if (t.match(/gst|goods.*service|gstin/)) return "gst";
    if (t.match(/property tax|house tax|municipal/)) return "prop_tax";
    if (t.match(/lease|rent agreement|tenancy/)) return "lease";
    if (t.match(/ownership|deed|title/)) return "ownership";
    if (t.match(/wifi|internet|broadband|fiber/)) return "wifi";
    if (t.match(/electric|power|msedcl|bescom/)) return "electricity";
    if (t.match(/water|sewage/)) return "water";
    if (t.match(/amc|annual maintenance/)) return "amc";
    if (t.match(/smc|service maintenance/)) return "smc";
    return "custom";
}

export function parseUploadedCSV(text) {
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) return { records: [], headers: [], colMap: {}, errors: ["File appears empty — needs a header row + data rows"], totalRows: 0 };
    const headers = parseCSVLine(lines[0]).map(h => h.replace(/^["']|["']$/g, ""));
    const colMap = detectCsvCols(headers);
    const records = [], errors = [];
    for (let i = 1; i < lines.length; i++) {
        try {
            const row = parseCSVLine(lines[i]);
            if (row.every(c => !c.trim())) continue;
            const get = k => colMap[k] >= 0 ? row[colMap[k]]?.toString().trim() || "" : "";
            const name = get("name");
            if (!name) continue;
            const catRaw = get("category"); const vendor = get("vendor") || "—";
            const category = inferCategoryFromText(catRaw || name, vendor);
            const expiryDate = parseCsvDate(get("expiryDate")) || addDays(today(), 365).toISOString().slice(0, 10);
            const issueDate = parseCsvDate(get("issueDate")) || addDays(today(), -30).toISOString().slice(0, 10);
            const cost = parseFloat(get("cost").replace(/[₹,\sRs\.]/gi, "")) || 0;
            const paidRaw = get("paid").toLowerCase();
            const paid = ["yes", "paid", "true", "1", "✓", "done", "cleared", "settled"].includes(paidRaw);
            records.push({
                id: uid(), rowNum: i + 1, name, category, vendor,
                dept: get("dept") || "General",
                description: get("desc") || catRaw || "",
                issueDate, expiryDate,
                reminderDays: parseInt(get("reminderDays")) || 30,
                cost, cycle: get("cycle") || "Yearly",
                status: get("status") || "Active", paid,
                phone: get("phone") || "", email: get("email") || "",
                propName: get("propName") || "Main Office",
                source: "csv", alertsSent: [], _edited: false,
            });
        } catch (e) { errors.push(`Row ${i + 1}: ${e.message}`); }
    }
    return { records, headers, colMap, errors, totalRows: lines.length - 1 };
}

export function buildWriteBackCSV(headers, colMap, records) {
    const setCell = (row, k, val) => { if (colMap[k] >= 0) row[colMap[k]] = `"${String(val).replace(/"/g, '""')}"`; };
    const rows = [headers.join(",")];
    for (const r of records) {
        const row = Array(headers.length).fill("");
        setCell(row, "name", r.name); setCell(row, "category", r.category); setCell(row, "vendor", r.vendor);
        setCell(row, "dept", r.dept); setCell(row, "desc", r.description || "");
        setCell(row, "issueDate", fmtDate(r.issueDate)); setCell(row, "expiryDate", fmtDate(r.expiryDate));
        setCell(row, "reminderDays", r.reminderDays); setCell(row, "cost", r.cost);
        setCell(row, "cycle", r.cycle); setCell(row, "status", r.status);
        setCell(row, "paid", r.paid ? "Yes" : "No");
        setCell(row, "phone", r.phone || ""); setCell(row, "email", r.email || ""); setCell(row, "propName", r.propName || "");
        rows.push(row.join(","));
    }
    return rows.join("\n");
}
