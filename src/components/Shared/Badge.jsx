import React from "react";
import { V } from "../../utils/constants";
import { clamp } from "../../utils/formatters";

const Badge = ({ children, color, dot }) => (
    <span style={{
        display: "inline-flex", alignItems: "center", gap: 5,
        padding: "3px 9px", borderRadius: 100,
        background: (color || V.a) + "18", border: `1px solid ${(color || V.a)}28`,
        color: color || V.a, fontSize: 11, fontWeight: 700,
        fontFamily: "'JetBrains Mono',monospace", whiteSpace: "nowrap",
    }}>
        {dot && <span style={{ width: 5, height: 5, borderRadius: "50%", background: color || V.a, animation: dot === "pulse" ? "ping 1.5s infinite" : "none" }} />}
        {children}
    </span>
);

const Chip = ({ children, color }) => (
    <span style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        padding: "2px 8px", borderRadius: 6, minWidth: 22,
        background: (color || V.a) + "18", border: `1px solid ${(color || V.a)}22`,
        color: color || V.a, fontSize: 11, fontWeight: 700,
        fontFamily: "'Outfit',sans-serif", whiteSpace: "nowrap",
    }}>{children}</span>
);

export { Badge, Chip };
