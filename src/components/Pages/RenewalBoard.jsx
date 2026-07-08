import React from "react";
import { V } from "../../utils/constants";
import { STAGE_KEYS, getStage } from "../../utils/renewal-engine";
import { daysLeft, fmtINR } from "../../utils/formatters";
import { Card } from "../Shared/Card";
import { Badge } from "../Shared/Badge";
import { Btn } from "../Shared/Btn";

function RenewalBoard({ renewals, records, onOpen, onAdvance, onComplete, onAddCase }) {
    const active = renewals.filter(c => c.status === "active");

    const handleDrop = (targetStageKey) => {
        // Basic drag-and-drop placeholder logic
        // In a real app, this would use a library like dnd-kit or react-beautiful-dnd
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                    <div style={{ fontSize: 18, fontWeight: 900, color: V.t }}>Renewal Board</div>
                    <div style={{ fontSize: 12, color: V.mid }}>{active.length} active renewal cases in pipeline</div>
                </div>
                <Btn onClick={onAddCase} icon="+" size="lg">Open Renewal Case</Btn>
            </div>

            {/* Kanban Board */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14, minHeight: 600 }}>
                {STAGE_KEYS.map(stageKey => {
                    const stageDef = getStage(stageKey);
                    const cases = active.filter(c => c.currentStage === stageKey);
                    return (
                        <div key={stageKey} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 8px" }}>
                                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: stageDef.color }} />
                                    <span style={{ fontSize: 11, fontWeight: 800, color: V.t, textTransform: "uppercase", letterSpacing: ".5px" }}>{stageDef.label}</span>
                                </div>
                                <Badge color={stageDef.color}>{cases.length}</Badge>
                            </div>

                            <div style={{ flex: 1, background: V.sf, borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", gap: 10, border: `1px solid ${V.b}` }}>
                                {cases.map(c => {
                                    const r = records.find(rec => rec.id === c.recordId);
                                    const d = daysLeft(r?.expiryDate);
                                    return (
                                        <Card key={c.id} onClick={() => onOpen(c)} style={{ padding: 12, cursor: "pointer", borderLeft: `3px solid ${stageDef.color}` }}>
                                            <div style={{ fontSize: 11, fontWeight: 700, color: V.t, marginBottom: 4 }}>{c.recordName}</div>
                                            <div style={{ fontSize: 9, color: V.mid, marginBottom: 8 }}>{r?.vendor}</div>
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                <div style={{ fontSize: 9, fontWeight: 800, color: d < 0 ? V.r : d <= 30 ? V.am : V.g }}>{d}d</div>
                                                <div style={{ fontSize: 10, fontWeight: 700, color: V.t }}>{fmtINR(c.cost)}</div>
                                            </div>
                                        </Card>
                                    );
                                })}
                                {cases.length === 0 && <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: V.dim, fontSize: 10, border: `1px dashed ${V.b}`, borderRadius: 8, minHeight: 100 }}>Empty</div>}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export { RenewalBoard };
