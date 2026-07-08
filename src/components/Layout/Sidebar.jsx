import React from "react";
import { V } from "../../utils/constants";
import { ThemeToggle } from "../Shared/ThemeToggle";

const NAV = [
    { id: "dashboard", icon: "◈", label: "Dashboard" },
    { id: "live", icon: "⬡", label: "Live Data" },
    { id: "records", icon: "◫", label: "Records" },
    { id: "renewal", icon: "🔄", label: "Renewal Board", badge: "renewal" },
    { id: "alerts", icon: "◉", label: "Alert Center", badge: "critical" },
    { id: "detail", icon: "◧", label: "Record Detail" },
    { id: "reports", icon: "◑", label: "Reports" },
    { id: "settings", icon: "⊙", label: "Settings" },
];

function Sidebar({ page, setPage, lastSync, recordCount, criticalCount, renewalCount, allowedPages, session, onLogout }) {
    return (
        <div style={{ width: 200, background: V.sf, borderRight: `1px solid ${V.b}`, display: "flex", flexDirection: "column", flexShrink: 0, zIndex: 10 }}>
            {/* Logo */}
            <div style={{ padding: "18px 16px 14px", borderBottom: `1px solid ${V.b}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 9, background: `linear-gradient(135deg,${V.a},#6366F1)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, boxShadow: `0 4px 14px ${V.ad}` }}>🛡️</div>
                    <div>
                        <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 14, fontWeight: 800, color: V.t, letterSpacing: "-0.3px" }}>Compliance</div>
                        <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 14, fontWeight: 800, color: V.a, letterSpacing: "-0.3px", marginTop: -2 }}>Guard</div>
                    </div>
                </div>
            </div>

            {/* Session badge */}
            {session && (
                <div style={{ padding: "8px 12px", borderBottom: `1px solid ${V.b}`, background: V.bg, display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 14 }}>{session.icon}</span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: 10, fontWeight: 700, color: session.color, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session.displayName || session.label}</div>
                        <div style={{ fontSize: 9, color: V.dim }}>{session.label} · Signed in</div>
                    </div>
                </div>
            )}

            {/* CSV status */}
            <div style={{ padding: "8px 14px", borderBottom: `1px solid ${V.b}`, background: V.bg }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: lastSync ? V.g : V.dim, display: "inline-block", flexShrink: 0 }} />
                    <span style={{ fontSize: 10, color: lastSync ? V.g : V.dim, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {lastSync ? lastSync : "No CSV loaded"}
                    </span>
                </div>
                {recordCount > 0 && <div style={{ fontSize: 10, color: V.dim, marginTop: 2 }}>{recordCount} records · {criticalCount} critical</div>}
            </div>

            {/* Nav */}
            <nav style={{ flex: 1, padding: "8px 8px", overflowY: "auto" }}>
                {NAV.filter(n => !allowedPages || allowedPages.includes(n.id)).map(n => {
                    const active = page === n.id;
                    const badgeVal = n.badge === "critical" ? criticalCount : n.badge === "renewal" ? renewalCount : 0;
                    return (
                        <button key={n.id} onClick={() => setPage(n.id)} style={{
                            width: "100%", display: "flex", alignItems: "center", gap: 8,
                            padding: "8px 10px", borderRadius: 8, marginBottom: 1,
                            background: active ? V.a + "18" : "transparent",
                            border: `1px solid ${active ? V.a + "30" : "transparent"}`,
                            color: active ? V.a : V.mid, cursor: "pointer", fontFamily: "'Outfit',sans-serif",
                            fontSize: 12, fontWeight: active ? 700 : 400, textAlign: "left", transition: "all 0.12s",
                        }}>
                            <span style={{ fontSize: 14, width: 16, textAlign: "center", flexShrink: 0 }}>{n.icon}</span>
                            <span style={{ flex: 1 }}>{n.label}</span>
                            {badgeVal > 0 && (
                                <span style={{ background: n.badge === "renewal" ? V.a : V.r, color: "#fff", borderRadius: 100, fontSize: 9, fontWeight: 800, padding: "1px 6px", minWidth: 16, textAlign: "center" }}>{badgeVal}</span>
                            )}
                        </button>
                    );
                })}
            </nav>

            {/* Bottom: role + logout */}
            <div style={{ padding: "10px 10px", borderTop: `1px solid ${V.b}`, display: "flex", flexDirection: "column", gap: 6 }}>
                {session && (
                    <button
                        onClick={onLogout}
                        style={{
                            width: "100%", display: "flex", alignItems: "center", gap: 8,
                            padding: "9px 10px", borderRadius: 9, border: `1px solid ${V.b}`,
                            background: "transparent", cursor: "pointer",
                            fontFamily: "'Outfit',sans-serif", fontSize: 12, fontWeight: 600,
                            color: V.mid, transition: "all .15s", textAlign: "left",
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = V.r; e.currentTarget.style.color = V.r; e.currentTarget.style.background = V.r + "0A"; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = V.b; e.currentTarget.style.color = V.mid; e.currentTarget.style.background = "transparent"; }}
                    >
                        <span style={{ fontSize: 14 }}>{session.icon}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "inherit", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session.displayName || session.label}</div>
                            <div style={{ fontSize: 9, color: V.dim, marginTop: 1 }}>{session.label} · Click to sign out</div>
                        </div>
                        <span style={{ fontSize: 14, flexShrink: 0 }}>⏻</span>
                    </button>
                )}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: V.mid, marginTop: 4, letterSpacing: 0.5 }}>v4.0 · Intelligent Document Processing</div>
                    <ThemeToggle style={{ fontSize: 13, padding: "3px 6px" }} />
                </div>
            </div>
        </div>
    );
}

export { Sidebar };
