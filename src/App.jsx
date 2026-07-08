import React, { useState, useEffect, useCallback, useRef } from "react";
import {
    apiLogin, getToken, clearToken,
    apiGetRecords, apiBulkRecords,
    apiGetAlertLog, apiAddAlertEntry,
    apiGetRenewals, apiBulkRenewals,
    apiGetConfig, apiSaveConfig,
    apiClearRecords
} from "./api";

// Utils
import { V, CATS, getCat, CSV_ALIASES, ORGS, VENDORS_DATA, can, ROLES } from "./utils/constants";
import { today, addDays, fmtDate, daysLeft, fmtINR, uid, redact, diffObjects } from "./utils/formatters";
import { buildWriteBackCSV } from "./utils/csv-engine";
import {
    extractRecordsFromDocument, analyzeRecordWithAI,
    analyzeAllRecords
} from "./utils/ai-engine";
import {
    STAGE_DEFS, STAGE_KEYS, getStage,
    buildDefaultStages
} from "./utils/renewal-engine";
import { buildDemoRecords } from "./utils/demo-data";
import {
    loadSession, saveSession, clearSession,
    loadConfig, saveConfig,
    loadRecords, saveRecords,
    loadAIData, saveAIData,
    loadAlertLog, saveAlertLog,
    loadRenewals, saveRenewals
} from "./utils/persistence";
import { GS } from "./utils/global-styles";
import {
    sendWhatsAppAlert, sendEmailAlert,
    sendSMSAlert, sendPushAlert
} from "./utils/alert-engine";
import { evaluateScheduler } from "./utils/scheduler-engine";

// Shared Components
import { Badge } from "./components/Shared/Badge";
import { Spinner, Btn } from "./components/Shared/Btn";
import { ToastContainer } from "./components/Shared/Toast";

// Layout Components
import { Sidebar } from "./components/Layout/Sidebar";
import { Topbar } from "./components/Layout/Topbar";

// Page Components
import { DashboardPage } from "./components/Pages/DashboardPage";
import { RecordsPage } from "./components/Pages/RecordsPage";
import { LiveDataPage } from "./components/Pages/LiveDataPage";
import { RenewalBoard } from "./components/Pages/RenewalBoard";
import { RenewalCaseDetail } from "./components/Pages/RenewalCaseDetail";
import { AlertCenterPage } from "./components/Pages/AlertCenterPage";
import { RecordDetailPage } from "./components/Pages/RecordDetailPage";
import { ReportsPage } from "./components/Pages/ReportsPage";
import { SettingsPage } from "./components/Pages/SettingsPage";
import { SetupPage } from "./components/Pages/SetupPage";

// Modals
import { RecordModal } from "./components/Modals/RecordModal";
import { AlertModal } from "./components/Modals/AlertModal";
import { NewCaseModal } from "./components/Modals/NewCaseModal";
import { LoginScreen } from "./components/Auth/LoginScreen";

