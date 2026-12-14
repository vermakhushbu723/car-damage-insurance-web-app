import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaEnvelope, FaFileAlt, FaFileSignature, FaMobileAlt, FaShieldAlt, FaUser } from 'react-icons/fa';
import FlutterHeader from '../../../../components/common/FlutterHeader';
import hdrVehicle from '../../../../assets/hero/hdr_vehicle.png';
import { FX, fxCard } from '../../../../constants/flutterTheme';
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

const CARD = { ...fxCard, padding: '16px 14px 10px', marginBottom: 16 };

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
        <div className="min-h-screen flex flex-col" style={{ background: FX.pageGradient }}>
          <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', flex: 1 }}>
            {/* Baked Flutter header */}
            <FlutterHeader src={hdrVehicle} onBack={() => navigate(-1)} />

            <div style={{ flex: 1, padding: '16px 16px 24px' }}>
                {/* Vehicle photos strip */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: FX.textWhite }}>Vehicle Photos</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <button type="button" onClick={() => scroll(-1)} aria-label="Previous" style={{ background: 'none', border: 'none', color: FX.glow, fontSize: 22, fontWeight: 700, lineHeight: 1, cursor: 'pointer', padding: 0 }}>‹</button>
                        <button type="button" onClick={() => scroll(1)} aria-label="Next" style={{ background: 'none', border: 'none', color: FX.glow, fontSize: 22, fontWeight: 700, lineHeight: 1, cursor: 'pointer', padding: 0 }}>›</button>
                        <span style={{ fontSize: 12, color: FX.textFaint }}>Swipe</span>
                    </span>
                </div>
                <div ref={scroller} style={{ display: 'flex', gap: 14, overflowX: 'auto', scrollbarWidth: 'none', marginBottom: 24 }}>
                    {photos.length ? (
                        photos.map((src, i) => (
                            <img key={i} src={src} alt={`Vehicle ${i + 1}`} style={{ width: 87, height: 87, flexShrink: 0, objectFit: 'cover', borderRadius: 10, background: FX.cardBottom, border: `1px solid ${FX.borderSoft}` }} />
                        ))
                    ) : (
                        <p style={{ margin: 0, fontSize: 12, color: FX.textFaint }}>No photos captured yet.</p>
                    )}
                </div>

                {/* Vehicle Details */}
                <div style={CARD}>
                    <p style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: FX.glow }}>Vehicle Details</p>
                    {VEHICLE_ROWS.map(([emoji, label, key]) => (
                        <div key={key} style={{ display: 'flex', alignItems: 'center', minHeight: 35 }}>
                            <span style={{ width: 54, fontSize: 22, lineHeight: 1 }} aria-hidden="true">{emoji}</span>
                            <span style={{ flex: '0 0 46%', fontSize: 13.5, fontWeight: 600, color: FX.textMuted }}>{label}</span>
                            <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 600, color: details[key] === 'N/A' ? FX.textFaint : FX.textWhite, overflowWrap: 'anywhere' }}>{details[key]}</span>
                        </div>
                    ))}
                </div>

                {/* Insured Details */}
                <div style={CARD}>
                    <p style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, color: FX.glow }}>Insured Details</p>
                    {INSURED_ROWS.map(([Icon, color, bg, label, key]) => (
                        <div key={key} style={{ display: 'flex', alignItems: 'center', minHeight: 37 }}>
                            <span style={{ width: 54, display: 'flex', alignItems: 'center' }}>
                                <span style={{ width: 28, height: 28, borderRadius: '50%', background: color + '22', border: `1px solid ${color}`, color, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 10px -3px ${color}` }}>
                                    <Icon />
                                </span>
                            </span>
                            <span style={{ flex: '0 0 38%', fontSize: 13.5, fontWeight: 600, color: FX.textMuted }}>{label}</span>
                            <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 600, color: details[key] === 'N/A' ? FX.textFaint : FX.textWhite, overflowWrap: 'anywhere' }}>{details[key]}</span>
                        </div>
                    ))}
                </div>

                {submitting || submitError ? (
                    <p style={{ fontSize: 13, margin: '0 0 10px', textAlign: 'center', color: submitError ? '#FCA5A5' : FX.textMuted }}>{submitError || submitting}</p>
                ) : null}
                <div style={{ display: 'flex', gap: 14, marginTop: 20 }}>
                    <button
                        type="button"
                        onClick={handleRestart}
                        disabled={!!submitting}
                        style={{ flex: 1, height: 52, borderRadius: 12, background: 'transparent', color: FX.textWhite, border: `1.5px solid ${FX.border}`, fontSize: 15, fontWeight: 700, cursor: 'pointer' }}
                    >
                        Restart Survey
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!!submitting}
                        style={{ flex: 1, height: 52, border: 'none', borderRadius: 12, background: FX.btnGradient, color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer', opacity: submitting ? 0.7 : 1, boxShadow: `0 8px 20px -6px ${FX.btnGlow}` }}
                    >
                        {submitting ? 'Submitting...' : 'Submit Survey'}
                    </button>
                </div>
            </div>
          </div>
        </div>
    );
};

export default VehicleInformationPage;
