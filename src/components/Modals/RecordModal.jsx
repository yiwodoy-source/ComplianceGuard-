import React, { useState, useRef } from "react";
import { V, CATS } from "../../utils/constants.js";
import { today, addDays, uid } from "../../utils/formatters.js";
import { Input } from "../Shared/Input.jsx";
import { Btn, Spinner } from "../Shared/Btn.jsx";

import { extractLocally } from "../../utils/local-extractor.js";
import { analyzeDocumentWithAI } from "../../utils/ai-engine.js";

// ── Gemini AI document extraction ─────────────────────────────


// ── AI Upload Zone Component ──────────────────────────────────
function AIUploadZone({ onExtracted, config }) {
    const [dragging, setDragging] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [error, setError] = useState("");
    const [fileName, setFileName] = useState("");
    const inputRef = useRef(null);
    const { geminiKey, anthropicKey, aiProvider = "auto" } = config || {};
    const isLocalOnly = aiProvider === "local" || (!geminiKey && !anthropicKey);

    const processFile = async (file) => {
        setError("");
        setFileName(file.name);
        setScanning(true);

        try {
            const mime = file.type || (file.name.endsWith(".pdf") ? "application/pdf" : "image/jpeg");

            if (aiProvider === "claude" && mime === "application/pdf") {
                throw new Error("Claude 3.5 Sonnet does not support PDF directly. Please use JPG/PNG or switch to Gemini.");
            }

            const b64 = await new Promise(r => {
                const reader = new FileReader();
                reader.onload = () => r(reader.result.split(",")[1]);
                reader.readAsDataURL(file);
            });

            console.log(`[RecordModal] Processing: ${file.name} (${mime}), Size: ${file.size}`);
            const result = await analyzeDocumentWithAI(b64, mime, config, file);
            onExtracted(result);
        } catch (e) {
            console.error("[RecordModal] Extraction Error:", e);
            setError(e.message || "Extraction failed");
        } finally {
            setScanning(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer?.files?.[0];
        if (file) processFile(file);
    };

    const handleFileInput = (e) => {
        const file = e.target?.files?.[0];
        if (file) processFile(file);
    };

    return (
        <div style={{ marginBottom: 14 }}>
            <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                style={{
                    border: `2px dashed ${dragging ? V.a : V.b}`,
                    borderRadius: 14,
                    padding: scanning ? "24px 20px" : "28px 20px",
                    textAlign: "center",
                    cursor: scanning ? "default" : "pointer",
                    background: dragging ? V.a + "08" : V.bg,
                    transition: "all .2s",
                }}
            >
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFileInput}
                    style={{ display: "none" }}
                />

                {scanning ? (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                        <div style={{ position: "relative", width: 48, height: 48 }}>
                            <Spinner size={48} color={V.a} />
                            <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{isLocalOnly ? "🔍" : "🤖"}</span>
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: V.a }}>
                            {isLocalOnly ? "Running Local Offline OCR..." : `AI Scanning via ${aiProvider === "claude" ? "Claude" : aiProvider === "openai" ? "OpenAI" : aiProvider === "ocrspace" ? "OCR.space" : "Gemini"}...`}
                        </div>
                        <div style={{ fontSize: 10, color: V.dim }}>{fileName}</div>
                        <div style={{
                            width: 200, height: 3, borderRadius: 2, background: V.b, overflow: "hidden",
                        }}>
                            <div style={{
                                width: "100%", height: "100%", background: `linear-gradient(90deg, ${V.a}, #6366F1)`,
                                animation: "slideRight 1.5s ease infinite",
                            }} />
                        </div>
                    </div>
                ) : (
                    <>
                        <div style={{ fontSize: 28, marginBottom: 8 }}>📸</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: V.t }}>
                            {isLocalOnly ? "Local Offline Smart Scanner" : "AI Quick Auto-Entry"}
                        </div>
                        <div style={{ fontSize: 11, color: V.mid, marginTop: 4, lineHeight: 1.5 }}>
                            Drop a license, invoice, or certificate here
                        </div>
                        <div style={{ fontSize: 10, color: V.dim, marginTop: 6 }}>
                            Supports JPG, PNG, PDF · Powered by {isLocalOnly ? "Tesseract.js OCR" : aiProvider === "claude" ? "Anthropic Claude 3.5" : aiProvider === "openai" ? "OpenAI GPT-4o" : aiProvider === "ocrspace" ? "OCR.space" : "Google Gemini 2.0 Flash"}
                        </div>
                        {isLocalOnly && (
                            <div style={{
                                marginTop: 10, padding: "6px 12px", background: V.g + "14",
                                border: `1px solid ${V.g}30`, borderRadius: 8,
                                fontSize: 10, color: V.g, display: "inline-block",
                            }}>
                                💡 Local Mode — Data generated locally with Tesseract.js. Add AI keys in Settings for precision.
                            </div>
                        )}
                    </>
                )}
            </div>

            {error && (
                <div style={{
                    marginTop: 8, padding: "8px 12px", background: V.r + "12",
                    border: `1px solid ${V.r}30`, borderRadius: 8,
                    fontSize: 11, color: V.r,
                }}>
                    ⚠️ {error}
                </div>
            )}

            <style>{`
                @keyframes slideRight {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
            `}</style>
        </div>
    );
}

