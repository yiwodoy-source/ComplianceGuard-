export const today = () => new Date();

export const addDays = (d, n) => {
    const r = new Date(d);
    r.setDate(r.getDate() + n);
    return r;
};

export const fmtDate = d => {
    if (!d) return "—";
    const date = new Date(d);
    if (isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

export const daysLeft = d => {
    if (!d) return 0;
    const date = new Date(d);
    if (isNaN(date.getTime())) return 0;
    return Math.ceil((date.getTime() - today().getTime()) / 86400000);
};

export const fmtINR = v => `₹${Number(v || 0).toLocaleString("en-IN")}`;

export const uid = () => Math.random().toString(36).slice(2, 9);

export const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

export const redact = (obj) => {
    const result = { ...obj };
    const fields = ["password", "token", "secret", "key", "twilioToken", "smtpPass", "sendgridKey", "geminiKey", "anthropicKey"];
    fields.forEach(f => {
        if (result[f]) result[f] = "********";
    });
    return result;
};

export const diffObjects = (oldBody, newBody) => {
    const diff = {};
    Object.keys(newBody).forEach(k => {
        if (JSON.stringify(oldBody[k]) !== JSON.stringify(newBody[k])) {
            diff[k] = { from: oldBody[k], to: newBody[k] };
        }
    });
    return diff;
};
