/**
 * Alert delivery functions — extracted for modularity and testability.
 * Each function returns { ok: boolean, error?: string, fallback?: string }.
 */

/**
 * Send a WhatsApp message via the Twilio WhatsApp Business API.
 * @param {object} record   — compliance record (must have .phone)
 * @param {string} message  — message body to send
 * @param {object} config   — { twilioSid, twilioToken, twilioFrom, adminPhone }
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function sendWhatsAppAlert(record, message, config) {
    const phone = record.phone || config.adminPhone || "";
    if (!phone) {
        return { ok: false, error: "No phone number configured" };
    }

    const { twilioSid, twilioToken, twilioFrom } = config;
    if (!twilioSid || !twilioToken || !twilioFrom) {
        return { ok: false, error: "Twilio credentials not configured" };
    }

    const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
    const body = new URLSearchParams({
        To: `whatsapp:+${phone.replace(/^\+/, "")}`,
        From: `whatsapp:${twilioFrom}`,
        Body: message,
    });

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                Authorization: "Basic " + btoa(`${twilioSid}:${twilioToken}`),
            },
            body: body.toString(),
        });

        if (res.ok) {
            return { ok: true };
        }
        const data = await res.json().catch(() => ({}));
        const errMsg = data?.message || data?.error || `Twilio error ${res.status}`;
        return { ok: false, error: errMsg };
    } catch (e) {
        return { ok: false, error: e.message || "Network error" };
    }
}

/**
 * Send an SMS message via the Twilio SMS API.
 * @param {object} record   — compliance record (must have .phone)
 * @param {string} message  — message body to send
 * @param {object} config   — { twilioSid, twilioToken, twilioFrom, adminPhone }
 * @returns {Promise<{ok: boolean, error?: string}>}
 */
export async function sendSMSAlert(record, message, config) {
    const phone = record.phone || config.adminPhone || "";
    if (!phone) {
        return { ok: false, error: "No phone number configured" };
    }

    const { twilioSid, twilioToken, twilioFrom } = config;
    if (!twilioSid || !twilioToken || !twilioFrom) {
        return { ok: false, error: "Twilio credentials not configured" };
    }

    const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
    const body = new URLSearchParams({
        To: `+${phone.replace(/^\+/, "")}`,
        From: twilioFrom,
        Body: message,
    });

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                Authorization: "Basic " + btoa(`${twilioSid}:${twilioToken}`),
            },
            body: body.toString(),
        });

        if (res.ok) {
            return { ok: true };
        }
        const data = await res.json().catch(() => ({}));
        const errMsg = data?.message || data?.error || `Twilio error ${res.status}`;
        return { ok: false, error: errMsg };
    } catch (e) {
        return { ok: false, error: e.message || "Network error" };
    }
}

/**
 * Send an email alert via SendGrid, an SMTP relay, or mailto fallback.
 * @param {object} record   — compliance record (must have .email)
 * @param {string} subject  — email subject
 * @param {string} body     — email body (plain text)
 * @param {object} config   — { sendgridKey, smtpRelayUrl, smtpHost, smtpPort, smtpUser, smtpPass, fromEmail, adminEmail }
 * @returns {Promise<{ok: boolean, error?: string, fallback?: string}>}
 */
export async function sendEmailAlert(record, subject, body, config) {
    const to = record.email || config.adminEmail || "";
    if (!to) {
        return { ok: false, error: "No email address configured" };
    }

    const from = config.fromEmail || config.adminEmail || "alerts@complianceguard.app";

    if (config.sendgridKey) {
        try {
            const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${config.sendgridKey}`,
                },
                body: JSON.stringify({
                    personalizations: [{ to: [{ email: to }] }],
                    from: { email: from },
                    subject,
                    content: [{ type: "text/plain", value: body }],
                }),
            });
            if (res.ok || res.status === 202) return { ok: true };
            const data = await res.json().catch(() => ({}));
            const msg = data.errors?.[0]?.message || `SendGrid error ${res.status}`;
            return { ok: false, error: msg };
        } catch (e) {
            return { ok: false, error: e.message || "Network error" };
        }
    }

    if (config.smtpRelayUrl) {
        try {
            const res = await fetch(config.smtpRelayUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    to, from, subject, body,
                    smtpHost: config.smtpHost,
                    smtpPort: config.smtpPort,
                    smtpUser: config.smtpUser,
                    smtpPass: config.smtpPass,
                }),
            });
            if (res.ok) return { ok: true };
            const data = await res.json().catch(() => ({}));
            return { ok: false, error: data.message || `SMTP relay error ${res.status}` };
        } catch (e) {
            return { ok: false, error: e.message || "Network error" };
        }
    }

    const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    if (typeof window !== "undefined") {
        window.open(mailto, "_blank");
    }
    return { ok: true, fallback: "mailto" };
}

/**
 * Send a browser Push Notification via the Web Notifications API.
 */
export async function sendPushAlert(record, message) {
    if (typeof Notification === "undefined") {
        return { ok: false, error: "Push notifications are not supported in this browser" };
    }

    let permission = Notification.permission;
    if (permission === "default") {
        permission = await Notification.requestPermission();
    }

    if (permission !== "granted") {
        return { ok: false, error: "Push notifications blocked in browser settings" };
    }

    new Notification(record.name, {
        body: message,
        icon: "https://cdn.jsdelivr.net/npm/emoji-datasource-apple/img/apple/64/1f6e1-fe0f.png",
    });

    return { ok: true };
}
