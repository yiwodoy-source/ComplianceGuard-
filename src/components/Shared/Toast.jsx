import React from "react";
import { V } from "../../utils/constants.js";

export function Toast({ toast }) {
    const { title, icon, color, body, sub } = toast;
    return (
        <div style={{
            background: V.sf,
            border: `1px solid ${V.b}`,
            borderRadius: 12,
            padding: "12px 16px",
            marginBottom: 8,
            boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
            display: "flex",
            gap: 12,
            animation: "fadeUp 0.3s ease",
            maxWidth: 320,
            minWidth: 260
        }}>
            <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: color + "18", display: "flex",
                alignItems: "center", justifyContent: "center",
                fontSize: 18, flexShrink: 0, color
            }}>{icon}</div>
            <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: V.t }}>{title}</div>
                {body && <div style={{ fontSize: 11, color: V.mid, marginTop: 2, lineHeight: 1.4 }}>{body}</div>}
                {sub && <div style={{ fontSize: 10, color: V.dim, marginTop: 4 }}>{sub}</div>}
            </div>
        </div>
    );
}

export function ToastContainer({ toasts }) {
    if (!toasts || toasts.length === 0) return null;
    return (
        <div style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end"
        }}>
            {toasts.map(t => (
                <Toast key={t.id} toast={t} />
            ))}
        </div>
    );
}