export default function App() {
    const [page, setPage] = useState("dashboard");
    const [csvMeta, setCsvMeta] = useState(null);
    const [records, setRecords] = useState([]);
    const [aiData, setAiData] = useState(null);
    const [aiLoading, setAiLoading] = useState(false);
    const [alertLog, setAlertLog] = useState([]);
    const [alertConfig, setAlertConfig] = useState({
        whatsapp: true, email: true, sms: false, push: true, twilioSid: "", twilioToken: "", twilioFrom: "", smtpHost: "smtp.gmail.com", smtpPort: "587", smtpUser: "", smtpPass: "", smtpRelayUrl: "", sendgridKey: "", fromEmail: "", orgName: "", adminPhone: "", adminEmail: "", defaultReminder: 30, alertTime: "09:00",
        adminPin: "admin123", managerPin: "manager123", viewerPin: "bookends123",
        autoAlertEnabled: false, autoAlertChannels: ["email", "push"],
        autoAlertThresholds: [30, 14, 7, 1],
    });
    const [toasts, setToasts] = useState([]);
    const [searchQ, setSearchQ] = useState("");
    const [selectedRecord, setSelected] = useState(null);
    const [showAddModal, setShowAdd] = useState(false);
    const [editRecord, setEditRecord] = useState(null);
    const [showAlertModal, setAlertModal] = useState(null);
    const [alertModalAI, setAlertModalAI] = useState(null);
    const [booted, setBooted] = useState(false);
    const [session, setSession] = useState(null);

    // Renewal Workflow state
    const [renewals, setRenewals] = useState([]);
    const [selectedCase, setSelectedCase] = useState(null);
    const [showNewCase, setShowNewCase] = useState(false);

    // SaaS enhancements
    const [auditEvents, setAuditEvents] = useState([]);
    const [recordVersions, setRecordVersions] = useState({});
    const [currentOrg, setCurrentOrg] = useState(ORGS[0]);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    const dirty = records.some(r => r._edited);

    const addToast = useCallback(t => {
        const id = uid();
        setToasts(p => [...p, { ...t, id }]);
        setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), 4200);
    }, []);

    const handleLogout = useCallback(() => {
        clearToken();
        clearSession();
        setSession(null);
        setRecords([]);
        setCsvMeta(null);
        setAiData(null);
        setAlertLog([]);
        setRenewals([]);
        setPage("dashboard");
    }, []);

    const appendAudit = useCallback((evt) => {
        setAuditEvents(p => [{ id: uid(), occurredAt: new Date().toISOString(), ...evt }, ...p.slice(0, 499)]);
    }, []);

    const upsertRecordVersion = useCallback((rec, actor) => {
        if (!rec?.id) return;
        setRecordVersions(p => {
            const list = p[rec.id] || [];
            const nextVersion = list.length ? (list[0].version + 1) : 1;
            return { ...p, [rec.id]: [{ id: uid(), recordId: rec.id, version: nextVersion, at: new Date().toISOString(), by: actor, snapshot: redact(rec) }, ...list.slice(0, 19)] };
        });
    }, []);

    useEffect(() => {
        (async () => {
            const sess = loadSession();
            if (sess) setSession(sess);

            if (getToken()) {
                const cfg = await loadConfig();
                const recs = await loadRecords();
                const ai = await loadAIData();
                const log = await loadAlertLog();
                const rnws = await loadRenewals();

                if (cfg) {
                    const defaults = { whatsapp: true, email: true, sms: false, push: true, twilioSid: "", twilioToken: "", twilioFrom: "", smtpHost: "smtp.gmail.com", smtpPort: "587", smtpUser: "", smtpPass: "", smtpRelayUrl: "", sendgridKey: "", fromEmail: "", orgName: "", adminPhone: "", adminEmail: "", defaultReminder: 30, alertTime: "09:00", autoAlertEnabled: false, autoAlertChannels: ["email", "push"], autoAlertThresholds: [30, 14, 7, 1] };
                    setAlertConfig({ ...defaults, ...(cfg || {}) });
                }
                if (recs && recs.length > 0) {
                    setRecords(recs);
                    setCsvMeta({ fileName: "server_data", headers: [], colMap: {}, errors: [], totalRows: recs.length, records: recs });
                } else if (recs && recs.length === 0) {
                    const demo = buildDemoRecords();
                    setRecords(demo);
                    saveRecords(demo);
                    setCsvMeta({ fileName: "demo_data.csv", headers: [], colMap: {}, errors: [], totalRows: demo.length, records: demo });
                }
                if (ai) setAiData(ai);
                if (log && log.length) setAlertLog(log);
                if (rnws && rnws.length > 0) setRenewals(rnws);
            }
            setBooted(true);
        })();

        const handleSessionExpired = () => {
            handleLogout();
            addToast({ title: "Session expired", icon: "🕒", color: V.am, body: "Please sign in again to continue." });
        };
        window.addEventListener("cg:session-expired", handleSessionExpired);
        return () => window.removeEventListener("cg:session-expired", handleSessionExpired);
    }, [handleLogout, addToast]);

    const handleConnect = async data => {
        const meta = { fileName: data.fileName, headers: data.headers, colMap: data.colMap, errors: data.errors, totalRows: data.totalRows, records: data.records };
        setCsvMeta(meta);
        setRecords(data.records);
        setAiData(null);
        await saveRecords(data.records);
        await saveConfig({ alertConfig, csvMeta: meta });
        addToast({ title: `Imported ${data.records.length} records from ${data.fileName}`, icon: "🎉", color: V.g });
        setPage("dashboard");
    };

    const handleReupload = () => {
        setCsvMeta(null); setRecords([]); setAiData(null); setAlertLog([]);
        setRenewals([]); setSelectedCase(null);
        apiClearRecords().catch(() => { });
        saveRenewals([]);
        saveConfig({ alertConfig, csvMeta: null });
    };

    const handleExportCSV = () => {
        let headers = csvMeta?.headers;
        let colMap = csvMeta?.colMap;

        if ((!headers || headers.length === 0) || (!colMap || Object.keys(colMap).length === 0)) {
            headers = ["Name", "Category", "Vendor", "Department", "Description", "Issue Date", "Expiry Date", "Reminder Days", "Cost", "Cycle", "Status", "Paid", "Phone", "Email", "Property"];
            colMap = {
                name: 0, category: 1, vendor: 2, dept: 3, desc: 4,
                issueDate: 5, expiryDate: 6, reminderDays: 7, cost: 8,
                cycle: 9, status: 10, paid: 11, phone: 12, email: 13, propName: 14
            };
        }

        const csv = buildWriteBackCSV(headers, colMap, records);
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        a.download = `updated_${csvMeta?.fileName || "compliance_data.csv"}`;
        a.click();
        const cleared = records.map(r => ({ ...r, _edited: false }));
        setRecords(cleared);
        saveRecords(cleared);
        addToast({ title: "CSV exported successfully", icon: "⬇", color: V.g });
    };

    const handleRunAI = async () => {
        if (!records.length) return;
        setAiLoading(true);
        addToast({ title: `AI analysing ${records.length} records...`, icon: "🤖", color: V.a });
        const result = await analyzeAllRecords(records, alertConfig.anthropicKey);
        setAiData(result);
        await saveAIData(result);
        setAiLoading(false);
        addToast({ title: `AI complete · Health: ${result.healthScore}/100`, icon: "✅", color: V.g });
    };

    const handleSendAlert = async record => {
        const ai = await analyzeRecordWithAI(record, alertConfig.anthropicKey);
        setAlertModalAI(ai);
        setAlertModal(record);
    };

    const confirmSendAlert = async (record, channels) => {
        const d = daysLeft(record.expiryDate);
        const ai = alertModalAI;
        const message = ai?.whatsappMessage || `⚠️ Reminder: ${record.name}\nExpiry: ${fmtDate(record.expiryDate)}\nDays Left: ${d < 0 ? "OVERDUE" : d}\n– ComplianceGuard`;
        const emailSubject = ai?.emailSubject || `[Action Required] ${record.name} ${d < 0 ? "OVERDUE" : "Expiring in " + d + " days"}`;
        const emailBody = ai?.emailBody || `Dear Team,\n\nThis is a reminder that ${record.name} ${d < 0 ? "has expired" : "will expire on " + fmtDate(record.expiryDate)}.\n\nPlease take immediate action.\n\n– ComplianceGuard`;

        const results = await Promise.all(channels.map(async ch => {
            if (ch === "whatsapp") return { ch, result: await sendWhatsAppAlert(record, message, alertConfig) };
            if (ch === "email") return { ch, result: await sendEmailAlert(record, emailSubject, emailBody, alertConfig) };
            if (ch === "sms") return { ch, result: await sendSMSAlert(record, message, alertConfig) };
            if (ch === "push") return { ch, result: await sendPushAlert(record, message) };
            return { ch, result: { ok: false, error: "Unknown channel" } };
        }));

        const succeeded = results.filter(r => r.result.ok).map(r => r.ch);
        if (succeeded.length > 0) {
            const log = {
                id: uid(), recordId: record.id, recordName: record.name, channels: succeeded,
                status: "sent",
                preview: `${record.name} — ${d < 0 ? "OVERDUE" : d + "d left"} · ${fmtDate(record.expiryDate)}`,
                time: new Date().toLocaleString("en-IN"),
            };
            const newLog = [log, ...alertLog];
            setAlertLog(newLog);
            await saveAlertLog(newLog);

            const updatedRecords = records.map(r =>
                r.id === record.id ? { ...r, alertsSent: [...(r.alertsSent || []), ...succeeded] } : r
            );
            setRecords(updatedRecords);
            saveRecords(updatedRecords);
            addToast({ title: `Alert sent via ${succeeded.join(", ")}`, icon: "📨", color: V.g, sub: record.name });
        }
        setAlertModal(null); setAlertModalAI(null);
    };

    const handleMarkPaid = id => {
        const existing = records.find(r => r.id === id);
        const actor = { userId: session?.id || "user", name: session?.displayName || "User", role: session?.role || "user" };
        const updated = records.map(r => r.id === id ? { ...r, paid: true, _edited: true } : r);
        setRecords(updated);
        saveRecords(updated);
        appendAudit({ action: "record.mark_paid", entityType: "record", entityId: id, actor });
        if (existing) upsertRecordVersion({ ...existing, paid: true }, actor);
        addToast({ title: "Marked as paid", icon: "✅", color: V.g });
    };

    const handleSaveRecord = rec => {
        const actor = { userId: session?.id || "user", name: session?.displayName || "User", role: session?.role || "user" };
        let updated;
        if (rec.id && records.find(r => r.id === rec.id)) {
            updated = records.map(r => r.id === rec.id ? { ...rec, _edited: true } : r);
            upsertRecordVersion({ ...rec, _edited: true }, actor);
            addToast({ title: "Record updated", icon: "✏️", color: V.a });
        } else {
            const created = { ...rec, id: uid(), source: "manual", alertsSent: [], _edited: false, orgId: currentOrg?.id || "default", propId: rec.propId || "default" };
            updated = [created, ...records];
            upsertRecordVersion(created, actor);
            addToast({ title: "Record added", icon: "✅", color: V.g });
        }
        setRecords(updated); saveRecords(updated);
        setShowAdd(false); setEditRecord(null);
    };

    const handleDelete = id => {
        const updated = records.filter(r => r.id !== id);
        setRecords(updated); saveRecords(updated);
        addToast({ title: "Record deleted", icon: "🗑️", color: V.r });
    };

    const handleSaveConfig = async cfg => {
        setAlertConfig(cfg);
        await saveConfig(cfg);
    };

    const autoAlertRunning = useRef(false);
    const runAutoAlerts = useCallback(async (currentRecords, currentAlertLog, config) => {
        if (!config.autoAlertEnabled || !currentRecords.length || autoAlertRunning.current) return;
        autoAlertRunning.current = true;

        try {
            const qualifying = evaluateScheduler(currentRecords, config, new Date());
            if (!qualifying.length) { autoAlertRunning.current = false; return; }

            const todayStr = new Date().toISOString().slice(0, 10);
            let updatedRecords = [...currentRecords];
            const newLogEntries = [];

            for (const record of qualifying) {
                let ai;
                try {
                    ai = await analyzeRecordWithAI(record, config.anthropicKey);
                } catch {
                    ai = {};
                }
                const d = daysLeft(record.expiryDate);
                const message = ai?.whatsappMessage ||
                    `⚠️ Reminder: ${record.name}\nExpiry: ${fmtDate(record.expiryDate)}\nDays Left: ${d < 0 ? "OVERDUE" : d}\n– ComplianceGuard`;
                const emailSubject = ai?.emailSubject ||
                    `[Action Required] ${record.name} ${d < 0 ? "OVERDUE" : "Expiring in " + d + " days"}`;
                const emailBody = ai?.emailBody ||
                    `Dear Team,\n\nThis is a reminder that ${record.name} ${d < 0 ? "has expired" : "will expire on " + fmtDate(record.expiryDate)}.\n\nPlease take immediate action.\n\n– ComplianceGuard`;

                const channels = config.autoAlertChannels || ["email"];
                const results = await Promise.all(channels.map(async ch => {
                    try {
                        if (ch === "whatsapp") return { ch, result: await sendWhatsAppAlert(record, message, config) };
                        if (ch === "email") return { ch, result: await sendEmailAlert(record, emailSubject, emailBody, config) };
                        if (ch === "sms") return { ch, result: await sendSMSAlert(record, message, config) };
                        if (ch === "push") return { ch, result: await sendPushAlert(record, message) };
                        return { ch, result: { ok: false, error: "Unknown channel" } };
                    } catch {
                        return { ch, result: { ok: false, error: "Delivery error" } };
                    }
                }));

                const succeeded = results.filter(r => r.result.ok).map(r => r.ch);
                if (succeeded.length > 0) {
                    updatedRecords = updatedRecords.map(r =>
                        r.id === record.id
                            ? { ...r, lastAutoAlertDate: todayStr, alertsSent: [...(r.alertsSent || []), ...succeeded] }
                            : r
                    );
                    newLogEntries.push({
                        id: uid(),
                        recordId: record.id,
                        recordName: record.name,
                        channels: succeeded,
                        status: "auto",
                        preview: `[Auto] ${record.name} — ${d < 0 ? "OVERDUE" : d + "d left"} · ${fmtDate(record.expiryDate)}`,
                        time: new Date().toLocaleString("en-IN"),
                    });
                }
            }

            if (updatedRecords !== currentRecords) {
                setRecords(updatedRecords);
                saveRecords(updatedRecords).catch(e => console.warn("[AutoAlert] saveRecords failed:", e));
            }

            if (newLogEntries.length) {
                const merged = [...newLogEntries, ...currentAlertLog];
                setAlertLog(merged);
                for (const entry of newLogEntries) {
                    apiAddAlertEntry(entry).catch(e => console.warn("[AutoAlert] apiAddAlertEntry failed:", e));
                }
            }
        } catch (e) {
            console.warn("[AutoAlert] Scheduler error:", e);
        } finally {
            autoAlertRunning.current = false;
        }
    }, []);

    useEffect(() => {
        if (!booted) return;
        runAutoAlerts(records, alertLog, alertConfig);
        const interval = setInterval(() => runAutoAlerts(records, alertLog, alertConfig), 60_000);
        return () => clearInterval(interval);
    }, [booted, records, alertLog, alertConfig, runAutoAlerts]);

    const handleOpenCase = (newCase, recordId) => {
        const merged = [newCase, ...renewals];
        const updRecs = records.map(r => r.id === recordId ? { ...r, activeRenewalId: newCase.id } : r);
        setRenewals(merged); saveRenewals(merged);
        setRecords(updRecs); saveRecords(updRecs);
        setShowNewCase(false);
        setSelectedCase(newCase);
        setPage("renewal");
        addToast({ title: `Renewal case opened for ${newCase.recordName}`, icon: "🔄", color: V.a });
    };

    const handleAdvanceStage = (caseId, targetStageKey) => {
        const updated = renewals.map(c => {
            if (c.id !== caseId) return c;
            const stages = c.stages.map(s => {
                if (s.stageKey === c.currentStage) return { ...s, status: "done", completedAt: new Date().toISOString() };
                if (s.stageKey === targetStageKey) return { ...s, status: "in_progress" };
                return s;
            });
            return { ...c, currentStage: targetStageKey, stages };
        });
        const upd = updated.find(c => c.id === caseId);
        setRenewals(updated); saveRenewals(updated);
        if (selectedCase?.id === caseId) setSelectedCase(upd);
        addToast({ title: `→ ${getStage(targetStageKey).label}`, icon: getStage(targetStageKey).icon, color: getStage(targetStageKey).color });
    };

    const handleCompleteRenewal = (caseId, newExpiry) => {
        const updCase = renewals.find(c => c.id === caseId);
        if (!updCase) return;
        const completedCase = { ...updCase, status: "completed", completedAt: new Date().toISOString(), newExpiry };
        const updRenewals = renewals.map(c => c.id === caseId ? completedCase : c);
        const updRecords = records.map(r => r.id === updCase.recordId ? { ...r, expiryDate: newExpiry, activeRenewalId: null, _edited: true } : r);
        setRenewals(updRenewals); saveRenewals(updRenewals);
        setRecords(updRecords); saveRecords(updRecords);
        if (selectedCase?.id === caseId) setSelectedCase(completedCase);
        addToast({ title: `🎉 ${updCase.recordName} renewed!`, icon: "🎉", color: V.g });
    };

    const handleUpdateCase = updCase => {
        const updated = renewals.map(c => c.id === updCase.id ? updCase : c);
        setRenewals(updated); saveRenewals(updated);
        setSelectedCase(updCase);
    };

    const validatedSession = (() => {
        if (!session || !ROLES[session.role] || !getToken()) return null;
        return session;
    })();

    const role = validatedSession?.role || "admin";

    useEffect(() => {
        if (booted && session && !validatedSession) {
            setSession(null);
        }
    }, [booted, session, validatedSession]);

    const handleLogin = async user => {
        const sess = { ...user, label: ROLES[user.role]?.label, icon: ROLES[user.role]?.icon, color: ROLES[user.role]?.color };
        setSession(sess);
        saveSession(sess);
        setCsvMeta(m => m || { fileName: "loading...", headers: [], colMap: {}, errors: [], totalRows: 0, records: [] });
        const cfg = await loadConfig();
        const recs = await loadRecords();
        if (recs && recs.length) {
            setRecords(recs);
            setCsvMeta({ fileName: "server_data", headers: [], colMap: {}, errors: [], totalRows: recs.length, records: recs });
        }
    };

    if (!booted) return (
        <div style={{ width: "100vw", height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: V.bg, flexDirection: "column", gap: 12 }}>
            <Spinner size={32} color={V.a} />
            <div style={{ color: V.mid, fontSize: 13 }}>Loading ComplianceGuard...</div>
            <style>{GS}</style>
        </div>
    );

    if (!validatedSession) return <LoginScreen onLogin={handleLogin} />;

    const allowedPages = ROLES[role]?.pages || ROLES.admin.pages;
    const stats = {
        total: records.length,
        exp30: records.filter(r => daysLeft(r.expiryDate) <= 30 && daysLeft(r.expiryDate) >= 0).length,
        overdue: records.filter(r => daysLeft(r.expiryDate) < 0).length,
        critical: records.filter(r => daysLeft(r.expiryDate) <= 7).length,
    };

    return (
        <div style={{ display: "flex", height: "100vh", background: V.bg, color: V.t, overflow: "hidden", fontFamily: "'Outfit',sans-serif" }}>
            <style>{GS}</style>
            <Sidebar
                page={page} setPage={setPage}
                allowedPages={allowedPages} session={session} onLogout={handleLogout}
                recordCount={records.length} criticalCount={stats.critical}
            />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                <Topbar
                    page={page} onSearch={setSearchQ} searchQ={searchQ}
                    stats={stats} onAdd={can(role, "addRecord") ? () => setShowAdd(true) : null}
                    dirty={dirty} onExport={handleExportCSV} session={session} onLogout={handleLogout}
                />
                <div style={{ flex: 1, overflow: "auto", padding: 22 }}>
                    {/* --- ACCESS CONTROL BOOKEND: Dashboard (START) --- */}
                    {page === "dashboard" && allowedPages.includes("dashboard") && (
                        <DashboardPage
                            records={records}
                            aiData={aiData}
                            onSelectRecord={r => { setSelected(r); setPage("detail"); }}
                            onMarkPaid={handleMarkPaid}
                            onSendAlert={handleSendAlert}
                            alertLog={alertLog}
                            renewals={renewals}
                            onGoRenewal={() => setPage("renewal")}
                        />
                    )}
                    {/* --- ACCESS CONTROL BOOKEND: Dashboard (END) --- */}
                    {/* --- ACCESS CONTROL BOOKEND: Records (START) --- */}
                    {page === "records" && allowedPages.includes("records") && (
                        <RecordsPage
                            records={records}
                            searchQ={searchQ}
                            onEdit={r => { setEditRecord(r); setShowAdd(true); }}
                            onDelete={handleDelete}
                            onMarkPaid={handleMarkPaid}
                            onSendAlert={handleSendAlert}
                            onSelectRecord={r => { setSelected(r); setPage("detail"); }}
                        />
                    )}
                    {/* --- ACCESS CONTROL BOOKEND: Records (END) --- */}
                    {/* --- ACCESS CONTROL BOOKEND: Live Data (START) --- */}
                    {page === "live" && allowedPages.includes("live") && (
                        <LiveDataPage
                            records={records}
                            csvMeta={csvMeta}
                            onReupload={handleReupload}
                            onExport={handleExportCSV}
                            dirty={dirty}
                            session={session}
                        />
                    )}
                    {/* --- ACCESS CONTROL BOOKEND: Live Data (END) --- */}
                    {/* --- ACCESS CONTROL BOOKEND: Renewal Board (START) --- */}
                    {page === "renewal" && !selectedCase && allowedPages.includes("renewal") && (
                        <RenewalBoard
                            renewals={renewals}
                            records={records}
                            onOpen={setSelectedCase}
                            onAddCase={() => setShowNewCase(true)}
                            onAdvance={handleAdvanceStage}
                        />
                    )}
                    {page === "renewal" && selectedCase && allowedPages.includes("renewal") && (
                        <RenewalCaseDetail
                            caseData={selectedCase}
                            record={records.find(r => r.id === selectedCase.recordId)}
                            onBack={() => setSelectedCase(null)}
                            onAdvance={handleAdvanceStage}
                            onComplete={handleCompleteRenewal}
                            onUpdateCase={handleUpdateCase}
                        />
                    )}
                    {/* --- ACCESS CONTROL BOOKEND: Renewal Board (END) --- */}
                    {/* --- ACCESS CONTROL BOOKEND: Alert Center (START) --- */}
                    {page === "alerts" && allowedPages.includes("alerts") && (
                        <AlertCenterPage
                            records={records}
                            alertLog={alertLog}
                            onSendAlert={handleSendAlert}
                            onRunAI={handleRunAI}
                            aiData={aiData}
                            aiLoading={aiLoading}
                            alertConfig={alertConfig}
                        />
                    )}
                    {/* --- ACCESS CONTROL BOOKEND: Alert Center (END) --- */}
                    {/* --- ACCESS CONTROL BOOKEND: Reports (START) --- */}
                    {page === "reports" && allowedPages.includes("reports") && (
                        <ReportsPage
                            records={records}
                            aiData={aiData}
                            showToast={addToast}
                            alertConfig={alertConfig}
                        />
                    )}
                    {/* --- ACCESS CONTROL BOOKEND: Reports (END) --- */}
                    {page === "settings" && allowedPages.includes("settings") && (
                        <SettingsPage
                            config={alertConfig}
                            onSaveConfig={handleSaveConfig}
                            showToast={addToast}
                            session={session}
                            csvMeta={csvMeta}
                            onReupload={handleReupload}
                        />
                    )}
                    {page === "detail" && selectedRecord && (
                        <RecordDetailPage
                            record={selectedRecord}
                            onBack={() => setPage("records")}
                            onMarkPaid={handleMarkPaid}
                            onSendAlert={handleSendAlert}
                            recordVersions={recordVersions[selectedRecord.id] || []}
                        />
                    )}
                </div>
            </div>

            {/* --- ACCESS CONTROL BOOKEND: Add Record (START) --- */}
            {(showAddModal || editRecord) && (editRecord || can(role, "addRecord")) && <RecordModal record={editRecord} onSave={handleSaveRecord} onClose={() => { setShowAdd(false); setEditRecord(null); }} config={alertConfig} />}
            {/* --- ACCESS CONTROL BOOKEND: Add Record (END) --- */}
            {showAlertModal && <AlertModal record={showAlertModal} aiAnalysis={alertModalAI} config={alertConfig} onSend={ch => confirmSendAlert(showAlertModal, ch)} onClose={() => setAlertModal(null)} />}
            {showNewCase && <NewCaseModal records={records} onSave={handleOpenCase} onClose={() => setShowNewCase(false)} />}

            <ToastContainer toasts={toasts} />
        </div>
    );
}
