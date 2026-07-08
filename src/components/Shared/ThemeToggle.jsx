import React, { useState } from "react";
import { V } from "../../utils/constants";

// ── Theme toggle helpers ──────────────────────────────────────
const THEME_KEY = "cg_theme";
const getTheme = () => { try { return localStorage.getItem(THEME_KEY) || "dark"; } catch { return "dark"; } };
const setThemeClass = (t) => { try { document.documentElement.setAttribute("data-theme", t); localStorage.setItem(THEME_KEY, t); } catch { } };
if (typeof document !== "undefined") setThemeClass(getTheme());

const ThemeToggle = ({ style }) => {
    const [theme, setT] = useState(getTheme());
    const toggle = () => { const next = theme === "dark" ? "light" : "dark"; setT(next); setThemeClass(next); };
    return (
        <button onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            style={{ background: "none", border: `1px solid ${V.b}`, borderRadius: 8, cursor: "pointer", fontSize: 16, color: V.mid, padding: "5px 8px", transition: "all .2s", display: "flex", alignItems: "center", justifyContent: "center", ...style }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = V.a; e.currentTarget.style.color = V.t; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = V.b; e.currentTarget.style.color = V.mid; }}>
            {theme === "dark" ? "☀️" : "🌙"}
        </button>
    );
};

export { ThemeToggle };
