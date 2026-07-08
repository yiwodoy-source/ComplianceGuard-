import React, { useState } from "react";
import { V } from "../../utils/constants";
import { getStage, STAGE_KEYS, RENEWAL_CHECKLISTS } from "../../utils/renewal-engine";
import { fmtINR, daysLeft, fmtDate, uid } from "../../utils/formatters";
import { Card } from "../Shared/Card";
import { Badge } from "../Shared/Badge";
import { Btn } from "../Shared/Btn";
import { Input } from "../Shared/Input";
import { Spinner } from "../Shared/Btn";

function ChecklistItem({ step, index }) {
    const [done, setDone] = useState(false);
    return (
        <div onClick={() => setDone(p => !p)} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "9px 12px", background: done ? V.g + "0A" : V.card2, border: `1px solid ${done ? V.g + "30" : V.b}`, borderRadius: 9, cursor: "pointer" }}>
            <div style={{ width: 18, height: 18, borderRadius: 5, border: `2px solid ${done ? V.g : V.b}`, background: done ? V.g : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                {done && <span style={{ color: "#fff", fontSize: 11, fontWeight: 800 }}>✓</span>}
            </div>
            <span style={{ fontSize: 12, color: done ? V.dim : V.t, textDecoration: done ? "line-through" : "none" }}>{step}</span>
        </div>
    );
}

function RenewalCaseDetail({ caseData, record, onBack, onAdvance, onComplete, onUpdateCase, showToast }) {
    const [tab, setTab] = useState("pipeline");
    const [note, setNote] = useState("");

    if (!caseData) return null;

    const currentStageDef = getStage(caseData.currentStage);

    const addNote = () => {
        if (!note.trim()) return;
        const n = { id: uid(), text: note.trim(), author: "You", timestamp: new Date().toISOString(), type: "note" };
        onUpdateCase({ ...caseData, notes: [n, ...(caseData.notes || [])] });
        setNote("");
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                    <Btn onClick={onBack} variant="ghost" size="sm">← Back</Btn>
                    <div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: V.t }}>{caseData.recordName}</div>
                        <div style={{ fontSize: 12, color: V.mid }}>Renewal • {caseData.category}</div>
                    </div>
                </div>
                <Badge color={currentStageDef.color}>{currentStageDef.label}</Badge>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 20, borderBottom: `1px solid ${V.b}` }}>
                {["pipeline", "notes", "checklist", "info"].map(t => (
                    <button key={t} onClick={() => setTab(t)} style={{ padding: "10px 0", borderTop: "none", borderLeft: "none", borderRight: "none", borderBottom: `2px solid ${tab === t ? V.a : "transparent"}`, background: "none", color: tab === t ? V.a : V.mid, cursor: "pointer", fontWeight: tab === t ? 700 : 400, textTransform: "capitalize", fontSize: 12 }}>{t}</button>
                ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 20 }}>
                {tab === "pipeline" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {caseData.stages.map((s, idx) => {
                            const def = getStage(s.stageKey);
                            const isDone = s.status === "done";
                            const isCur = s.stageKey === caseData.currentStage;
                            return (
                                <Card key={s.id} style={{ padding: "14px 16px", borderLeft: `4px solid ${isDone ? V.g : isCur ? def.color : V.b}` }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                                            <div style={{ fontSize: 16 }}>{isDone ? "✅" : def.icon}</div>
                                            <div>
                                                <div style={{ fontSize: 13, fontWeight: 700, color: isDone ? V.g : V.t }}>{def.label}</div>
                                                <div style={{ fontSize: 11, color: V.dim }}>{def.desc}</div>
                                            </div>
                                        </div>
                                        {isCur && caseData.status === "active" && (
                                            <Btn onClick={() => { const next = STAGE_KEYS[idx + 1]; if (next) onAdvance(caseData.id, next); else onComplete(caseData.id, ""); }} size="sm">Mark Done →</Btn>
                                        )}
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                )}

                {tab === "notes" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <Card style={{ padding: 16 }}>
                            <Input type="textarea" value={note} onChange={setNote} placeholder="Add a note or update..." rows={3} />
                            <div style={{ textAlign: "right", marginTop: 10 }}>
                                <Btn onClick={addNote} disabled={!note.trim()} size="sm">Add Note</Btn>
                            </div>
                        </Card>
                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {(caseData.notes || []).map(n => (
                                <div key={n.id} style={{ padding: 12, background: V.card, borderRadius: 10, border: `1px solid ${V.b}` }}>
                                    <div style={{ fontSize: 12, color: V.t }}>{n.text}</div>
                                    <div style={{ fontSize: 10, color: V.dim, marginTop: 4 }}>{n.author} • {fmtDate(n.timestamp)}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {tab === "checklist" && (
                    <Card style={{ padding: 20 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: V.t }}>Renewal Checklist</div>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {(RENEWAL_CHECKLISTS[record?.category] || RENEWAL_CHECKLISTS.custom).map((step, i) => (
                                <ChecklistItem key={i} step={step} index={i} />
                            ))}
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
}

export { RenewalCaseDetail };
