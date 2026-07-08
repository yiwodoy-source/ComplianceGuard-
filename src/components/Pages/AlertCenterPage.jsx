import React, { useState } from "react";
import { V } from "../../utils/constants";
import { Card } from "../Shared/Card";
import { Btn } from "../Shared/Btn";
import { Badge } from "../Shared/Badge";
import { Spinner } from "../Shared/Btn";

function AlertCenterPage({ records, alertLog, onSendAlert, onRunAI, aiData, aiLoading, alertConfig }) {
    const [selected, setSelected] = useState([]);

    const toggleSel = id => {
        setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
    };

    const selectAll = () => {
        if (selected.length === records.length) setSelected([]);
        else setSelected(records.map(r => r.id));
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* AI Controls */}
            <Card style={{ padding: "18px 22px", background: `linear-gradient(135deg, ${V.sf}, ${V.card})` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                        <div style={{ fontSize: 16, fontWeight: 900, color: V.t }}>AI Alert Engine</div>
                        <div style={{ fontSize: 11, color: V.mid, marginTop: 4 }}>Run bulk analysis to identify high-risk expirations and generate smart reminders.</div>
                    </div>
                    <Btn onClick={onRunAI} disabled={aiLoading} icon="🤖" size="lg">
                        {aiLoading ? <><Spinner size={14} /> Analysing...</> : "Run AI Analysis"}
                    </Btn>
                </div>
            </Card>

            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20 }}>
                {/* Alerts Table */}
                <Card style={{ padding: 0, overflow: "hidden" }}>
                    <div style={{ padding: "14px 20px", borderBottom: `1px solid ${V.b}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: V.t }}>Pending Alerts</div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <Btn onClick={selectAll} variant="ghost" size="sm">{selected.length === records.length ? "Deselect All" : "Select All"}</Btn>
                            <Btn disabled={selected.length === 0} size="sm">Send {selected.length} Alerts</Btn>
                        </div>
                    </div>
                    <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                            <thead>
                                <tr style={{ background: V.card2, textAlign: "left" }}>
                                    <th style={{ padding: "10px 20px", width: 40 }}><input type="checkbox" checked={selected.length === records.length && records.length > 0} onChange={selectAll} /></th>
                                    <th style={{ padding: "10px 20px", color: V.dim, fontWeight: 600 }}>Record</th>
                                    <th style={{ padding: "10px 20px", color: V.dim, fontWeight: 600 }}>Contact Info</th>
                                    <th style={{ padding: "10px 20px", color: V.dim, fontWeight: 600 }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {records.slice(0, 50).map(r => (
                                    <tr key={r.id} style={{ borderBottom: `1px solid ${V.b}` }}>
                                        <td style={{ padding: "10px 20px" }}><input type="checkbox" checked={selected.includes(r.id)} onChange={() => toggleSel(r.id)} /></td>
                                        <td style={{ padding: "10px 20px" }}>
                                            <div style={{ fontWeight: 700, color: V.t }}>{r.name}</div>
                                            <div style={{ fontSize: 9, color: V.dim }}>{r.vendor}</div>
                                        </td>
                                        <td style={{ padding: "10px 20px" }}>
                                            <div style={{ color: V.mid }}>{r.phone || "No Phone"}</div>
                                            <div style={{ fontSize: 9, color: V.dim }}>{r.email || "No Email"}</div>
                                        </td>
                                        <td style={{ padding: "10px 20px" }}>
                                            <Btn variant="ghost" size="sm" onClick={() => onSendAlert(r)}>Send Individual</Btn>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>

                    {/* History */}
                <Card style={{ padding: "16px 20px" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: V.t, marginBottom: 16 }}>Alert History</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {alertLog.map(l => (
                            <div key={l.id} style={{ padding: 10, background: V.card2, borderRadius: 10, border: `1px solid ${V.b}` }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                                    <div style={{ fontSize: 11, fontWeight: 700, color: V.t }}>{l.recordName}</div>
                                    {l.status === "auto" && (
                                        <span style={{
                                            fontSize: 9, fontWeight: 800, letterSpacing: "0.5px",
                                            padding: "1px 6px", borderRadius: 5,
                                            background: "var(--amber, #F59E0B)" + "20",
                                            color: "var(--amber, #F59E0B)",
                                            textTransform: "uppercase",
                                        }}>AUTO</span>
                                    )}
                                </div>
                                <div style={{ fontSize: 9, color: V.dim, marginTop: 2 }}>{l.time} · via {l.channels.join(", ")}</div>
                                <div style={{ fontSize: 9, color: V.g, fontWeight: 700, marginTop: 4 }}>✓ Delivered</div>
                            </div>
                        ))}
                        {alertLog.length === 0 && <div style={{ fontSize: 11, color: V.dim, textAlign: "center", padding: 20 }}>No alerts sent yet.</div>}
                    </div>
                </Card>
            </div>
        </div>
    );
}

export { AlertCenterPage };
