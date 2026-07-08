import React from "react";
import { V } from "../../utils/constants.js";
import { daysLeft, fmtINR } from "../../utils/formatters.js";
import { Badge, Chip } from "./Badge.jsx";
import { Card } from "./Card.jsx";

export function RiskBadge({ record }) {
    const d = daysLeft(record.expiryDate);
    if (d < 0) return <Badge color={V.r}>CRITICAL</Badge>;
    if (d <= 30) return <Badge color={V.or}>HIGH</Badge>;
    if (d <= 90) return <Badge color={V.am}>MEDIUM</Badge>;
    return <Badge color={V.g}>LOW</Badge>;
}

export function Ring({ score, size = 60, stroke = 8 }) {
    const radius = (size - stroke) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (score / 100) * circumference;
    const color = score >= 80 ? V.g : score >= 50 ? V.am : V.r;

    return (
        <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
                <circle
                    cx={size / 2} cy={size / 2} r={radius}
                    stroke={V.b} strokeWidth={stroke} fill="transparent"
                />
                <circle
                    cx={size / 2} cy={size / 2} r={radius}
                    stroke={color} strokeWidth={stroke} fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    style={{ transition: "stroke-dashoffset 0.5s ease" }}
                />
            </svg>
            <div style={{ position: "absolute", textAlign: "center" }}>
                <div style={{ fontSize: size * 0.22, fontWeight: 900, color: V.t, fontFamily: "'Outfit',sans-serif" }}>{score}</div>
                <div style={{ fontSize: size * 0.1, color: V.dim, fontWeight: 700 }}>%</div>
            </div>
        </div>
    );
}

export function AlertChannelIcon({ channel, sent, size = 16 }) {
    const icons = {
        whatsapp: "💬",
        email: "📧",
        sms: "📱",
        push: "🔔"
    };
    const colors = {
        whatsapp: "#25D366",
        email: "#4F46E5",
        sms: "#F59E0B",
        push: "#EC4899"
    };

    return (
        <span
            title={channel.charAt(0).toUpperCase() + channel.slice(1) + (sent ? " (sent)" : " (not sent)")}
            style={{
                fontSize: size,
                opacity: sent ? 1 : 0.2,
                filter: sent ? "none" : "grayscale(100%)",
                color: sent ? colors[channel] : V.dim,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: size + 4,
                height: size + 4
            }}
        >
            {icons[channel] || "❓"}
        </span>
    );
}

export function StatCard({ icon, label, value, color, sub, trend, onClick, className }) {
    return (
        <Card onClick={onClick} style={{ padding: "16px 18px", cursor: onClick ? "pointer" : "default" }} className={className}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: (color || V.a) + "18", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{icon}</div>
                {trend && <Badge color={color}>{trend}</Badge>}
            </div>
            <div style={{ fontFamily: "'Outfit',sans-serif", fontSize: typeof value === "string" && value.length > 7 ? 18 : 24, fontWeight: 900, color: color || V.a, letterSpacing: "-0.5px" }}>{value}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: V.t, marginTop: 4 }}>{label}</div>
            {sub && <div style={{ fontSize: 10, color: V.dim, marginTop: 2 }}>{sub}</div>}
        </Card>
    );
}
