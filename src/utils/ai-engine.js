import { CATS, getCat } from "./constants";
import { uid, today, fmtDate, fmtINR, daysLeft, addDays, clamp } from "./formatters";
import { inferCategoryFromText } from "./csv-engine";
import { parseHeuristics } from "./local-extractor";

const DOC_EXTRACT_PROMPT = `Extract data from this document and return ONLY valid JSON.
{
  "item_name": "",
  "vendor": "",
  "category": "",
  "cost": 0,
  "issue_date": "",
  "due_date": "",
  "location": "",
  "payment_cycle": "",
  "description": "",
  "document_type": "",
  "confidence_score": 0
}

Rules:
- Return ONLY JSON (no text, no explanation)
- cost = Total Amount Due
- issue_date = Bill Date
- due_date = Due Date
- document_type = Classify as Invoice, Receipt, License, Certificate, Contract, or Other
- confidence_score = Your estimation of extraction accuracy (0.0 to 1.0)
- Dates must be in YYYY-MM-DD format
- If any field is missing, use null`;

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function fileToText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsText(file);
    });
}

export async function extractRecordsFromDocument(file, anthropicKey) {
    if (!anthropicKey) return { records: [], error: "No Anthropic API key — add it in Settings first" };

    const isImage = file.type.startsWith("image/");
    const isPDF = file.type === "application/pdf" || file.name.match(/\.pdf$/i);
    const isText = file.type === "text/plain" || file.name.match(/\.(txt|csv)$/i);

    try {
        let messageContent;
        if (isImage) {
            const b64 = await fileToBase64(file);
            const mediaType = file.type || "image/jpeg";
            messageContent = [
                { type: "image", source: { type: "base64", media_type: mediaType, data: b64 } },
                { type: "text", text: DOC_EXTRACT_PROMPT },
            ];
        } else if (isPDF || isText) {
            const text = await fileToText(file);
            if (!text || text.trim().length < 20) {
                return { records: [], error: "Could not extract text from this PDF — it may be a scanned image. Try uploading a photo instead." };
            }
            messageContent = [
                { type: "text", text: `${DOC_EXTRACT_PROMPT}\n\nDocument text:\n${text.slice(0, 8000)}` },
            ];
        } else {
            return { records: [], error: `Unsupported file type: ${file.type || file.name}` };
        }

        const res = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": anthropicKey,
                "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
                model: "claude-3-5-sonnet-20240620",
                max_tokens: 2000,
                messages: [{ role: "user", content: messageContent }],
            }),
        });

        const data = await res.json();
        if (!res.ok) {
            const msg = data?.error?.message || `API error ${res.status}`;
            return { records: [], error: msg };
        }

        const raw = data.content?.[0]?.text || "[]";
        const clean = raw.replace(/```json|```/g, "").trim();
        const parsed = JSON.parse(clean);
        const arr = Array.isArray(parsed) ? parsed : [parsed];

        const records = arr
            .filter(r => r && r.name)
            .map(r => ({
                id: uid(),
                source: "doc_scan",
                alertsSent: [],
                _edited: false,
                name: r.name || "Unknown",
                category: CATS[r.category] ? r.category : inferCategoryFromText(r.name, r.vendor || ""),
                vendor: r.vendor || "—",
                dept: r.dept || "General",
                propName: r.propName || "Main Office",
                description: r.description || "",
                issueDate: r.issueDate || today().toISOString().slice(0, 10),
                expiryDate: r.expiryDate || addDays(today(), 365).toISOString().slice(0, 10),
                reminderDays: 30,
                cost: Number(r.cost) || 0,
                cycle: r.cycle || "Yearly",
                status: "Active",
                paid: !!r.paid,
                phone: r.phone || "",
                email: r.email || "",
            }));

        return { records, error: null };
    } catch (e) {
        return { records: [], error: e.message || "Unexpected error" };
    }
}

