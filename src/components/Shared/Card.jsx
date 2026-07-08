import React from "react";
import { V } from "../../utils/constants";

const Card = ({ children, style = {}, onClick, glow, className = "" }) => (
    <div onClick={onClick} className={className} style={{
        background: V.card, border: `1px solid ${V.b}`, borderRadius: 14,
        ...(glow && { boxShadow: `0 0 24px ${V.ad}` }),
        ...(onClick && { cursor: "pointer" }),
        transition: "border-color 0.2s,box-shadow 0.2s",
        ...style,
    }}>{children}</div>
);

export { Card };
