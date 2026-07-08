import { useState, useEffect, useRef, useCallback } from "react";

// ═══════════════════════════════════════════════════════════════
// FONTS & GLOBAL STYLES
// ═══════════════════════════════════════════════════════════════
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { font-size: 14px; }
  body { font-family: 'DM Sans', sans-serif; background: #050810; color: #E2E8F8; }
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #1E293B; border-radius: 10px; }
  ::-webkit-scrollbar-thumb:hover { background: #334155; }
  input, select, textarea, button { font-family: 'DM Sans', sans-serif; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
  @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
  @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.4;} }
  @keyframes spin { from{transform:rotate(0deg);} to{transform:rotate(360deg);} }
  @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
  @keyframes slideRight { from{width:0} to{width:100%} }
  @keyframes toastIn { from{transform:translateX(120%);opacity:0;} to{transform:translateX(0);opacity:1;} }
  @keyframes countUp { from{opacity:0;transform:scale(0.5);} to{opacity:1;transform:scale(1);} }
  @keyframes glow { 0%,100%{box-shadow:0 0 20px rgba(99,102,241,0.3);} 50%{box-shadow:0 0 40px rgba(99,102,241,0.6);} }
  @keyframes ripple { 0%{transform:scale(0);opacity:0.6;} 100%{transform:scale(4);opacity:0;} }
  @keyframes borderFlow {
    0%{border-color:#6366F1;} 25%{border-color:#8B5CF6;} 50%{border-color:#06B6D4;} 75%{border-color:#10B981;} 100%{border-color:#6366F1;}
  }
  .fadeUp { animation: fadeUp 0.4s ease forwards; }
  .fadeIn { animation: fadeIn 0.3s ease forwards; }
  .hover-lift { transition: transform 0.2s ease, box-shadow 0.2s ease; }
  .hover-lift:hover { transform: translateY(-2px); box-shadow: 0 12px 40px rgba(0,0,0,0.4); }
`;

// ═══════════════════════════════════════════════════════════════
// COLOR SYSTEM — Deep Space SaaS
// ═══════════════════════════════════════════════════════════════
const C = {
  bg:         "#050810",
  bgSurface:  "#080D18",
  bgCard:     "#0C1220",
  bgCard2:    "#0F1628",
  border:     "#1A2540",
  borderHi:   "#243050",
  text:       "#E2E8F8",
  textMid:    "#94A3C4",
  textDim:    "#3D5070",
  accent:     "#6366F1",
  accentGlow: "rgba(99,102,241,0.15)",
  accentHi:   "#818CF8",
  teal:       "#06B6D4",
  emerald:    "#10B981",
  amber:      "#F59E0B",
  rose:       "#F43F5E",
  orange:     "#F97316",
  violet:     "#8B5CF6",
  sky:        "#38BDF8",
  // Gradients
  gradAccent: "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
  gradTeal:   "linear-gradient(135deg, #06B6D4 0%, #0EA5E9 100%)",
  gradGreen:  "linear-gradient(135deg, #10B981 0%, #059669 100%)",
  gradAmber:  "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
  gradRose:   "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
  gradDark:   "linear-gradient(135deg, #0C1220 0%, #0F1628 100%)",
};

// ═══════════════════════════════════════════════════════════════
// MASTER DATA
// ═══════════════════════════════════════════════════════════════
const today = new Date();
const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
const fmtDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const fmtDateTime = (d) => new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const daysLeft = (d) => Math.ceil((new Date(d) - today) / 86400000);
const fmtCurrency = (v) => `₹${Number(v).toLocaleString("en-IN")}`;
const uid = () => Math.random().toString(36).slice(2, 9);

// ═══════════════════════════════════════════════════════════════
// AUDIT TRAIL (in-memory demo)
// ═══════════════════════════════════════════════════════════════
const pick = (obj, keys) => keys.reduce((a, k) => (k in (obj || {}) ? (a[k] = obj[k], a) : a), {});
const redact = (obj) => {
  if (!obj) return obj;
  const o = { ...obj };
  // Avoid storing sensitive contact info in audit snapshots for the demo
  if (o.phone) o.phone = "REDACTED";
  return o;
};
const diffObjects = (before, after, keys) => {
  const b = before || {};
  const a = after || {};
  const k = keys || Array.from(new Set([...Object.keys(b), ...Object.keys(a)]));
  const out = {};
  k.forEach((key) => {
    if (JSON.stringify(b[key]) !== JSON.stringify(a[key])) out[key] = { before: b[key], after: a[key] };
  });
  return out;
};

const ORGS = [
  { id: "org1", name: "Mehta Enterprises", plan: "Business", industry: "Manufacturing", properties: 3, users: 8, health: 76, logo: "ME" },
  { id: "org2", name: "Sharma Foods Pvt Ltd", plan: "Starter", industry: "F&B", properties: 1, users: 3, health: 54, logo: "SF" },
  { id: "org3", name: "BlueStar Retail", plan: "Enterprise", industry: "Retail", properties: 7, users: 22, health: 91, logo: "BR" },
];

const PROPERTIES = [
  { id: "p1", orgId: "org1", name: "Main Factory", type: "Factory", address: "MIDC Pune", records: 12 },
  { id: "p2", orgId: "org1", name: "Head Office", type: "Office", address: "Bandra, Mumbai", records: 8 },
  { id: "p3", orgId: "org1", name: "Warehouse Unit", type: "Warehouse", address: "Bhiwandi, Thane", records: 5 },
  { id: "p4", orgId: "org2", name: "Restaurant Outlet", type: "Retail", address: "Andheri, Mumbai", records: 7 },
];

const VENDORS = [
  { id: "v1", name: "FSSAI Authority", contact: "Rajesh Kumar", phone: "+91-9876543210", email: "fssai@gov.in", services: ["FSSAI","Food Safety"], category: "Government" },
  { id: "v2", name: "Blue Star India", contact: "Amit Sharma", phone: "+91-9812345678", email: "amc@bluestar.in", services: ["HVAC","AMC"], category: "Maintenance" },
  { id: "v3", name: "Jio Fiber", contact: "Telecom Dept", phone: "1860-893-3333", email: "support@jio.in", services: ["Internet","WiFi"], category: "Utilities" },
  { id: "v4", name: "MSEDCL", contact: "Grid Office", phone: "1800-200-3435", email: "consumer@msedcl.com", services: ["Electricity"], category: "Utilities" },
  { id: "v5", name: "BMC", contact: "Property Tax Dept", phone: "+91-22-23816000", email: "tax@bmc.gov.in", services: ["Property Tax","NOC"], category: "Government" },
  { id: "v6", name: "Otis Elevators", contact: "Service Manager", phone: "+91-9988776655", email: "service@otis.in", services: ["Elevator","SMC"], category: "Maintenance" },
  { id: "v7", name: "Fire Safety Board", contact: "Inspector Patil", phone: "+91-22-23001234", email: "noc@firesafety.gov.in", services: ["Fire NOC"], category: "Government" },
];

const CATS = [
  { id: "fssai",       label: "FSSAI License",         group: "Government",   icon: "🏛", color: C.accent,  bg: "#0A0F2A" },
  { id: "fire_noc",    label: "Fire NOC",               group: "Government",   icon: "🔥", color: C.rose,    bg: "#1A0812" },
  { id: "shop_act",    label: "Shop & Establishment",   group: "Government",   icon: "🏪", color: C.violet,  bg: "#12082A" },
  { id: "gst",         label: "GST Registration",       group: "Government",   icon: "📋", color: C.sky,     bg: "#081520" },
  { id: "prop_tax",    label: "Property Tax",           group: "Property",     icon: "🏠", color: C.amber,   bg: "#1A1000" },
  { id: "lease",       label: "Lease Renewal",          group: "Property",     icon: "📜", color: C.emerald, bg: "#081510" },
  { id: "ownership",   label: "Ownership Docs",         group: "Property",     icon: "🔑", color: C.teal,    bg: "#081520" },
  { id: "wifi",        label: "WiFi / Internet",        group: "Utilities",    icon: "📶", color: C.teal,    bg: "#081520" },
  { id: "electricity", label: "Electricity Bill",       group: "Utilities",    icon: "⚡", color: C.amber,   bg: "#1A1000" },
  { id: "water",       label: "Water Bill",             group: "Utilities",    icon: "💧", color: C.sky,     bg: "#081520" },
  { id: "amc",         label: "AMC Contract",           group: "Maintenance",  icon: "🔧", color: C.orange,  bg: "#1A0A00" },
  { id: "smc",         label: "SMC Contract",           group: "Maintenance",  icon: "⚙️", color: C.violet,  bg: "#12082A" },
];

const getCat = (id) => CATS.find(c => c.id === id) || { label: id, icon: "📄", color: C.textMid, group: "Other", bg: "#111" };

const genRecords = () => [
  { id: uid(), orgId:"org1", propId:"p1", name:"FSSAI License", category:"fssai", vendorId:"v1", vendor:"FSSAI Authority", desc:"Food Safety and Standards License", dept:"Compliance", issueDate:"2023-05-10", expiryDate:addDays(today,7).toISOString().slice(0,10), reminderDays:30, cost:5000, cycle:"Yearly", status:"Active", paid:true, phone:"+91-9000011111", whatsappSent:true, aiExtracted:true, risk:"critical" },
  { id: uid(), orgId:"org1", propId:"p1", name:"Fire NOC", category:"fire_noc", vendorId:"v7", vendor:"Fire Safety Board", desc:"Fire Safety NOC from local authority", dept:"Safety", issueDate:"2023-03-01", expiryDate:addDays(today,22).toISOString().slice(0,10), reminderDays:30, cost:2500, cycle:"Yearly", status:"Active", paid:true, phone:"+91-9000022222", whatsappSent:false, aiExtracted:true, risk:"high" },
  { id: uid(), orgId:"org1", propId:"p1", name:"GST Registration", category:"gst", vendorId:"v5", vendor:"GSTN Portal", desc:"Goods and Services Tax Certificate", dept:"Finance", issueDate:"2022-07-15", expiryDate:addDays(today,45).toISOString().slice(0,10), reminderDays:15, cost:0, cycle:"Yearly", status:"Active", paid:true, phone:"+91-9000033333", whatsappSent:true, aiExtracted:false, risk:"medium" },
  { id: uid(), orgId:"org1", propId:"p2", name:"Electricity Bill", category:"electricity", vendorId:"v4", vendor:"MSEDCL", desc:"Office electricity monthly bill", dept:"Admin", issueDate:addDays(today,-30).toISOString().slice(0,10), expiryDate:addDays(today,3).toISOString().slice(0,10), reminderDays:7, cost:12500, cycle:"Monthly", status:"Active", paid:false, phone:"+91-9000044444", whatsappSent:true, aiExtracted:true, risk:"critical" },
  { id: uid(), orgId:"org1", propId:"p2", name:"Jio Fiber Bill", category:"wifi", vendorId:"v3", vendor:"Jio Fiber", desc:"1Gbps Business Broadband", dept:"IT", issueDate:addDays(today,-15).toISOString().slice(0,10), expiryDate:addDays(today,15).toISOString().slice(0,10), reminderDays:7, cost:1999, cycle:"Monthly", status:"Active", paid:false, phone:"+91-9000055555", whatsappSent:false, aiExtracted:false, risk:"medium" },
  { id: uid(), orgId:"org1", propId:"p1", name:"HVAC AMC", category:"amc", vendorId:"v2", vendor:"Blue Star India", desc:"Annual Maintenance Contract for HVAC", dept:"Facilities", issueDate:"2024-01-01", expiryDate:addDays(today,-5).toISOString().slice(0,10), reminderDays:30, cost:35000, cycle:"Yearly", status:"Expired", paid:true, phone:"+91-9000066666", whatsappSent:true, aiExtracted:true, risk:"overdue" },
  { id: uid(), orgId:"org1", propId:"p2", name:"Shop Act License", category:"shop_act", vendorId:"v5", vendor:"Municipal Corp", desc:"Shop and Establishment Certificate", dept:"Compliance", issueDate:"2023-04-01", expiryDate:addDays(today,60).toISOString().slice(0,10), reminderDays:30, cost:1500, cycle:"Yearly", status:"Active", paid:true, phone:"+91-9000077777", whatsappSent:false, aiExtracted:true, risk:"low" },
  { id: uid(), orgId:"org1", propId:"p1", name:"Property Tax Q4", category:"prop_tax", vendorId:"v5", vendor:"BMC", desc:"Quarterly Property Tax Payment", dept:"Finance", issueDate:addDays(today,-45).toISOString().slice(0,10), expiryDate:addDays(today,-10).toISOString().slice(0,10), reminderDays:15, cost:28000, cycle:"Quarterly", status:"Active", paid:false, phone:"+91-9000088888", whatsappSent:true, aiExtracted:false, risk:"overdue" },
  { id: uid(), orgId:"org1", propId:"p3", name:"Water Bill", category:"water", vendorId:"v5", vendor:"Municipal Water", desc:"Office water supply monthly", dept:"Admin", issueDate:addDays(today,-20).toISOString().slice(0,10), expiryDate:addDays(today,10).toISOString().slice(0,10), reminderDays:5, cost:3200, cycle:"Monthly", status:"Active", paid:true, phone:"+91-9000099999", whatsappSent:false, aiExtracted:false, risk:"low" },
  { id: uid(), orgId:"org1", propId:"p3", name:"Elevator SMC", category:"smc", vendorId:"v6", vendor:"Otis India", desc:"Service Maintenance Contract - Elevators", dept:"Facilities", issueDate:"2024-06-01", expiryDate:addDays(today,90).toISOString().slice(0,10), reminderDays:30, cost:45000, cycle:"Yearly", status:"Active", paid:true, phone:"+91-9000010101", whatsappSent:true, aiExtracted:true, risk:"low" },
  { id: uid(), orgId:"org1", propId:"p2", name:"Lease Renewal 2025", category:"lease", vendorId:"v5", vendor:"Property Owner", desc:"Office space lease renewal", dept:"Admin", issueDate:"2023-01-01", expiryDate:addDays(today,120).toISOString().slice(0,10), reminderDays:60, cost:180000, cycle:"Yearly", status:"Active", paid:true, phone:"+91-9000012121", whatsappSent:false, aiExtracted:false, risk:"low" },
  { id: uid(), orgId:"org2", propId:"p4", name:"FSSAI - Restaurant", category:"fssai", vendorId:"v1", vendor:"FSSAI Authority", desc:"Restaurant Food License", dept:"Compliance", issueDate:"2024-01-15", expiryDate:addDays(today,18).toISOString().slice(0,10), reminderDays:30, cost:7500, cycle:"Yearly", status:"Active", paid:false, phone:"+91-9000013131", whatsappSent:true, aiExtracted:true, risk:"high" },
];

const BILLS_HISTORY = [
  { month: "Aug", electricity: 11200, wifi: 1999, water: 2800, amc: 0 },
  { month: "Sep", electricity: 12800, wifi: 1999, water: 3100, amc: 35000 },
  { month: "Oct", electricity: 10500, wifi: 1999, water: 2900, amc: 0 },
  { month: "Nov", electricity: 13200, wifi: 1999, water: 3400, amc: 0 },
  { month: "Dec", electricity: 14500, wifi: 1999, water: 3200, amc: 0 },
  { month: "Jan", electricity: 11800, wifi: 1999, water: 2950, amc: 0 },
  { month: "Feb", electricity: 12500, wifi: 1999, water: 3200, amc: 35000 },
];

const WA_MSGS = [
  { id: uid(), to: "+91-9000011111", item: "FSSAI License", days: 7, status: "delivered", time: "09:14 AM", date: "Today" },
  { id: uid(), to: "+91-9000044444", item: "Electricity Bill", days: 3, status: "read", time: "09:15 AM", date: "Today" },
  { id: uid(), to: "+91-9000013131", item: "FSSAI - Restaurant", days: 18, status: "sent", time: "09:16 AM", date: "Today" },
  { id: uid(), to: "+91-9000088888", item: "Property Tax Q4", days: -10, status: "read", time: "Yesterday", date: "Yesterday" },
];

const NOTIFS = [
  { id: uid(), type: "critical", icon: "🔴", title: "FSSAI License expires in 7 days!", sub: "Main Factory • FSSAI Authority", read: false, time: "2m ago" },
  { id: uid(), type: "critical", icon: "🔴", title: "Electricity Bill due in 3 days", sub: "Head Office • MSEDCL", read: false, time: "5m ago" },
  { id: uid(), type: "warning", icon: "🟡", title: "Fire NOC expiring in 22 days", sub: "Main Factory • Fire Safety Board", read: false, time: "1h ago" },
  { id: uid(), type: "overdue", icon: "💀", title: "Property Tax Q4 — OVERDUE 10 days", sub: "Main Factory • BMC", read: true, time: "2h ago" },
  { id: uid(), type: "info", icon: "🤖", title: "AI extracted data from FSSAI_2024.pdf", sub: "Document AI • Auto-filled 4 fields", read: true, time: "3h ago" },
  { id: uid(), type: "success", icon: "✅", title: "WhatsApp sent to 3 contacts", sub: "Daily scheduler • 09:15 AM", read: true, time: "5h ago" },
];



// ═══════════════════════════════════════════════════════════════
// UI PRIMITIVES
// ═══════════════════════════════════════════════════════════════

const Card = ({ children, style = {}, className = "", onClick, glow }) => (
  <div
    onClick={onClick}
    className={`hover-lift ${className}`}
    style={{
      background: C.bgCard,
      border: `1px solid ${C.border}`,
      borderRadius: 16,
      ...(glow && { animation: "glow 3s infinite" }),
      ...(onClick && { cursor: "pointer" }),
      ...style,
    }}
  >
    {children}
  </div>
);

const Btn = ({ children, variant = "primary", onClick, style = {}, disabled, size = "md", icon }) => {
  const sizes = { sm: { padding: "6px 14px", fontSize: 11 }, md: { padding: "9px 18px", fontSize: 12 }, lg: { padding: "13px 28px", fontSize: 14 } };
  const variants = {
    primary: { background: C.gradAccent, color: "#fff", border: "none" },
    ghost: { background: "transparent", color: C.textMid, border: `1px solid ${C.border}` },
    danger: { background: C.gradRose, color: "#fff", border: "none" },
    success: { background: C.gradGreen, color: "#fff", border: "none" },
    teal: { background: C.gradTeal, color: "#fff", border: "none" },
    amber: { background: C.gradAmber, color: "#fff", border: "none" },
    subtle: { background: C.bgCard2, color: C.textMid, border: `1px solid ${C.border}` },
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...variants[variant],
        ...sizes[size],
        borderRadius: 10,
        fontWeight: 600,
        cursor: disabled ? "not-allowed" : "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        opacity: disabled ? 0.5 : 1,
        transition: "all 0.2s",
        whiteSpace: "nowrap",
        fontFamily: "'DM Sans', sans-serif",
        ...style,
      }}
    >
      {icon && <span>{icon}</span>}
      {children}
    </button>
  );
};

const Input = ({ label, value, onChange, type = "text", placeholder, required, style = {}, rows, options }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    {label && <label style={{ fontSize: 11, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: "0.6px" }}>{label}{required && <span style={{ color: C.rose }}> *</span>}</label>}
    {type === "textarea" ? (
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows || 3} style={{ background: C.bgCard2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", color: C.text, fontSize: 13, resize: "vertical", outline: "none", lineHeight: 1.6, ...style }} />
    ) : type === "select" ? (
      <select value={value} onChange={e => onChange(e.target.value)} style={{ background: C.bgCard2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", color: C.text, fontSize: 13, outline: "none", cursor: "pointer", ...style }}>
        {options?.map(o => typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
    ) : (
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={{ background: C.bgCard2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", color: C.text, fontSize: 13, outline: "none", ...style }} />
    )}
  </div>
);

const Badge = ({ children, color = C.accent, size = "sm" }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", gap: 4,
    padding: size === "sm" ? "3px 9px" : "5px 12px",
    borderRadius: 100,
    background: color + "18",
    border: `1px solid ${color}30`,
    color,
    fontSize: size === "sm" ? 11 : 12,
    fontWeight: 700,
    fontFamily: "'JetBrains Mono', monospace",
    whiteSpace: "nowrap",
  }}>{children}</span>
);

const HealthRing = ({ score, size = 80 }) => {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score >= 80 ? C.emerald : score >= 60 ? C.amber : C.rose;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color + "20"} strokeWidth={6} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`}
        style={{ transition: "stroke-dashoffset 1s ease" }}
      />
      <text x={size/2} y={size/2 + 1} textAnchor="middle" dominantBaseline="middle" fill={color} fontSize={size / 5} fontWeight={700} fontFamily="'Syne', sans-serif">{score}</text>
    </svg>
  );
};

