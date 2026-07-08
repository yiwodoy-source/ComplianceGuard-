import {
    apiGetConfig, apiSaveConfig,
    apiGetRecords, apiBulkRecords,
    apiGetAlertLog, apiAddAlertEntry,
    apiGetRenewals, apiBulkRenewals
} from "../api";

const SESSION_KEY = "cg_session_v1";

export const loadSession = () => {
    try {
        const v = sessionStorage.getItem(SESSION_KEY);
        return v ? JSON.parse(v) : null;
    } catch {
        return null;
    }
};

export const saveSession = s => {
    try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } catch { }
};

export const clearSession = () => {
    try {
        sessionStorage.removeItem(SESSION_KEY);
    } catch { }
};

export const loadConfig = async () => { try { return await apiGetConfig(); } catch { return null; } };
export const saveConfig = async (cfg) => { try { await apiSaveConfig(cfg); } catch { } };
export const loadRecords = async () => { try { return await apiGetRecords(); } catch { return null; } };
export const saveRecords = async (recs) => { try { await apiBulkRecords(recs); } catch { } };

export const loadAIData = async () => {
    try {
        const v = localStorage.getItem("cg_ai_v2");
        return v ? JSON.parse(v) : null;
    } catch {
        return null;
    }
};

export const saveAIData = async (d) => {
    try {
        localStorage.setItem("cg_ai_v2", JSON.stringify(d));
    } catch { }
};

export const loadAlertLog = async () => {
    try {
        return await apiGetAlertLog();
    } catch {
        return [];
    }
};

export const saveAlertLog = async (log) => {
    if (log?.length) {
        try { await apiAddAlertEntry(log[0]); } catch { }
    }
};

export const loadRenewals = async () => { try { return await apiGetRenewals(); } catch { return []; } };
export const saveRenewals = async cases => { try { await apiBulkRenewals(cases); } catch { } };
