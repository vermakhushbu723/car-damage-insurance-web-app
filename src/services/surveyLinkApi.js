// Client for the call-center survey link (callcenter-service, public
// /api/v1/survey/:token routes). The call center sends the customer a link
// that lands on /claim-weblink/claim-start?token=...; the token is kept in
// sessionStorage for the rest of the flow. Every document / photo / video
// captured is uploaded into the claim's Documents DMS, then the survey is
// submitted.
//
// Override the base URL with VITE_SURVEY_API_URL in .env.
const BASE_URL = import.meta.env.VITE_SURVEY_API_URL || 'https://ibimaassist.com/apps/callcenter/api/v1';
const TOKEN_KEY = 'survey_link_token';
const CLAIM_KEY = 'survey_link_claim';

async function parseOrThrow(response) {
    let body = null;
    try {
        body = await response.json();
    } catch {
        /* not JSON */
    }
    if (!response.ok) throw new Error(body?.detail || `Survey request failed (${response.status})`);
    return body;
}

/** Reads ?token= from the URL (survey link) into the session; returns the active token. */
export function captureSurveyToken(search = window.location.search) {
    const token = new URLSearchParams(search).get('token');
    try {
        if (token && token !== sessionStorage.getItem(TOKEN_KEY)) {
            sessionStorage.setItem(TOKEN_KEY, token);
            sessionStorage.removeItem(CLAIM_KEY);
        }
        return sessionStorage.getItem(TOKEN_KEY);
    } catch {
        return token;
    }
}

export const getSurveyToken = () => {
    try {
        return sessionStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
};

/** The claim fetched for this link (cached for the session). */
export const getCachedSurveyClaim = () => {
    try {
        return JSON.parse(sessionStorage.getItem(CLAIM_KEY) || 'null');
    } catch {
        return null;
    }
};

/** GET the intimation details the call center entered for this link. */
/** Shown when no claim is open (no survey link): the default insurer of the header. */
export const INSURER_BRAND = import.meta.env.VITE_INSURER_NAME || 'United India Insurance Co. Ltd.';

export async function fetchSurveyClaim(token = getSurveyToken()) {
    if (!token) return null;
    // The insurer chosen on the call center's Intimation (header + "Insurer" on every page).
    const claim = await parseOrThrow(await fetch(`${BASE_URL}/survey/${encodeURIComponent(token)}`));
    try {
        sessionStorage.setItem(CLAIM_KEY, JSON.stringify(claim));
    } catch {
        /* ignore */
    }
    return claim;
}

/** Uploads one file (File / Blob) as a DMS document of `type`. */
export async function uploadSurveyFile(type, file, name, token = getSurveyToken()) {
    if (!token) return null;
    const res = await fetch(`${BASE_URL}/survey/${encodeURIComponent(token)}/files/${encodeURIComponent(type)}`, {
        method: 'PUT',
        headers: { 'Content-Type': file.type || 'application/octet-stream', 'X-File-Name': encodeURIComponent(name || file.name || 'document') },
        body: file,
    });
    return parseOrThrow(res);
}

/** data:image/...;base64 (or blob:) URL -> Blob. */
export async function urlToBlob(url) {
    return (await fetch(url)).blob();
}

export async function submitSurvey(payload, token = getSurveyToken()) {
    const res = await fetch(`${BASE_URL}/survey/${encodeURIComponent(token)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload ?? {}),
    });
    const body = await parseOrThrow(res);
    // Remember it: opening the link again shows "already submitted".
    try {
        const c = getCachedSurveyClaim();
        if (c) sessionStorage.setItem(CLAIM_KEY, JSON.stringify({ ...c, submittedAt: body?.submittedAt || new Date().toISOString() }));
    } catch {
        /* ignore */
    }
    return body;
}

/** A DMS file link of the survey API (/files/...?sig) as a full URL. */
export const surveyFileUrl = (path) => (path && path.startsWith('/') ? `${BASE_URL}${path}` : path);

/**
 * Uploads the repair / reinspection photos (data URLs) and the repair bills
 * (data URL or File) to the DMS, then hands them in. onStep(text) shows progress.
 */
export async function uploadRepair({ photos = [], bills = [], final = false }, onStep = () => {}) {
    const items = [
        ...photos.filter(Boolean).map((src, i) => ({ type: 'repair-photos', src, name: `repair-photo-${i + 1}` })),
        ...bills.filter(Boolean).map((src, i) => ({ type: 'repair-bill', src, name: `repair-bill-${i + 1}` })),
    ];
    const ext = (t) => ({ 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' })[(t || '').split(';')[0]] || '.jpg';
    let n = 0;
    for (const it of items) {
        n += 1;
        onStep(`Uploading ${n} of ${items.length}...`);
        const blob = it.src instanceof Blob ? it.src : await urlToBlob(it.src);
        await uploadSurveyFile(it.type, blob, it.src instanceof File ? it.src.name : `${it.name}${ext(blob.type)}`);
    }
    onStep('Submitting...');
    return submitRepair({ final });
}

/**
 * After the survey: the under repair / reinspection photos (repair-photos) and the
 * repair bill (repair-bill) are uploaded with uploadSurveyFile, then handed in here.
 */
export async function submitRepair({ final = false } = {}, token = getSurveyToken()) {
    const res = await fetch(`${BASE_URL}/survey/${encodeURIComponent(token)}/repair`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ final }),
    });
    const body = await parseOrThrow(res);
    try {
        const c = getCachedSurveyClaim();
        if (c) sessionStorage.setItem(CLAIM_KEY, JSON.stringify({ ...c, repairSubmittedAt: body?.submittedAt || new Date().toISOString(), repairCompletedAt: body?.completedAt || c.repairCompletedAt || null }));
    } catch {
        /* ignore */
    }
    return body;
}

/** This survey link's form is already submitted (from the last fetch / submit in this session). */
export const isSurveySubmitted = () => !!(getSurveyToken() && getCachedSurveyClaim()?.submittedAt);

/** Survey document id (DocumentUploadPage) -> DMS document type. */
export const SURVEY_DOC_TYPES = {
    claim_form: 'claim-form',
    driving_license: 'dl',
    rc: 'rc',
    repair_estimate: 'estimate',
    aadhar: 'kyc',
    pan: 'kyc',
    others: 'other',
};
