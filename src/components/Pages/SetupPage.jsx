import React, { useState, useRef } from "react";
import { V, CATS, getCat } from "../../utils/constants";
import { fmtINR, daysLeft, fmtDate, uid } from "../../utils/formatters";
import { parseUploadedCSV } from "../../utils/csv-engine";
import { extractRecordsFromDocument } from "../../utils/ai-engine";
import { Btn } from "../Shared/Btn";
import { Spinner } from "../Shared/Btn";
import { Card } from "../Shared/Card";

function DocScanPage({ onConnect, anthropicKey }) {
    const [files, setFiles] = useState([]);
    const [scanning, setScanning] = useState(false);
    const [drag, setDrag] = useState(false);
    const fileRef = useRef();

    const allRecords = files.flatMap(f => f.records || []);
    const hasResults = files.some(f => f.status === "done");

    const addFiles = incoming => {
        const valid = Array.from(incoming).filter(f =>
            f.type.startsWith("image/") ||
            f.type === "application/pdf" ||
            f.name.match(/\.(pdf|jpg|jpeg|png|webp|gif|txt)$/i)
        );
        if (!valid.length) return;
        setFiles(p => [
            ...p,
            ...valid.map(f => ({ id: uid(), file: f, status: "pending", records: [], error: null })),
        ]);
    };

    const scanAll = async () => {
        if (!anthropicKey) return;
        setScanning(true);
        setFiles(p => p.map(f => f.status === "pending" ? { ...f, status: "scanning" } : f));
        for (const entry of files.filter(f => f.status === "pending" || f.status === "scanning")) {
            const { records, error } = await extractRecordsFromDocument(entry.file, anthropicKey);
            setFiles(p => p.map(f => f.id === entry.id ? { ...f, status: error ? "error" : "done", records, error } : f));
        }
        setScanning(false);
    };

    const removeFile = id => setFiles(p => p.filter(f => f.id !== id));
    const confirm = () => onConnect({ fileName: `${files.length} documents scanned`, headers: [], colMap: {}, errors: [], totalRows: allRecords.length, records: allRecords, source: "doc_scan" });

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
                <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 22, fontWeight: 900, color: V.t }}>Scan documents with AI</div>
                <div style={{ fontSize: 12, color: V.mid, lineHeight: 1.6 }}>Upload photos or PDFs of licenses, bills, or contracts. Claude AI extracts details automatically.</div>
            </div>
            <div onClick={() => fileRef.current.click()} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
                style={{ border: `2px dashed ${drag ? V.a : V.bhi}`, borderRadius: 14, padding: "28px 20px", textAlign: "center", cursor: "pointer", background: drag ? V.a + "0A" : V.card }}>
                <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt" multiple style={{ display: "none" }} onChange={e => addFiles(e.target.files)} />
                <div style={{ fontSize: 32, marginBottom: 10 }}>{drag ? "📂" : "🔍"}</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: V.t }}>{drag ? "Release to add files" : "Drop documents here"}</div>
            </div>
            {files.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{files.map(entry => (
                <div key={entry.id} style={{ background: V.card, border: `1px solid ${entry.status === "error" ? V.r + "40" : entry.status === "done" ? V.g + "30" : V.b}`, borderRadius: 11, padding: "11px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 9, background: V.card2, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                            {entry.status === "scanning" ? <Spinner size={18} color={V.a} /> : entry.status === "done" ? "✅" : "📄"}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 700, color: V.t }}>{entry.file.name}</div>
                        </div>
                        {entry.status !== "scanning" && <button onClick={() => removeFile(entry.id)} style={{ background: "none", border: "none", color: V.dim, cursor: "pointer" }}>✕</button>}
                    </div>
                </div>
            ))}</div>}
            {files.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {files.some(f => f.status === "pending") && <Btn size="lg" style={{ width: "100%", justifyContent: "center" }} onClick={scanAll} disabled={scanning || !anthropicKey} icon="🤖">{scanning ? "Scanning..." : "Scan with AI"}</Btn>}
                    {hasResults && allRecords.length > 0 && <Btn size="lg" variant="success" style={{ width: "100%", justifyContent: "center" }} onClick={confirm} icon="🚀">Import {allRecords.length} records →</Btn>}
                </div>
            )}
        </div>
    );
}

function SetupPage({ onConnect, anthropicKey }) {
    const [preview, setPrev] = useState(null);
    const [tab, setTab] = useState("csv");
    const fileRef = useRef();

    const processFile = async file => {
        if (!file) return;
        const text = await file.text();
        const result = parseUploadedCSV(text);
        setPrev({ ...result, fileName: file.name });
    };

    return (
        <div style={{ display: "flex", height: "100vh", background: V.bg, overflow: "hidden", width: "100%" }}>
            <div style={{ width: 380, flexShrink: 0, background: V.sf, borderRight: `1px solid ${V.b}`, padding: "36px 28px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 36 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 13, background: `linear-gradient(135deg,${V.a},#6366F1)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>🛡️</div>
                    <div style={{ fontSize: 18, fontWeight: 900, color: V.t }}>ComplianceGuard</div>
                </div>
                <div style={{ fontSize: 12, color: V.mid, lineHeight: 1.7 }}>Track licenses, NOCs, bills & renewals. Get AI-powered alerts before anything expires.</div>
            </div>
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "32px 40px" }}>
                <div style={{ width: "100%", maxWidth: 560 }}>
                    {!preview ? (
                        <>
                            <div style={{ display: "flex", gap: 6, marginBottom: 22, background: V.card, borderRadius: 12, padding: 5, border: `1px solid ${V.b}` }}>
                                {[{ id: "csv", icon: "📂", label: "CSV" }, { id: "scan", icon: "🔍", label: "AI Scan" }].map(t => (
                                    <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, padding: "9px 12px", borderRadius: 9, border: "none", cursor: "pointer", background: tab === t.id ? V.a : "transparent", color: tab === t.id ? "#fff" : V.mid, fontSize: 12, fontWeight: 700 }}>{t.icon} {t.label}</button>
                                ))}
                            </div>
                            {tab === "csv" ? (
                                <div onClick={() => fileRef.current.click()} style={{ border: `2px dashed ${V.bhi}`, borderRadius: 14, padding: "40px", textAlign: "center", cursor: "pointer", background: V.card }}>
                                    <input ref={fileRef} type="file" accept=".csv,.txt" style={{ display: "none" }} onChange={e => processFile(e.target.files[0])} />
                                    <div style={{ fontSize: 40, marginBottom: 16 }}>📂</div>
                                    <div style={{ fontSize: 16, fontWeight: 800, color: V.t }}>Drop Compliance CSV</div>
                                </div>
                            ) : <DocScanPage onConnect={onConnect} anthropicKey={anthropicKey} />}
                        </>
                    ) : (
                        <div style={{ textAlign: "center" }}>
                            <div style={{ fontSize: 40, marginBottom: 16 }}>📊</div>
                            <div style={{ fontSize: 18, fontWeight: 800, color: V.t }}>{preview.records.length} records ready</div>
                            <Btn size="lg" style={{ marginTop: 20 }} onClick={() => onConnect(preview)}>Confirm & Open Dashboard</Btn>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export { SetupPage };