// ── Main RecordModal ──────────────────────────────────────────
export function RecordModal({ record, onSave, onClose, config }) {
    const [form, setForm] = useState(record ? {
        ...record,
        description: record.description || record.desc || "",
    } : {
        name: "", category: "fssai", vendor: "", dept: "", description: "", propName: "Main Office",
        issueDate: today().toISOString().slice(0, 10),
        expiryDate: addDays(today(), 365).toISOString().slice(0, 10),
        reminderDays: 30, cost: 0, cycle: "Yearly", status: "Active", paid: false, phone: "", email: "", risk: "low"
    });
    const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
    const [aiApplied, setAiApplied] = useState(false);
    const [aiMeta, setAiMeta] = useState(null); // { type, confidence }

    const handleAIExtracted = (data) => {
        if (!data) return;
        setForm(p => ({
            ...p,
            name: data.item_name || data.name || p.name,
            vendor: data.vendor || p.vendor,
            category: data.category || p.category,
            cost: data.cost || p.cost,
            issueDate: data.issue_date || data.issueDate || p.issueDate,
            expiryDate: data.due_date || data.expiryDate || p.expiryDate,
            propName: data.location || data.propName || p.propName,
            cycle: data.payment_cycle || data.cycle || p.cycle,
            description: data.description || p.description,
            documentType: data.document_type || "Unknown",
            confidence: data.confidence_score || 0
        }));
        setAiMeta({
            type: data.document_type || "Unknown",
            confidence: data.confidence_score || 0
        });
        setAiApplied(true);
    };

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, animation: "fadeIn 0.2s ease", backdropFilter: "blur(10px)" }}>
            <div style={{ background: V.card2, border: `1px solid ${V.b}`, borderRadius: 18, width: "100%", maxWidth: 660, maxHeight: "90vh", overflow: "auto", boxShadow: "0 40px 120px rgba(0,0,0,0.8)" }}>
                <div style={{ padding: "16px 22px", borderBottom: `1px solid ${V.b}`, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: V.card2, zIndex: 1 }}>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 14, fontWeight: 800, color: V.t }}>{record ? "Edit Record" : "Add New Record"}</div>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: V.mid, cursor: "pointer", fontSize: 20, lineHeight: 1 }}>✕</button>
                </div>
                <div style={{ padding: "18px 22px", display: "flex", flexDirection: "column", gap: 14 }}>
                    {/* AI Upload Zone — only for new records */}
                    {!record && (
                        <AIUploadZone
                            onExtracted={handleAIExtracted}
                            config={config}
                        />
                    )}

                    {/* AI Applied Banner */}
                    {aiApplied && aiMeta && (
                        <div style={{
                            padding: "10px 14px", background: aiMeta.confidence < 0.7 ? V.r + "12" : V.g + "12",
                            border: `1px solid ${aiMeta.confidence < 0.7 ? V.r : V.g}30`, borderRadius: 10,
                            display: "flex", flexDirection: "column", gap: 6,
                        }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                <div style={{ fontSize: 11, color: aiMeta.confidence < 0.7 ? V.r : V.g, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                                    <span>{aiMeta.confidence < 0.7 ? "⚠️ Low Confidence Review" : "✅ AI Verification Successful"}</span>
                                </div>
                                <div style={{ fontSize: 10, fontWeight: 700, color: V.mid, background: V.b, padding: "2px 6px", borderRadius: 4 }}>
                                    {Math.round(aiMeta.confidence * 100)}% Confidence
                                </div>
                            </div>
                            <div style={{ fontSize: 10, color: V.t, display: "flex", gap: 10 }}>
                                <span>Classification: <strong>{aiMeta.type}</strong></span>
                                <span>Action: <strong>Validation & Review Required</strong></span>
                            </div>
                        </div>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                        <Input label="Item Name" value={form.name} onChange={v => set("name", v)} placeholder="FSSAI License" required />
                        <Input label="Category" value={form.category} onChange={v => set("category", v)} type="select" options={Object.entries(CATS).map(([k, v]) => ({ v: k, l: `${v.icon} ${v.label}` }))} />
                        <Input label="Vendor / Authority" value={form.vendor} onChange={v => set("vendor", v)} placeholder="FSSAI Authority" />
                        <Input label="Department" value={form.dept} onChange={v => set("dept", v)} placeholder="Compliance" />
                        <Input label="Property / Location" value={form.propName} onChange={v => set("propName", v)} placeholder="Main Office" />
                        <Input label="Cost (₹)" value={String(form.cost)} onChange={v => set("cost", parseFloat(v) || 0)} type="number" />
                    </div>
                    <Input label="Description" value={form.description || ""} onChange={v => set("description", v)} type="textarea" rows={2} placeholder="Brief description..." />
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                        <Input label="Issue Date" value={form.issueDate} onChange={v => set("issueDate", v)} type="date" />
                        <Input label="Expiry / Due Date" value={form.expiryDate} onChange={v => set("expiryDate", v)} type="date" required />
                        <Input label="Reminder (days before)" value={String(form.reminderDays)} onChange={v => set("reminderDays", parseInt(v) || 30)} type="number" />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                        <Input label="Payment Cycle" value={form.cycle} onChange={v => set("cycle", v)} type="select" options={["Monthly", "Quarterly", "Yearly", "One-time"]} />
                        <Input label="WhatsApp Number" value={form.phone} onChange={v => set("phone", v)} placeholder="+91-9XXXXXXXXX" />
                        <Input label="Email" value={form.email} onChange={v => set("email", v)} placeholder="contact@example.com" type="email" />
                    </div>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 12, color: V.t }}>
                        <input type="checkbox" checked={form.paid} onChange={e => set("paid", e.target.checked)} style={{ width: 15, height: 15, accentColor: V.a }} />
                        Mark as Paid
                    </label>
                    <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                        <Btn onClick={() => onSave(form)} disabled={!form.name} style={{ flex: 1, justifyContent: "center" }} size="lg">{record ? "Update Record" : "Save Record"}</Btn>
                        <Btn variant="ghost" onClick={onClose} style={{ flex: 1, justifyContent: "center" }} size="lg">Cancel</Btn>
                    </div>
                </div>
            </div>
        </div>
    );
}
