import React, { useState } from "react";
import { V } from "../../utils/constants";
import { apiLogin } from "../../api";
import { ThemeToggle } from "../Shared/ThemeToggle";
import { Spinner } from "../Shared/Btn";
import { GS } from "../../utils/global-styles";

function LoginScreen({ onLogin }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState("");
    const [info, setInfo] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async e => {
        e?.preventDefault();
        if (!username.trim() || !password) { setError("Please enter both username and password."); setInfo(""); return; }
        setLoading(true); setError(""); setInfo("");
        try {
            const data = await apiLogin(username, password);
            setLoading(false);
            if (!data?.user) { setError("Invalid username or password."); setPassword(""); return; }
            onLogin(data.user);
        } catch (err) {
            setLoading(false);
            setError(err.message || "Invalid username or password.");
            setPassword("");
        }
    };

    return (
        <div style={{ width: "100vw", height: "100vh", background: V.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Outfit',sans-serif" }}>
            <style>{GS}</style>
            <div style={{ position: "fixed", top: "20%", left: "50%", transform: "translateX(-50%)", width: 600, height: 600, borderRadius: "50%", background: V.a, opacity: .04, filter: "blur(120px)", pointerEvents: "none" }} />

            <div style={{ position: "fixed", top: 18, right: 18, zIndex: 50 }}>
                <ThemeToggle />
            </div>

            <div style={{ width: "100%", maxWidth: 420, padding: "0 24px" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 36 }}>
                    <div style={{ width: 64, height: 64, borderRadius: 18, background: `linear-gradient(135deg,${V.a},#6366F1)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, boxShadow: `0 12px 36px ${V.ad}`, marginBottom: 16 }}>🛡️</div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: V.t, letterSpacing: "-.5px", lineHeight: 1, textAlign: "center" }}>ComplianceGuard</div>
                    <div style={{ fontSize: 12, color: V.mid, marginTop: 6, textAlign: "center" }}>Your compliance, secured.</div>
                </div>

                <div style={{ background: V.card, border: `1px solid ${V.b}`, borderRadius: 16, padding: "28px 28px 24px", boxShadow: "0 24px 64px rgba(0,0,0,0.25)" }}>
                    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <label htmlFor="cg-username" style={{ fontSize: 11, fontWeight: 700, color: V.mid, letterSpacing: ".4px", textTransform: "uppercase" }}>Username</label>
                            <div style={{ position: "relative" }}>
                                <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", fontSize: 15, color: V.dim, pointerEvents: "none" }} aria-hidden="true">👤</span>
                                <input
                                    id="cg-username"
                                    type="text"
                                    value={username}
                                    onChange={e => { setUsername(e.target.value); setError(""); setInfo(""); }}
                                    placeholder="Enter your username"
                                    autoFocus
                                    autoComplete="username"
                                    style={{ width: "100%", background: V.card2, border: `1px solid ${error ? V.r : V.b}`, borderRadius: 10, padding: "12px 14px 12px 40px", color: V.t, fontSize: 13, outline: "none", fontFamily: "'Outfit',sans-serif", boxSizing: "border-box", transition: "border-color .15s" }}
                                    onFocus={e => e.target.style.borderColor = V.a}
                                    onBlur={e => e.target.style.borderColor = error ? V.r : V.b}
                                />
                            </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <label htmlFor="cg-password" style={{ fontSize: 11, fontWeight: 700, color: V.mid, letterSpacing: ".4px", textTransform: "uppercase" }}>Password</label>
                            <div style={{ position: "relative" }}>
                                <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", fontSize: 15, color: V.dim, pointerEvents: "none" }} aria-hidden="true">🔒</span>
                                <input
                                    id="cg-password"
                                    type={showPw ? "text" : "password"}
                                    value={password}
                                    onChange={e => { setPassword(e.target.value); setError(""); setInfo(""); }}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    style={{ width: "100%", background: V.card2, border: `1px solid ${error ? V.r : V.b}`, borderRadius: 10, padding: "12px 44px 12px 40px", color: V.t, fontSize: 13, outline: "none", fontFamily: "'Outfit',sans-serif", boxSizing: "border-box", transition: "border-color .15s" }}
                                    onFocus={e => e.target.style.borderColor = V.a}
                                    onBlur={e => e.target.style.borderColor = error ? V.r : V.b}
                                />
                                <button type="button" onClick={() => setShowPw(p => !p)} aria-label={showPw ? "Hide password" : "Show password"} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: V.dim, cursor: "pointer", fontSize: 16, padding: 0, lineHeight: 1 }}>
                                    {showPw ? "🙈" : "👁"}
                                </button>
                            </div>
                            <div style={{ textAlign: "right" }}>
                                <button type="button" onClick={() => { setInfo("Password reset is managed by your administrator."); setError(""); }} style={{ background: "none", border: "none", color: V.mid, cursor: "pointer", fontSize: 11, padding: 0, fontFamily: "'Outfit',sans-serif", textDecoration: "underline", textUnderlineOffset: 2 }}>
                                    Forgot password?
                                </button>
                            </div>
                        </div>

                        {info && (
                            <div style={{ background: V.a + "12", border: `1px solid ${V.a}30`, borderRadius: 9, padding: "10px 14px", fontSize: 12, color: V.a, display: "flex", alignItems: "center", gap: 8 }}>
                                <span>ℹ️</span>{info}
                            </div>
                        )}

                        {error && (
                            <div role="alert" style={{ background: V.r + "12", border: `1px solid ${V.r}30`, borderRadius: 9, padding: "10px 14px", fontSize: 12, color: V.r, display: "flex", alignItems: "center", gap: 8 }}>
                                <span>⚠️</span>{error}
                            </div>
                        )}

                        <button type="submit" disabled={loading} style={{
                            padding: "14px", borderRadius: 11, border: "none", cursor: loading ? "not-allowed" : "pointer",
                            background: `linear-gradient(135deg,${V.a},#6366F1)`, color: "#fff",
                            fontSize: 14, fontWeight: 700, fontFamily: "'Outfit',sans-serif",
                            boxShadow: `0 6px 24px ${V.ad}`, transition: "opacity .15s",
                            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                            opacity: loading ? .7 : 1, marginTop: 4,
                        }}>
                            {loading ? <><Spinner size={16} color="#fff" /> Signing in...</> : "Sign In →"}
                        </button>
                    </form>
                    <div style={{ textAlign: "center", fontSize: 11, color: V.dim, marginTop: 24 }}>
                        Accounts must be provisioned by your administrator.
                    </div>
                </div>
            </div>
        </div>
    );
}

export { LoginScreen };
