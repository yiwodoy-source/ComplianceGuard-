import Tesseract from "tesseract.js";
import * as pdfjsLib from "pdfjs-dist";

import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

async function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function extractTextFromPDF(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";

    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(" ");
        fullText += pageText + "\n";
    }
    return fullText;
}

export async function extractLocally(file) {
    let text = "";
    const isPDF = file.type === "application/pdf" || file.name.match(/\.pdf$/i);

    if (isPDF) {
        text = await extractTextFromPDF(file);
    } else {
        // Assume image
        const b64 = await fileToBase64(file);
        const result = await Tesseract.recognize(b64, "eng", { logger: m => console.log(m) });
        text = result.data.text;
    }

    return parseHeuristics(text, file.name);
}

export function parseHeuristics(raw, filename) {
    const txt = raw.replace(/[\n\r]+/g, " ").replace(/\s{2,}/g, " ");

    const result = {
        name: filename.split(".")[0],
        category: "custom",
        vendor: "",
        dept: "General",
        propName: "Main Office",
        description: "Extracted locally via Offline Smart Scanner",
        issueDate: "",
        expiryDate: "",
        cost: 0,
        cycle: "Yearly",
        paid: false,
        phone: "",
        email: ""
    };

    // Cost (approximate: ₹ or INR or Rs followed by digits)
    const costMatch = txt.match(/(?:₹|INR|Rs\.?)\s*([\d,]+(?:\.\d{2})?)/i) || txt.match(/Total(?: Amount)?[:\s\-]*([\d,]+(?:\.\d{2})?)/i);
    if (costMatch) {
        result.cost = parseFloat(costMatch[1].replace(/,/g, ""));
    }

    // Category & Vendor Heuristics
    const lowerTxt = txt.toLowerCase();
    if (lowerTxt.includes("fssai") || lowerTxt.includes("food safety")) {
        result.category = "fssai";
        result.vendor = "FSSAI Authority";
        if (result.name === filename.split(".")[0]) result.name = "FSSAI License";
    } else if (lowerTxt.includes("gstin") || lowerTxt.includes("goods and services tax")) {
        result.category = "gst";
        result.vendor = "GST Department";
        if (result.name === filename.split(".")[0]) result.name = "GST Registration";
    } else if (lowerTxt.includes("fire") || lowerTxt.includes("noc")) {
        result.category = "fire_noc";
        result.vendor = "Fire Department";
    }

    // Dates
    const allDates = txt.match(/\b\d{2}[\/\-]\d{2}[\/\-]\d{4}\b/g) || [];
    if (allDates.length > 0) {
        // Convert DD/MM/YYYY to YYYY-MM-DD
        const standardize = d => {
            const parts = d.split(/[\/\-]/);
            if (parts[2].length === 4) return `${parts[2]}-${parts[1]}-${parts[0]}`;
            return "";
        };

        const stdDates = allDates.map(standardize).filter(Boolean).sort();
        if (stdDates.length >= 2) {
            result.issueDate = stdDates[0];
            result.expiryDate = stdDates[stdDates.length - 1]; // Assume latest date is expiry
        } else if (stdDates.length === 1) {
            result.expiryDate = stdDates[0];
        }
    }

    // Attempt Expiry specifically
    const expiryMatch = txt.match(/valid (?:upto|until)[\s\:]+(\d{2}[\/\-]\d{2}[\/\-]\d{4})/i) || txt.match(/expiry(?: date)?[\s\:]+(\d{2}[\/\-]\d{2}[\/\-]\d{4})/i);
    if (expiryMatch) {
        const parts = expiryMatch[1].split(/[\/\-]/);
        if (parts[2] && parts[1] && parts[0]) {
            result.expiryDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
    }

    // Email
    const emailMatch = txt.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
    if (emailMatch) result.email = emailMatch[0];

    // Phone / Mobile
    const phoneMatch = txt.match(/(?:\+91|0)?\s*[789]\d{9}/);
    if (phoneMatch) result.phone = phoneMatch[0];

    return result;
}
