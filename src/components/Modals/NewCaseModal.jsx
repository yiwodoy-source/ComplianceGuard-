import React, { useState } from "react";
import { V, getCat } from "../../utils/constants";
import { daysLeft, fmtDate, uid, today, addDays } from "../../utils/formatters";
import { buildDefaultStages } from "../../utils/renewal-engine";
import { Btn } from "../Shared/Btn";
import { Input } from "../Shared/Input";
import { Card } from "../Shared/Card";

function NewCaseModal({ records, onSave, onClose }) {
    const [selectedRecord, setSel] = useState(null);
    const [assignee, setAssignee] = useState("");
    const [note, setNote] = useState("");
    const [searchQ, setSearchQ] = useState("");

    const filtered = records.filter(r =>
        !r.activeRenewalId &&
        (r.name.toLowerCase().includes(searchQ.toLowerCase()) || r.vendor.toLowerCase().includes(searchQ.toLowerCase()))
    ).slice(0, 20);

    const handleOpen = () => {
        if (!selectedRecord) return;
        const d = daysLeft(selectedRecord.expiryDate);
        const avail = Math.max(7, d - 2);
        const stages = buildDefaultStages(selectedRecord.category, avail);
        if (assignee) stages[0] = { ...stages[0], assignee };
        const newCase = {
            id: uid(),
            recordId: selectedRecord.id,
            recordName: selectedRecord.name,
            category: selectedRecord.category,
            triggeredAt: new Date().toISOString(),
            triggeredBy: "manual",
            targetExpiry: addDays(today(), 365).toISOString().slice(0, 10),
            status: "active",
            currentStage: "initiated",
            stages,
            notes: note.trim() ? [{ id: uid(), stageKey: "initiated", text: note.trim(), author: "You", timestamp: new Date().toISOString(), type: "note" }] : [],
            cost: selectedRecord.cost || 0,
            completedAt: null,
            newExpiry: null,
        };
        onSave(newCase, selectedRecord.id);
    };

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.82)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backdropFilter: "blur(10px)" }}
            onClick={e => e.target === e.currentTarget && onClose()}>
            <Card style={{ width: "100%", maxWidth: 560, maxHeight: "88vh", display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "16px 22px", borderBottom: `1px solid ${V.b}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: V.t }}>🔄 Open New Renewal Case</div>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: V.mid, cursor: "pointer" }}>✕</button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "18px 22px", display: "flex", flexDirection: "column", gap: 14 }}>
                    <Input label="Search Records" value={searchQ} onChange={setSearchQ} placeholder="Search records by name or vendor..." />
                    <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 260, overflowY: "auto" }}>
                        {filtered.map(r => {
                            const cat = getCat(r.category); const d = daysLeft(r.expiryDate);
                            const sel = selectedRecord?.id === r.id;
                            return (
                                <div key={r.id} onClick={() => setSel(r)} style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 11px", borderRadius: 9, border: `1px solid ${sel ? V.a + "50" : V.b}`, background: sel ? V.a + "10" : V.card2, cursor: "pointer" }}>
                                    <span style={{ fontSize: 16 }}>{cat.icon}</span>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: 12, fontWeight: 700, color: V.t }}>{r.name}</div>
                                        <div style={{ fontSize: 10, color: V.dim }}>{r.vendor}</div>
                                    </div>
                                    <div style={{ textAlign: "right" }}>
                                        <div style={{ fontSize: 12, fontWeight: 800, color: d < 0 ? V.r : V.g }}>{d}d</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    {selectedRecord && (
                        <>
                            <Input label="Assignee" value={assignee} onChange={setAssignee} placeholder="Assignee name" />
                            <Input label="Note" value={note} onChange={setNote} type="textarea" />
                        </>
                    )}
                </div>
                <div style={{ padding: "14px 22px", borderTop: `1px solid ${V.b}`, display: "flex", gap: 8 }}>
                    <Btn style={{ flex: 1 }} size="lg" onClick={handleOpen} disabled={!selectedRecord}>Open Case</Btn>
                    <Btn variant="ghost" style={{ flex: 1 }} size="lg" onClick={onClose}>Cancel</Btn>
                </div>
            </Card>
        </div>
    );
}

export { NewCaseModal };
