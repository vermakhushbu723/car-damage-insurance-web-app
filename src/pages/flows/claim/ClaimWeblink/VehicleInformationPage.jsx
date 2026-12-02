import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaEnvelope, FaFileAlt, FaFileSignature, FaMobileAlt, FaShieldAlt, FaUser } from 'react-icons/fa';
import AppHeader from '../../../../components/common/AppHeader';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { ROUTES } from './routes';
import { getCachedSurveyClaim, getSurveyToken, submitSurvey, uploadSurveyFile, urlToBlob } from '../../../../services/surveyLinkApi';
import { cachedLocation } from '../../../../utils/surveyLocation';

const readJson = (store, key) => {
    try {
        return JSON.parse(store.getItem(key) || 'null');
    } catch {
        return null;
    }
};

/** Survey link: the details entered at intimation + the owner form of this survey. */
function surveyDetails() {
    const c = getCachedSurveyClaim() ?? {};
    const o = readJson(sessionStorage, 'ownerVehicleDetails') ?? {};
    const v = c.vehicle ?? {};
    const pick = (...vals) => vals.find((x) => x) || 'N/A';
    const odometer = pick(o.odometer);
    return {
        make: pick(o.make, v.make),
        model: pick(o.model, v.model),
        variant: pick(o.variant, v.variant),
        bodyType: pick(o.bodyType, o.product, c.insurer?.product),
        mfgYear: pick(o.manufacturingYear, v.manufacturingYear),
        registrationNumber: pick(o.registrationNumber, v.registrationNumber),
        odometer: odometer !== 'N/A' && /^\d+$/.test(String(odometer)) ? `${odometer} KMS` : odometer,
        state: pick(o.state, v.state),
        registrationDate: pick(o.registrationDate, v.registrationDate),
        insuredName: pick(o.ownerName, c.insured?.name),
        mobileNumber: (() => {
            const m = pick(o.mobile, c.insured?.mobile);
            const digits = String(m).replace(/\D/g, '');
            return digits.length >= 10 ? `+91 ${digits.slice(-10)}` : m;
        })(),
        emailAddress: pick(o.email, c.insured?.email),
        claimNumber: pick(c.insurer?.claimNumber, c.claimNo),
        policyNumber: pick(c.insurer?.policyNumber),
        insuranceCompany: pick(c.insurer?.name),
    };
}

const extFor = (blob, fallback) => ({ 'image/png': '.png', 'image/webp': '.webp', 'video/mp4': '.mp4', 'video/quicktime': '.mov', 'video/webm': '.webm' })[(blob.type || '').split(';')[0]] || fallback;

const VEHICLE_ROWS = [
    ['🏢', 'Make', 'make'],
    ['🚘', 'Model', 'model'],
    ['🧬', 'Variant', 'variant'],
    ['🚙', 'Body Type', 'bodyType'],
    ['🏭', 'Mfg Year', 'mfgYear'],
    ['📄', 'Registration number', 'registrationNumber'],
    ['⏲️', 'Odometer', 'odometer'],
    ['📍', 'State', 'state'],
    ['📅', 'Registration Date', 'registrationDate'],
];

const INSURED_ROWS = [
    [FaUser, '#38BDF8', '#BAE6FD', 'Insured Name', 'insuredName'],
    [FaMobileAlt, '#BE185D', '#FBCFE8', 'Mobile Number', 'mobileNumber'],
    [FaEnvelope, '#D97706', '#FDE68A', 'Email Address', 'emailAddress'],
    [FaFileSignature, '#6D28D9', '#DDD6FE', 'Claim number', 'claimNumber'],
    [FaFileAlt, '#6D28D9', '#DDD6FE', 'Policy Number', 'policyNumber'],
    [FaShieldAlt, '#0284C7', '#BAE6FD', 'Insurance Co', 'insuranceCompany'],
];

const CARD = { background: '#DAF0FE', borderRadius: 10, padding: '16px 14px 10px', marginBottom: 16 };

const VehicleInformationPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const scroller = useRef(null);
    const [details] = useState(surveyDetails);
    const [photos] = useState(() => Object.values(readJson(localStorage, 'damage_photos') ?? {}).filter((p) => typeof p === 'string' && p));
    const [submitting, setSubmitting] = useState('');
    const [submitError, setSubmitError] = useState('');

    const scroll = (dir) => scroller.current?.scrollBy({ left: dir * 110, behavior: 'smooth' });

    /** Restart Survey: the photos and the video of this survey are taken again. */
    const handleRestart = () => {
        if (!window.confirm('Restart the survey? The photos and the video taken so far will be removed.')) return;
        try {
            ['damage_photos', 'walk_around_video_url'].forEach((k) => localStorage.removeItem(k));
        } catch { /* ignore */ }
        navigate(ROUTES.PHOTO_CAPTURE_SELECTION);
    };

    /** Survey link: every photo, the walk-around video (and signatures, if any) go to the claim's DMS, then the survey is submitted. */
    const uploadSurvey = async () => {
        const shots = Object.entries(readJson(localStorage, 'damage_photos') ?? {}).filter(([, url]) => typeof url === 'string' && url);
        const uploads = shots.map(([angle, url]) => ({ type: 'vehicle-photos', url, name: angle.replace(/[^A-Za-z0-9_-]+/g, '-'), ext: '.jpg' }));
        const video = localStorage.getItem('walk_around_video_url');
        if (video) uploads.push({ type: 'survey-video', url: video, name: 'walk-around-video', ext: '.webm', optional: true });
        const signCustomer = sessionStorage.getItem('sign_customer');
        const signInspector = sessionStorage.getItem('sign_inspector');
        if (signCustomer) uploads.push({ type: 'other', url: signCustomer, name: 'customer-signature', ext: '.png', optional: true });
        if (signInspector) uploads.push({ type: 'other', url: signInspector, name: 'inspector-signature', ext: '.png', optional: true });
        let done = 0;
        for (const u of uploads) {
            setSubmitting(`Uploading ${done + 1} of ${uploads.length}...`);
            try {
                const blob = await urlToBlob(u.url);
                await uploadSurveyFile(u.type, blob, `${u.name}${extFor(blob, u.ext)}`);
            } catch (e) {
                if (!u.optional) throw e; // the video's blob link does not survive a page reload
            }
            done += 1;
        }
        setSubmitting('Submitting survey...');
        await submitSurvey({
            owner: readJson(sessionStorage, 'ownerVehicleDetails') ?? {},
            declarations: { customer: sessionStorage.getItem('decl_customer') === '1', inspector: sessionStorage.getItem('decl_inspector') === '1' },
            // Where the survey was done: the place name is shown, lat / long kept for the record.
            inspection: (() => {
                const loc = cachedLocation();
                return loc ? { location: loc.name || '', latitude: loc.lat.toFixed(6), longitude: loc.lng.toFixed(6), gpsAccuracyM: String(loc.accuracy || '') } : {};
            })(),
        });
    };

    const handleSubmit = async () => {
        if (submitting) return;
        if (getSurveyToken()) {
            setSubmitError('');
            try {
                await uploadSurvey();
            } catch (e) {
                setSubmitting('');
                setSubmitError(e.message || 'Could not submit the survey. Please try again.');
                return;
            }
            setSubmitting('');
            try {
                ['damage_photos', 'walk_around_video_url'].forEach((k) => localStorage.removeItem(k));
                ['ownerVehicleDetails', 'decl_customer', 'decl_inspector', 'sign_customer', 'sign_inspector'].forEach((k) => sessionStorage.removeItem(k));
            } catch { /* ignore */ }
        }
        // "Form Already Submitted"; the repair photos / bill come when the link is opened again.
        navigate(ROUTES.CLAIM_START, { replace: true, state: { justSubmitted: true } });
    };

    return (
        <div className="min-h-screen flex flex-col" style={{ background: '#fff' }}>
            <AppHeader />

            {/* Title bar */}
            <div style={{ background: '#00A0FE', padding: '4px 16px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    aria-label="Back"
                    style={{ background: 'none', border: 'none', color: '#fff', fontSize: 30, lineHeight: 1, cursor: 'pointer', padding: 0 }}
                >
                    ‹
                </button>
                <div>
                    <p style={{ margin: 0, color: '#fff', fontSize: 24, fontWeight: 500, lineHeight: 1.2 }}>Vehicle Information</p>
                    <p style={{ margin: '2px 0 0', color: '#fff', fontSize: 14 }}>Upload All Required Documents</p>
                </div>
            </div>

            <div style={{ flex: 1, padding: '20px 16px 24px' }}>
                {/* Vehicle photos strip */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <span style={{ fontSize: 12, color: '#111827' }}>Vehicle Photos</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <button type="button" onClick={() => scroll(-1)} aria-label="Previous" style={{ background: 'none', border: 'none', fontSize: 22, fontWeight: 700, lineHeight: 1, cursor: 'pointer', padding: 0 }}>‹</button>
                        <button type="button" onClick={() => scroll(1)} aria-label="Next" style={{ background: 'none', border: 'none', fontSize: 22, fontWeight: 700, lineHeight: 1, cursor: 'pointer', padding: 0 }}>›</button>
                        <span style={{ fontSize: 12, color: '#111827' }}>Swipe</span>
                    </span>
                </div>
                <div ref={scroller} style={{ display: 'flex', gap: 20, overflowX: 'auto', scrollbarWidth: 'none', marginBottom: 30 }}>
                    {photos.length ? (
                        photos.map((src, i) => (
                            <img key={i} src={src} alt={`Vehicle ${i + 1}`} style={{ width: 87, height: 87, flexShrink: 0, objectFit: 'cover', borderRadius: 8, background: '#F1F5F9' }} />
                        ))
                    ) : (
                        <p style={{ margin: 0, fontSize: 12, color: '#64748B' }}>No photos captured yet.</p>
                    )}
                </div>

                {/* Vehicle Details */}
                <div style={CARD}>
                    <p style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 600, color: '#111827' }}>Vehicle Details</p>
                    {VEHICLE_ROWS.map(([emoji, label, key]) => (
                        <div key={key} style={{ display: 'flex', alignItems: 'center', minHeight: 35 }}>
                            <span style={{ width: 54, fontSize: 24, lineHeight: 1 }} aria-hidden="true">{emoji}</span>
                            <span style={{ flex: '0 0 46%', fontSize: 14, fontWeight: 600, color: '#111827' }}>{label}</span>
                            <span style={{ flex: 1, minWidth: 0, fontSize: 14, color: details[key] === 'N/A' ? '#9CA3AF' : '#111827', overflowWrap: 'anywhere' }}>{details[key]}</span>
                        </div>
                    ))}
                </div>

                {/* Insured Details */}
                <div style={CARD}>
                    <p style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 600, color: '#111827' }}>Insured Details</p>
                    {INSURED_ROWS.map(([Icon, color, bg, label, key]) => (
                        <div key={key} style={{ display: 'flex', alignItems: 'center', minHeight: 37 }}>
                            <span style={{ width: 54, display: 'flex', alignItems: 'center' }}>
                                <span style={{ width: 25, height: 25, borderRadius: '50%', background: bg, border: `1px solid ${color}`, color, fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Icon />
                                </span>
                            </span>
                            <span style={{ flex: '0 0 38%', fontSize: 14, fontWeight: 600, color: '#111827' }}>{label}</span>
                            <span style={{ flex: 1, minWidth: 0, fontSize: 14, color: details[key] === 'N/A' ? '#9CA3AF' : '#111827', overflowWrap: 'anywhere' }}>{details[key]}</span>
                        </div>
                    ))}
                </div>

                {submitting || submitError ? (
                    <p style={{ fontSize: 13, margin: '0 0 10px', textAlign: 'center', color: submitError ? '#B91C1C' : '#111827' }}>{submitError || submitting}</p>
                ) : null}
                <div style={{ display: 'flex', gap: 20, marginTop: 26 }}>
                    <button
                        type="button"
                        onClick={handleRestart}
                        disabled={!!submitting}
                        style={{ flex: 1, height: 52, border: 'none', borderRadius: 7, background: '#E3F1FD', color: '#0EA5E9', fontSize: 16, fontWeight: 600, cursor: 'pointer' }}
                    >
                        Restart Survey
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!!submitting}
                        style={{ flex: 1, height: 52, border: 'none', borderRadius: 7, background: '#01A0FE', color: '#fff', fontSize: 16, fontWeight: 600, cursor: 'pointer', opacity: submitting ? 0.7 : 1 }}
                    >
                        {submitting ? 'Submitting...' : 'Submit Survey'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VehicleInformationPage;
