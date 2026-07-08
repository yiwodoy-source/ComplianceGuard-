import React, { useState, useEffect } from "react";
import { V, ROLES } from "../../utils/constants";
import { Card } from "../Shared/Card";
import { Btn } from "../Shared/Btn";
import { Input } from "../Shared/Input";
import { apiGetUsers, apiCreateUser, apiUpdateUser, apiDeleteUser } from "../../api";

function UserManagerSection({ showToast }) {
    const [users, setUsers] = useState([]);
    const [editId, setEditId] = useState(null);
    const [form, setForm] = useState({});
    const [showPw, setShowPw] = useState({});
    const [addMode, setAddMode] = useState(false);
    const [newUser, setNewUser] = useState({ username: "", password: "", displayName: "", role: "viewer" });

    useEffect(() => {
        apiGetUsers().then(setUsers).catch(() => { });
    }, []);

    const saveUser = async () => {
        if (!form.username?.trim()) return;
        try {
            await apiUpdateUser(editId, form);
            setUsers(p => p.map(u => u.id === editId ? { ...u, ...form } : u));
            setEditId(null);
            showToast?.({ title: "User updated", icon: "✅", color: V.g });
        } catch (e) { showToast?.({ title: e.message, icon: "❌", color: V.r }); }
    };

    const deleteUser = async id => {
        if (users.length <= 1) return;
        try {
            await apiDeleteUser(id);
            setUsers(p => p.filter(u => u.id !== id));
            showToast?.({ title: "User deleted", icon: "🗑️", color: V.r });
        } catch (e) { showToast?.({ title: e.message, icon: "❌", color: V.r }); }
    };

    const addUser = async () => {
        if (!newUser.username?.trim() || !newUser.password?.trim() || !newUser.displayName?.trim()) return;
        try {
            const created = await apiCreateUser(newUser);
            setUsers(p => [...p, created]);
            setNewUser({ username: "", password: "", displayName: "", role: "viewer" });
            setAddMode(false);
            showToast?.({ title: "User created", icon: "✅", color: V.g });
        } catch (e) { showToast?.({ title: e.message, icon: "❌", color: V.r }); }
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 11, color: V.mid, lineHeight: 1.6, marginBottom: 4 }}>
                Manage who can log in and what role they have. Role determines permissions.
            </div>

            {users.map(u => {
                const r = ROLES[u.role];
                const isEditing = editId === u.id;
                return (
                    <div key={u.id} style={{ background: V.card2, border: `1px solid ${isEditing ? V.a + "50" : V.b}`, borderRadius: 11, padding: "12px 14px", transition: "border-color .15s" }}>
                        {!isEditing ? (
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <div style={{ width: 36, height: 36, borderRadius: 9, background: r?.color + "18", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>{r?.icon}</div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: 12, fontWeight: 700, color: V.t }}>{u.displayName}</div>
                                    <div style={{ fontSize: 10, color: V.dim, marginTop: 1 }}>
                                        <span style={{ color: r?.color, fontWeight: 600 }}>{r?.label}</span>
                                        <span style={{ margin: "0 6px", color: V.dim }}>·</span>
                                        <span style={{ fontFamily: "'JetBrains Mono',monospace" }}>{u.username}</span>
                                    </div>
                                </div>
                                <Btn size="sm" variant="ghost" onClick={() => { setEditId(u.id); setForm({ username: u.username, password: u.password, displayName: u.displayName, role: u.role }); }}>Edit</Btn>
                                {users.length > 1 && <Btn size="sm" variant="danger" onClick={() => deleteUser(u.id)}>✕</Btn>}
                            </div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                                    <Input label="Display Name" value={form.displayName || ""} onChange={v => setForm(p => ({ ...p, displayName: v }))} placeholder="Full name" />
                                    <Input label="Username" value={form.username || ""} onChange={v => setForm(p => ({ ...p, username: v }))} placeholder="login username" />
                                    <div style={{ position: "relative" }}>
                                        <Input label="Password" type={showPw[u.id] ? "text" : "password"} value={form.password || ""} onChange={v => setForm(p => ({ ...p, password: v }))} placeholder="New password" />
                                        <button type="button" onClick={() => setShowPw(p => ({ ...p, [u.id]: !p[u.id] }))} style={{ position: "absolute", right: 10, bottom: 25, background: "none", border: "none", color: V.dim, cursor: "pointer", fontSize: 14 }}>{showPw[u.id] ? "🙈" : "👁"}</button>
                                    </div>
                                    <Input label="Role" type="select" value={form.role || "viewer"} onChange={v => setForm(p => ({ ...p, role: v }))} options={Object.entries(ROLES).map(([k, r]) => ({ v: k, l: `${r.icon} ${r.label}` }))} />
                                </div>
                                <div style={{ display: "flex", gap: 8 }}>
                                    <Btn size="sm" onClick={saveUser}>Save</Btn>
                                    <Btn size="sm" variant="ghost" onClick={() => setEditId(null)}>Cancel</Btn>
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}

            {addMode ? (
                <div style={{ background: V.card2, border: `1px solid ${V.a}40`, borderRadius: 11, padding: "14px" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: V.a, marginBottom: 10 }}>New User</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                        <Input label="Display Name" value={newUser.displayName} onChange={v => setNewUser(p => ({ ...p, displayName: v }))} placeholder="Full name" />
                        <Input label="Username" value={newUser.username} onChange={v => setNewUser(p => ({ ...p, username: v }))} placeholder="login username" />
                        <Input label="Password" type="password" value={newUser.password} onChange={v => setNewUser(p => ({ ...p, password: v }))} placeholder="Password" />
                        <Input label="Role" type="select" value={newUser.role} onChange={v => setNewUser(p => ({ ...p, role: v }))} options={Object.entries(ROLES).map(([k, r]) => ({ v: k, l: `${r.icon} ${r.label}` }))} />
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                        <Btn size="sm" onClick={addUser} disabled={!newUser.username || !newUser.password || !newUser.displayName}>Add User</Btn>
                        <Btn size="sm" variant="ghost" onClick={() => setAddMode(false)}>Cancel</Btn>
                    </div>
                </div>
            ) : (
                <button onClick={() => setAddMode(true)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "transparent", border: `1px dashed ${V.b}`, borderRadius: 10, color: V.mid, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "'Outfit',sans-serif", transition: "all .15s" }}>
                    + Add New User
                </button>
            )}
        </div>
    );
}

function SettingsPage({ config, onSaveConfig, csvMeta, onReupload, showToast, session }) {
    const [cfg, setCfg] = useState(config || {
        whatsapp: true, email: true, sms: false, push: true,
        twilioSid: "", twilioToken: "", twilioFrom: "",
        smtpHost: "smtp.gmail.com", smtpPort: "587", smtpUser: "", smtpPass: "", smtpRelayUrl: "",
        sendgridKey: "", fromEmail: "",
        geminiKey: "", anthropicKey: "",
        defaultReminder: 30, alertTime: "09:00",
        orgName: "", adminPhone: "", adminEmail: "",
    });
    
    const isAdmin = session && session.role === "admin";
    const set = (k, v) => setCfg(p => ({ ...p, [k]: v }));

    const Toggle = ({ k, label, sub, icon }) => (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: V.bg, borderRadius: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 18 }}>{icon}</span>
                <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: V.t }}>{label}</div>
                    <div style={{ fontSize: 10, color: V.dim }}>{sub}</div>
                </div>
            </div>
            <button onClick={() => set(k, !cfg[k])} style={{ width: 42, height: 22, borderRadius: 11, border: "none", cursor: "pointer", background: cfg[k] ? V.a : V.b, position: "relative", transition: "background .2s", flexShrink: 0 }}>
                <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#fff", position: "absolute", top: 3, left: cfg[k] ? 23 : 3, transition: "left .2s", boxShadow: "0 1px 4px rgba(0,0,0,.3)" }} />
            </button>
        </div>
    );

    const Section = ({ title, icon, children }) => (
        <Card style={{ padding: "18px 20px", marginBottom: 14 }}>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 12, fontWeight: 700, color: V.t, marginBottom: 14, display: "flex", alignItems: "center", gap: 7 }}>
                <span style={{ fontSize: 16 }}>{icon}</span>{title}
            </div>
            {children}
        </Card>
    );

    return (
        <div style={{ animation: "fadeUp .35s ease", maxWidth: 700 }}>
            <Section title="Organisation" icon="🏢">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <Input label="Organisation Name" value={cfg.orgName} onChange={v => set("orgName", v)} placeholder="Mehta Enterprises" />
                    <Input label="Admin Email" value={cfg.adminEmail} onChange={v => set("adminEmail", v)} type="email" placeholder="admin@company.com" />
                    <Input label="Admin WhatsApp" value={cfg.adminPhone} onChange={v => set("adminPhone", v)} placeholder="+91-9XXXXXXXXX" />
                    <Input label="Default Reminder Days" value={String(cfg.defaultReminder)} onChange={v => set("defaultReminder", parseInt(v) || 30)} type="number" />
                    <Input label="Daily Alert Time" value={cfg.alertTime} onChange={v => set("alertTime", v)} type="time" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
                    <Input label="Gemini AI Key" value={cfg.geminiKey || ""} onChange={v => set("geminiKey", v)} placeholder="AI Quick Entry" type="password" />
                    <Input label="Anthropic AI Key" value={cfg.anthropicKey || ""} onChange={v => set("anthropicKey", v)} placeholder="Analysis Engine" type="password" />
                    <Input label="OpenAI API Key" value={cfg.openAIKey || ""} onChange={v => set("openAIKey", v)} placeholder="GPT-4o Vision" type="password" />
                    <Input label="OCR.space Key (Free)" value={cfg.ocrKey || ""} onChange={v => set("ocrKey", v)} placeholder="Free API Key" type="password" />
                </div>
                <div style={{ marginTop: 12 }}>
                    <Input label="AI Extraction Mode" type="select" value={cfg.aiProvider || "auto"} onChange={v => set("aiProvider", v)} options={[{ v: "auto", l: "🛡️ Resilient Auto (Sequential Fallback)" }, { v: "gemini", l: "♊ Gemini 2.0 Flash" }, { v: "claude", l: "🏛️ Claude 3.5 Sonnet" }, { v: "openai", l: "🧠 OpenAI GPT-4o" }, { v: "ocrspace", l: "☁️ OCR.space (Free API)" }, { v: "local", l: "💻 Local OCR (No API)" }]} />
                </div>
            </Section>

            <Section title="Alert Channels" icon="🔔">
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <Toggle k="whatsapp" label="WhatsApp Alerts" sub="Send via Twilio WhatsApp Business API" icon="💬" />
                    <Toggle k="email" label="Email Alerts" sub="Send via SMTP or SendGrid" icon="📧" />
                    <Toggle k="sms" label="SMS Alerts" sub="Fallback SMS via Twilio" icon="📱" />
                    <Toggle k="push" label="Browser Push" sub="In-browser push notifications" icon="🔔" />
                </div>
            </Section>

            <Section title="Scheduled Auto-Alerts" icon="⏰">
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    <Toggle k="autoAlertEnabled" label="Enable Scheduled Auto-Alerts" sub="Automatically send alerts every day at the configured alert time" icon="⏰" />
                    {cfg.autoAlertEnabled && (<>
                        <div style={{ background: V.bg, borderRadius: 9, padding: "10px 14px", fontSize: 11, color: V.mid, lineHeight: 1.7 }}>
                            🕐 Alerts fire once per day at <strong style={{ color: V.t }}>{cfg.alertTime}</strong> for any record whose days-left ≤ reminder days and hasn't been alerted today.
                        </div>
                        <div>
                            <div style={{ fontSize: 11, fontWeight: 600, color: V.mid, marginBottom: 6 }}>Alert Thresholds (days before expiry)</div>
                            <input
                                value={(cfg.autoAlertThresholds || [30, 14, 7, 1]).join(", ")}
                                onChange={e => {
                                    const parsed = e.target.value
                                        .split(",")
                                        .map(s => parseInt(s.trim(), 10))
                                        .filter(n => !isNaN(n) && n >= 0);
                                    set("autoAlertThresholds", parsed);
                                }}
                                placeholder="30, 14, 7, 1"
                                style={{
                                    width: "100%", boxSizing: "border-box",
                                    padding: "8px 12px", borderRadius: 8,
                                    border: `1px solid ${V.b}`, background: V.card2,
                                    color: V.t, fontSize: 12, fontFamily: "'JetBrains Mono',monospace",
                                    outline: "none",
                                }}
                            />
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                                {(cfg.autoAlertThresholds || [30, 14, 7, 1]).filter(n => !isNaN(n)).map(t => (
                                    <span key={t} style={{ padding: "2px 10px", borderRadius: 20, background: V.a + "18", color: V.a, fontSize: 11, fontWeight: 700 }}>{t}d</span>
                                ))}
                            </div>
                        </div>
                        <div>
                            <div style={{ fontSize: 11, fontWeight: 600, color: V.mid, marginBottom: 6 }}>Auto-Alert Channels</div>
                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                                {["email", "whatsapp", "sms", "push"].map(ch => {
                                    const active = (cfg.autoAlertChannels || []).includes(ch);
                                    const icons = { email: "📧", whatsapp: "💬", sms: "📱", push: "🔔" };
                                    return (
                                        <button key={ch} onClick={() => {
                                            const cur = cfg.autoAlertChannels || [];
                                            set("autoAlertChannels", active ? cur.filter(c => c !== ch) : [...cur, ch]);
                                        }} style={{
                                            padding: "6px 14px", borderRadius: 8, fontSize: 11, fontWeight: 600,
                                            border: `1px solid ${active ? V.a : V.b}`,
                                            background: active ? V.a + "18" : "transparent",
                                            color: active ? V.a : V.mid, cursor: "pointer", fontFamily: "'Outfit',sans-serif",
                                            display: "flex", alignItems: "center", gap: 5, transition: "all .15s",
                                        }}>
                                            {icons[ch]} {ch}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </>)}
                </div>
            </Section>

            {cfg.whatsapp && (
                <Section title="WhatsApp / Twilio Config" icon="💬">
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                        <Input label="Twilio Account SID" value={cfg.twilioSid} onChange={v => set("twilioSid", v)} placeholder="ACxxxxxxxxxxxxxxxx" type="password" />
                        <Input label="Twilio Auth Token" value={cfg.twilioToken} onChange={v => set("twilioToken", v)} placeholder="Your auth token" type="password" />
                        <Input label="WhatsApp From Number" value={cfg.twilioFrom} onChange={v => set("twilioFrom", v)} placeholder="+1415XXXXXXX" />
                    </div>
                </Section>
            )}

            {cfg.email && (
                <Section title="Email / SMTP Config" icon="📧">
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                        <Input label="SMTP Host" value={cfg.smtpHost} onChange={v => set("smtpHost", v)} placeholder="smtp.gmail.com" />
                        <Input label="SMTP Port" value={cfg.smtpPort} onChange={v => set("smtpPort", v)} />
                        <Input label="SMTP User" value={cfg.smtpUser || ""} onChange={v => set("smtpUser", v)} placeholder="user@gmail.com" />
                        <Input label="SMTP Password" value={cfg.smtpPass || ""} onChange={v => set("smtpPass", v)} type="password" placeholder="App password" />
                        <Input label="From Email" value={cfg.fromEmail} onChange={v => set("fromEmail", v)} type="email" placeholder="alerts@company.com" />
                        <Input label="SendGrid API Key (alt)" value={cfg.sendgridKey} onChange={v => set("sendgridKey", v)} type="password" placeholder="SG.xxxxxxxxxx" />
                    </div>
                </Section>
            )}

            <Section title="CSV Data Source" icon="📊">
                {csvMeta ? (
                    <div style={{ background: V.bg, borderRadius: 9, padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: V.g }}>✓ CSV Loaded</div>
                            <div style={{ fontSize: 10, color: V.dim, marginTop: 2 }}>{csvMeta.fileName} · {csvMeta.totalRows} rows</div>
                        </div>
                        {isAdmin && <Btn variant="ghost" size="sm" onClick={onReupload}>Replace CSV</Btn>}
                    </div>
                ) : (
                    <div style={{ fontSize: 12, color: V.dim }}>No CSV loaded.</div>
                )}
            </Section>

            <Section title="User Management" icon="👥">
                <UserManagerSection showToast={showToast} />
            </Section>

            <Btn size="lg" style={{ width: "100%", justifyContent: "center" }} onClick={() => { onSaveConfig(cfg); showToast({ title: "Settings saved", icon: "✅", color: V.g }); }}>
                Save Settings
            </Btn>
        </div>
    );
}

export { SettingsPage };