export async function analyzeRecordWithAI(record, anthropicKey) {
    const d = daysLeft(record.expiryDate);
    const prompt = `You are a compliance alert assistant. Analyze this record and return a JSON object ONLY (no markdown):

Record: ${record.name}
Category: ${getCat(record.category).label}
Expiry: ${fmtDate(record.expiryDate)}
Days Left: ${d}
Cost: ${fmtINR(record.cost)}
Vendor: ${record.vendor}
Paid: ${record.paid}
Status: ${record.status}

Return JSON with these exact keys:
{
  "riskLevel": "critical|high|medium|low",
  "riskScore": 0-100,
  "summary": "1 sentence summary",
  "action": "specific action to take",
  "whatsappMessage": "ready to send WhatsApp message (2-4 lines, include item name, expiry, days left)",
  "emailSubject": "email subject line",
  "emailBody": "email body (3-5 lines)",
  "predictedNextCost": estimated next cost as number,
  "tags": ["tag1","tag2"]
}`;

    if (!anthropicKey) return buildFallback(record, d);

    try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": anthropicKey,
                "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
                model: "claude-3-5-sonnet-20240620",
                max_tokens: 1000,
                messages: [{ role: "user", content: prompt }]
            })
        });
        const data = await res.json();
        const text = data.content?.[0]?.text || "{}";
        const clean = text.replace(/```json|```/g, "").trim();
        return JSON.parse(clean);
    } catch (e) {
        return buildFallback(record, d);
    }
}

export async function analyzeAllRecords(records, anthropicKey) {
    const prompt = `You are a compliance analytics engine. Analyze these ${records.length} compliance records and return JSON ONLY:

Records summary:
${records.slice(0, 50).map(r => `- ${r.name}: expires ${fmtDate(r.expiryDate)} (${daysLeft(r.expiryDate)} days), paid: ${r.paid}`).join("\n")}

Return this JSON structure:
{
  "healthScore": 0-100,
  "totalAnnualCost": 0,
  "criticalCount": 0,
  "insights": [],
  "topRisks": [],
  "recommendations": [],
  "costForecast": {},
  "categoryBreakdown": {}
}`;

    if (!anthropicKey) return buildBulkFallback(records);

    try {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": anthropicKey,
                "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
                model: "claude-3-5-sonnet-20240620",
                max_tokens: 1500,
                messages: [{ role: "user", content: prompt }],
            }),
        });
        const data = await res.json();
        const text = data.content?.[0]?.text || "{}";
        const clean = text.replace(/```json|```/g, "").trim();
        return JSON.parse(clean);
    } catch {
        return buildBulkFallback(records);
    }
}

function getFallbackDocumentResult() {
    return {
        name: "Document",
        category: "custom",
        vendor: "Authority",
        dept: "Compliance",
        propName: "Main Branch",
        cost: 0,
        description: "Auto-extracted (Fallback Mode). Please review accuracy.",
        issueDate: new Date().toISOString().slice(0, 10),
        expiryDate: addDays(new Date(), 365).toISOString().slice(0, 10),
        cycle: "Yearly",
        confidence: 0.5
    };
}

// ── Claude Document Extraction (Anthropic) ────────────────────
async function extractWithClaude(base64, mimeType, anthropicKey) {
    const prompt = `Extract data from this document and return ONLY valid JSON.
{
  "item_name": "",
  "vendor": "",
  "category": "",
  "cost": 0,
  "issue_date": "",
  "due_date": "",
  "location": "",
  "payment_cycle": "",
  "description": "",
  "document_type": "",
  "confidence_score": 0
}

Rules:
- Return ONLY JSON (no text, no explanation)
- cost = Total Amount Due
- issue_date = Bill Date
- due_date = Due Date
- document_type = Classify (Invoice, License, etc.)
- confidence_score = 0.0 to 1.0
- Dates must be in YYYY-MM-DD format
- If any field is missing, use null`;

    // Use proxy for CORS bypass in production
    const useProxy = typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1";

    let res, data;

    if (useProxy) {
        res = await fetch("/api/ai-proxy", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-anthropic-key": anthropicKey
            },
            body: JSON.stringify({
                provider: "anthropic",
                endpoint: "https://api.anthropic.com/v1/messages",
                body: {
                    model: "claude-3-5-sonnet-20240620",
                    max_tokens: 1024,
                    messages: [{
                        role: "user",
                        content: [
                            { type: "image", source: { type: "base64", media_type: mimeType || "image/jpeg", data: base64 } },
                            { type: "text", text: prompt }
                        ],
                    }]
                }
            })
        });
        data = await res.json();
    } else {
        res = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": anthropicKey,
                "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
                model: "claude-3-5-sonnet-20240620",
                max_tokens: 1024,
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "image",
                                source: {
                                    type: "base64",
                                    media_type: mimeType || "image/jpeg",
                                    data: base64,
                                },
                            },
                            { type: "text", text: prompt }
                        ],
                    }
                ],
            }),
        });
        data = await res.json();
    }

    if (!res.ok) throw new Error(data?.error?.message || `Claude error ${res.status}`);
    let text = data.content?.[0]?.text || "{}";
    text = text.replace(/```json|```/g, "").trim();
    return JSON.parse(text);
}

