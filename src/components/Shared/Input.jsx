import React from "react";
import { V } from "../../utils/constants";

const Input = ({ label, value, onChange, type = "text", placeholder, required, style = {}, rows, options, hint }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        {label && <label style={{ fontSize: 11, fontWeight: 600, color: V.mid, letterSpacing: "0.4px", textTransform: "uppercase" }}>
            {label}{required && <span style={{ color: V.r }}> *</span>}
        </label>}
        {type === "textarea" ? (
            <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows || 3}
                style={{ background: V.card2, border: `1px solid ${V.b}`, borderRadius: 9, padding: "9px 12px", color: V.t, fontSize: 12, resize: "vertical", outline: "none", lineHeight: 1.6, ...style }} />
        ) : type === "select" ? (
            <select value={value} onChange={e => onChange(e.target.value)}
                style={{ background: V.card2, border: `1px solid ${V.b}`, borderRadius: 9, padding: "9px 12px", color: V.t, fontSize: 12, outline: "none", cursor: "pointer", ...style }}>
                {options?.map(o => typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.v} value={o.v}>{o.l}</option>)}
            </select>
        ) : (
            <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
                style={{ background: V.card2, border: `1px solid ${V.b}`, borderRadius: 9, padding: "9px 12px", color: V.t, fontSize: 12, outline: "none", ...style }} />
        )}
        {hint && <span style={{ fontSize: 10, color: V.dim }}>{hint}</span>}
    </div>
);

export { Input };
