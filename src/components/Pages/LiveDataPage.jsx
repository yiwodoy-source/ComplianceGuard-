import React from "react";
import { V } from "../../utils/constants";
import { Card } from "../Shared/Card";
import { Btn } from "../Shared/Btn";
import { Badge } from "../Shared/Badge";

function LiveDataPage({ records, csvMeta, onReupload, onExport, dirty, session }) {
    if (!csvMeta) return null;

    const isAdmin = session && session.role === "admin";

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Card style={{ padding: "20px 24px", background: V.sf }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                        <div style={{ fontSize: 18, fontWeight: 900, color: V.t, marginBottom: 4 }}>CSV Resource: {csvMeta.fileName}</div>
                        <div style={{ fontSize: 12, color: V.mid }}>{csvMeta.totalRows} rows processed · Fuzzy column mapping active</div>
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                        {isAdmin && onReupload && <Btn onClick={onReupload} variant="ghost" size="sm">Replace CSV</Btn>}
                        {onExport && <Btn onClick={onExport} variant={dirty ? "amber" : "ghost"} size="sm">Export CSV</Btn>}
                    </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginTop: 24 }}>
                    {Object.entries(csvMeta.colMap || {}).map(([csvCol, techCol]) => (
                        <div key={csvCol} style={{ padding: "10px 12px", background: V.card, borderRadius: 10, border: `1px solid ${V.b}` }}>
                            <div style={{ fontSize: 9, color: V.dim, textTransform: "uppercase", marginBottom: 3 }}>{techCol}</div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: V.t }}>{csvCol}</div>
                        </div>
                    ))}
                </div>
            </Card>

            <Card style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ padding: "14px 20px", borderBottom: `1px solid ${V.b}`, background: V.card2 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: V.t }}>Raw Records Preview (Server State)</div>
                </div>
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                        <thead>
                            <tr style={{ background: V.card2, textAlign: "left" }}>
                                <th style={{ padding: "10px 20px", color: V.dim, fontWeight: 600 }}>ID</th>
                                <th style={{ padding: "10px 20px", color: V.dim, fontWeight: 600 }}>Name</th>
                                <th style={{ padding: "10px 20px", color: V.dim, fontWeight: 600 }}>Vendor</th>
                                <th style={{ padding: "10px 20px", color: V.dim, fontWeight: 600 }}>Expiry</th>
                                <th style={{ padding: "10px 20px", color: V.dim, fontWeight: 600 }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {records.slice(0, 50).map(r => (
                                <tr key={r.id} style={{ borderBottom: `1px solid ${V.b}` }}>
                                    <td style={{ padding: "10px 20px", fontFamily: "monospace", color: V.dim }}>{r.id.slice(0, 8)}</td>
                                    <td style={{ padding: "10px 20px", fontWeight: 700, color: V.t }}>{r.name}</td>
                                    <td style={{ padding: "10px 20px", color: V.mid }}>{r.vendor}</td>
                                    <td style={{ padding: "10px 20px", color: V.t }}>{r.expiryDate}</td>
                                    <td style={{ padding: "10px 20px" }}>
                                        <Badge color={r.paid ? V.g : V.r}>{r.paid ? "Paid" : "Unpaid"}</Badge>
                                        {r._edited && <Badge color={V.am} style={{ marginLeft: 5 }}>Dirty</Badge>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
}

export { LiveDataPage };
