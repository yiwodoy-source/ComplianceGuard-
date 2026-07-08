import React from "react";
import { V, getCat } from "../../utils/constants";
import { fmtINR, daysLeft, fmtDate } from "../../utils/formatters";
import { Card } from "../Shared/Card";
import { Badge } from "../Shared/Badge";
import { Btn } from "../Shared/Btn";

function RecordDetailPage({ record, onBack, onSendAlert, onMarkPaid, showToast }) {
    if (!record) return null;
    const d = daysLeft(record.expiryDate);
    const cat = getCat(record.category);

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Header */}
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <Btn onClick={onBack} variant="ghost" size="sm">← Back to Records</Btn>
                <div style={{ fontSize: 18, fontWeight: 900, color: V.t }}>{record.name}</div>
                <Badge color={d < 0 ? V.r : d <= 30 ? V.am : V.g}>{d < 0 ? "Overdue" : "Active"}</Badge>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 20 }}>
                {/* Sidebar Info */}
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    <Card style={{ padding: 20 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: V.t, marginBottom: 16 }}>Details</div>
                        {[
                            { l: "Vendor", v: record.vendor },
                            { l: "Category", v: cat.label },
                            { l: "Property", v: record.propName },
                            { l: "Department", v: record.dept },
                            { l: "Cost", v: fmtINR(record.cost) },
                            { l: "Status", v: record.paid ? "Paid" : "Unpaid", c: record.paid ? V.g : V.r },
                        ].map(({ l, v, c }) => (
                            <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${V.b}` }}>
                                <span style={{ fontSize: 11, color: V.dim }}>{l}</span>
                                <span style={{ fontSize: 11, fontWeight: 700, color: c || V.t }}>{v}</span>
                            </div>
                        ))}
                    </Card>

                    <Card style={{ padding: 20 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: V.t, marginBottom: 16 }}>Quick Actions</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {!record.paid && <Btn onClick={() => onMarkPaid(record.id)} variant="success" style={{ width: "100%" }}>Mark as Paid</Btn>}
                            <Btn onClick={() => onSendAlert(record)} variant="ghost" style={{ width: "100%" }}>Send Alert Reminder</Btn>
                        </div>
                    </Card>
                </div>

                {/* Main Content (History, Documents, AI) */}
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    <Card style={{ padding: 20 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: V.t, marginBottom: 16 }}>Compliance Expiry</div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                            <div>
                                <div style={{ fontSize: 11, color: V.dim }}>Expiry Date</div>
                                <div style={{ fontSize: 16, fontWeight: 800, color: V.t }}>{fmtDate(record.expiryDate)}</div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                                <div style={{ fontSize: 11, color: V.dim }}>Time Remaining</div>
                                <div style={{ fontSize: 16, fontWeight: 800, color: d < 0 ? V.r : V.am }}>{d < 0 ? `${Math.abs(d)} Days Overdue` : `${d} Days Left`}</div>
                            </div>
                        </div>
                    </Card>

                    <Card style={{ padding: 20 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: V.t, marginBottom: 16 }}>Activity History</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                                <div style={{ width: 8, height: 8, borderRadius: "50%", background: V.g }} />
                                <div style={{ fontSize: 11, color: V.t }}>Record created automatically via CSV import.</div>
                                <div style={{ fontSize: 9, color: V.dim, flex: 1, textAlign: "right" }}>Jan 12, 2024</div>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
}

export { RecordDetailPage };
