import React from "react";
import { V, getCat } from "../../utils/constants";
import { fmtINR, daysLeft, fmtDate } from "../../utils/formatters";
import { Card } from "../Shared/Card";
import { Badge } from "../Shared/Badge";
import { Progress } from "../Shared/Progress";
import { Btn } from "../Shared/Btn";

function StatCard({ icon, label, value, color, sub, trend, onClick }) {
    return (
        <Card onClick={onClick} style={{ padding: "16px 18px", cursor: onClick ? "pointer" : "default", transition: "transform .2s" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: color + "14", color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{icon}</div>
                {trend && <div style={{ fontSize: 10, fontWeight: 700, color: trend > 0 ? V.r : V.g, background: (trend > 0 ? V.r : V.g) + "10", padding: "2px 6px", borderRadius: 6 }}>{trend > 0 ? "+" : ""}{trend}%</div>}
            </div>
            <div style={{ fontSize: 11, fontWeight: 600, color: V.mid, textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: V.t, fontFamily: "'Outfit',sans-serif" }}>{value}</div>
            {sub && <div style={{ fontSize: 10, color: V.dim, marginTop: 6, display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 4, height: 4, borderRadius: "50%", background: color }} /> {sub}</div>}
        </Card>
    );
}

function BillBars({ records }) {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const data = months.map((m, i) => {
        const amt = records.filter(r => {
            const d = new Date(r.expiryDate);
            return d.getMonth() === i;
        }).reduce((s, r) => s + (r.cost || 0), 0);
        return { m, amt };
    });
    const max = Math.max(...data.map(d => d.amt), 1);
    return (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80, padding: "0 4px" }}>
            {data.map(d => (
                <div key={d.m} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                    <div style={{ width: "100%", background: V.a + "20", borderRadius: "3px 3px 0 0", height: (d.amt / max) * 100 + "%", minHeight: 2, position: "relative" }} title={`${d.m}: ${fmtINR(d.amt)}`}>
                        {d.amt > 0 && <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to top, ${V.a}00, ${V.a}40)` }} />}
                    </div>
                    <div style={{ fontSize: 8, color: V.dim, fontWeight: 600 }}>{d.m}</div>
                </div>
            ))}
        </div>
    );
}

function DashboardPage({ records, aiData, onSelectRecord, onMarkPaid, onSendAlert, alertLog, renewals, onGoRenewal }) {
    const stats = {
        total: records.length,
        exp30: records.filter(r => { const d = daysLeft(r.expiryDate); return d >= 0 && d <= 30; }).length,
        overdue: records.filter(r => daysLeft(r.expiryDate) < 0).length,
        critical: records.filter(r => { const d = daysLeft(r.expiryDate); return d < 0 || d <= 7; }).length,
        unpaidAmt: records.filter(r => !r.paid).reduce((s, r) => s + (r.cost || 0), 0),
    };

    const upcomingRenewals = [...records]
        .filter(r => daysLeft(r.expiryDate) >= 0)
        .sort((a, b) => daysLeft(a.expiryDate) - daysLeft(b.expiryDate))
        .slice(0, 5);

    const activeRenewals = renewals.filter(c => c.status === "active");

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Stats Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16 }}>
                <StatCard icon="📋" label="Total Records" value={stats.total} color={V.a} sub={`${records.filter(r => r.paid).length} paid · ${records.filter(r => !r.paid).length} unpaid`} />
                <StatCard icon="🕒" label="Expiring (30d)" value={stats.exp30} color={V.am} trend={Math.round((stats.exp30 / (stats.total || 1)) * 100)} />
                <StatCard icon="🚨" label="Critical / Overdue" value={stats.overdue} color={V.r} sub={`${stats.critical} expiring in 7 days`} />
                <StatCard icon="💰" label="Unpaid Amount" value={fmtINR(stats.unpaidAmt)} color={V.g} sub="Total pending payments" />
                <StatCard icon="🤖" label="AI Confidence" value={`${Math.round(records.filter(r => r.confidence).reduce((s, r) => s + r.confidence, 0) / (records.filter(r => r.confidence).length || 1) * 100)}%`} color={V.a} sub={`${records.filter(r => (r.confidence || 0) < 0.7 && r.confidence > 0).length} needs review`} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20 }}>
                {/* Main Section */}
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    {/* Upcoming Compliance */}
                    <Card style={{ padding: 0, overflow: "hidden" }}>
                        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${V.b}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: V.t }}>Upcoming Compliance</div>
                            <Btn variant="ghost" size="sm">View All</Btn>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column" }}>
                            {upcomingRenewals.length === 0 ? (
                                <div style={{ padding: 40, textAlign: "center", color: V.dim, fontSize: 12 }}>No upcoming renewals found</div>
                            ) : upcomingRenewals.map((r, i) => (
                                <div key={r.id} onClick={() => onSelectRecord(r)} style={{ padding: "12px 20px", borderBottom: i < upcomingRenewals.length - 1 ? `1px solid ${V.b}` : "none", display: "flex", alignItems: "center", gap: 14, cursor: "pointer", transition: "background .2s" }}>
                                    <div style={{ fontSize: 20 }}>{getCat(r.category).icon}</div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontSize: 13, fontWeight: 700, color: V.t }}>{r.name}</div>
                                        <div style={{ fontSize: 11, color: V.dim }}>{r.vendor} · {r.propName}</div>
                                    </div>
                                    <div style={{ textAlign: "right" }}>
                                        <div style={{ fontSize: 12, fontWeight: 800, color: daysLeft(r.expiryDate) <= 7 ? V.r : V.am }}>{daysLeft(r.expiryDate)} days left</div>
                                        <div style={{ fontSize: 10, color: V.dim }}>{fmtDate(r.expiryDate)}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>

                    {/* AI Insights & Costs */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                        <Card style={{ padding: "16px 20px" }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: V.t, marginBottom: 16 }}>Cost Forecast (12m)</div>
                            <BillBars records={records} />
                        </Card>
                        <Card style={{ padding: "16px 20px", background: `linear-gradient(135deg, ${V.sf}, ${V.card})` }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: V.t, marginBottom: 4 }}>AI Risk Analysis</div>
                            <div style={{ fontSize: 11, color: V.dim, marginBottom: 16 }}>Health Score based on overall compliance</div>
                            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                                <div style={{ width: 70, height: 70, borderRadius: "50%", border: `6px solid ${V.b}`, borderTopColor: V.g, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 900, color: V.g }}>
                                    {aiData?.healthScore || 85}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: 11, color: V.t, fontWeight: 600, marginBottom: 4 }}>Compliance Health: Good</div>
                                    <Progress value={aiData?.healthScore || 85} color={V.g} />
                                    <div style={{ fontSize: 10, color: V.dim, marginTop: 8 }}>{aiData?.riskSummary || "System is stable. No immediate high-risk breaches detected."}</div>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>

                {/* Sidebar Section */}
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    {/* Active Renewal Pipeline */}
                    <Card style={{ padding: "16px 20px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: V.t }}>Renewal Workflow</div>
                            <Badge color={V.a}>{activeRenewals.length}</Badge>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            {activeRenewals.length === 0 ? (
                                <div style={{ padding: "10px 0", textAlign: "center", color: V.dim, fontSize: 11 }}>No active renewal cases.</div>
                            ) : activeRenewals.slice(0, 3).map(c => (
                                <div key={c.id} style={{ padding: 10, background: V.card2, borderRadius: 10, border: `1px solid ${V.b}` }}>
                                    <div style={{ fontSize: 11, fontWeight: 700, color: V.t, marginBottom: 2 }}>{c.recordName}</div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                        <div style={{ fontSize: 10, color: V.dim }}>Stage: {c.currentStage}</div>
                                        <div style={{ fontSize: 10, color: V.a, fontWeight: 700 }}>In Progress</div>
                                    </div>
                                </div>
                            ))}
                            <Btn onClick={onGoRenewal} variant="ghost" style={{ width: "100%", justifyContent: "center", marginTop: 4 }}>Go to Workflow Board →</Btn>
                        </div>
                    </Card>

                    {/* Recent Alerts */}
                    <Card style={{ padding: "16px 20px" }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: V.t, marginBottom: 16 }}>Recent Alerts</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            {alertLog.slice(0, 4).map(l => (
                                <div key={l.id} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                                    <div style={{ width: 24, height: 24, borderRadius: 6, background: V.a + "14", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, flexShrink: 0 }}>📨</div>
                                    <div>
                                        <div style={{ fontSize: 11, fontWeight: 600, color: V.t }}>{l.recordName}</div>
                                        <div style={{ fontSize: 9, color: V.dim }}>{l.time} · via {l.channels.join(", ")}</div>
                                    </div>
                                </div>
                            ))}
                            {alertLog.length === 0 && <div style={{ fontSize: 11, color: V.dim, textAlign: "center" }}>No alerts sent yet.</div>}
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
}

export { DashboardPage };
