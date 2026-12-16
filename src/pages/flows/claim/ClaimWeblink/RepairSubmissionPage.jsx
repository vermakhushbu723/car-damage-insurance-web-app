import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCheck, FaPlus, FaCamera, FaImages, FaExclamationCircle, FaShieldAlt } from 'react-icons/fa';
import FlutterHeader from '../../../../components/common/FlutterHeader';
import hdrDamage from '../../../../assets/hero/hdr_damage.png';
import { FX, fxCard } from '../../../../constants/flutterTheme';
import DocumentCameraModal from '../../../../components/modals/DocumentCameraModal';
import { stampImageUrl } from '../../../../utils/photoStamp';
import { COLORS as THEME } from '../../../../constants/theme';
const COLORS = {
    ...THEME,
    bgPageTitle: 'linear-gradient(180deg, #123E86 0%, #0C2C60 100%)',
    textSecondary: 'rgba(255,255,255,0.6)',
    textPrimary: '#FFFFFF',
    primary: FX.glow,
    bgCard: 'rgba(255,255,255,0.05)',
};
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { ROUTES } from './routes';
import { getSurveyToken, uploadRepair } from '../../../../services/surveyLinkApi';

const TOTAL_EXPECTED = 12;

// ── Status badge ──────────────────────────────────────────────────────────
const Badge = ({ status }) => {
    const cfg = {
        required: { label: 'Required', bg: 'linear-gradient(90deg,#F97316,#EF4444)', icon: <FaExclamationCircle /> },
        submitted: { label: 'Submitted', bg: 'linear-gradient(90deg,#16A34A,#22C55E)', icon: <FaCheck /> },
        pending: { label: 'Pending', bg: 'linear-gradient(90deg,#F97316,#EF4444)', icon: <FaExclamationCircle /> },
    }[status] || {};
    return (
        <span style={{
            padding: '4px 11px', borderRadius: 99,
            background: cfg.bg, color: '#fff',
            display: 'inline-flex', alignItems: 'center', gap: 5,
            fontSize: 12, fontWeight: 700,
            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
        }}>
            {cfg.icon}{cfg.label}
        </span>
    );
};

// ── Glowing green check circle ──────────────────────────────────────────────
const CheckCircle = () => (
    <div style={{
        width: 30, height: 30, borderRadius: 99, flexShrink: 0,
        background: 'linear-gradient(90deg,#16A34A,#22C55E)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 0 10px rgba(34,197,94,0.7)',
    }}>
        <FaCheck style={{ color: '#fff', fontSize: 14 }} />
    </div>
);

