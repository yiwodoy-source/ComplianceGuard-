import { fmtINR, daysLeft, fmtDate } from "./formatters";
import { getCat } from "./constants";

let _jsPDFPromise = null;

async function loadJsPDF() {
    if (typeof window === "undefined") return null;
    if (window.jspdf) return window.jspdf.jsPDF;
    if (_jsPDFPromise) return _jsPDFPromise;

    _jsPDFPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
        script.onload = () => resolve(window.jspdf.jsPDF);
        script.onerror = reject;
        document.head.appendChild(script);
    });
    return _jsPDFPromise;
}

/**
 * Core PDF generation logic.
 * Extracted for testability (can inject a mock JsPDF constructor).
 */
export function buildPDF(records, orgName, JsPDF) {
    const doc = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const texts = [];
    const pageW = 210;
    const margin = 14;
    const colW = [52, 28, 26, 20, 22, 28];
    const headers = ["Name", "Category", "Expiry", "Days", "Status", "Cost"];
    const dateStr = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const org = orgName || "ComplianceGuard";

    // Header
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 0, pageW, 22, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(org + " — Compliance Report", margin, 10);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${dateStr}  |  Records: ${records.length}`, margin, 17);

    // Table header
    let y = 30;
    doc.setFillColor(243, 244, 246);
    doc.rect(margin, y - 5, pageW - margin * 2, 8, "F");
    doc.setTextColor(100, 100, 120);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    let x = margin;
    headers.forEach((h, i) => { doc.text(h, x + 1, y); x += colW[i]; });

    // Rows
    doc.setFont("helvetica", "normal");
    y += 6;
    records.forEach((r, idx) => {
        const d = daysLeft(r.expiryDate);
        if (d < 0) doc.setFillColor(254, 226, 226);
        else if (d <= 30) doc.setFillColor(255, 251, 235);
        else doc.setFillColor(idx % 2 === 0 ? 255 : 249, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 251);
        doc.rect(margin, y - 4, pageW - margin * 2, 7, "F");

        doc.setTextColor(30, 30, 40);
        doc.setFontSize(8);
        x = margin;
        const name = (r.name || "").slice(0, 22);
        const cat = getCat(r.category).label.slice(0, 12);
        const expiry = fmtDate(r.expiryDate);
        const daysStr = d < 0 ? `${Math.abs(d)}d ago` : `${d}d`;
        const status = r.status || (d < 0 ? "Overdue" : "Active");
        const cost = fmtINR(r.cost);

        [name, cat, expiry, daysStr, status, cost].forEach((val, i) => {
            const s = String(val);
            doc.text(s, x + 1, y);
            texts.push(s);
            x += colW[i];
        });
        y += 7;
        if (y > 270) { doc.addPage(); y = 20; }
    });

    const filename = `${org.replace(/\s+/g, "_")}_compliance_${dateStr.replace(/\s/g, "_")}.pdf`;
    doc.save(filename);
    return { texts, filename };
}

export async function exportPDF(records, orgName, showToast) {
    if (!records || records.length === 0) {
        if (showToast) showToast({ title: "No records to export", icon: "📄", color: "#F59E0B" });
        return;
    }
    try {
        const JsPDF = await loadJsPDF();
        buildPDF(records, orgName, JsPDF);
        if (showToast) showToast({ title: "PDF exported", icon: "📄", color: "#10B981" });
    } catch (e) {
        if (showToast) showToast({ title: "PDF library failed to load", icon: "❌", color: "#EF4444" });
    }
}