// ── OpenAI Document Extraction (GPT-4o) ───────────────────────
async function extractWithOpenAI(base64, mimeType, openAIKey) {
    const prompt = `Extract data from this document and return ONLY valid JSON.
{
  "item_name": "",
  "vendor": "",
  "category": "",
  "cost": 0,
  "issue_date": "",
  "due_date": "",
  "location": "",
  "payment_cycle": "",
  "description": "",
  "document_type": "",
  "confidence_score": 0
}

Rules:
- Return ONLY JSON (no text, no explanation)
- cost = Total Amount Due
- issue_date = Bill Date
- due_date = Due Date
- document_type = Classify (Invoice, License, etc.)
- confidence_score = 0.0 to 1.0
- Dates must be in YYYY-MM-DD format
- If any field is missing, use null`;

    // Use proxy for CORS bypass in production
    const useProxy = typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1";

    const requestBody = {
        model: "gpt-4o",
        messages: [
            {
                role: "user",
                content: [
                    { type: "text", text: prompt },
                    {
                        type: "image_url",
                        image_url: {
                            url: `data:${mimeType || "image/jpeg"};base64,${base64}`,
                        },
                    },
                ],
            },
        ],
        response_format: { type: "json_object" },
    };

    let res, data;

    if (useProxy) {
        res = await fetch("/api/ai-proxy", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-openai-key": openAIKey
            },
            body: JSON.stringify({
                provider: "openai",
                endpoint: "https://api.openai.com/v1/chat/completions",
                body: requestBody
            })
        });
        data = await res.json();
    } else {
        res = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${openAIKey}`,
            },
            body: JSON.stringify(requestBody),
        });
        data = await res.json();
    }

    if (!res.ok) throw new Error(data?.error?.message || `OpenAI error ${res.status}`);
    const text = data.choices?.[0]?.message?.content || "{}";
    return JSON.parse(text);
}

// ── OCR.space Document Extraction (Free API) ──────────────────
async function extractWithOCRSpace(base64, mimeType, ocrKey, filename) {
    const formData = new FormData();
    formData.append("base64Image", `data:${mimeType};base64,${base64}`);
    formData.append("apikey", ocrKey);
    formData.append("Language", "eng");
    formData.append("isOverlayRequired", "false");
    formData.append("filetype", mimeType === "application/pdf" ? "PDF" : "JPG");

    const res = await fetch("https://api.ocr.space/parse/image", {
        method: "POST",
        body: formData
    });

    const data = await res.json();
    if (!res.ok || data.OCRExitCode > 1) {
        throw new Error(data.ErrorMessage?.[0] || `OCR.space Error ${data.OCRExitCode}`);
    }

    const text = data.ParsedResults?.[0]?.ParsedText || "";
    const parsed = parseHeuristics(text, filename || "Document");

    // Map heuristics to AI schema
    return {
        item_name: parsed.name,
        vendor: parsed.vendor,
        category: parsed.category,
        cost: parsed.cost,
        issue_date: parsed.issueDate,
        due_date: parsed.expiryDate,
        location: parsed.propName,
        payment_cycle: parsed.cycle,
        description: parsed.description,
        document_type: "OCR Extracted",
        confidence_score: 0.6
    };
}

export async function analyzeDocumentWithAI(base64, mimeType, config, fileObject) {
    const { geminiKey, anthropicKey, openAIKey, aiProvider = "auto" } = config || {};

    const runLocal = async () => {
        if (!fileObject) return getFallbackDocumentResult();
        const { extractLocally } = await import("./local-extractor.js");
        return await extractLocally(fileObject);
    };

    // 1. Determine trial order
    let providers = [];
    if (aiProvider === "auto") {
        if (geminiKey) providers.push("gemini");
        if (anthropicKey) providers.push("claude");
        if (openAIKey) providers.push("openai");
        if (config.ocrKey) providers.push("ocrspace");
        providers.push("local");
    } else {
        providers = [aiProvider];
    }

    console.log(`[AI Engine] Target Order: ${providers.join(" -> ")}, Base64: ${base64?.length}`);

    // 2. Execute Chain
    for (const p of providers) {
        try {
            if (p === "local") return await runLocal();

            if (p === "gemini" && geminiKey) {
                console.log("[AI Engine] Trying Gemini...");
                const prompt = `Extract data from this document and return ONLY valid JSON.
{
  "item_name": "",
  "vendor": "",
  "category": "",
  "cost": 0,
  "issue_date": "",
  "due_date": "",
  "location": "",
  "payment_cycle": "",
  "description": "",
  "document_type": "",
  "confidence_score": 0
}

Rules:
- Return ONLY JSON (no text, no explanation)
- cost = Total Amount Due
- issue_date = Bill Date
- due_date = Due Date
- document_type = Classify (Invoice, License, etc.)
- confidence_score = 0.0 to 1.0
- Dates must be in YYYY-MM-DD format
- If any field is missing, use null`;

                // Use proxy for CORS bypass in production
                const useProxy = window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1";
                const url = useProxy
                    ? "/api/ai-proxy"
                    : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`;

                const fetchOptions = {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType, data: base64 } }] }]
                    })
                };

                let data;
                if (useProxy) {
                    const proxyRes = await fetch(url, {
                        ...fetchOptions,
                        headers: {
                            ...fetchOptions.headers,
                            "Content-Type": "application/json",
                            "x-gemini-key": geminiKey
                        },
                        body: JSON.stringify({
                            provider: "gemini",
                            endpoint: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`,
                            body: JSON.parse(fetchOptions.body)
                        })
                    });
                    data = await proxyRes.json();
                } else {
                    const res = await fetch(url, fetchOptions);
                    data = await res.json();
                }

                if ((!useProxy && !res.ok) || data.error) throw new Error(data.error?.message || "Gemini Error");

                const candidates = data.candidates || [];
                if (candidates.length === 0 || !candidates[0].content) throw new Error("Gemini blocked/no content");

                const textContent = candidates[0].content.parts[0].text || "{}";
                let text = textContent.replace(/```json|```/g, "").trim();
                return JSON.parse(text);
            }

            if (p === "claude" && anthropicKey) {
                console.log("[AI Engine] Trying Claude...");
                return await extractWithClaude(base64, mimeType, anthropicKey);
            }

            if (p === "openai" && openAIKey) {
                console.log("[AI Engine] Trying OpenAI...");
                return await extractWithOpenAI(base64, mimeType, openAIKey);
            }

            if (p === "ocrspace" && config.ocrKey) {
                console.log("[AI Engine] Trying OCR.space...");
                return await extractWithOCRSpace(base64, mimeType, config.ocrKey, fileObject?.name);
            }
        } catch (err) {
            const msg = err.message.toLowerCase();
            console.warn(`[AI Engine] ${p} failed: ${err.message}`);

            // If it's a quota error, continue to next provider
            if (msg.includes("quota") || msg.includes("429") || msg.includes("limit") || msg.includes("not found")) {
                console.log(`[AI Engine] Quota/Limit hit for ${p}, falling back...`);
                continue;
            }

            // For other errors (like safety blocks), also try fallback unless it's a critical logic error
            console.log(`[AI Engine] Unexpected error for ${p}, attempting next provider anyway...`);
            continue;
        }
    }

    // 3. Final Fallback
    console.log("[AI Engine] All providers exhausted, using Local OCR.");
    return await runLocal();
}

// Fallback helpers
function buildFallback(record, d) {
    return {
        riskLevel: d < 0 ? "critical" : d <= 7 ? "critical" : d <= 30 ? "high" : "low",
        riskScore: d < 0 ? 100 : clamp(100 - d, 0, 100),
        summary: `${record.name} ${d < 0 ? "is overdue" : "expires in " + d + " days"}.`,
        action: d < 0 ? "Renew immediately" : "Schedule renewal before deadline",
        whatsappMessage: `⚠️ Reminder: ${record.name}\nExpiry: ${fmtDate(record.expiryDate)}\nDays Left: ${d < 0 ? "OVERDUE" : d}\n– ComplianceGuard`,
        emailSubject: `[Action Required] ${record.name} ${d < 0 ? "OVERDUE" : "Expiring in " + d + " days"}`,
        emailBody: `Dear Team,\n\nThis is a reminder that ${record.name} ${d < 0 ? "has expired" : "will expire on " + fmtDate(record.expiryDate)}.\n\nPlease take immediate action.\n\n– ComplianceGuard`,
        predictedNextCost: record.cost,
        tags: [getCat(record.category).group],
    };
}

function buildBulkFallback(records) {
    const critical = records.filter(r => daysLeft(r.expiryDate) < 0).length;
    const expiring = records.filter(r => { const d = daysLeft(r.expiryDate); return d >= 0 && d <= 30; }).length;
    return {
        healthScore: Math.max(0, 100 - critical * 20 - expiring * 5),
        totalAnnualCost: records.reduce((s, r) => s + r.cost, 0),
        criticalCount: critical,
        insights: [{ title: "Compliance overview", body: `${records.length} records tracked.`, severity: "info" }],
        topRisks: [],
        recommendations: [],
        costForecast: {},
        categoryBreakdown: {},
    };
}
