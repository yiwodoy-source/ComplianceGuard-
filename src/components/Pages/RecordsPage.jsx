import React, { useState } from "react";
import { V, getCat } from "../../utils/constants";
import { fmtINR, daysLeft, fmtDate } from "../../utils/formatters";
import { Badge } from "../Shared/Badge";
import { Btn } from "../Shared/Btn";
import { Card } from "../Shared/Card";

function RecordCard({ record: r, onSelect, onPay, onAlert, onEdit, onDelete }) {
    const cat = getCat(r.category);
    const d = daysLeft(r.expiryDate);
    const critical = d < 0 || d <= 7;
    const overdue = d < 0;

    return (
        <Card onClick={() => onSelect(r)} style={{ padding: "14px 16px", cursor: "pointer", transition: "transform .15s", borderLeft: `4px solid ${overdue ? V.r : d <= 30 ? V.am : V.g}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div style={{ width: 36, height: 36, borderRadius: 9, background: V.card2, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{cat.icon}</div>
                    <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: V.t }}>{r.name}</div>
                        <div style={{ fontSize: 10, color: V.dim }}>{r.vendor} · {r.propName}</div>
                    </div>
                </div>
                <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: overdue ? V.r : d <= 30 ? V.am : V.g }}>{overdue ? `${Math.abs(d)}d Overdue` : `${d}d Left`}</div>
                    <div style={{ fontSize: 10, color: V.dim }}>{fmtDate(r.expiryDate)}</div>
                </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 6 }}>
                    <Badge color={r.paid ? V.g : V.r}>{r.paid ? "Paid" : "Unpaid"}</Badge>
                    <Badge color={V.mid}>{cat.label}</Badge>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: V.t }}>{fmtINR(r.cost)}</div>
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 14 }}>
                {!r.paid && <Btn size="sm" style={{ flex: 1 }} onClick={e => { e.stopPropagation(); onPay(r.id); }}>Mark Paid</Btn>}
                <Btn variant="ghost" size="sm" style={{ flex: 1 }} onClick={e => { e.stopPropagation(); onAlert(r); }}>Send Alert</Btn>
                <Btn variant="ghost" size="sm" onClick={e => { e.stopPropagation(); onEdit(r); }}>✏️</Btn>
                {onDelete && <Btn variant="danger" size="sm" onClick={e => { e.stopPropagation(); onDelete(r.id); }}>🗑</Btn>}
            </div>
        </Card>
    );
}

function RecordsPage({ records, searchQ, onEdit, onDelete, onMarkPaid, onSendAlert, onSelectRecord }) {
    const [filter, setFilter] = useState("all");

    const filtered = records.filter(r => {
        const matchesSearch = r.name.toLowerCase().includes(searchQ.toLowerCase()) || r.vendor.toLowerCase().includes(searchQ.toLowerCase());
        if (filter === "all") return matchesSearch;
        if (filter === "unpaid") return matchesSearch && !r.paid;
        if (filter === "overdue") return matchesSearch && daysLeft(r.expiryDate) < 0;
        if (filter === "expiring") return matchesSearch && daysLeft(r.expiryDate) >= 0 && daysLeft(r.expiryDate) <= 30;
        return matchesSearch;
    });

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 8 }}>
                    {["all", "unpaid", "overdue", "expiring"].map(f => (
                        <button key={f} onClick={() => setFilter(f)} style={{ padding: "6px 12px", borderRadius: 8, border: `1px solid ${filter === f ? V.a : V.b}`, background: filter === f ? V.a + "14" : V.card, color: filter === f ? V.a : V.mid, fontSize: 11, fontWeight: 700, cursor: "pointer", textTransform: "capitalize" }}>{f}</button>
                    ))}
                </div>
                <div style={{ fontSize: 11, color: V.dim }}>Showing {filtered.length} records</div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                {filtered.map(r => (
                    <RecordCard key={r.id} record={r} onSelect={onSelectRecord || (() => { })} onPay={onMarkPaid} onAlert={onSendAlert} onEdit={onEdit} onDelete={onDelete} />
                ))}
            </div>
            {filtered.length === 0 && <div style={{ padding: 60, textAlign: "center", color: V.dim }}>No records found matching your filters</div>}
        </div>
    );
}

export { RecordsPage };
