import React from "react";
import { V } from "../../utils/constants.js";
import { fmtDate, daysLeft, fmtINR } from "../../utils/formatters.js";
import { Badge, Chip } from "./Badge.jsx";

export const SectionHead = ({ title, count }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 12, fontWeight: 700, color: V.t }}>{title}</div>
        {count !== undefined && <Badge color={V.a}>{count}</Badge>}
    </div>
);

export const Empty = ({ icon, text }) => (
    <div style={{ textAlign: "center", padding: "22px 0", color: V.dim, fontSize: 12 }}>
        <div style={{ fontSize: 26, marginBottom: 6 }}>{icon}</div>{text}
    </div>
);

export const ib = (color, size = "md") => ({
    width: size === "sm" ? 24 : 28, height: size === "sm" ? 24 : 28,
    background: color + "14", border: `1px solid ${color}22`, borderRadius: 6,
    display: "flex", alignItems: "center", justifyContent: "center",
    cursor: "pointer", fontSize: size === "sm" ? 10 : 12, padding: 0, flexShrink: 0,
});

export function BillBars({ records }) {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const data = months.map((l, i) => {
        const mRecs = records.filter(r => new Date(r.expiryDate).getMonth() === i);
        return { l, v: mRecs.reduce((s, r) => s + r.cost, 0), count: mRecs.length };
    });
    const max = Math.max(...data.map(d => d.v), 1);
    return (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 90 }}>
            {data.map((d, i) => (
                <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                    <div style={{ width: "100%", height: 78, display: "flex", flexDirection: "column", justifyContent: "flex-end", position: "relative" }} title={`${d.l}: ${fmtINR(d.v)} (${d.count} records)`}>
                        <div style={{
                            width: "100%", height: `${Math.max((d.v / max) * 78, d.v > 0 ? 3 : 0)}px`,
                            background: d.v > 0 ? `linear-gradient(180deg,${V.a}CC,${V.a}66)` : "transparent",
                            borderRadius: "3px 3px 0 0", transition: "height 0.8s ease",
                            border: d.v > 0 ? `1px solid ${V.a}40` : "none",
                        }} />
                    </div>
                    <span style={{ fontSize: 9, color: V.dim }}>{d.l}</span>
                </div>
            ))}
        </div>
    );
}
