import React, { useState } from "react";
import { V } from "../../utils/constants.js";
import { fmtDate, daysLeft } from "../../utils/formatters.js";
import { Btn } from "../Shared/Btn.jsx";

export function AlertChannelIcon({ channel, sent, size = 15 }) {
    const icons = { whatsapp: "💬", email: "📧", sms: "📱", push: "🔔" };
    const colors = { whatsapp: "#25D366", email: "#4F46E5", sms: "#F59E0B", push: "#EC4899" };
    return (
        <span style={{ fontSize: size, opacity: sent ? 1 : 0.2, filter: sent ? "none" : "grayscale(100%)", color: sent ? colors[channel] : V.dim }}>
            {icons[channel]}
        </span>
    );
}

export function AlertModal({ record, aiAnalysis, config, onSend, onClose }) {
    const d = daysLeft(record.expiryDate);
    const pushSupported = typeof Notification !== "undefined";
    const hasTwilio = !!(config?.twilioSid && config?.twilioToken && config?.twilioFrom);
    const hasEmail = !!(config?.sendgridKey || config?.smtpRelayUrl || config?.adminEmail);
    const [channels, setChannels] = useState({
        whatsapp: !!(config?.whatsapp && record.phone),
        email: !!(config?.email && (record.email || config?.adminEmail)),
        sms: !!(config?.sms && record.phone),
        push: !!(config?.push && pushSupported),
    });
    const toggle = (k) => setChannels(p => ({ ...p, [k]: !p[k] }));

    const waMsg = aiAnalysis?.whatsappMessage || `⚠️ Renewal Reminder\n\nItem: ${record.name}\nExpiry: ${fmtDate(record.expiryDate)}\nDays Left: ${d < 0 ? "OVERDUE" : d}\n\nPlease renew before expiry.\n– ComplianceGuard`;

    const twilioWarning = (channels.whatsapp || channels.sms) && !hasTwilio;
    const emailWarning = channels.email && !hasEmail;

    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, animation: "fadeIn 0.2s ease", backdropFilter: "blur(10px)" }} onClick={e => e.target === e.currentTarget && onClose()}>
            <div style={{ background: V.card2, border: `1px solid ${V.b}`, borderRadius: 18, width: "100%", maxWidth: 520, boxShadow: "0 40px 120px rgba(0,0,0,0.8)" }}>
                <div style={{ padding: "16px 20px", borderBottom: `1px solid ${V.b}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 13, fontWeight: 800, color: V.t }}>🔔 Send Alert — {record.name}</div>
                    <button onClick={onClose} style={{ background: "none", border: "none", color: V.mid, cursor: "pointer", fontSize: 18, lineHeight: 1 }}>✕</button>
                </div>

                <div style={{ padding: "16px 20px" }}>
                    <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: 11, fontWeight: 700, color: V.mid, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.4px" }}>Select Alert Channels</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                        {[
                            { k: "whatsapp", icon: "💬", label: "WhatsApp", req: record.phone, info: record.phone || "No phone set" },
                            { k: "email", icon: "📧", label: "Email", req: record.email || config?.adminEmail, info: record.email || config?.adminEmail || "No email set" },
                            { k: "sms", icon: "📱", label: "SMS", req: record.phone, info: record.phone || "No phone set" },
                            { k: "push", icon: "🔔", label: "Push", req: pushSupported, info: pushSupported ? "Browser notification" : "Not supported" },
                        ].map(ch => (
                            <button key={ch.k} onClick={() => ch.req && toggle(ch.k)} style={{
                                padding: "8px 14px", borderRadius: 9, border: `2px solid ${channels[ch.k] ? V.a : V.b}`,
                                background: channels[ch.k] ? V.ad : V.bg, cursor: ch.req ? "pointer" : "not-allowed",
                                display: "flex", flexDirection: "column", alignItems: "center", gap: 3, opacity: ch.req ? 1 : 0.4,
                                transition: "all 0.15s", minWidth: 90,
                            }}>
                                <span style={{ fontSize: 20 }}>{ch.icon}</span>
                                <span style={{ fontSize: 11, fontWeight: 700, color: channels[ch.k] ? V.a : V.mid }}>{ch.label}</span>
                                <span style={{ fontSize: 9, color: V.dim }}>{ch.info}</span>
                            </button>
                        ))}
                    </div>

                    <div style={{ background: V.bg, borderRadius: 10, padding: "10px 14px", marginBottom: 14 }}>
                        <div style={{ fontSize: 10, color: V.dim, marginBottom: 6 }}>Message Preview:</div>
                        <div style={{ fontSize: 12, color: V.t, lineHeight: 1.7, fontFamily: "'Outfit',sans-serif", whiteSpace: "pre-wrap" }}>{waMsg}</div>
                    </div>

                    {twilioWarning && (
                        <div style={{ background: V.am + "12", border: `1px solid ${V.am}30`, borderRadius: 9, padding: "8px 12px", marginBottom: 10, fontSize: 11, color: V.am }}>
                            ⚠️ WhatsApp/SMS delivery requires Twilio credentials (Account SID, Auth Token, From Number). Configure in Settings.
                        </div>
                    )}
                    {emailWarning && (
                        <div style={{ background: V.am + "12", border: `1px solid ${V.am}30`, borderRadius: 9, padding: "8px 12px", marginBottom: 10, fontSize: 11, color: V.am }}>
                            ⚠️ Email delivery requires a SendGrid API key, SMTP relay URL, or admin email. Configure in Settings.
                        </div>
                    )}

                    <div style={{ display: "flex", gap: 8 }}>
                        <Btn onClick={() => onSend(Object.entries(channels).filter(([, v]) => v).map(([k]) => k))} style={{ flex: 1, justifyContent: "center" }} size="lg">
                            Send {Object.values(channels).filter(Boolean).length} Alert{Object.values(channels).filter(Boolean).length !== 1 ? "s" : ""}
                        </Btn>
                        <Btn variant="ghost" onClick={onClose} style={{ flex: 1, justifyContent: "center" }} size="lg">Cancel</Btn>
                    </div>
                </div>
            </div>
        </div>
    );
}
