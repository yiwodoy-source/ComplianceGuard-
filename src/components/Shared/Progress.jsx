import React from "react";
import { V } from "../../utils/constants";
import { clamp } from "../../utils/formatters";

const Progress = ({ value, max = 100, color, h = 5 }) => (
    <div style={{ background: V.b, borderRadius: 100, height: h, overflow: "hidden" }}>
        <div style={{ width: `${clamp((value / max) * 100, 0, 100)}%`, height: "100%", background: color || `linear-gradient(90deg,${V.a},#6366F1)`, borderRadius: 100, transition: "width 0.8s ease" }} />
    </div>
);

const Divider = ({ my = 12 }) => <div style={{ height: 1, background: V.b, margin: `${my}px 0` }} />;

export { Progress, Divider };