const RepairSubmissionPage = () => {
    usePageLoading();
    const navigate = useNavigate();

    const [reinspectionPhoto, setReinspectionPhoto] = useState(null);
    const [reinspectionStatus, setReinspectionStatus] = useState('required');
    const [billPhoto, setBillPhoto] = useState(null);
    const [billStatus, setBillStatus] = useState('required');
    const [extraPhotos, setExtraPhotos] = useState([]);
    const [camTarget, setCamTarget] = useState(null); // 'reinspection' | 'bill' | 'more' | null
    const [sending, setSending] = useState('');
    const [sendError, setSendError] = useState('');

    const uploadedCount = (reinspectionPhoto ? 1 : 0) + extraPhotos.length + (billPhoto ? 1 : 0);
    const progress = Math.min((uploadedCount / TOTAL_EXPECTED) * 100, 100);

    // ── File helpers ──────────────────────────────────────────────────────
    const triggerCamera = (onCapture) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.capture = 'environment';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => onCapture(ev.target.result);
            reader.readAsDataURL(file);
        };
        input.click();
    };

    const triggerGallery = (onCapture) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => onCapture(ev.target.result);
            reader.readAsDataURL(file);
        };
        input.click();
    };

    // Live-camera capture (DocumentCameraModal) → store by the active target.
    const handleCamCapture = (side, file) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (ev) => {
            // camera photos carry company, date / time and location (not the bill)
            const data = camTarget === 'bill' ? ev.target.result : await stampImageUrl(ev.target.result);
            if (camTarget === 'reinspection') { setReinspectionPhoto(data); setReinspectionStatus('submitted'); }
            else if (camTarget === 'bill') { setBillPhoto(data); setBillStatus('submitted'); }
            else if (camTarget === 'more') { setExtraPhotos((prev) => [...prev, data]); }
        };
        reader.readAsDataURL(file);
    };

    const handleReinspectionCamera = () => setCamTarget('reinspection');

    const handleReinspectionGallery = () =>
        triggerGallery((d) => { setReinspectionPhoto(d); setReinspectionStatus('submitted'); });

    const handleTakeMore = () => setCamTarget('more');

    const handleBillCamera = () => setCamTarget('bill');

    const handleBillGallery = () =>
        triggerGallery((d) => { setBillPhoto(d); setBillStatus('submitted'); });

    /** Photos + bill -> the claim's DMS (repair-photos / repair-bill), then handed in. */
    const handleSubmit = async () => {
        if (sending) return;
        if (!reinspectionPhoto && !extraPhotos.length) {
            setSendError('Add the under repair / reinspection photo first.');
            return;
        }
        if (!billPhoto) {
            setSendError('Add the repair bill / invoice.');
            return;
        }
        setSendError('');
        try {
            if (getSurveyToken()) await uploadRepair({ photos: [reinspectionPhoto, ...extraPhotos], bills: [billPhoto], final: true }, setSending);
        } catch (e) {
            setSending('');
            setSendError(e.message || 'Could not submit. Please try again.');
            return;
        }
        setSending('');
        // All done: the link's start page shows "Form Already Submitted".
        navigate(ROUTES.CLAIM_START, { replace: true });
    };

    const captureBtn = {
        flex: 1, padding: '14px 0',
        background: FX.btnGradient, color: '#fff',
        border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
        boxShadow: `0 0 12px ${FX.glow}`,
    };
    const galleryBtn = {
        flex: 1, padding: '14px 0',
        background: 'rgba(255,255,255,0.06)', color: FX.glow,
        border: `1.5px solid ${FX.border}`, borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: FX.pageGradient }}>
            {/* ── Header ── */}
            <FlutterHeader src={hdrDamage} onBack={() => navigate(-1)} />

            {/* ── Scrollable body ── */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '18px 16px 24px', maxWidth: 480, width: '100%', margin: '0 auto', background: 'transparent' }}>

                {/* Progress card */}
                <div style={{ ...fxCard, padding: '14px 14px', marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                        <div style={{
                            width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                            background: FX.btnGradient, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: `0 0 12px ${FX.glow}`,
                        }}>
                            <FaCamera style={{ color: '#fff', fontSize: 18 }} />
                        </div>
                        <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: COLORS.textPrimary }}>No of photos uploaded</span>
                        <span style={{ fontSize: 15, fontWeight: 800, color: FX.glow }}>{uploadedCount}</span>
                    </div>
                    <div style={{ height: 7, background: 'rgba(255,255,255,0.12)', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{
                            height: '100%', width: `${progress}%`,
                            background: FX.btnGradient, borderRadius: 99, transition: 'width 0.4s ease',
                            boxShadow: `0 0 10px ${FX.glow}`,
                        }} />
                    </div>
                </div>

                {/* ── Under repair / Reinspection photo card ── */}
                <div style={{ ...fxCard, padding: '16px 16px 18px', marginBottom: 14 }}>
                    {/* Row: icon + label + badge */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <CheckCircle />
                            <span style={{ fontWeight: 700, fontSize: 15, color: COLORS.textPrimary }}>
                                Under repair/Reinspection photo
                            </span>
                        </div>
                        <Badge status={reinspectionStatus} />
                    </div>

                    {/* Captured preview */}
                    {reinspectionPhoto && (
                        <div style={{ marginBottom: 12 }}>
                            <img
                                src={reinspectionPhoto}
                                alt="reinspection"
                                style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 10 }}
                            />
                        </div>
                    )}

                    {/* Camera / Gallery buttons */}
                    <div style={{ display: 'flex', gap: 12 }}>
                        <button onClick={handleReinspectionCamera} style={captureBtn}><FaCamera /> Camera</button>
                        <button onClick={handleReinspectionGallery} style={galleryBtn}><FaImages /> Gallery</button>
                    </div>
                </div>

                {/* ── Take More Photos button ── */}
                <button
                    onClick={handleTakeMore}
                    style={{
                        width: '100%', padding: '15px 0',
                        background: FX.btnGradient, color: '#fff',
                        border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: 'pointer',
                        marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        boxShadow: `0 0 14px ${FX.glow}`,
                    }}
                >
                    <FaPlus /> Take More Photos
                </button>

                {/* Extra photos grid */}
                {extraPhotos.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                        {extraPhotos.map((src, i) => (
                            <div key={i} style={{ position: 'relative', width: 78, height: 78 }}>
                                <img src={src} alt={`extra-${i}`}
                                    style={{ width: 78, height: 78, objectFit: 'cover', borderRadius: 8 }} />
                                <div style={{
                                    position: 'absolute', top: 4, right: 4,
                                    width: 20, height: 20, borderRadius: 99,
                                    background: 'linear-gradient(90deg,#16A34A,#22C55E)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    boxShadow: '0 0 8px rgba(34,197,94,0.8)',
                                }}>
                                    <FaCheck style={{ color: '#fff', fontSize: 10 }} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Repair Bill / invoice heading ── */}
                <p style={{ fontWeight: 700, fontSize: 15, color: COLORS.textPrimary, marginBottom: 12 }}>
                    Repair Bill/invoice
                </p>

                {/* ── Repair bill card ── */}
                <div style={{ ...fxCard, padding: '16px 16px 18px', marginBottom: 16 }}>
                    {/* Row: green tick + badge */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                        <CheckCircle />
                        <Badge status={billStatus} />
                    </div>

                    {/* Bill preview */}
                    {billPhoto && (
                        <div style={{ marginBottom: 12 }}>
                            <img
                                src={billPhoto}
                                alt="bill"
                                style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 10 }}
                            />
                        </div>
                    )}

                    {/* Camera / Gallery buttons */}
                    <div style={{ display: 'flex', gap: 12 }}>
                        <button onClick={handleBillCamera} style={captureBtn}><FaCamera /> Camera</button>
                        <button onClick={handleBillGallery} style={galleryBtn}><FaImages /> Gallery</button>
                    </div>
                </div>

                {/* ── Photo Tips ── */}
                <div style={{ ...fxCard, padding: '14px 14px', marginBottom: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <span style={{ fontSize: 16 }}>💡</span>
                        <span style={{ fontWeight: 700, fontSize: 14, color: COLORS.textPrimary }}>Photo Tips</span>
                    </div>
                    {[
                        'Capture clear and well-lit photos',
                        'Include all sides of the vehicle',
                        'Avoid blurry images',
                    ].map((t) => (
                        <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                            <FaCheck style={{ color: '#22C55E', fontSize: 12, flexShrink: 0 }} />
                            <span style={{ fontSize: 13, color: COLORS.textSecondary }}>{t}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── Fixed Submit button ── */}
            <div style={{
                background: 'rgba(255,255,255,0.06)',
                padding: '12px 16px',
                maxWidth: 480, width: '100%', margin: '0 auto', boxSizing: 'border-box',
            }}>
                {sending || sendError ? (
                    <p style={{ margin: '0 0 8px', textAlign: 'center', fontSize: 13, color: sendError ? '#FCA5A5' : COLORS.textPrimary }}>{sendError || sending}</p>
                ) : null}
                <button
                    onClick={handleSubmit}
                    disabled={!!sending}
                    style={{
                        opacity: sending ? 0.7 : 1,
                        width: '100%', padding: '16px 0',
                        background: FX.btnGradient, color: '#fff',
                        border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer',
                        boxShadow: `0 0 16px ${FX.glow}`,
                    }}
                >
                    Submit
                </button>

                {/* Drive Safe · Insure Smart */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14, opacity: 0.85 }}>
                    <FaShieldAlt style={{ color: FX.glow, fontSize: 14 }} />
                    <span style={{ fontSize: 12, fontWeight: 600, color: COLORS.textSecondary, letterSpacing: 0.3 }}>Drive Safe · Insure Smart</span>
                </div>
            </div>

            {/* Live camera for the reinspection photo / repair bill */}
            <DocumentCameraModal
                visible={!!camTarget}
                docName={camTarget === 'bill' ? 'Repair Bill / Invoice' : 'Reinspection Photo'}
                source="camera"
                mode="single"
                onClose={() => setCamTarget(null)}
                onCapture={handleCamCapture}
            />

        </div>
    );
};

export default RepairSubmissionPage;
