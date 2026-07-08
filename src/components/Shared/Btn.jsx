import React from "react";
import { V } from "../../utils/constants";

const Spinner = ({ size = 16, color }) => (
    <span style={{
        width: size, height: size, borderRadius: "50%", flexShrink: 0, display: "inline-block",
        border: `2px solid ${(color || V.a) + "30"}`, borderTopColor: color || V.a,
        animation: "spin 0.7s linear infinite",
    }} />
);

const Btn = ({ children, onClick, variant = "primary", size = "md", icon, disabled, style = {} }) => {
    const s = {
        sm: { p: "6px 12px", fs: 11 },
        md: { p: "8px 16px", fs: 12 },
        lg: { p: "10px 20px", fs: 13 },
    };
    const v = {
        primary: { background: `linear-gradient(135deg,${V.a},#6366F1)`, color: "#fff", border: "none" },
        ghost: { background: "transparent", color: V.mid, border: `1px solid ${V.b}` },
        danger: { background: `linear-gradient(135deg,${V.r},#DC2626)`, color: "#fff", border: "none" },
        success: { background: `linear-gradient(135deg,${V.g},#16A34A)`, color: "#fff", border: "none" },
        amber: { background: `linear-gradient(135deg,${V.am},#D97706)`, color: "#fff", border: "none" },
        teal: { background: `linear-gradient(135deg,${V.tl},#0D9488)`, color: "#fff", border: "none" },
        subtle: { background: V.card2, color: V.mid, border: `1px solid ${V.b}` },
    };
    return (
        <button onClick={onClick} disabled={disabled} style={{
            ...v[variant], ...s[size], padding: s[size].p, fontSize: s[size].fs,
            borderRadius: 9, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
            display: "inline-flex", alignItems: "center", gap: 5, opacity: disabled ? 0.5 : 1,
            whiteSpace: "nowrap", fontFamily: "'Outfit',sans-serif", transition: "all 0.15s",
            ...style,
        }}>
            {icon && <span style={{ fontSize: s[size].fs + 2 }}>{icon}</span>}{children}
        </button>
    );
};

export { Spinner, Btn };
