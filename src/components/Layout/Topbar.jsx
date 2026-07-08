import React from "react";
import { V } from "../../utils/constants";
import { today } from "../../utils/formatters";
import { Btn } from "../Shared/Btn";
import { ThemeToggle } from "../Shared/ThemeToggle";

function Topbar({ page, onSearch, searchQ, stats, notifCount, onNotif, onAdd, dirty, onExport, session, onLogout }) {
    const titles = { dashboard: "Dashboard", live: "CSV Data & Write-back", records: "All Records", renewal: "Renewal Board", alerts: "Alert Center", detail: "Record Detail", reports: "Reports & Export", settings: "Configuration" };
    return (
        <div style={{ height: 54, display: "flex", alignItems: "center", padding: "0 20px", borderBottom: `1px solid ${V.b}`, background: V.sf, gap: 10, flexShrink: 0, position: "sticky", top: 0, zIndex: 9 }}>
            <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 15, fontWeight: 800, color: V.t }}>{titles[page]}</div>
                <div style={{ fontSize: 10, color: V.dim }}>{today().toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</div>
            </div>

            {/* Quick pills */}
            <div style={{ display: "flex", gap: 2, background: V.card, border: `1px solid ${V.b}`, borderRadius: 9, padding: "3px" }}>
                {[{ l: "Records", v: stats.total, c: V.mid }, { l: "⚠ Expiring", v: stats.exp30, c: V.am }, { l: "🔴 Overdue", v: stats.overdue, c: V.r }].map(s => (
                    <div key={s.l} style={{ padding: "3px 10px", textAlign: "center" }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: s.c, fontFamily: "'Outfit',sans-serif" }}>{s.v}</div>
                        <div style={{ fontSize: 9, color: V.dim, letterSpacing: "0.3px" }}>{s.l}</div>
                    </div>
                ))}
            </div>

            {/* Search */}
            <div style={{ position: "relative", width: 190 }}>
                <span style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: V.dim, fontSize: 12, pointerEvents: "none" }}>⌕</span>
                <input value={searchQ} onChange={e => onSearch(e.target.value)} placeholder="Search records..."
                    style={{ width: "100%", background: V.card, border: `1px solid ${V.b}`, borderRadius: 9, padding: "6px 10px 6px 26px", color: V.t, fontSize: 12, outline: "none", fontFamily: "'Outfit',sans-serif" }} />
            </div>

            {/* Export CSV button — amber when unsaved changes */}
            {dirty && onExport && (
                <Btn onClick={onExport} variant="amber" size="sm" icon="⬇">Export Updated CSV</Btn>
            )}

            {onAdd && <Btn onClick={onAdd} size="sm" icon="+">Add Record</Btn>}

            {/* Notif bell */}
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ThemeToggle style={{ border: "none", background: V.card }} />
                <button onClick={onNotif} style={{ width: 34, height: 34, borderRadius: 9, background: V.card, border: `1px solid ${V.b}`, cursor: "pointer", color: V.mid, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                    🔔
                    {notifCount > 0 && <span style={{ position: "absolute", top: 4, right: 4, width: 14, height: 14, background: V.r, borderRadius: "50%", fontSize: 9, fontWeight: 800, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", border: `2px solid ${V.sf}` }}>{notifCount}</span>}
                </button>
            </div>

            {/* Role + Sign Out */}
            {session && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 8, borderLeft: `1px solid ${V.b}` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, background: session.color + "14", border: `1px solid ${session.color}28`, borderRadius: 8, padding: "5px 10px" }}>
                        <span style={{ fontSize: 14 }}>{session.icon}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: session.color }}>{session.displayName || session.label}</span>
                    </div>
                    <button
                        onClick={onLogout}
                        title="Sign out"
                        style={{ height: 34, padding: "0 12px", borderRadius: 9, border: `1px solid ${V.b}`, background: "transparent", color: V.mid, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "'Outfit',sans-serif", display: "flex", alignItems: "center", gap: 5, transition: "all .15s" }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = V.r; e.currentTarget.style.color = V.r; e.currentTarget.style.background = V.r + "0A"; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = V.b; e.currentTarget.style.color = V.mid; e.currentTarget.style.background = "transparent"; }}
                    >
                        <span style={{ fontSize: 13 }}>⏻</span> Sign Out
                    </button>
                </div>
            )}
        </div>
    );
}

export { Topbar };
