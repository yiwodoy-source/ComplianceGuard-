import { uid, addDays } from "./formatters";
import { V } from "./constants";

export const STAGE_DEFS = [
    { key: "initiated", label: "Initiated", icon: "🚀", color: "#6366F1", desc: "Renewal case opened and assigned" },
    { key: "vendor_contacted", label: "Vendor Contacted", icon: "📞", color: "#3D7EFF", desc: "Authority / vendor informed" },
    { key: "docs_collected", label: "Docs Collected", icon: "📁", color: "#2DD4BF", desc: "All required documents gathered" },
    { key: "application_filed", label: "Application Filed", icon: "📤", color: "#F59E0B", desc: "Application submitted to authority" },
    { key: "payment_made", label: "Payment Made", icon: "💳", color: "#A78BFA", desc: "Renewal fees paid" },
    { key: "under_review", label: "Under Review", icon: "⏳", color: "#FB923C", desc: "Authority is processing" },
    { key: "inspection_done", label: "Inspection Done", icon: "🔍", color: "#38BDF8", desc: "Physical inspection completed (if needed)" },
    { key: "renewed", label: "Renewed ✓", icon: "🎉", color: "#22C55E", desc: "Certificate received, expiry updated" },
];

export const STAGE_KEYS = STAGE_DEFS.map(s => s.key);

export const getStage = key => STAGE_DEFS.find(s => s.key === key) || STAGE_DEFS[0];

export const RENEWAL_CHECKLISTS = {
    fssai: ["Download FSSAI renewal form from FoSCoS portal", "Gather food safety inspection reports", "Update FBO (Food Business Operator) details", "Upload premises proof and food safety plan", "Pay challan online via FoSCoS", "Book inspection appointment", "Collect renewed FSSAI certificate"],
    fire_noc: ["Contact local Fire Brigade office", "Prepare NOC application with premises plan", "Arrange fire extinguisher & equipment inspection", "Submit layout drawings with fire exit details", "Pay inspection fee", "Attend physical inspection", "Collect NOC from Fire Department"],
    shop_act: ["Download Shop & Establishment renewal form", "Prepare list of employees with details", "Arrange inspection of premises if needed", "Submit form to Labour Department", "Pay renewal fee", "Collect renewed certificate"],
    gst: ["Review and file all pending GST returns", "Check for any pending notices on GST portal", "Update registration details if changed", "Download latest GST certificate from portal", "Update bank details if applicable"],
    prop_tax: ["Calculate outstanding property tax dues", "Check for any penalty or arrears", "Prepare payment via municipal portal or cash", "Collect payment receipt", "Update property records if needed"],
    lease: ["Review lease agreement terms", "Initiate negotiation with landlord", "Prepare renewal agreement draft", "Get legal review of new agreement", "Execute renewed lease agreement", "Register agreement if required"],
    ownership: ["Verify current ownership documents", "Check for any pending dues or encumbrances", "Prepare renewal / re-registration documents", "Engage property lawyer", "Submit documents to sub-registrar", "Collect renewed ownership certificate"],
    wifi: ["Contact ISP for renewal quote", "Compare alternative plans", "Negotiate bandwidth and pricing", "Sign renewal agreement", "Process payment", "Confirm renewed service is active"],
    electricity: ["Download current electricity bill", "Check for any pending dues", "Process online payment via DISCOM portal", "Download payment receipt", "Update records with new due date"],
    water: ["Check pending water bill dues", "Download current bill from water authority portal", "Process payment online or at office", "Collect payment receipt", "Note next billing cycle"],
    amc: ["Review AMC scope of work", "Check equipment servicing history", "Negotiate AMC terms with vendor", "Execute renewed AMC agreement", "Schedule first service visit"],
    smc: ["Review SMC performance against SLA", "Renegotiate service terms if needed", "Execute renewed SMC agreement", "Confirm vendor resource deployment"],
    custom: ["Review current license/contract terms", "Contact relevant authority or vendor", "Gather required documents", "Submit renewal application", "Pay applicable fees", "Collect renewed certificate"],
};

export function buildDefaultStages(category, daysAvailable) {
    const skipInspection = !["fssai", "fire_noc", "shop_act"].includes(category);
    const activeStages = STAGE_DEFS.filter(s => !(skipInspection && s.key === "inspection_done"));
    const slotSize = Math.max(1, Math.floor((daysAvailable - 2) / activeStages.length));
    return activeStages.map((s, i) => ({
        id: uid(),
        stageKey: s.key,
        label: s.label,
        assignee: "",
        dueDate: addDays(new Date(), (i + 1) * slotSize).toISOString().slice(0, 10),
        completedAt: null,
        status: i === 0 ? "in_progress" : "pending",
        notes: "",
        alertSent: false,
    }));
}

export async function aiRenewalChecklist(record) {
    const base = RENEWAL_CHECKLISTS[record.category] || RENEWAL_CHECKLISTS.custom;
    try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: "claude-3-5-sonnet-20240620", max_tokens: 800,
                messages: [{
                    role: "user", content:
                        `You are a compliance renewal expert for Indian businesses. Generate a specific 6-8 step renewal checklist for:\n` +
                        `Record: ${record.name}\nCategory: ${record.category}\nVendor/Authority: ${record.vendor}\n\n` +
                        `Return ONLY a JSON array of strings (checklist steps). No markdown, no explanation.`
                }]
            })
        });
        const data = await res.json();
        const raw = data.content?.[0]?.text || "[]";
        const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
        return Array.isArray(parsed) ? parsed : base;
    } catch (e) {
        console.error("AI Checklist Error:", e);
        return base;
    }
}
