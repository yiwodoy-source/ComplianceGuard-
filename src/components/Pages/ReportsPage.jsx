import React, { useState } from "react";
import { V, getCat } from "../../utils/constants";
import { Card } from "../Shared/Card";
import { Btn } from "../Shared/Btn";
import { Badge } from "../Shared/Badge";
import { Progress } from "../Shared/Progress";
import { RiskBadge } from "../Shared/StatusHelpers";
import { fmtDate, fmtINR, daysLeft } from "../../utils/formatters";
import { exportPDF } from "../../utils/pdf-engine";

function ReportsPage({ records, aiData, showToast, alertConfig }) {
    const [active, setActive] = useState("upcoming");
    const types = [
        { id: "upcoming", label: "Upcoming Renewals", icon: "⏰" },
        { id: "overdue", label: "Overdue", icon: "🔴" },
        { id: "expenses", label: "Expense Summary", icon: "💰" },
        { id: "category", label: "By Category", icon: "📂" },
        { id: "unpaid", label: "Unpaid Bills", icon: "💳" },
        { id: "idp", label: "IDP Verification", icon: "🤖" },
    ];

    const getData = () => {
        switch (active) {
            case "upcoming": return records.filter(r => { const d = daysLeft(r.expiryDate); return d >= 0 && d <= 60; }).sort((a, b) => daysLeft(a.expiryDate) - daysLeft(b.expiryDate));
            case "overdue": return records.filter(r => daysLeft(r.expiryDate) < 0);
            case "unpaid": return records.filter(r => !r.paid);
            case "category": return Object.entries(
                records.reduce((acc, r) => { const g = getCat(r.category).group; if (!acc[g]) acc[g] = { name: g, count: 0, cost: 0 }; acc[g].count++; acc[g].cost += r.cost; return acc; }, {}
                )).map(([, v]) => v).sort((a, b) => b.cost - a.cost);
            case "expenses": {
                const m = {};
                records.forEach(r => {
                    const mo = new Date(r.expiryDate).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
                    if (!m[mo]) m[mo] = { month: mo, count: 0, total: 0 }; m[mo].count++; m[mo].total += r.cost;
                });
                return Object.values(m);
            }
            case "idp": {
                const m = {};
                records.forEach(r => {
                    const t = r.documentType || "Manual Entry";
                    if (!m[t]) m[t] = { name: t, count: 0, conf: 0, low: 0 };
                    m[t].count++;
                    m[t].conf += (r.confidence || 0);
                    if (r.confidence > 0 && r.confidence < 0.7) m[t].low++;
                });
                return Object.values(m).map(x => ({
                    ...x,
                    avgConf: x.conf / x.count,
                    cost: x.count // for the progress bar reuse
                }));
            }
            default: return [];
        }
    };
    const data = getData();
    const total = data.reduce((s, r) => s + (r.cost || r.total || 0), 0);

    const exportCSV = () => {
        const isAgg = ["category", "expenses"].includes(active);
        const headers = isAgg ? ["Name", "Count", "Total Cost"] : ["Name", "Category", "Vendor", "Expiry Date", "Cost", "Status", "Paid"];
        const rows = isAgg ? data.map(d => [d.name || d.month, d.count, d.total || d.cost]) : data.map(r => [r.name, getCat(r.category).label, r.vendor, fmtDate(r.expiryDate), r.cost, r.status, r.paid ? "Yes" : "No"]);
        const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `${active}_report.csv`; a.click();
        showToast({ title: "CSV exported", icon: "📥", color: V.g });
    };

    return (
        <div style={{ animation: "fadeUp 0.35s ease" }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
                {types.map(t => (
                    <button key={t.id} onClick={() => setActive(t.id)} style={{
                        padding: "7px 14px", borderRadius: 9, fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "'Outfit',sans-serif",
                        border: `1px solid ${active === t.id ? V.a : V.b}`, background: active === t.id ? V.a : "transparent",
                        color: active === t.id ? "#fff" : V.mid, display: "flex", alignItems: "center", gap: 5, transition: "all 0.15s"
                    }}>{t.icon} {t.label}</button>
                ))}
                <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
                    <Btn variant="ghost" size="sm" onClick={exportCSV} icon="📥">CSV</Btn>
                    <Btn variant="ghost" size="sm" onClick={() => exportPDF(data, alertConfig?.orgName, showToast)} icon="📄">PDF</Btn>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 14 }}>
                {[{ l: "Records", v: data.length, icon: "📋" }, { l: "Total Value", v: fmtINR(total), icon: "💰" }, { l: "Report Type", v: types.find(t => t.id === active)?.label, icon: "📊" }].map(({ l, v, icon }) => (
                    <Card key={l} style={{ padding: "12px 16px", display: "flex", gap: 10, alignItems: "center" }}>
                        <span style={{ fontSize: 24 }}>{icon}</span>
                        <div>
                            <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 16, fontWeight: 800, color: V.t }}>{v}</div>
                            <div style={{ fontSize: 10, color: V.dim }}>{l}</div>
                        </div>
                    </Card>
                ))}
            </div>

            {aiData && active === "expenses" && (
                <Card style={{ padding: "14px 18px", marginBottom: 12 }}>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 12, fontWeight: 700, color: V.t, marginBottom: 10 }}>🤖 AI Cost Forecast</div>
                    <div style={{ display: "flex", gap: 20 }}>
                        {[{ l: "Next Month", v: aiData.costForecast?.nextMonth }, { l: "Next Quarter", v: aiData.costForecast?.nextQuarter }, { l: "Next Year", v: aiData.costForecast?.nextYear }].map(({ l, v }) => (
                            <div key={l} style={{ background: V.bg, borderRadius: 8, padding: "10px 14px", flex: 1, textAlign: "center" }}>
                                <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 16, fontWeight: 800, color: V.tl }}>{fmtINR(v || 0)}</div>
                                <div style={{ fontSize: 10, color: V.dim, marginTop: 2 }}>{l}</div>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            <Card style={{ overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead><tr style={{ background: V.sf }}>
                        {(["category", "expenses"].includes(active)
                            ? ["Name", "Records", "Total Cost", "Bar"]
                            : ["Name", "Category", "Vendor", "Property", "Expiry", "Cost", "Status", "Paid"]
                        ).map(h => <th key={h} style={{ padding: "9px 14px", textAlign: "left", fontSize: 9, fontWeight: 700, color: V.dim, letterSpacing: "0.4px", textTransform: "uppercase" }}>{h}</th>)}
                    </tr></thead>
                    <tbody>{data.length === 0 ? (
                        <tr><td colSpan={8} style={{ padding: 36, textAlign: "center", color: V.dim, fontSize: 12 }}>No data for this report</td></tr>
                    ) : ["category", "expenses"].includes(active) ? data.map((d, i) => (
                        <tr key={i} style={{ borderTop: `1px solid ${V.b}`, background: i % 2 === 0 ? V.card : V.card2 }}>
                            <td style={{ padding: "9px 14px", fontWeight: 700, fontSize: 13, color: V.t }}>{d.name || d.month}</td>
                            <td style={{ padding: "9px 14px", fontFamily: "'Outfit',sans-serif", fontSize: 13, fontWeight: 700, color: V.t }}>{d.count}</td>
                            <td style={{ padding: "9px 14px", fontFamily: "'Outfit',sans-serif", fontSize: 14, fontWeight: 800, color: V.a }}>{fmtINR(d.total || d.cost || 0)}</td>
                            <td style={{ padding: "9px 14px", width: 160 }}>
                                <Progress value={(d.total || d.cost || 0)} max={Math.max(...data.map(x => x.total || x.cost || 1))} color={V.a} h={4} />
                            </td>
                        </tr>
                    )) : active === "idp" ? data.map((d, i) => (
                        <tr key={i} style={{ borderTop: `1px solid ${V.b}`, background: i % 2 === 0 ? V.card : V.card2 }}>
                            <td style={{ padding: "9px 14px", fontWeight: 700, fontSize: 13, color: V.t }}>{d.name}</td>
                            <td style={{ padding: "9px 14px", fontSize: 13, fontWeight: 700, color: V.t }}>{d.count}</td>
                            <td style={{ padding: "9px 14px", color: d.avgConf < 0.7 && d.avgConf > 0 ? V.r : V.g, fontWeight: 800 }}>
                                {d.avgConf > 0 ? `${Math.round(d.avgConf * 100)}% Avg` : "N/A"}
                            </td>
                            <td style={{ padding: "9px 14px", fontSize: 11, color: d.low > 0 ? V.r : V.dim }}>
                                {d.low > 0 ? `⚠️ ${d.low} Needs Review` : "✓ Clean"}
                            </td>
                        </tr>
                    )) : data.map((r, i) => (
                        <tr key={r.id || i} style={{ borderTop: `1px solid ${V.b}`, background: i % 2 === 0 ? V.card : V.card2 }}>
                            <td style={{ padding: "9px 14px", fontSize: 12, fontWeight: 700, color: V.t }}>{r.name}</td>
                            <td style={{ padding: "9px 14px", fontSize: 11, color: V.mid }}>{getCat(r.category).icon} {getCat(r.category).label}</td>
                            <td style={{ padding: "9px 14px", fontSize: 11, color: V.mid }}>{r.vendor}</td>
                            <td style={{ padding: "9px 14px", fontSize: 10, color: "#AAB4C0" }}>{r.propName}</td>
                            <td style={{ padding: "9px 14px", fontSize: 11, fontFamily: "'JetBrains Mono',monospace", color: V.t, whiteSpace: "nowrap" }}>{fmtDate(r.expiryDate)}</td>
                            <td style={{ padding: "9px 14px", fontFamily: "'Outfit',sans-serif", fontSize: 12, fontWeight: 700, color: V.t }}>{fmtINR(r.cost)}</td>
                            <td style={{ padding: "9px 14px" }}><RiskBadge record={r} /></td>
                            <td style={{ padding: "9px 14px" }}><Badge color={r.paid ? V.g : V.r}>{r.paid ? "Paid" : "Unpaid"}</Badge></td>
                        </tr>
                    ))}</tbody>
                </table>
            </Card>
        </div>
    );
}

export { ReportsPage };