const MiniSparkline = ({ data, color, width = 120, height = 36 }) => {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 6) - 3;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={`sg-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${height} ${pts} ${width},${height}`} fill={`url(#sg-${color})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const ProgressBar = ({ value, max = 100, color, height = 6, animated }) => (
  <div style={{ background: C.border, borderRadius: 100, height, overflow: "hidden" }}>
    <div style={{
      width: `${Math.min((value / max) * 100, 100)}%`,
      height: "100%",
      background: color || C.gradAccent,
      borderRadius: 100,
      transition: "width 1s ease",
      ...(animated && { animation: "slideRight 1s ease" }),
    }} />
  </div>
);

const Divider = ({ style = {} }) => <div style={{ height: 1, background: C.border, ...style }} />;

const StatusDot = ({ record }) => {
  const d = daysLeft(record.expiryDate);
  if (d < 0) return <span style={{ color: C.rose, fontSize: 11, fontWeight: 700, display:"flex",alignItems:"center",gap:4 }}><span style={{width:6,height:6,borderRadius:"50%",background:C.rose,display:"inline-block",animation:"pulse 1s infinite"}} />Overdue</span>;
  if (d <= 7) return <span style={{ color: C.rose, fontSize: 11, fontWeight: 700, display:"flex",alignItems:"center",gap:4 }}><span style={{width:6,height:6,borderRadius:"50%",background:C.rose,display:"inline-block",animation:"pulse 1s infinite"}} />Critical</span>;
  if (d <= 30) return <span style={{ color: C.amber, fontSize: 11, fontWeight: 700, display:"flex",alignItems:"center",gap:4 }}><span style={{width:6,height:6,borderRadius:"50%",background:C.amber,display:"inline-block"}} />Due Soon</span>;
  if (record.status === "Expired") return <span style={{ color: C.textMid, fontSize: 11, fontWeight: 700, display:"flex",alignItems:"center",gap:4 }}><span style={{width:6,height:6,borderRadius:"50%",background:C.textMid,display:"inline-block"}} />Expired</span>;
  return <span style={{ color: C.emerald, fontSize: 11, fontWeight: 700, display:"flex",alignItems:"center",gap:4 }}><span style={{width:6,height:6,borderRadius:"50%",background:C.emerald,display:"inline-block"}} />Active</span>;
};

const Toast = ({ toast }) => {
  const colors = { success: C.emerald, error: C.rose, info: C.accent, warning: C.amber };
  if (!toast) return null;
  return (
    <div style={{
      position: "fixed", bottom: 28, right: 28, zIndex: 9999,
      background: C.bgCard2, border: `1px solid ${colors[toast.type] || C.emerald}40`,
      borderLeft: `3px solid ${colors[toast.type] || C.emerald}`,
      borderRadius: 12, padding: "14px 20px", minWidth: 280,
      boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
      animation: "toastIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
      display: "flex", alignItems: "center", gap: 12,
    }}>
      <span style={{ fontSize: 18 }}>{toast.type === "success" ? "✅" : toast.type === "error" ? "❌" : toast.type === "warning" ? "⚠️" : "ℹ️"}</span>
      <span style={{ fontSize: 13, fontWeight: 500, color: C.text }}>{toast.msg}</span>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// AUTH SCREEN
// ═══════════════════════════════════════════════════════════════
const AuthScreen = ({ onLogin }) => {
  const [tab, setTab] = useState("login");
  const [email, setEmail] = useState("admin@mehtaenterprises.in");
  const [pass, setPass] = useState("Demo@1234");
  const [loading, setLoading] = useState(false);

  const handleLogin = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onLogin({ name: "Arjun Mehta", role: "admin", org: ORGS[0], avatar: "AM" });
    }, 1200);
  };

  return (
    <div style={{
      minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center",
      position: "relative", overflow: "hidden",
    }}>
      {/* Background grid */}
      <div style={{
        position: "absolute", inset: 0, opacity: 0.04,
        backgroundImage: `linear-gradient(${C.accent} 1px, transparent 1px), linear-gradient(90deg, ${C.accent} 1px, transparent 1px)`,
        backgroundSize: "48px 48px",
      }} />
      {/* Glow orbs */}
      <div style={{ position:"absolute", width:400, height:400, borderRadius:"50%", background:C.accent, opacity:0.06, filter:"blur(120px)", top:-100, left:-100 }} />
      <div style={{ position:"absolute", width:300, height:300, borderRadius:"50%", background:C.violet, opacity:0.06, filter:"blur(100px)", bottom:-80, right:-80 }} />

      <div style={{ width: 420, position: "relative", zIndex: 1, animation: "fadeUp 0.5s ease" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, background: C.gradAccent,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 24, margin: "0 auto 16px", boxShadow: `0 8px 32px ${C.accentGlow}`
          }}>🛡️</div>
          <h1 style={{ fontFamily: "'Syne', sans-serif", fontSize: 26, fontWeight: 800, color: C.text, letterSpacing: "-0.5px" }}>ComplianceGuard</h1>
          <p style={{ color: C.textMid, fontSize: 13, marginTop: 4 }}>License & Renewal Management Platform</p>
        </div>

        <Card style={{ padding: 32 }}>
          {/* Tabs */}
          <div style={{ display:"flex", background:C.bgCard2, borderRadius:10, padding:3, marginBottom:28 }}>
            {["login","register"].map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                flex:1, padding:"8px", borderRadius:8, border:"none", cursor:"pointer",
                background: tab===t ? C.gradAccent : "transparent",
                color: tab===t ? "#fff" : C.textMid,
                fontSize:12, fontWeight:600, fontFamily:"'DM Sans',sans-serif", transition:"all 0.2s"
              }}>{t === "login" ? "Sign In" : "Sign Up"}</button>
            ))}
          </div>

          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            {tab === "register" && <Input label="Organization Name" value="" onChange={() => {}} placeholder="Mehta Enterprises Pvt Ltd" />}
            <Input label="Email Address" value={email} onChange={setEmail} placeholder="admin@company.com" type="email" />
            <Input label="Password" value={pass} onChange={setPass} placeholder="••••••••" type="password" />
            {tab === "login" && (
              <div style={{ textAlign:"right", marginTop:-8 }}>
                <button style={{ background:"none", border:"none", color:C.accent, fontSize:12, cursor:"pointer", fontFamily:"'DM Sans',sans-serif" }}>Forgot password?</button>
              </div>
            )}
            <Btn onClick={handleLogin} style={{ width:"100%", justifyContent:"center", marginTop:4 }} size="lg">
              {loading ? <><span style={{ width:16,height:16,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin 0.8s linear infinite" }} /> Signing in...</> : (tab==="login" ? "Sign In to Dashboard" : "Create Account")}
            </Btn>
          </div>

          <div style={{ marginTop:20, textAlign:"center" }}>
            <div style={{ height:1, background:C.border, position:"relative", marginBottom:16 }}>
              <span style={{ position:"absolute", left:"50%", transform:"translateX(-50%) translateY(-50%)", background:C.bgCard, padding:"0 10px", color:C.textDim, fontSize:11 }}>or continue with</span>
            </div>
            <div style={{ display:"flex", gap:10 }}>
              {["Google","Microsoft"].map(p => (
                <button key={p} style={{ flex:1, padding:"9px", background:C.bgCard2, border:`1px solid ${C.border}`, borderRadius:10, color:C.textMid, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"'DM Sans',sans-serif" }}>{p}</button>
              ))}
            </div>
          </div>
        </Card>

        <p style={{ textAlign:"center", color:C.textDim, fontSize:11, marginTop:20 }}>
          🔒 256-bit encrypted · SOC2 compliant · GDPR ready
        </p>

        {/* Demo credentials hint */}
        <div style={{ marginTop:12, padding:"10px 16px", background: C.accent+"10", border:`1px solid ${C.accent}20`, borderRadius:10, textAlign:"center" }}>
          <p style={{ color:C.accent, fontSize:11, fontWeight:600 }}>Demo: admin@mehtaenterprises.in / Demo@1234</p>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// MAIN APP SHELL
// ═══════════════════════════════════════════════════════════════
const NAV_ITEMS = [
  { id:"dashboard",    icon:"⬡",  label:"Dashboard" },
  { id:"records",      icon:"◫",  label:"Records" },
  { id:"bills",        icon:"◑",  label:"Bills" },
  { id:"whatsapp",     icon:"✉",  label:"WhatsApp Alerts" },
  { id:"ai",           icon:"◈",  label:"AI Insights" },
  { id:"vendors",      icon:"◉",  label:"Vendors" },
  { id:"properties",   icon:"⬜",  label:"Properties" },
  { id:"documents",    icon:"⬕",  label:"Documents" },
  { id:"activity",     icon:"◎",  label:"Activity Log" },
  { id:"reports",      icon:"◧",  label:"Reports" },
  { id:"settings",     icon:"⊙",  label:"Settings" },
];

export default function ComplianceGuard() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [records, setRecords] = useState(genRecords());
  const [auditEvents, setAuditEvents] = useState([]);
  const [recordVersions, setRecordVersions] = useState({}); // recordId -> [{id, version, at, by, snapshot}]
  const [notifs, setNotifs] = useState(NOTIFS);
  const [vendors, setVendors] = useState(VENDORS);
  const [waLogs, setWaLogs] = useState(WA_MSGS);
  const [toast, setToast] = useState(null);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editRec, setEditRec] = useState(null);
  const [searchQ, setSearchQ] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentOrg, setCurrentOrg] = useState(ORGS[0]);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  if (!user) return <AuthScreen onLogin={(u) => { setUser(u); }} />;

  const appendAudit = useCallback((evt) => {
    setAuditEvents((p) => [{ id: uid(), occurredAt: new Date().toISOString(), ...evt }, ...p]);
  }, []);

  const upsertRecordVersion = useCallback((rec, actor) => {
    if (!rec?.id) return;
    setRecordVersions((p) => {
      const list = p[rec.id] || [];
      const nextVersion = list.length ? (list[0].version + 1) : 1;
      const snap = redact(rec);
      return {
        ...p,
        [rec.id]: [{ id: uid(), recordId: rec.id, version: nextVersion, at: new Date().toISOString(), by: actor, snapshot: snap }, ...list],
      };
    });
  }, []);

  const unread = notifs.filter(n => !n.read).length;
  const stats = {
    total: records.filter(r => r.orgId === currentOrg.id).length,
    expiring30: records.filter(r => r.orgId === currentOrg.id && daysLeft(r.expiryDate) >= 0 && daysLeft(r.expiryDate) <= 30).length,
    dueWeek: records.filter(r => r.orgId === currentOrg.id && daysLeft(r.expiryDate) >= 0 && daysLeft(r.expiryDate) <= 7).length,
    overdue: records.filter(r => r.orgId === currentOrg.id && daysLeft(r.expiryDate) < 0).length,
    unpaidAmt: records.filter(r => r.orgId === currentOrg.id && !r.paid).reduce((s,r) => s+r.cost, 0),
  };

  const handleSave = (rec) => {
    const existing = rec.id ? records.find(r => r.id === rec.id) : null;
    const actor = { userId: user?.name || "user", name: user?.name || "User", role: user?.role || "user" };
    if (existing) {
      setRecords(p => p.map(r => r.id === rec.id ? rec : r));
      appendAudit({
        orgId: currentOrg.id,
        actor,
        action: "record.update",
        entityType: "record",
        entityId: rec.id,
        before: redact(existing),
        after: redact(rec),
        diff: diffObjects(pick(redact(existing), ["name","category","vendor","dept","issueDate","expiryDate","reminderDays","cost","cycle","status","paid","risk"]), pick(redact(rec), ["name","category","vendor","dept","issueDate","expiryDate","reminderDays","cost","cycle","status","paid","risk"])),
        source: "ui",
      });
      upsertRecordVersion(rec, actor);
      showToast("Record updated successfully");
    } else {
      const created = { ...rec, id: uid(), orgId: currentOrg.id, propId: rec.propId || "p1", whatsappSent: false, aiExtracted: false, risk: rec.risk || "low" };
      setRecords(p => [...p, created]);
      appendAudit({
        orgId: currentOrg.id,
        actor,
        action: "record.create",
        entityType: "record",
        entityId: created.id,
        before: null,
        after: redact(created),
        diff: diffObjects({}, pick(redact(created), ["name","category","vendor","dept","issueDate","expiryDate","reminderDays","cost","cycle","status","paid","risk"])),
        source: "ui",
      });
      upsertRecordVersion(created, actor);
      showToast("Record added successfully");
    }
    setShowAddModal(false); setEditRec(null);
  };

  const handleDelete = (id) => {
    const existing = records.find(r => r.id === id);
    const actor = { userId: user?.name || "user", name: user?.name || "User", role: user?.role || "user" };
    setRecords(p => p.filter(r => r.id !== id));
    appendAudit({
      orgId: currentOrg.id,
      actor,
      action: "record.delete",
      entityType: "record",
      entityId: id,
      before: redact(existing),
      after: null,
      diff: existing ? diffObjects(pick(redact(existing), ["name","category","vendor","dept","expiryDate","cost","paid","status","risk"]), {}) : {},
      source: "ui",
    });
    showToast("Record deleted", "error");
  };

  const handleMarkPaid = (id) => {
    const existing = records.find(r => r.id === id);
    const actor = { userId: user?.name || "user", name: user?.name || "User", role: user?.role || "user" };
    setRecords(p => p.map(r => r.id === id ? { ...r, paid: true } : r));
    appendAudit({
      orgId: currentOrg.id,
      actor,
      action: "record.mark_paid",
      entityType: "record",
      entityId: id,
      before: redact(existing),
      after: existing ? redact({ ...existing, paid: true }) : null,
      diff: { paid: { before: existing?.paid, after: true } },
      source: "ui",
    });
    if (existing) upsertRecordVersion({ ...existing, paid: true }, actor);
    showToast("Marked as paid ✓");
  };

  const handleSendWA = (rec) => {
    const actor = { userId: "system", name: "Scheduler", role: "system" };
    setRecords(p => p.map(r => r.id === rec.id ? { ...r, whatsappSent: true } : r));
    setWaLogs(p => [{
      id: uid(), to: rec.phone || "+91-9999999999", item: rec.name,
      days: daysLeft(rec.expiryDate), status: "sent", time: new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}), date: "Today"
    }, ...p]);
    appendAudit({
      orgId: currentOrg.id,
      actor,
      action: "whatsapp.send",
      entityType: "record",
      entityId: rec.id,
      before: redact(rec),
      after: redact({ ...rec, whatsappSent: true }),
      diff: { whatsappSent: { before: rec?.whatsappSent, after: true } },
      source: "scheduler",
      meta: { to: "REDACTED", template: "compliance_reminder_v1" },
    });
    showToast(`WhatsApp sent for ${rec.name} ✉`, "success");
  };

  const orgRecords = records.filter(r => r.orgId === currentOrg.id);

  const pageProps = {
    T: C,
    user,
    records: orgRecords,
    allRecords: records,
    vendors,
    waLogs,
    setWaLogs,
    stats,
    currentOrg,
    setCurrentOrg,
    handleSave,
    handleDelete,
    handleMarkPaid,
    handleSendWA,
    showToast,
    searchQ,
    setSearchQ,
    setEditRec,
    setShowAddModal,
    editRec,
    auditEvents,
    appendAudit,
    recordVersions,
  };

  return (
    <div style={{ display:"flex", height:"100vh", background:C.bg, color:C.text, overflow:"hidden", fontFamily:"'DM Sans',sans-serif" }}>
      <style>{GLOBAL_CSS}</style>

      {/* Sidebar */}
      <Sidebar page={page} setPage={setPage} collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} user={user} setUser={setUser} currentOrg={currentOrg} setCurrentOrg={setCurrentOrg} />

      {/* Main */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", minWidth:0 }}>
        {/* Topbar */}
        <Topbar
          page={page} searchQ={searchQ} setSearchQ={setSearchQ}
          unread={unread} showNotifPanel={showNotifPanel} setShowNotifPanel={setShowNotifPanel}
          notifs={notifs} setNotifs={setNotifs}
          setShowAddModal={setShowAddModal} user={user}
          sidebarCollapsed={sidebarCollapsed} setSidebarCollapsed={setSidebarCollapsed}
          stats={stats}
        />

        {/* Page */}
        <div style={{ flex:1, overflow:"auto", padding:"24px 28px" }}>
          {page==="dashboard"   && <DashboardPage   {...pageProps} />}
          {page==="records"     && <RecordsPage     {...pageProps} />}
          {page==="bills"       && <BillsPage       {...pageProps} />}
          {page==="whatsapp"    && <WhatsAppPage    {...pageProps} />}
          {page==="ai"          && <AIInsightsPage  {...pageProps} />}
          {page==="vendors"     && <VendorsPage     {...pageProps} setVendors={setVendors} />}
          {page==="properties"  && <PropertiesPage  {...pageProps} />}
          {page==="documents"   && <DocumentsPage   {...pageProps} />}
          {page==="activity"    && <ActivityLogPage {...pageProps} />}
          {page==="reports"     && <ReportsPage     {...pageProps} />}
          {page==="settings"    && <SettingsPage    {...pageProps} />}
        </div>
      </div>

      {/* Modals */}
      {(showAddModal || editRec) && (
        <RecordModal
          record={editRec}
          onSave={handleSave}
          onClose={() => { setShowAddModal(false); setEditRec(null); }}
          vendors={vendors}
          auditEvents={auditEvents}
          recordVersions={recordVersions}
        />
      )}

      <Toast toast={toast} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SIDEBAR
// ═══════════════════════════════════════════════════════════════
function Sidebar({ page, setPage, collapsed, setCollapsed, user, setUser, currentOrg, setCurrentOrg }) {
  return (
    <div style={{
      width: collapsed ? 64 : 220, transition:"width 0.25s cubic-bezier(0.4,0,0.2,1)",
      background: C.bgSurface, borderRight:`1px solid ${C.border}`,
      display:"flex", flexDirection:"column", overflow:"hidden", flexShrink:0, position:"relative", zIndex:10,
    }}>
      {/* Logo */}
      <div style={{ padding: collapsed ? "18px 0" : "18px 16px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:10, justifyContent: collapsed ? "center" : "flex-start" }}>
        <div style={{ width:36,height:36,borderRadius:10,background:C.gradAccent,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0,boxShadow:`0 4px 16px ${C.accentGlow}` }}>🛡️</div>
        {!collapsed && (
          <div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:14, fontWeight:800, color:C.text, lineHeight:1.1 }}>Compliance</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:14, fontWeight:800, color:C.accentHi, lineHeight:1.1 }}>Guard</div>
          </div>
        )}
      </div>

      {/* Org Switcher */}
      {!collapsed && (
        <div style={{ padding:"10px 12px", borderBottom:`1px solid ${C.border}` }}>
          <div style={{ background:C.bgCard, borderRadius:10, padding:"8px 10px", display:"flex", alignItems:"center", gap:8, cursor:"pointer" }}>
            <div style={{ width:26,height:26,borderRadius:7,background:C.gradAccent,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:"#fff",flexShrink:0 }}>{currentOrg.logo}</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:11, fontWeight:700, color:C.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{currentOrg.name}</div>
              <div style={{ fontSize:10, color:C.accent, fontWeight:600 }}>{currentOrg.plan}</div>
            </div>
            <span style={{ color:C.textDim, fontSize:10 }}>▾</span>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav style={{ flex:1, padding:"10px 8px", overflowY:"auto" }}>
        {NAV_ITEMS.map(n => {
          const active = page === n.id;
          return (
            <button key={n.id} onClick={() => setPage(n.id)} title={collapsed ? n.label : ""} style={{
              width:"100%", display:"flex", alignItems:"center", gap:10,
              padding: collapsed ? "10px 0" : "9px 10px",
              borderRadius:10, marginBottom:1,
              background: active ? C.accent+"18" : "transparent",
              border:`1px solid ${active ? C.accent+"30" : "transparent"}`,
              color: active ? C.accentHi : C.textMid,
              cursor:"pointer", fontFamily:"'DM Sans',sans-serif",
              fontSize:13, fontWeight: active ? 700 : 400,
              justifyContent: collapsed ? "center" : "flex-start",
              transition:"all 0.15s",
            }}>
              <span style={{ fontSize:15, flexShrink:0, width:18, textAlign:"center" }}>{n.icon}</span>
              {!collapsed && <span>{n.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* User */}
      <div style={{ padding: collapsed ? "12px 0" : "12px 14px", borderTop:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:10, justifyContent: collapsed ? "center" : "flex-start" }}>
        <div style={{ width:30,height:30,borderRadius:"50%",background:C.gradAccent,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:"#fff",flexShrink:0 }}>{user.avatar}</div>
        {!collapsed && (
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:12,fontWeight:700,color:C.text,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis" }}>{user.name}</div>
            <div style={{ fontSize:10,color:C.textMid,textTransform:"capitalize" }}>{user.role}</div>
          </div>
        )}
        {!collapsed && <button onClick={() => setUser(null)} title="Logout" style={{ background:"none",border:"none",color:C.textDim,cursor:"pointer",fontSize:14,padding:4,lineHeight:1 }}>⏻</button>}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TOPBAR
// ═══════════════════════════════════════════════════════════════
function Topbar({ page, searchQ, setSearchQ, unread, showNotifPanel, setShowNotifPanel, notifs, setNotifs, setShowAddModal, user, stats }) {
  const titles = { dashboard:"Dashboard", records:"Records", bills:"Bills & Payments", whatsapp:"WhatsApp Alerts", ai:"AI Insights", vendors:"Vendors", properties:"Properties", documents:"Documents", activity:"Activity Log", reports:"Reports", settings:"Settings" };

  return (
    <div style={{ height:58, display:"flex", alignItems:"center", padding:"0 24px", borderBottom:`1px solid ${C.border}`, background:C.bgSurface, gap:12, flexShrink:0, position:"sticky", top:0, zIndex:9 }}>
      <div style={{ flex:1 }}>
        <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:700, color:C.text, letterSpacing:"-0.3px" }}>{titles[page]}</h1>
        <div style={{ fontSize:11, color:C.textDim }}>{new Date().toLocaleDateString("en-IN", { weekday:"long", day:"2-digit", month:"long", year:"numeric" })}</div>
      </div>

      {/* Quick Stats Strip */}
      <div style={{ display:"flex", gap:2, background:C.bgCard, borderRadius:10, padding:"3px 4px", border:`1px solid ${C.border}` }}>
        {[
          { l:"Total", v:stats.total, c:C.textMid },
          { l:"Expiring", v:stats.expiring30, c:C.amber },
          { l:"Overdue", v:stats.overdue, c:C.rose },
        ].map(({ l, v, c }) => (
          <div key={l} style={{ padding:"4px 10px", borderRadius:7, textAlign:"center" }}>
            <div style={{ fontSize:14, fontWeight:800, color:c, fontFamily:"'Syne',sans-serif" }}>{v}</div>
            <div style={{ fontSize:9, color:C.textDim, letterSpacing:"0.4px", textTransform:"uppercase" }}>{l}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div style={{ position:"relative", width:200 }}>
        <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:C.textDim, fontSize:12 }}>⌕</span>
        <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search records..." style={{
          width:"100%", background:C.bgCard, border:`1px solid ${C.border}`, borderRadius:10,
          padding:"7px 10px 7px 28px", color:C.text, fontSize:12, outline:"none", fontFamily:"'DM Sans',sans-serif",
        }} />
      </div>

      <Btn onClick={() => setShowAddModal(true)} size="sm" icon="+" style={{ gap:4 }}>Add Record</Btn>

      {/* Notification Bell */}
      <div style={{ position:"relative" }}>
        <button onClick={() => setShowNotifPanel(!showNotifPanel)} style={{
          width:36,height:36,borderRadius:10,background:C.bgCard,border:`1px solid ${C.border}`,
          cursor:"pointer",color:C.textMid,fontSize:15,display:"flex",alignItems:"center",justifyContent:"center",position:"relative"
        }}>
          🔔
          {unread > 0 && <span style={{ position:"absolute",top:4,right:4,width:16,height:16,background:C.rose,borderRadius:"50%",fontSize:9,fontWeight:800,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",border:`2px solid ${C.bgSurface}` }}>{unread}</span>}
        </button>
        {showNotifPanel && <NotifPanel notifs={notifs} setNotifs={setNotifs} onClose={() => setShowNotifPanel(false)} />}
      </div>

      {/* Avatar */}
      <div style={{ width:34,height:34,borderRadius:10,background:C.gradAccent,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,color:"#fff",cursor:"pointer",boxShadow:`0 4px 12px ${C.accentGlow}` }}>{user.avatar}</div>
    </div>
  );
}

function NotifPanel({ notifs, setNotifs, onClose }) {
  const markAll = () => setNotifs(p => p.map(n => ({ ...n, read:true })));
  const typeColors = { critical:C.rose, warning:C.amber, overdue:C.rose, info:C.accent, success:C.emerald };
  return (
    <div style={{ position:"absolute",right:0,top:44,width:340,zIndex:100,background:C.bgCard2,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:"0 24px 64px rgba(0,0,0,0.7)",overflow:"hidden",animation:"fadeUp 0.2s ease" }}>
      <div style={{ padding:"14px 16px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
        <span style={{ fontWeight:700,fontSize:13,color:C.text,fontFamily:"'Syne',sans-serif" }}>Alerts & Notifications</span>
        <div style={{ display:"flex",gap:8 }}>
          <button onClick={markAll} style={{ background:"none",border:"none",color:C.accent,fontSize:11,cursor:"pointer",fontFamily:"'DM Sans',sans-serif" }}>Mark all read</button>
          <button onClick={onClose} style={{ background:"none",border:"none",color:C.textDim,fontSize:16,cursor:"pointer",lineHeight:1 }}>✕</button>
        </div>
      </div>
      <div style={{ maxHeight:340,overflowY:"auto" }}>
        {notifs.map(n => (
          <div key={n.id} onClick={() => setNotifs(p => p.map(x => x.id===n.id ? {...x,read:true} : x))} style={{
            padding:"12px 16px",borderBottom:`1px solid ${C.border}`,cursor:"pointer",
            background: n.read ? "transparent" : C.accent+"08",
            transition:"background 0.15s",
          }}>
            <div style={{ display:"flex",gap:10,alignItems:"flex-start" }}>
              <span style={{ fontSize:18,flexShrink:0 }}>{n.icon}</span>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:12,fontWeight:700,color:C.text,lineHeight:1.4 }}>{n.title}</div>
                <div style={{ fontSize:11,color:typeColors[n.type]||C.textMid,marginTop:2 }}>{n.sub}</div>
                <div style={{ fontSize:10,color:C.textDim,marginTop:3 }}>{n.time}</div>
              </div>
              {!n.read && <span style={{ width:7,height:7,borderRadius:"50%",background:C.accent,flexShrink:0,marginTop:4 }} />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// DASHBOARD PAGE
// ═══════════════════════════════════════════════════════════════
function DashboardPage({ records, stats, handleMarkPaid, handleSendWA, currentOrg }) {
  const expiring = records.filter(r => daysLeft(r.expiryDate) >= 0 && daysLeft(r.expiryDate) <= 30).sort((a,b) => daysLeft(a.expiryDate) - daysLeft(b.expiryDate));
  const overdue = records.filter(r => daysLeft(r.expiryDate) < 0);
  const unpaid = records.filter(r => !r.paid);

  const billTrend = BILLS_HISTORY.map(b => b.electricity + b.wifi + b.water + b.amc);
  const elecData = BILLS_HISTORY.map(b => b.electricity);

  const riskBreakdown = [
    { l:"Critical", v:records.filter(r=>r.risk==="critical").length, c:C.rose },
    { l:"High", v:records.filter(r=>r.risk==="high").length, c:C.orange },
    { l:"Medium", v:records.filter(r=>r.risk==="medium").length, c:C.amber },
    { l:"Low", v:records.filter(r=>r.risk==="low").length, c:C.emerald },
  ];

  return (
    <div style={{ animation:"fadeUp 0.4s ease" }}>
      {/* Hero Stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:14, marginBottom:22 }}>
        {[
          { icon:"📋", label:"Total Records",     value:stats.total,           color:C.accent,   sub:"All items tracked",          trend:"+2 this week" },
          { icon:"⏰", label:"Expiring in 30d",   value:stats.expiring30,      color:C.amber,    sub:"Require attention",           trend:"Action needed" },
          { icon:"⚡", label:"Due This Week",      value:stats.dueWeek,         color:C.orange,   sub:"Urgent action required",      trend:"Urgent" },
          { icon:"🔴", label:"Overdue Items",      value:stats.overdue,         color:C.rose,     sub:"Immediate action needed",     trend:"Critical" },
          { icon:"💳", label:"Unpaid Balance",     value:fmtCurrency(stats.unpaidAmt), color:C.violet, sub:"Total pending payments", trend:`${unpaid.length} bills` },
        ].map((s, i) => (
          <Card key={i} style={{ padding:"18px 16px", animationDelay:`${i*0.06}s` }} className="fadeUp">
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
              <div style={{ width:38,height:38,borderRadius:10,background:s.color+"15",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18 }}>{s.icon}</div>
              <Badge color={s.color}>{s.trend}</Badge>
            </div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:s.icon==="💳"?18:26, fontWeight:800, color:s.color, letterSpacing:"-0.5px", lineHeight:1 }}>{s.value}</div>
            <div style={{ fontSize:11,fontWeight:700,color:C.text,marginTop:6 }}>{s.label}</div>
            <div style={{ fontSize:10,color:C.textDim,marginTop:2 }}>{s.sub}</div>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr", gap:14, marginBottom:22 }}>
        {/* Expense Trend */}
        <Card style={{ padding:"20px 22px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
            <div>
              <div style={{ fontFamily:"'Syne',sans-serif", fontSize:13,fontWeight:700,color:C.text }}>Monthly Expenses</div>
              <div style={{ fontSize:11,color:C.textDim,marginTop:2 }}>Last 7 months</div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:18,fontWeight:800,color:C.teal,fontFamily:"'Syne',sans-serif" }}>{fmtCurrency(billTrend[billTrend.length-1])}</div>
              <div style={{ fontSize:10,color:C.textDim }}>This month</div>
            </div>
          </div>
          <SimpleBarChart data={BILLS_HISTORY} />
        </Card>

        {/* Health Score */}
        <Card style={{ padding:"20px 22px", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:16 }}>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:13,fontWeight:700,color:C.text, textAlign:"center" }}>Compliance Health</div>
          <HealthRing score={currentOrg.health} size={100} />
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:12,fontWeight:600,color:currentOrg.health>=80?C.emerald:currentOrg.health>=60?C.amber:C.rose }}>
              {currentOrg.health >= 80 ? "Good Standing" : currentOrg.health >= 60 ? "Needs Attention" : "Critical"}
            </div>
            <div style={{ fontSize:10,color:C.textDim,marginTop:4 }}>Based on {records.length} records</div>
          </div>
        </Card>

        {/* Risk Breakdown */}
        <Card style={{ padding:"20px 22px" }}>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:13,fontWeight:700,color:C.text, marginBottom:16 }}>Risk Breakdown</div>
          <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
            {riskBreakdown.map(r => (
              <div key={r.l}>
                <div style={{ display:"flex",justifyContent:"space-between",marginBottom:4 }}>
                  <span style={{ fontSize:11,color:C.textMid }}>{r.l}</span>
                  <span style={{ fontSize:11,fontWeight:700,color:r.c,fontFamily:"'JetBrains Mono',monospace" }}>{r.v}</span>
                </div>
                <ProgressBar value={r.v} max={records.length||1} color={r.c} />
              </div>
            ))}
          </div>
          <div style={{ marginTop:14 }}>
            <MiniSparkline data={[76,71,80,68,76,72,76]} color={C.accent} width={160} height={32} />
          </div>
        </Card>
      </div>

      {/* Data Rows */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:22 }}>
        {/* Upcoming Renewals */}
        <Card style={{ padding:"18px 20px" }}>
          <SectionHeader title="⏰ Upcoming Renewals" count={expiring.length} />
          <div style={{ display:"flex",flexDirection:"column",gap:1 }}>
            {expiring.length === 0 ? <EmptyState icon="🎉" text="No upcoming renewals!" /> : expiring.slice(0,5).map(r => {
              const d = daysLeft(r.expiryDate); const cat = getCat(r.category);
              return (
                <div key={r.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:`1px solid ${C.border}` }}>
                  <div style={{ width:34,height:34,borderRadius:9,background:cat.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0 }}>{cat.icon}</div>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ fontSize:12,fontWeight:700,color:C.text,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis" }}>{r.name}</div>
                    <div style={{ fontSize:11,color:C.textDim }}>{r.vendor}</div>
                  </div>
                  <div style={{ textAlign:"right",flexShrink:0 }}>
                    <div style={{ fontSize:13,fontWeight:800,color:d<=7?C.rose:d<=15?C.orange:C.amber,fontFamily:"'Syne',sans-serif" }}>{d}d</div>
                    <div style={{ fontSize:10,color:C.textDim }}>{fmtDate(r.expiryDate)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Unpaid Bills */}
        <Card style={{ padding:"18px 20px" }}>
          <SectionHeader title="💳 Unpaid Bills" count={unpaid.length} />
          <div style={{ display:"flex",flexDirection:"column",gap:1 }}>
            {unpaid.length === 0 ? <EmptyState icon="✅" text="All bills paid!" /> : unpaid.slice(0,5).map(r => {
              const cat = getCat(r.category);
              return (
                <div key={r.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:`1px solid ${C.border}` }}>
                  <div style={{ width:34,height:34,borderRadius:9,background:cat.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0 }}>{cat.icon}</div>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{r.name}</div>
                    <div style={{ fontSize:11,color:C.textDim }}>Due: {fmtDate(r.expiryDate)}</div>
                  </div>
                  <div style={{ display:"flex",flexDirection:"column",alignItems:"flex-end",gap:5 }}>
                    <span style={{ fontSize:12,fontWeight:800,color:C.text,fontFamily:"'Syne',sans-serif" }}>{fmtCurrency(r.cost)}</span>
                    <Btn size="sm" variant="success" onClick={() => handleMarkPaid(r.id)}>Pay ✓</Btn>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Overdue + WhatsApp Pending */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
        <Card style={{ padding:"18px 20px" }}>
          <SectionHeader title="🔴 Overdue Items" count={overdue.length} />
          {overdue.length === 0 ? <EmptyState icon="🎉" text="Nothing overdue!" /> : overdue.map(r => {
            const cat = getCat(r.category);
            return (
              <div key={r.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:`1px solid ${C.border}` }}>
                <div style={{ width:34,height:34,borderRadius:9,background:cat.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16 }}>{cat.icon}</div>
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{r.name}</div>
                  <div style={{ fontSize:11,color:C.rose }}>Expired {fmtDate(r.expiryDate)}</div>
                </div>
                <Btn size="sm" variant="danger">Renew</Btn>
              </div>
            );
          })}
        </Card>

        <Card style={{ padding:"18px 20px" }}>
          <SectionHeader title="📱 WhatsApp Pending" count={records.filter(r=>!r.whatsappSent&&daysLeft(r.expiryDate)<=30&&daysLeft(r.expiryDate)>=0).length} />
          {records.filter(r=>!r.whatsappSent&&daysLeft(r.expiryDate)<=30&&daysLeft(r.expiryDate)>=0).slice(0,5).map(r => (
            <div key={r.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:`1px solid ${C.border}` }}>
              <div style={{ width:34,height:34,borderRadius:9,background:"#0A1A15",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16 }}>📱</div>
              <div style={{ flex:1,minWidth:0 }}>
                <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{r.name}</div>
                <div style={{ fontSize:11,color:C.textDim }}>{r.phone || "No phone set"}</div>
              </div>
              <Btn size="sm" variant="teal" onClick={() => handleSendWA(r)}>Send ✉</Btn>
            </div>
          ))}
          {records.filter(r=>!r.whatsappSent&&daysLeft(r.expiryDate)<=30&&daysLeft(r.expiryDate)>=0).length === 0 && <EmptyState icon="✅" text="All alerts sent!" />}
        </Card>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// RECORDS PAGE
// ═══════════════════════════════════════════════════════════════
function RecordsPage({ records, handleDelete, handleMarkPaid, handleSendWA, setEditRec, searchQ, setSearchQ }) {
  const [filterCat, setFilterCat] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPaid, setFilterPaid] = useState("all");
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState("table"); // table | grid

  const filtered = records.filter(r => {
    const q = searchQ.toLowerCase();
    const mQ = !q || r.name.toLowerCase().includes(q) || r.vendor.toLowerCase().includes(q) || r.dept?.toLowerCase().includes(q);
    const mCat = filterCat==="all" || r.category===filterCat;
    const d = daysLeft(r.expiryDate);
    const mS = filterStatus==="all"
      || (filterStatus==="active" && d>0 && r.status==="Active")
      || (filterStatus==="expiring" && d>=0 && d<=30)
      || (filterStatus==="overdue" && d<0);
    const mP = filterPaid==="all" || (filterPaid==="paid"?r.paid:!r.paid);
    return mQ && mCat && mS && mP;
  });

  return (
    <div style={{ animation:"fadeUp 0.3s ease" }}>
      {/* Toolbar */}
      <div style={{ display:"flex", gap:10, marginBottom:18, flexWrap:"wrap", alignItems:"center" }}>
        <select value={filterCat} onChange={e=>setFilterCat(e.target.value)} style={selStyle()}>
          <option value="all">All Categories</option>
          {CATS.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
        </select>
        <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} style={selStyle()}>
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="expiring">Expiring Soon</option>
          <option value="overdue">Overdue</option>
        </select>
        <select value={filterPaid} onChange={e=>setFilterPaid(e.target.value)} style={selStyle()}>
          <option value="all">All Payments</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <div style={{ marginLeft:"auto",display:"flex",alignItems:"center",gap:10 }}>
          <span style={{ fontSize:11,color:C.textDim }}>{filtered.length} records</span>
          <div style={{ display:"flex",background:C.bgCard,border:`1px solid ${C.border}`,borderRadius:8,overflow:"hidden" }}>
            {["table","grid"].map(v => (
              <button key={v} onClick={()=>setView(v)} style={{ padding:"6px 12px",background:view===v?C.accent:"transparent",border:"none",color:view===v?"#fff":C.textDim,cursor:"pointer",fontSize:11,fontFamily:"'DM Sans',sans-serif" }}>{v==="table"?"≡":"⊞"}</button>
            ))}
          </div>
        </div>
      </div>

      {view === "table" ? (
        <Card style={{ overflow:"hidden" }}>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%",borderCollapse:"collapse",minWidth:900 }}>
              <thead>
                <tr style={{ background:C.bgSurface }}>
                  {["Item & Dept","Category","Vendor","Expiry Date","Days Left","Cost","Status","Paid","WA","Actions"].map(h => (
                    <th key={h} style={{ padding:"10px 14px",textAlign:"left",fontSize:10,fontWeight:700,color:C.textDim,letterSpacing:"0.5px",textTransform:"uppercase",borderBottom:`1px solid ${C.border}`,whiteSpace:"nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length===0 ? (
                  <tr><td colSpan={10} style={{ padding:40,textAlign:"center",color:C.textDim,fontSize:13 }}>No records match your filters</td></tr>
                ) : filtered.map((r,i) => {
                  const d = daysLeft(r.expiryDate); const cat = getCat(r.category);
                  const isSelected = selected?.id === r.id;
                  return (
                    <tr key={r.id} onClick={()=>setSelected(isSelected?null:r)} style={{
                      borderBottom:`1px solid ${C.border}`,cursor:"pointer",
                      background: isSelected ? C.accent+"12" : i%2===0 ? C.bgCard : C.bgCard2,
                      transition:"background 0.1s",
                    }}>
                      <td style={{ padding:"10px 14px" }}>
                        <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{r.name}</div>
                        <div style={{ fontSize:10,color:C.textDim }}>{r.dept}</div>
                      </td>
                      <td style={{ padding:"10px 14px" }}>
                        <span style={{ display:"flex",alignItems:"center",gap:5,fontSize:11,color:C.textMid }}>
                          <span>{cat.icon}</span><span style={{whiteSpace:"nowrap"}}>{cat.label}</span>
                        </span>
                      </td>
                      <td style={{ padding:"10px 14px",fontSize:11,color:C.textMid,whiteSpace:"nowrap" }}>{r.vendor}</td>
                      <td style={{ padding:"10px 14px",fontSize:11,color:C.text,fontFamily:"'JetBrains Mono',monospace",whiteSpace:"nowrap" }}>{fmtDate(r.expiryDate)}</td>
                      <td style={{ padding:"10px 14px" }}>
                        <span style={{ fontSize:13,fontWeight:800,color:d<0?C.rose:d<=7?C.rose:d<=30?C.amber:C.textDim,fontFamily:"'Syne',sans-serif" }}>{d<0?`${Math.abs(d)}d ago`:`${d}d`}</span>
                      </td>
                      <td style={{ padding:"10px 14px",fontSize:12,fontWeight:700,color:C.text,fontFamily:"'Syne',sans-serif",whiteSpace:"nowrap" }}>{fmtCurrency(r.cost)}</td>
                      <td style={{ padding:"10px 14px" }}><StatusDot record={r} /></td>
                      <td style={{ padding:"10px 14px" }}>
                        <Badge color={r.paid?C.emerald:C.rose}>{r.paid?"Paid":"Unpaid"}</Badge>
                      </td>
                      <td style={{ padding:"10px 14px" }}>
                        <span style={{ fontSize:15 }} title={r.whatsappSent?"Sent":"Not sent"}>{r.whatsappSent?"✅":"⬜"}</span>
                      </td>
                      <td style={{ padding:"10px 14px" }}>
                        <div style={{ display:"flex",gap:4 }}>
                          <button onClick={e=>{e.stopPropagation();setEditRec(r);}} style={iconBtnStyle(C.accent)}>✏</button>
                          {!r.paid && <button onClick={e=>{e.stopPropagation();handleMarkPaid(r.id);}} style={iconBtnStyle(C.emerald)}>✓</button>}
                          <button onClick={e=>{e.stopPropagation();handleSendWA(r);}} style={iconBtnStyle(C.teal)}>📱</button>
                          <button onClick={e=>{e.stopPropagation();handleDelete(r.id);}} style={iconBtnStyle(C.rose)}>✕</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:14 }}>
          {filtered.map(r => <RecordCard key={r.id} record={r} onEdit={()=>setEditRec(r)} onPay={()=>handleMarkPaid(r.id)} onWA={()=>handleSendWA(r)} onDelete={()=>handleDelete(r.id)} />)}
        </div>
      )}

      {/* Detail Panel */}
      {selected && (
        <Card style={{ marginTop:16,padding:"20px 24px",border:`1px solid ${C.accent}25`,animation:"fadeUp 0.2s ease" }}>
          <RecordDetail record={selected} onClose={()=>setSelected(null)} />
        </Card>
      )}
    </div>
  );
}

function RecordCard({ record: r, onEdit, onPay, onWA, onDelete }) {
  const d = daysLeft(r.expiryDate); const cat = getCat(r.category);
  return (
    <Card className="hover-lift" style={{ padding:"16px 18px" }}>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12 }}>
        <div style={{ width:38,height:38,borderRadius:10,background:cat.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20 }}>{cat.icon}</div>
        <StatusDot record={r} />
      </div>
      <div style={{ fontSize:13,fontWeight:700,color:C.text,marginBottom:3 }}>{r.name}</div>
      <div style={{ fontSize:11,color:C.textDim,marginBottom:10 }}>{r.vendor}</div>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
        <div style={{ fontSize:10,color:C.textDim }}>Expires {fmtDate(r.expiryDate)}</div>
        <span style={{ fontSize:14,fontWeight:800,color:d<0?C.rose:d<=7?C.rose:d<=30?C.amber:C.teal,fontFamily:"'Syne',sans-serif" }}>{d<0?`${Math.abs(d)}d ago`:`${d}d`}</span>
      </div>
      <ProgressBar value={Math.max(0,d)} max={365} color={d<0?C.rose:d<=7?C.rose:d<=30?C.amber:C.emerald} height={4} />
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:12 }}>
        <span style={{ fontSize:13,fontWeight:800,color:C.text,fontFamily:"'Syne',sans-serif" }}>{fmtCurrency(r.cost)}</span>
        <div style={{ display:"flex",gap:5 }}>
          <button onClick={onEdit} style={iconBtnStyle(C.accent,"sm")}>✏</button>
          {!r.paid && <button onClick={onPay} style={iconBtnStyle(C.emerald,"sm")}>₹</button>}
          <button onClick={onWA} style={iconBtnStyle(C.teal,"sm")}>📱</button>
        </div>
      </div>
    </Card>
  );
}

function RecordDetail({ record: r, onClose }) {
  const cat = getCat(r.category);
  const d = daysLeft(r.expiryDate);
  return (
    <div>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20 }}>
        <div style={{ display:"flex",gap:14,alignItems:"center" }}>
          <div style={{ width:48,height:48,borderRadius:12,background:cat.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26 }}>{cat.icon}</div>
          <div>
            <div style={{ fontFamily:"'Syne',sans-serif",fontSize:18,fontWeight:800,color:C.text }}>{r.name}</div>
            <div style={{ fontSize:12,color:C.textDim,marginTop:2 }}>{r.desc}</div>
          </div>
        </div>
        <button onClick={onClose} style={{ background:"none",border:"none",color:C.textDim,cursor:"pointer",fontSize:20,lineHeight:1 }}>✕</button>
      </div>
      <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:16 }}>
        {[
          { l:"Vendor",      v:r.vendor },
          { l:"Department",  v:r.dept || "—" },
          { l:"Issue Date",  v:fmtDate(r.issueDate) },
          { l:"Expiry Date", v:fmtDate(r.expiryDate) },
          { l:"Cost",        v:fmtCurrency(r.cost) },
          { l:"Cycle",       v:r.cycle },
          { l:"Reminder",    v:`${r.reminderDays} days prior` },
          { l:"Risk Level",  v:r.risk?.toUpperCase() },
        ].map(({ l, v }) => (
          <div key={l} style={{ background:C.bgCard2,padding:"12px 14px",borderRadius:10 }}>
            <div style={{ fontSize:10,color:C.textDim,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:4 }}>{l}</div>
            <div style={{ fontSize:13,fontWeight:700,color:C.text }}>{v}</div>
          </div>
        ))}
      </div>
      {/* Email Preview */}
      <div style={{ background:C.bgCard2,border:`1px solid ${C.border}`,borderRadius:10,padding:"14px 16px" }}>
        <div style={{ fontSize:10,color:C.textDim,textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:8 }}>WhatsApp Alert Preview</div>
        <div style={{ background:"#0A1A12",borderRadius:8,padding:"12px 14px",fontFamily:"'JetBrains Mono',monospace",fontSize:11,color:C.text,lineHeight:2 }}>
          ⚠️ Renewal Reminder<br/>
          Item: <strong style={{color:C.teal}}>{r.name}</strong><br/>
          Expiry: <strong style={{color:C.text}}>{fmtDate(r.expiryDate)}</strong><br/>
          Days Remaining: <strong style={{color:d<0?C.rose:C.amber}}>{d < 0 ? "OVERDUE" : d}</strong><br/><br/>
          Please renew before expiry.<br/>
          — ComplianceGuard
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// BILLS PAGE
// ═══════════════════════════════════════════════════════════════
function BillsPage({ records, handleMarkPaid }) {
  const totalSpend = records.reduce((s,r)=>s+r.cost,0);
  const unpaidTotal = records.filter(r=>!r.paid).reduce((s,r)=>s+r.cost,0);
  const groups = [...new Set(CATS.map(c=>c.group))];

  return (
    <div style={{ animation:"fadeUp 0.3s ease" }}>
      <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:22 }}>
        {[
          { l:"Total Annual Cost",    v:fmtCurrency(totalSpend),       c:C.accent,  icon:"💼" },
          { l:"Unpaid Balance",       v:fmtCurrency(unpaidTotal),      c:C.rose,    icon:"💳" },
          { l:"Paid This Cycle",      v:fmtCurrency(totalSpend-unpaidTotal), c:C.emerald, icon:"✅" },
          { l:"Bills Count",          v:records.filter(r=>["electricity","wifi","water"].includes(r.category)).length, c:C.teal, icon:"📄" },
        ].map(({ l, v, c, icon }) => (
          <Card key={l} style={{ padding:"18px" }}>
            <div style={{ fontSize:24,marginBottom:10 }}>{icon}</div>
            <div style={{ fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,color:c }}>{v}</div>
            <div style={{ fontSize:11,color:C.textDim,marginTop:4 }}>{l}</div>
          </Card>
        ))}
      </div>

      {/* Bill Trend Chart */}
      <Card style={{ padding:"20px 22px",marginBottom:20 }}>
        <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text,marginBottom:16 }}>Monthly Bill Breakdown</div>
        <SimpleBarChart data={BILLS_HISTORY} stacked />
      </Card>

      {groups.map(group => {
        const groupRecords = records.filter(r => getCat(r.category).group === group);
        if (groupRecords.length === 0) return null;
        return (
          <Card key={group} style={{ overflow:"hidden",marginBottom:14 }}>
            <div style={{ padding:"14px 18px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
              <span style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text }}>{group}</span>
              <Badge color={C.accent}>{groupRecords.length} items · {fmtCurrency(groupRecords.reduce((s,r)=>s+r.cost,0))}</Badge>
            </div>
            <table style={{ width:"100%",borderCollapse:"collapse" }}>
              <thead><tr style={{ background:C.bgSurface }}>
                {["Name","Vendor","Due Date","Cost","Cycle","Status","Action"].map(h => <th key={h} style={{ padding:"9px 14px",textAlign:"left",fontSize:10,fontWeight:700,color:C.textDim,letterSpacing:"0.5px",textTransform:"uppercase" }}>{h}</th>)}
              </tr></thead>
              <tbody>{groupRecords.map(r => (
                <tr key={r.id} style={{ borderTop:`1px solid ${C.border}` }}>
                  <td style={{ padding:"9px 14px",fontSize:12,fontWeight:700,color:C.text }}>{r.name}</td>
                  <td style={{ padding:"9px 14px",fontSize:11,color:C.textMid }}>{r.vendor}</td>
                  <td style={{ padding:"9px 14px",fontSize:11,color:C.text,fontFamily:"'JetBrains Mono',monospace" }}>{fmtDate(r.expiryDate)}</td>
                  <td style={{ padding:"9px 14px",fontSize:12,fontWeight:700,color:C.text,fontFamily:"'Syne',sans-serif" }}>{fmtCurrency(r.cost)}</td>
                  <td style={{ padding:"9px 14px" }}><Badge color={C.accent} size="sm">{r.cycle}</Badge></td>
                  <td style={{ padding:"9px 14px" }}><Badge color={r.paid?C.emerald:C.rose}>{r.paid?"Paid":"Unpaid"}</Badge></td>
                  <td style={{ padding:"9px 14px" }}>
                    {!r.paid ? <Btn size="sm" variant="success" onClick={()=>handleMarkPaid(r.id)}>Mark Paid</Btn>
                    : <Btn size="sm" variant="ghost">Receipt</Btn>}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </Card>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// WHATSAPP PAGE
// ═══════════════════════════════════════════════════════════════
function WhatsAppPage({ records, waLogs, setWaLogs, handleSendWA, showToast }) {
  const [preview, setPreview] = useState(null);
  const pending = records.filter(r => !r.whatsappSent && daysLeft(r.expiryDate) >= -5 && daysLeft(r.expiryDate) <= 30);

  const sendAll = () => {
    pending.forEach(r => handleSendWA(r));
    showToast(`Sent ${pending.length} WhatsApp alerts! 🎉`);
  };

  const statusColors = { delivered: C.teal, read: C.emerald, sent: C.accent, failed: C.rose };
  const statusIcons = { delivered: "✓✓", read: "✓✓", sent: "✓", failed: "✕" };

  return (
    <div style={{ animation:"fadeUp 0.3s ease" }}>
      {/* Header Stats */}
      <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:22 }}>
        {[
          { l:"Messages Sent Today", v:waLogs.filter(w=>w.date==="Today").length, c:C.emerald, icon:"✅" },
          { l:"Delivered",           v:waLogs.filter(w=>w.status==="delivered"||w.status==="read").length, c:C.teal, icon:"✓✓" },
          { l:"Pending Alerts",      v:pending.length,   c:C.amber, icon:"⏳" },
          { l:"Total Sent",          v:waLogs.length,    c:C.accent, icon:"📱" },
        ].map(({ l,v,c,icon }) => (
          <Card key={l} style={{ padding:"18px" }}>
            <div style={{ fontFamily:"'Syne',sans-serif",fontSize:28,fontWeight:800,color:c }}>{v}</div>
            <div style={{ fontSize:12,fontWeight:700,color:C.text,marginTop:6 }}>{l}</div>
            <div style={{ fontSize:20,marginTop:4 }}>{icon}</div>
          </Card>
        ))}
      </div>

      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16 }}>
        {/* Pending Queue */}
        <Card style={{ padding:"18px 20px" }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16 }}>
            <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text }}>📋 Alert Queue</div>
            {pending.length > 0 && <Btn size="sm" variant="teal" onClick={sendAll}>Send All ({pending.length})</Btn>}
          </div>
          {pending.length === 0 ? <EmptyState icon="✅" text="All alerts sent!" /> : pending.map(r => {
            const d = daysLeft(r.expiryDate); const cat = getCat(r.category);
            return (
              <div key={r.id} style={{ display:"flex",gap:10,alignItems:"center",padding:"10px 0",borderBottom:`1px solid ${C.border}` }}>
                <div style={{ width:34,height:34,borderRadius:9,background:cat.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16 }}>{cat.icon}</div>
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{r.name}</div>
                  <div style={{ fontSize:11,color:C.textDim }}>{r.phone || "No phone"} · {d < 0 ? "OVERDUE" : `${d} days left`}</div>
                </div>
                <div style={{ display:"flex",gap:6 }}>
                  <button onClick={()=>setPreview(r)} style={iconBtnStyle(C.accent,"sm")}>👁</button>
                  <Btn size="sm" variant="teal" onClick={()=>handleSendWA(r)}>Send</Btn>
                </div>
              </div>
            );
          })}
        </Card>

        {/* Message Log */}
        <Card style={{ padding:"18px 20px" }}>
          <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text,marginBottom:16 }}>📨 Message Log</div>
          <div style={{ display:"flex",flexDirection:"column",gap:1 }}>
            {waLogs.map(log => (
              <div key={log.id} style={{ padding:"10px 0",borderBottom:`1px solid ${C.border}` }}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start" }}>
                  <div>
                    <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{log.item}</div>
                    <div style={{ fontSize:11,color:C.textDim,fontFamily:"'JetBrains Mono',monospace" }}>{log.to}</div>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <span style={{ fontSize:11,fontWeight:700,color:statusColors[log.status]||C.textMid }}>{statusIcons[log.status]} {log.status}</span>
                    <div style={{ fontSize:10,color:C.textDim }}>{log.time}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Message Preview Modal */}
      {preview && (
        <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",animation:"fadeIn 0.2s ease" }} onClick={()=>setPreview(null)}>
          <div onClick={e=>e.stopPropagation()} style={{ background:C.bgCard2,border:`1px solid ${C.border}`,borderRadius:20,padding:24,maxWidth:360,width:"100%",boxShadow:"0 32px 96px rgba(0,0,0,0.7)" }}>
            <div style={{ fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:C.text,marginBottom:16,display:"flex",justifyContent:"space-between" }}>
              WhatsApp Message Preview
              <button onClick={()=>setPreview(null)} style={{ background:"none",border:"none",color:C.textDim,cursor:"pointer",fontSize:18 }}>✕</button>
            </div>
            {/* WhatsApp Bubble */}
            <div style={{ background:"#111B21",borderRadius:16,padding:16,fontFamily:"'DM Sans',sans-serif" }}>
              <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
                <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                  <div style={{ width:32,height:32,borderRadius:"50%",background:C.gradGreen,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14 }}>🛡️</div>
                  <div>
                    <div style={{ fontSize:12,fontWeight:700,color:"#25D366" }}>ComplianceGuard</div>
                    <div style={{ fontSize:10,color:"#8696A0" }}>Business Account ✓</div>
                  </div>
                </div>
              </div>
              <div style={{ background:"#202C33",borderRadius:10,padding:"12px 14px",fontSize:12,color:"#E9EDEF",lineHeight:1.8 }}>
                ⚠️ <strong>Renewal Reminder</strong><br/><br/>
                Item: <strong style={{color:"#25D366"}}>{preview.name}</strong><br/>
                Expiry: {fmtDate(preview.expiryDate)}<br/>
                Days Left: <strong style={{color:daysLeft(preview.expiryDate)<0?"#FF6B6B":"#FFC107"}}>{daysLeft(preview.expiryDate) < 0 ? "OVERDUE" : daysLeft(preview.expiryDate)}</strong><br/><br/>
                Please renew before expiry.<br/><br/>
                <span style={{color:"#8696A0",fontSize:10}}>– ComplianceGuard</span>
              </div>
              <div style={{ textAlign:"right",marginTop:6,fontSize:10,color:"#8696A0" }}>
                {new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})} ✓✓
              </div>
            </div>
            <div style={{ display:"flex",gap:10,marginTop:16 }}>
              <Btn variant="teal" style={{ flex:1,justifyContent:"center" }} onClick={()=>{handleSendWA(preview);setPreview(null);}}>Send Now</Btn>
              <Btn variant="ghost" style={{ flex:1,justifyContent:"center" }} onClick={()=>setPreview(null)}>Cancel</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// AI INSIGHTS PAGE
// ═══════════════════════════════════════════════════════════════
function AIInsightsPage({ records, currentOrg, showToast }) {
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanDone, setScanDone] = useState(false);

  const runScan = () => {
    setScanning(true); setScanProgress(0); setScanDone(false);
    const interval = setInterval(() => {
      setScanProgress(p => {
        if (p >= 100) { clearInterval(interval); setScanning(false); setScanDone(true); showToast("AI scan complete — 3 insights generated", "info"); return 100; }
        return p + 5;
      });
    }, 80);
  };

  const predictedBills = [
    { name:"Electricity Bill", predicted:13800, last:12500, trend:"+10.4%", confidence:92 },
    { name:"Jio Fiber Bill",   predicted:1999,  last:1999,  trend:"0%",     confidence:99 },
    { name:"Water Bill",       predicted:3600,  last:3200,  trend:"+12.5%", confidence:87 },
    { name:"Property Tax",     predicted:30000, last:28000, trend:"+7.1%",  confidence:94 },
  ];

  const aiInsights = [
    { icon:"⚠️", title:"FSSAI License Critical", body:"License expires in 7 days. Based on past renewal history, recommend initiating renewal process immediately. Estimated processing time: 5-7 business days.", severity:"critical", action:"Renew Now" },
    { icon:"💡", title:"Cost Optimization Found", body:"Electricity bills have increased 18% YoY. Based on usage patterns, solar panel investment could reduce costs by ₹45,000/year.", severity:"info", action:"View Report" },
    { icon:"🤖", title:"AI Document Extracted", body:"FSSAI_Certificate_2024.pdf processed. Auto-filled: License No., Issue Date, Expiry Date, License Type. Confidence: 97%.", severity:"success", action:"Review" },
    { icon:"🔮", title:"Compliance Risk Forecast", body:"3 government licenses expiring in Q1 2026. Projected renewal cost: ₹15,000. Suggest budget allocation now.", severity:"warning", action:"Plan Budget" },
  ];

  const sevColors = { critical:C.rose, warning:C.amber, info:C.accent, success:C.emerald };

  return (
    <div style={{ animation:"fadeUp 0.3s ease" }}>
      {/* AI Scanner */}
      <Card glow style={{ padding:"24px 28px",marginBottom:22,background:"linear-gradient(135deg, #0A0F2A 0%, #0C1220 100%)" }}>
        <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20 }}>
          <div>
            <div style={{ fontFamily:"'Syne',sans-serif",fontSize:16,fontWeight:800,color:C.text,display:"flex",alignItems:"center",gap:10 }}>
              <span style={{ fontSize:24 }}>🤖</span> AI Compliance Scanner
            </div>
            <div style={{ fontSize:12,color:C.textDim,marginTop:4 }}>Powered by GPT-4 · OCR · Predictive Analytics</div>
          </div>
          <Btn onClick={runScan} disabled={scanning} size="lg" style={{ background:"linear-gradient(135deg, #6366F1, #8B5CF6, #06B6D4)" }}>
            {scanning ? "Scanning..." : "Run AI Scan"}
          </Btn>
        </div>
        {(scanning || scanDone) && (
          <div>
            <div style={{ display:"flex",justifyContent:"space-between",marginBottom:6 }}>
              <span style={{ fontSize:11,color:C.textMid }}>{scanning ? "Analyzing records..." : "Scan complete"}</span>
              <span style={{ fontSize:11,fontWeight:700,color:C.accent,fontFamily:"'JetBrains Mono',monospace" }}>{scanProgress}%</span>
            </div>
            <ProgressBar value={scanProgress} animated color={C.gradAccent} height={8} />
            {scanning && (
              <div style={{ marginTop:10,fontSize:11,color:C.textDim,fontFamily:"'JetBrains Mono',monospace",animation:"pulse 1.5s infinite" }}>
                {scanProgress < 30 ? "Fetching records..." : scanProgress < 60 ? "Running risk analysis..." : scanProgress < 85 ? "Predicting future costs..." : "Generating insights..."}
              </div>
            )}
          </div>
        )}
        <div style={{ display:"flex",gap:24,marginTop:scanning||scanDone?16:0 }}>
          {[
            { l:"Records Analyzed",  v:records.length,  c:C.accent },
            { l:"AI Auto-Extracted", v:records.filter(r=>r.aiExtracted).length, c:C.teal },
            { l:"Risk Alerts",       v:records.filter(r=>r.risk==="critical"||r.risk==="high").length, c:C.rose },
            { l:"Health Score",      v:`${currentOrg.health}%`, c:C.emerald },
          ].map(({ l,v,c }) => (
            <div key={l}>
              <div style={{ fontFamily:"'Syne',sans-serif",fontSize:20,fontWeight:800,color:c }}>{v}</div>
              <div style={{ fontSize:10,color:C.textDim,marginTop:2 }}>{l}</div>
            </div>
          ))}
        </div>
      </Card>

      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:22 }}>
        {/* AI Insights */}
        <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
          <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text }}>🧠 AI Insights</div>
          {aiInsights.map((ins,i) => (
            <Card key={i} style={{ padding:"16px 18px",borderLeft:`3px solid ${sevColors[ins.severity]}` }}>
              <div style={{ display:"flex",gap:10,alignItems:"flex-start" }}>
                <span style={{ fontSize:20,flexShrink:0 }}>{ins.icon}</span>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:12,fontWeight:700,color:C.text,marginBottom:4 }}>{ins.title}</div>
                  <div style={{ fontSize:11,color:C.textDim,lineHeight:1.6 }}>{ins.body}</div>
                  <button style={{ marginTop:8,background:"none",border:"none",color:sevColors[ins.severity],fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",padding:0 }}>{ins.action} →</button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Bill Predictions */}
        <div>
          <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text,marginBottom:12 }}>🔮 Next Month Predictions</div>
          <Card style={{ padding:"18px 20px",marginBottom:14 }}>
            {predictedBills.map((b,i) => (
              <div key={i} style={{ padding:"10px 0",borderBottom:i<predictedBills.length-1?`1px solid ${C.border}`:"none" }}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6 }}>
                  <div>
                    <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{b.name}</div>
                    <div style={{ fontSize:10,color:C.textDim }}>Confidence: {b.confidence}%</div>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:800,color:C.text }}>{fmtCurrency(b.predicted)}</div>
                    <span style={{ fontSize:10,fontWeight:700,color:b.trend.startsWith("+")&&b.trend!=="0%"?C.rose:C.emerald }}>{b.trend}</span>
                  </div>
                </div>
                <ProgressBar value={b.confidence} color={b.confidence>90?C.emerald:b.confidence>80?C.amber:C.rose} height={3} />
              </div>
            ))}
          </Card>

          <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text,marginBottom:12 }}>📄 Document AI</div>
          <Card style={{ padding:"18px 20px",background:"linear-gradient(135deg, #0A0F2A 0%, #0C1220 100%)" }}>
            <div style={{ textAlign:"center",padding:"10px 0" }}>
              <div style={{ fontSize:32,marginBottom:10 }}>🔍</div>
              <div style={{ fontSize:13,fontWeight:700,color:C.text,marginBottom:6 }}>Upload Document for AI Extraction</div>
              <div style={{ fontSize:11,color:C.textDim,marginBottom:16 }}>AI will auto-extract: name, dates, license number, vendor</div>
              <div style={{ border:`1px dashed ${C.accent}50`,borderRadius:12,padding:"20px",marginBottom:12,cursor:"pointer",background:C.accentGlow }}>
                <div style={{ fontSize:24,marginBottom:6 }}>📤</div>
                <div style={{ fontSize:12,color:C.accent,fontWeight:600 }}>Drop PDF here or click to upload</div>
              </div>
              <div style={{ display:"flex",gap:10,justifyContent:"center",fontSize:10,color:C.textDim }}>
                <span>✓ PDF</span><span>✓ JPG</span><span>✓ PNG</span><span>✓ Max 10MB</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Risk Matrix */}
      <Card style={{ padding:"20px 22px" }}>
        <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text,marginBottom:16 }}>⚡ Compliance Risk Matrix</div>
        <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10 }}>
          {records.slice(0,8).map(r => {
            const d = daysLeft(r.expiryDate); const cat = getCat(r.category);
            const riskScore = d < 0 ? 100 : d <= 7 ? 90 : d <= 30 ? 60 : 20;
            const riskColor = riskScore >= 90 ? C.rose : riskScore >= 60 ? C.amber : C.emerald;
            return (
              <div key={r.id} style={{ background:C.bgCard2,borderRadius:10,padding:"12px",border:`1px solid ${riskColor}20` }}>
                <div style={{ display:"flex",justifyContent:"space-between",marginBottom:6 }}>
                  <span style={{ fontSize:16 }}>{cat.icon}</span>
                  <span style={{ fontFamily:"'JetBrains Mono',monospace",fontSize:11,fontWeight:700,color:riskColor }}>{riskScore}</span>
                </div>
                <div style={{ fontSize:11,fontWeight:700,color:C.text,marginBottom:4,lineHeight:1.3 }}>{r.name}</div>
                <ProgressBar value={riskScore} color={riskColor} height={3} />
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// VENDORS PAGE
// ═══════════════════════════════════════════════════════════════
function VendorsPage({ vendors, setVendors, records, showToast }) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name:"", contact:"", phone:"", email:"", services:"", category:"Government" });
  const setF = (k,v) => setForm(p => ({...p,[k]:v}));

  const saveVendor = () => {
    setVendors(p => [...p, { ...form, id: uid(), services: form.services.split(",").map(s=>s.trim()) }]);
    showToast("Vendor added successfully");
    setShowAdd(false);
    setForm({ name:"", contact:"", phone:"", email:"", services:"", category:"Government" });
  };

  const catColors = { Government:C.accent, Utilities:C.teal, Maintenance:C.orange };

  return (
    <div style={{ animation:"fadeUp 0.3s ease" }}>
      <div style={{ display:"flex",justifyContent:"flex-end",marginBottom:18 }}>
        <Btn onClick={()=>setShowAdd(!showAdd)} icon="+">Add Vendor</Btn>
      </div>

      {showAdd && (
        <Card style={{ padding:"20px 24px",marginBottom:20,border:`1px solid ${C.accent}25` }}>
          <div style={{ fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:C.text,marginBottom:16 }}>Add New Vendor</div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14,marginBottom:14 }}>
            <Input label="Vendor Name" value={form.name} onChange={v=>setF("name",v)} placeholder="Blue Star India" required />
            <Input label="Contact Person" value={form.contact} onChange={v=>setF("contact",v)} placeholder="Amit Sharma" />
            <Input label="Phone" value={form.phone} onChange={v=>setF("phone",v)} placeholder="+91-9812345678" />
            <Input label="Email" value={form.email} onChange={v=>setF("email",v)} placeholder="service@vendor.in" type="email" />
            <Input label="Services (comma separated)" value={form.services} onChange={v=>setF("services",v)} placeholder="HVAC, AMC, Cooling" />
            <Input label="Category" value={form.category} onChange={v=>setF("category",v)} type="select" options={["Government","Utilities","Maintenance","Other"]} />
          </div>
          <div style={{ display:"flex",gap:10 }}>
            <Btn onClick={saveVendor} disabled={!form.name}>Save Vendor</Btn>
            <Btn variant="ghost" onClick={()=>setShowAdd(false)}>Cancel</Btn>
          </div>
        </Card>
      )}

      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:14 }}>
        {vendors.map(v => {
          const vendorRecords = records.filter(r => r.vendorId === v.id || r.vendor === v.name);
          const totalCost = vendorRecords.reduce((s,r)=>s+r.cost,0);
          return (
            <Card key={v.id} className="hover-lift" style={{ padding:"18px 20px" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14 }}>
                <div style={{ width:44,height:44,borderRadius:12,background:C.gradAccent,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:800,color:"#fff",flexShrink:0 }}>
                  {v.name.slice(0,1)}
                </div>
                <Badge color={catColors[v.category]||C.textMid}>{v.category}</Badge>
              </div>
              <div style={{ fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:C.text,marginBottom:4 }}>{v.name}</div>
              <div style={{ fontSize:12,color:C.textMid,marginBottom:12 }}>{v.contact}</div>
              <Divider style={{ marginBottom:12 }} />
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12 }}>
                <div style={{ background:C.bgCard2,borderRadius:8,padding:"8px 10px" }}>
                  <div style={{ fontSize:10,color:C.textDim }}>Phone</div>
                  <div style={{ fontSize:11,fontWeight:600,color:C.text,fontFamily:"'JetBrains Mono',monospace" }}>{v.phone}</div>
                </div>
                <div style={{ background:C.bgCard2,borderRadius:8,padding:"8px 10px" }}>
                  <div style={{ fontSize:10,color:C.textDim }}>Total Spend</div>
                  <div style={{ fontSize:11,fontWeight:700,color:C.accent,fontFamily:"'Syne',sans-serif" }}>{fmtCurrency(totalCost)}</div>
                </div>
              </div>
              <div style={{ display:"flex",flexWrap:"wrap",gap:5,marginBottom:10 }}>
                {v.services.map(s => <Badge key={s} color={C.teal} size="sm">{s}</Badge>)}
              </div>
              <div style={{ display:"flex",gap:6 }}>
                <Btn size="sm" variant="ghost" style={{ flex:1,justifyContent:"center" }}>📧 Email</Btn>
                <Btn size="sm" variant="teal" style={{ flex:1,justifyContent:"center" }}>📱 WA</Btn>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// PROPERTIES PAGE
// ═══════════════════════════════════════════════════════════════
function PropertiesPage({ records }) {
  return (
    <div style={{ animation:"fadeUp 0.3s ease" }}>
      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16 }}>
        {PROPERTIES.map(p => {
          const propRecords = records.filter(r => r.propId === p.id);
          const expiring = propRecords.filter(r => daysLeft(r.expiryDate) >= 0 && daysLeft(r.expiryDate) <= 30);
          const overdue = propRecords.filter(r => daysLeft(r.expiryDate) < 0);
          const typeIcons = { Factory:"🏭", Office:"🏢", Warehouse:"🏗️", Retail:"🏪" };
          return (
            <Card key={p.id} className="hover-lift" style={{ padding:"20px" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14 }}>
                <div style={{ width:48,height:48,borderRadius:12,background:C.bgCard2,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24 }}>{typeIcons[p.type]||"🏢"}</div>
                <Badge color={C.accent}>{p.type}</Badge>
              </div>
              <div style={{ fontFamily:"'Syne',sans-serif",fontSize:16,fontWeight:800,color:C.text,marginBottom:4 }}>{p.name}</div>
              <div style={{ fontSize:12,color:C.textDim,marginBottom:16 }}>📍 {p.address}</div>
              <Divider style={{ marginBottom:14 }} />
              <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:16 }}>
                {[
                  { l:"Records", v:propRecords.length, c:C.accent },
                  { l:"Expiring", v:expiring.length, c:C.amber },
                  { l:"Overdue", v:overdue.length, c:C.rose },
                ].map(({ l,v,c }) => (
                  <div key={l} style={{ background:C.bgCard2,borderRadius:8,padding:"8px 10px",textAlign:"center" }}>
                    <div style={{ fontFamily:"'Syne',sans-serif",fontSize:18,fontWeight:800,color:c }}>{v}</div>
                    <div style={{ fontSize:10,color:C.textDim }}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{ display:"flex",flexDirection:"column",gap:6 }}>
                {propRecords.slice(0,3).map(r => {
                  const cat = getCat(r.category);
                  return (
                    <div key={r.id} style={{ display:"flex",alignItems:"center",gap:8,fontSize:11 }}>
                      <span>{cat.icon}</span>
                      <span style={{ flex:1,color:C.textMid,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis" }}>{r.name}</span>
                      <StatusDot record={r} />
                    </div>
                  );
                })}
                {propRecords.length > 3 && <div style={{ fontSize:10,color:C.textDim }}>+{propRecords.length-3} more records</div>}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// DOCUMENTS PAGE
// ═══════════════════════════════════════════════════════════════
function DocumentsPage({ records, showToast, appendAudit, currentOrg, user }) {
  const [docs, setDocs] = useState([
    { id:uid(), name:"FSSAI_Certificate_2024.pdf",  record:"FSSAI License",    type:"pdf", size:"245 KB", date:addDays(today,-60).toISOString().slice(0,10), aiExtracted:true,  category:"fssai",       version:"v2" },
    { id:uid(), name:"Fire_NOC_Certificate.pdf",    record:"Fire NOC",         type:"pdf", size:"128 KB", date:addDays(today,-90).toISOString().slice(0,10), aiExtracted:true,  category:"fire_noc",    version:"v1" },
    { id:uid(), name:"GST_Registration.pdf",        record:"GST Registration", type:"pdf", size:"89 KB",  date:addDays(today,-120).toISOString().slice(0,10),aiExtracted:false, category:"gst",         version:"v1" },
    { id:uid(), name:"Electricity_Bill_Feb.pdf",    record:"Electricity Bill", type:"pdf", size:"54 KB",  date:addDays(today,-30).toISOString().slice(0,10), aiExtracted:true,  category:"electricity", version:"v1" },
    { id:uid(), name:"HVAC_AMC_Contract.pdf",       record:"HVAC AMC",         type:"pdf", size:"312 KB", date:addDays(today,-180).toISOString().slice(0,10),aiExtracted:true,  category:"amc",         version:"v3" },
  ]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const simulateUpload = () => {
    setUploading(true);
    setTimeout(() => {
      const created = { id:uid(), name:`Document_${uid()}.pdf`, record:"General", type:"pdf", size:"102 KB", date:today.toISOString().slice(0,10), aiExtracted:false, category:"gst", version:"v1" };
      setDocs(p => [...p, created]);
      setUploading(false);
      appendAudit && appendAudit({
        orgId: currentOrg?.id,
        actor: { userId: user?.name || "user", name: user?.name || "User", role: user?.role || "user" },
        action: "document.upload",
        entityType: "document",
        entityId: created.id,
        before: null,
        after: redact(created),
        diff: diffObjects({}, redact(created)),
        source: "ui",
      });
      showToast("Document uploaded. AI extracting data...", "info");
      setTimeout(() => showToast("AI extraction complete! Review the auto-filled fields.", "success"), 2000);
    }, 1500);
  };

  return (
    <div style={{ animation:"fadeUp 0.3s ease" }}>
      {/* Drop Zone */}
      <Card style={{
        padding:"32px",marginBottom:22,textAlign:"center",cursor:"pointer",
        border:`2px dashed ${dragging?C.accent:C.border}`,
        background: dragging ? C.accentGlow : C.bgCard,
        transition:"all 0.2s"
      }} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);simulateUpload();}} onClick={simulateUpload}>
        <div style={{ fontSize:40,marginBottom:10 }}>📤</div>
        <div style={{ fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:700,color:C.text,marginBottom:6 }}>
          {uploading ? "Uploading & AI Processing..." : "Drop documents or click to upload"}
        </div>
        <div style={{ fontSize:12,color:C.textDim,marginBottom:12 }}>PDF, JPG, PNG up to 10MB · AI auto-extracts data</div>
        {uploading && (
          <div style={{ maxWidth:300,margin:"0 auto" }}>
            <ProgressBar value={75} animated height={6} />
            <div style={{ fontSize:11,color:C.accent,marginTop:6,animation:"pulse 1s infinite" }}>🤖 AI scanning document...</div>
          </div>
        )}
        {!uploading && (
          <div style={{ display:"flex",justifyContent:"center",gap:16,fontSize:11,color:C.textDim }}>
            {["PDF","JPG","PNG","Max 10MB"].map(t => <span key={t} style={{ background:C.bgCard2,padding:"4px 10px",borderRadius:6,border:`1px solid ${C.border}` }}>✓ {t}</span>)}
          </div>
        )}
      </Card>

      <Card style={{ overflow:"hidden" }}>
        <div style={{ padding:"14px 18px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <span style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text }}>📂 Document Library</span>
          <Badge color={C.accent}>{docs.length} files</Badge>
        </div>
        <table style={{ width:"100%",borderCollapse:"collapse" }}>
          <thead><tr style={{ background:C.bgSurface }}>
            {["File","Linked Record","Type","Size","Date","AI","Version","Actions"].map(h => <th key={h} style={{ padding:"10px 16px",textAlign:"left",fontSize:10,fontWeight:700,color:C.textDim,letterSpacing:"0.5px",textTransform:"uppercase" }}>{h}</th>)}
          </tr></thead>
          <tbody>{docs.map((d,i) => {
            const cat = getCat(d.category);
            return (
              <tr key={d.id} style={{ borderTop:`1px solid ${C.border}`,background:i%2===0?C.bgCard:C.bgCard2 }}>
                <td style={{ padding:"10px 16px" }}>
                  <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                    <div style={{ width:32,height:32,borderRadius:8,background:cat.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14 }}>{d.type==="pdf"?"📄":"🖼️"}</div>
                    <span style={{ fontSize:12,fontWeight:700,color:C.text }}>{d.name}</span>
                  </div>
                </td>
                <td style={{ padding:"10px 16px",fontSize:11,color:C.textMid }}>{d.record}</td>
                <td style={{ padding:"10px 16px" }}><Badge color={C.accent} size="sm">{d.type.toUpperCase()}</Badge></td>
                <td style={{ padding:"10px 16px",fontSize:11,color:C.textMid,fontFamily:"'JetBrains Mono',monospace" }}>{d.size}</td>
                <td style={{ padding:"10px 16px",fontSize:11,color:C.textMid,fontFamily:"'JetBrains Mono',monospace" }}>{fmtDate(d.date)}</td>
                <td style={{ padding:"10px 16px" }}><Badge color={d.aiExtracted?C.emerald:C.textDim}>{d.aiExtracted?"✓ Extracted":"—"}</Badge></td>
                <td style={{ padding:"10px 16px" }}><Badge color={C.teal} size="sm">{d.version}</Badge></td>
                <td style={{ padding:"10px 16px" }}>
                  <div style={{ display:"flex",gap:4 }}>
                    <button style={iconBtnStyle(C.accent,"sm")} title="Preview">👁</button>
                    <button style={iconBtnStyle(C.emerald,"sm")} title="Download">⬇</button>
                    <button
                      style={iconBtnStyle(C.rose,"sm")}
                      title="Delete"
                      onClick={() => {
                        setDocs(p=>p.filter(x=>x.id!==d.id));
                        appendAudit && appendAudit({
                          orgId: currentOrg?.id,
                          actor: { userId: user?.name || "user", name: user?.name || "User", role: user?.role || "user" },
                          action: "document.delete",
                          entityType: "document",
                          entityId: d.id,
                          before: redact(d),
                          after: null,
                          diff: diffObjects(redact(d), {}),
                          source: "ui",
                        });
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}</tbody>
        </table>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ACTIVITY LOG PAGE
// ═══════════════════════════════════════════════════════════════
function ActivityLogPage({ auditEvents, currentOrg }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const orgEvents = (auditEvents || []).filter(e => e.orgId === currentOrg.id);

  const filtered = orgEvents.filter(e => {
    const qq = q.trim().toLowerCase();
    const matchesQ = !qq
      || e.action?.toLowerCase().includes(qq)
      || e.entityType?.toLowerCase().includes(qq)
      || e.entityId?.toLowerCase().includes(qq)
      || e.actor?.name?.toLowerCase().includes(qq);
    const matchesType = type === "all" || e.entityType === type;
    return matchesQ && matchesType;
  });

  return (
    <div style={{ animation:"fadeUp 0.3s ease" }}>
      <div style={{ display:"flex", gap:10, alignItems:"center", marginBottom:16, flexWrap:"wrap" }}>
        <div style={{ position:"relative", width:260 }}>
          <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:C.textDim, fontSize:12 }}>⌕</span>
          <input value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Search activity (action, actor, id)..." style={{
            width:"100%", background:C.bgCard, border:`1px solid ${C.border}`, borderRadius:10,
            padding:"8px 10px 8px 28px", color:C.text, fontSize:12, outline:"none", fontFamily:"'DM Sans',sans-serif",
          }} />
        </div>
        <select value={type} onChange={(e)=>setType(e.target.value)} style={selStyle()}>
          <option value="all">All entities</option>
          <option value="record">Record</option>
          <option value="document">Document</option>
        </select>
        <div style={{ marginLeft:"auto", fontSize:11, color:C.textDim }}>{filtered.length} events</div>
      </div>

      <Card style={{ overflow:"hidden" }}>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead>
            <tr style={{ background:C.bgSurface }}>
              {["Time","Actor","Action","Entity","Summary"].map(h => (
                <th key={h} style={{ padding:"10px 16px",textAlign:"left",fontSize:10,fontWeight:700,color:C.textDim,letterSpacing:"0.5px",textTransform:"uppercase" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={5} style={{ padding:40,textAlign:"center",color:C.textDim,fontSize:13 }}>No activity yet</td></tr>
            ) : filtered.map((e,i) => {
              const diffKeys = Object.keys(e.diff || {});
              return (
                <tr key={e.id || i} style={{ borderTop:`1px solid ${C.border}`,background:i%2===0?C.bgCard:C.bgCard2 }}>
                  <td style={{ padding:"10px 16px",fontSize:11,color:C.textMid,fontFamily:"'JetBrains Mono',monospace",whiteSpace:"nowrap" }}>{fmtDateTime(e.occurredAt)}</td>
                  <td style={{ padding:"10px 16px" }}>
                    <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{e.actor?.name || "—"}</div>
                    <div style={{ fontSize:10,color:C.textDim,textTransform:"capitalize" }}>{e.actor?.role || "system"}</div>
                  </td>
                  <td style={{ padding:"10px 16px",fontSize:12,fontWeight:700,color:C.accentHi,whiteSpace:"nowrap" }}>{e.action}</td>
                  <td style={{ padding:"10px 16px",fontSize:11,color:C.textMid,whiteSpace:"nowrap" }}>{e.entityType}:{String(e.entityId).slice(0,8)}</td>
                  <td style={{ padding:"10px 16px",fontSize:11,color:C.textMid }}>
                    {diffKeys.length ? (
                      <span>Changed <span style={{ color:C.text }}>{diffKeys.slice(0,4).join(", ")}</span>{diffKeys.length>4?` +${diffKeys.length-4} more`:""}</span>
                    ) : (
                      <span style={{ color:C.textDim }}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// REPORTS PAGE
// ═══════════════════════════════════════════════════════════════
function ReportsPage({ records, showToast }) {
  const [active, setActive] = useState("upcoming");

  const REPORT_TYPES = [
    { id:"upcoming", label:"Upcoming Renewals", icon:"⏰" },
    { id:"overdue",  label:"Overdue Compliance", icon:"🔴" },
    { id:"monthly",  label:"Monthly Expenses", icon:"📊" },
    { id:"vendor",   label:"Vendor Costs", icon:"🏢" },
    { id:"category", label:"Category Summary", icon:"📂" },
  ];

  const getData = () => {
    switch (active) {
      case "upcoming": return records.filter(r=>daysLeft(r.expiryDate)>=0&&daysLeft(r.expiryDate)<=60).sort((a,b)=>daysLeft(a.expiryDate)-daysLeft(b.expiryDate));
      case "overdue":  return records.filter(r=>daysLeft(r.expiryDate)<0);
      case "vendor": {
        const m = {};
        records.forEach(r=>{if(!m[r.vendor])m[r.vendor]={name:r.vendor,count:0,total:0};m[r.vendor].count++;m[r.vendor].total+=r.cost;});
        return Object.values(m).sort((a,b)=>b.total-a.total);
      }
      case "category": {
        return CATS.map(c => ({ name:c.label, icon:c.icon, count:records.filter(r=>r.category===c.id).length, total:records.filter(r=>r.category===c.id).reduce((s,r)=>s+r.cost,0), color:c.color })).filter(c=>c.count>0);
      }
      case "monthly": {
        return BILLS_HISTORY.map(b => ({ name:b.month, count:4, total:b.electricity+b.wifi+b.water+b.amc, electricity:b.electricity, wifi:b.wifi, water:b.water, amc:b.amc }));
      }
      default: return [];
    }
  };

  const data = getData();
  const totalVal = data.reduce((s,r)=>s+(r.cost||r.total||0),0);

  const exportCSV = () => {
    const rows = ["upcoming","overdue"].includes(active)
      ? [["Name","Category","Vendor","Expiry","Cost","Status","Paid"],...data.map(r=>[r.name,getCat(r.category).label,r.vendor,fmtDate(r.expiryDate),r.cost,r.status,r.paid?"Yes":"No"])]
      : [["Name","Count","Total"],...data.map(d=>[d.name,d.count,d.total])];
    const csv = rows.map(r=>r.join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv],{type:"text/csv"})); a.download = `${active}_report.csv`; a.click();
    showToast("Report exported as CSV");
  };

  return (
    <div style={{ animation:"fadeUp 0.3s ease" }}>
      <div style={{ display:"flex",gap:10,marginBottom:20,flexWrap:"wrap",alignItems:"center" }}>
        {REPORT_TYPES.map(r => (
          <button key={r.id} onClick={()=>setActive(r.id)} style={{
            padding:"8px 16px",borderRadius:10,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",
            border:`1px solid ${active===r.id?C.accent:C.border}`,
            background:active===r.id?C.accent:"transparent",color:active===r.id?"#fff":C.textMid,
            display:"flex",alignItems:"center",gap:6,transition:"all 0.15s"
          }}>{r.icon} {r.label}</button>
        ))}
        <div style={{ marginLeft:"auto",display:"flex",gap:8 }}>
          <Btn variant="ghost" size="sm" onClick={exportCSV}>📥 CSV</Btn>
          <Btn variant="ghost" size="sm" onClick={()=>showToast("Excel export ready","info")}>📊 Excel</Btn>
          <Btn variant="ghost" size="sm" onClick={()=>showToast("PDF generating...","info")}>📄 PDF</Btn>
        </div>
      </div>

      {/* Summary */}
      <div style={{ display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20 }}>
        {[
          { l:"Total Records",   v:data.length,        icon:"📋" },
          { l:"Total Value",     v:fmtCurrency(totalVal), icon:"💰" },
          { l:"Report",         v:REPORT_TYPES.find(r=>r.id===active)?.label, icon:"📊" },
        ].map(({ l,v,icon }) => (
          <Card key={l} style={{ padding:"14px 16px" }}>
            <div style={{ fontSize:20,marginBottom:8 }}>{icon}</div>
            <div style={{ fontFamily:"'Syne',sans-serif",fontSize:16,fontWeight:800,color:C.text }}>{v}</div>
            <div style={{ fontSize:11,color:C.textDim,marginTop:2 }}>{l}</div>
          </Card>
        ))}
      </div>

      <Card style={{ overflow:"hidden" }}>
        <table style={{ width:"100%",borderCollapse:"collapse" }}>
          <thead><tr style={{ background:C.bgSurface }}>
            {(["vendor","category","monthly"].includes(active)
              ? ["Name","Records","Total Cost","Breakdown"]
              : ["Name","Category","Vendor","Expiry","Cost","Status","Payment"]).map(h => (
              <th key={h} style={{ padding:"10px 16px",textAlign:"left",fontSize:10,fontWeight:700,color:C.textDim,letterSpacing:"0.5px",textTransform:"uppercase" }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {data.length === 0 ? (
              <tr><td colSpan={7} style={{ padding:40,textAlign:"center",color:C.textDim,fontSize:13 }}>No data for this report</td></tr>
            ) : ["vendor","category","monthly"].includes(active) ? data.map((d,i) => (
              <tr key={i} style={{ borderTop:`1px solid ${C.border}`,background:i%2===0?C.bgCard:C.bgCard2 }}>
                <td style={{ padding:"10px 16px",fontSize:13,fontWeight:700,color:C.text }}>
                  {d.icon ? <span>{d.icon} {d.name}</span> : d.name}
                </td>
                <td style={{ padding:"10px 16px",fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text }}>{d.count}</td>
                <td style={{ padding:"10px 16px",fontFamily:"'Syne',sans-serif",fontSize:14,fontWeight:800,color:C.accent }}>{fmtCurrency(d.total)}</td>
                <td style={{ padding:"10px 16px" }}>
                  <ProgressBar value={(d.total/Math.max(...data.map(x=>x.total)))*100} color={d.color||C.accent} height={4} />
                </td>
              </tr>
            )) : data.map((r,i) => (
              <tr key={r.id} style={{ borderTop:`1px solid ${C.border}`,background:i%2===0?C.bgCard:C.bgCard2 }}>
                <td style={{ padding:"10px 16px",fontSize:12,fontWeight:700,color:C.text }}>{r.name}</td>
                <td style={{ padding:"10px 16px",fontSize:11,color:C.textMid }}>{getCat(r.category).icon} {getCat(r.category).label}</td>
                <td style={{ padding:"10px 16px",fontSize:11,color:C.textMid }}>{r.vendor}</td>
                <td style={{ padding:"10px 16px",fontSize:11,color:C.text,fontFamily:"'JetBrains Mono',monospace" }}>{fmtDate(r.expiryDate)}</td>
                <td style={{ padding:"10px 16px",fontFamily:"'Syne',sans-serif",fontSize:12,fontWeight:700,color:C.text }}>{fmtCurrency(r.cost)}</td>
                <td style={{ padding:"10px 16px" }}><StatusDot record={r} /></td>
                <td style={{ padding:"10px 16px" }}><Badge color={r.paid?C.emerald:C.rose}>{r.paid?"Paid":"Unpaid"}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// BILLING / SUBSCRIPTION PAGE
// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
// SETTINGS PAGE
// ═══════════════════════════════════════════════════════════════
function SettingsPage({ currentOrg, showToast }) {
  const [email, setEmail] = useState("admin@mehtaenterprises.in");
  const [waNumber, setWaNumber] = useState("+91-9876543210");
  const [remDays, setRemDays] = useState("30");
  const [emailOn, setEmailOn] = useState(true);
  const [waOn, setWaOn] = useState(true);
  const [dashOn, setDashOn] = useState(true);
  const [smsOn, setSmsOn] = useState(false);
  const [scheduleTime, setScheduleTime] = useState("09:00");
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");

  const Toggle = ({ val, set }) => (
    <button onClick={()=>set(!val)} style={{ width:44,height:24,borderRadius:12,border:"none",cursor:"pointer",background:val?C.accent:C.bgCard2,position:"relative",transition:"background 0.2s",flexShrink:0 }}>
      <div style={{ width:18,height:18,borderRadius:"50%",background:"#fff",position:"absolute",top:3,left:val?23:3,transition:"left 0.2s",boxShadow:"0 2px 4px rgba(0,0,0,0.3)" }} />
    </button>
  );

  const Section = ({ title, icon, children }) => (
    <Card style={{ padding:"20px 24px",marginBottom:16 }}>
      <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text,marginBottom:16,display:"flex",alignItems:"center",gap:8 }}><span>{icon}</span>{title}</div>
      {children}
    </Card>
  );

  return (
    <div style={{ animation:"fadeUp 0.3s ease",maxWidth:720 }}>
      <Section title="Organization Profile" icon="🏢">
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:14 }}>
          <Input label="Organization Name" value={currentOrg.name} onChange={()=>{}} />
          <Input label="Industry" value={currentOrg.industry} onChange={()=>{}} />
          <Input label="Admin Email" value={email} onChange={setEmail} type="email" />
          <Input label="WhatsApp Business" value={waNumber} onChange={setWaNumber} />
        </div>
      </Section>

      <Section title="Notification Settings" icon="🔔">
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:16 }}>
          <Input label="Default Reminder Days" value={remDays} onChange={setRemDays} type="number" />
          <Input label="Daily Alert Time" value={scheduleTime} onChange={setScheduleTime} type="time" />
        </div>
        <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
          {[
            { l:"Email Alerts", sub:"Send email reminders to admin", val:emailOn, set:setEmailOn, icon:"📧" },
            { l:"WhatsApp Alerts", sub:"Send via WhatsApp Business API", val:waOn, set:setWaOn, icon:"📱" },
            { l:"Dashboard Notifications", sub:"In-app alerts and badges", val:dashOn, set:setDashOn, icon:"🖥️" },
            { l:"SMS Alerts", sub:"Fallback SMS via Twilio", val:smsOn, set:setSmsOn, icon:"💬" },
          ].map(({ l,sub,val,set,icon }) => (
            <div key={l} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",background:C.bgCard2,borderRadius:10 }}>
              <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                <span style={{ fontSize:18 }}>{icon}</span>
                <div>
                  <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{l}</div>
                  <div style={{ fontSize:11,color:C.textDim }}>{sub}</div>
                </div>
              </div>
              <Toggle val={val} set={set} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Email / SMTP Config" icon="📨">
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:14 }}>
          <Input label="SMTP Host" value={smtpHost} onChange={setSmtpHost} placeholder="smtp.gmail.com" />
          <Input label="SMTP Port" value="587" onChange={()=>{}} />
          <Input label="From Email" value={email} onChange={setEmail} />
          <Input label="SendGrid API Key" value="sg_••••••••••••••" onChange={()=>{}} type="password" />
        </div>
      </Section>

      <Section title="WhatsApp / Twilio Config" icon="📱">
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:14 }}>
          <Input label="Twilio Account SID" value="AC••••••••••••••••" onChange={()=>{}} type="password" />
          <Input label="Twilio Auth Token" value="••••••••••••••••" onChange={()=>{}} type="password" />
          <Input label="WhatsApp From Number" value="+1415XXXXXXX" onChange={()=>{}} />
          <Input label="WhatsApp Template ID" value="compliance_reminder_v1" onChange={()=>{}} />
        </div>
      </Section>

      <Btn size="lg" style={{ width:"100%",justifyContent:"center" }} onClick={()=>showToast("Settings saved successfully!")}>
        Save All Settings
      </Btn>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// RECORD ADD/EDIT MODAL
// ═══════════════════════════════════════════════════════════════
function RecordModal({ record, onSave, onClose, vendors, auditEvents = [], recordVersions = {} }) {
  const [form, setForm] = useState(record || {
    name:"", category:"fssai", vendorId:"v1", vendor:"", desc:"", dept:"",
    issueDate:today.toISOString().slice(0,10),
    expiryDate:addDays(today,365).toISOString().slice(0,10),
    reminderDays:30, cost:0, cycle:"Yearly", status:"Active", paid:false, phone:"", risk:"low"
  });
  const set = (k,v) => setForm(p=>({...p,[k]:v}));

  const onVendorChange = (vid) => {
    const v = vendors.find(x=>x.id===vid);
    set("vendorId",vid);
    if (v) set("vendor",v.name);
  };

  const history = record?.id ? auditEvents.filter(e => e.entityType === "record" && e.entityId === record.id).slice(0, 8) : [];
  const versions = record?.id ? (recordVersions[record.id] || []).slice(0, 5) : [];

  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.8)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20,animation:"fadeIn 0.2s ease",backdropFilter:"blur(8px)" }} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{ background:C.bgCard2,border:`1px solid ${C.border}`,borderRadius:20,width:"100%",maxWidth:680,maxHeight:"90vh",overflow:"auto",boxShadow:"0 40px 120px rgba(0,0,0,0.8)" }}>
        <div style={{ padding:"18px 24px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,background:C.bgCard2,zIndex:1 }}>
          <div style={{ fontFamily:"'Syne',sans-serif",fontSize:15,fontWeight:800,color:C.text }}>{record?"✏️ Edit Record":"➕ Add New Record"}</div>
          <button onClick={onClose} style={{ background:"none",border:"none",color:C.textDim,cursor:"pointer",fontSize:20,lineHeight:1 }}>✕</button>
        </div>
        <div style={{ padding:"20px 24px",display:"flex",flexDirection:"column",gap:16 }}>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:14 }}>
            <Input label="Item Name" value={form.name} onChange={v=>set("name",v)} placeholder="FSSAI License" required />
            <Input label="Category" value={form.category} onChange={v=>set("category",v)} type="select" options={CATS.map(c=>({v:c.id,l:`${c.icon} ${c.label}`}))} />
            <Input label="Vendor" value={form.vendorId} onChange={onVendorChange} type="select" options={[{v:"",l:"Select vendor..."},...vendors.map(v=>({v:v.id,l:v.name}))]} />
            <Input label="Department" value={form.dept||""} onChange={v=>set("dept",v)} placeholder="Compliance / Finance / IT" />
          </div>
          <Input label="Description" value={form.desc} onChange={v=>set("desc",v)} type="textarea" placeholder="Brief description of this compliance item..." />
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14 }}>
            <Input label="Issue Date" value={form.issueDate} onChange={v=>set("issueDate",v)} type="date" />
            <Input label="Expiry / Due Date" value={form.expiryDate} onChange={v=>set("expiryDate",v)} type="date" required />
            <Input label="Reminder (days before)" value={String(form.reminderDays)} onChange={v=>set("reminderDays",Number(v))} type="number" />
          </div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:14 }}>
            <Input label="Cost (₹)" value={String(form.cost)} onChange={v=>set("cost",Number(v))} type="number" />
            <Input label="Payment Cycle" value={form.cycle} onChange={v=>set("cycle",v)} type="select" options={["Monthly","Quarterly","Yearly","One-time"]} />
            <Input label="Status" value={form.status} onChange={v=>set("status",v)} type="select" options={["Active","Expired","Pending"]} />
            <Input label="WhatsApp Number" value={form.phone||""} onChange={v=>set("phone",v)} placeholder="+91-9XXXXXXXXX" />
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:16 }}>
            <label style={{ display:"flex",alignItems:"center",gap:8,cursor:"pointer",fontSize:13,color:C.text }}>
              <input type="checkbox" checked={form.paid} onChange={e=>set("paid",e.target.checked)} style={{ width:16,height:16,accentColor:C.accent }} />
              Mark as Paid
            </label>
          </div>
          {/* Attach Doc placeholder */}
          <div style={{ background:C.bgCard,border:`1px dashed ${C.border}`,borderRadius:10,padding:"14px 16px",textAlign:"center",cursor:"pointer" }}>
            <div style={{ fontSize:18,marginBottom:4 }}>📎</div>
            <div style={{ fontSize:12,color:C.textDim }}>Attach Document (PDF, JPG, PNG) — AI will auto-extract data</div>
          </div>

          {record?.id && (
            <Card style={{ padding:"14px 16px", background:C.bgCard, border:`1px solid ${C.border}` }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
                <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text }}>🧾 Record History</div>
                <Badge color={C.accent}>{history.length} events</Badge>
              </div>
              {history.length === 0 ? (
                <div style={{ fontSize:12,color:C.textDim }}>No history yet.</div>
              ) : (
                <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
                  {history.map(h => (
                    <div key={h.id} style={{ display:"flex",gap:10,alignItems:"flex-start",padding:"10px 12px",borderRadius:10,background:C.bgCard2,border:`1px solid ${C.border}` }}>
                      <div style={{ width:8,height:8,borderRadius:999,background:h.action?.includes("delete")?C.rose:h.action?.includes("create")?C.emerald:C.accent,marginTop:6,flexShrink:0 }} />
                      <div style={{ flex:1,minWidth:0 }}>
                        <div style={{ fontSize:12,fontWeight:700,color:C.text }}>{h.action}</div>
                        <div style={{ fontSize:11,color:C.textDim }}>{fmtDateTime(h.occurredAt)} · {h.actor?.name || "System"}</div>
                        {h.diff && Object.keys(h.diff).length > 0 && (
                          <div style={{ fontSize:11,color:C.textMid,marginTop:4,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis" }}>
                            {Object.keys(h.diff).slice(0,6).join(", ")}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Divider style={{ margin:"14px 0" }} />
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
                <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text }}>📌 Versions</div>
                <Badge color={C.teal}>{versions.length} snapshots</Badge>
              </div>
              {versions.length === 0 ? (
                <div style={{ fontSize:12,color:C.textDim }}>No versions yet.</div>
              ) : (
                <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
                  {versions.map(v => (
                    <div key={v.id} style={{ display:"flex",justifyContent:"space-between",gap:10,padding:"10px 12px",borderRadius:10,background:C.bgCard2,border:`1px solid ${C.border}` }}>
                      <div>
                        <div style={{ fontSize:12,fontWeight:700,color:C.text }}>v{v.version}</div>
                        <div style={{ fontSize:11,color:C.textDim }}>{fmtDateTime(v.at)} · {v.by?.name || "—"}</div>
                      </div>
                      <div style={{ fontSize:11,color:C.textMid,whiteSpace:"nowrap",alignSelf:"center" }}>
                        {v.snapshot?.status || "—"} · {v.snapshot?.paid ? "Paid" : "Unpaid"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
          <div style={{ display:"flex",gap:10 }}>
            <Btn onClick={()=>onSave(form)} disabled={!form.name} style={{ flex:1,justifyContent:"center" }} size="lg">
              {record?"Update Record":"Save Record"}
            </Btn>
            <Btn variant="ghost" onClick={onClose} style={{ flex:1,justifyContent:"center" }} size="lg">Cancel</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// CHARTS
// ═══════════════════════════════════════════════════════════════
function SimpleBarChart({ data, stacked }) {
  const keys = ["electricity","wifi","water","amc"];
  const colors = [C.amber, C.accent, C.sky, C.orange];
  const max = Math.max(...data.map(d => keys.reduce((s,k)=>s+d[k],0)));

  return (
    <div style={{ display:"flex",alignItems:"flex-end",gap:4,height:100 }}>
      {data.map((d,i) => {
        const total = keys.reduce((s,k)=>s+d[k],0);
        return (
          <div key={i} style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3 }}>
            <div style={{ width:"100%",height:80,display:"flex",flexDirection:"column",justifyContent:"flex-end" }}>
              {stacked ? keys.map((k,ki) => (
                d[k] > 0 && <div key={k} style={{
                  width:"100%",height:`${(d[k]/max)*80}px`,
                  background:colors[ki],opacity:0.85,
                  borderRadius:ki===0?"3px 3px 0 0":"0",
                  minHeight:2
                }} />
              )) : (
                <div style={{ width:"100%",height:`${(total/max)*80}px`,background:C.gradAccent,borderRadius:"3px 3px 0 0",minHeight:2 }} />
              )}
            </div>
            <span style={{ fontSize:9,color:C.textDim,whiteSpace:"nowrap" }}>{d.month}</span>
          </div>
        );
      })}
      {stacked && (
        <div style={{ display:"flex",flexDirection:"column",gap:6,paddingLeft:10,justifyContent:"center",flexShrink:0 }}>
          {keys.map((k,i) => (
            <div key={k} style={{ display:"flex",alignItems:"center",gap:5,fontSize:10,color:C.textMid }}>
              <div style={{ width:8,height:8,borderRadius:2,background:colors[i] }} />
              {k.charAt(0).toUpperCase()+k.slice(1)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SMALL HELPERS
// ═══════════════════════════════════════════════════════════════
const SectionHeader = ({ title, count }) => (
  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14 }}>
    <div style={{ fontFamily:"'Syne',sans-serif",fontSize:13,fontWeight:700,color:C.text }}>{title}</div>
    {count !== undefined && <Badge color={C.accent}>{count}</Badge>}
  </div>
);

const EmptyState = ({ icon, text }) => (
  <div style={{ textAlign:"center",padding:"24px 0",color:C.textDim,fontSize:13 }}>
    <div style={{ fontSize:28,marginBottom:8 }}>{icon}</div>
    {text}
  </div>
);

const selStyle = () => ({
  background:C.bgCard,border:`1px solid ${C.border}`,borderRadius:10,
  padding:"7px 12px",color:C.text,fontSize:12,fontFamily:"'DM Sans',sans-serif",outline:"none",cursor:"pointer"
});

const iconBtnStyle = (color, size = "md") => ({
  width: size==="sm"?26:30, height: size==="sm"?26:30,
  background:color+"15",border:`1px solid ${color}25`,borderRadius:7,
  display:"flex",alignItems:"center",justifyContent:"center",
  cursor:"pointer",fontSize:size==="sm"?11:13,padding:0,flexShrink:0
});
