import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCheckCircle, FaFileAlt, FaCheck, FaPlus, FaCamera, FaImages, FaExclamationCircle, FaCarSide, FaShieldAlt } from 'react-icons/fa';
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
import { fetchSurveyClaim, getSurveyToken, surveyFileUrl, uploadRepair } from '../../../../services/surveyLinkApi';
import galleryIcon from '../../../../assets/icons/GALLERY.svg';
import fileIcon from '../../../../assets/icons/FILE.svg';
import cameraIcon from '../../../../assets/icons/CAMERA_ICON.svg';
import carRearLeft from '../../../../assets/png/car/RearLeft.png';
import carLeft from '../../../../assets/png/car/Left.png';
import carRight from '../../../../assets/png/car/Right.png';
import carFrontRight from '../../../../assets/png/car/FrontRight.png';
import carFront from '../../../../assets/png/car/Front.png';
import carRear from '../../../../assets/png/car/Rear.png';

const DEFAULT_VEHICLE_PHOTOS = [
    carRearLeft,
    carLeft,
    carRight,
    carFrontRight,
    carFront,
    carRear,
];

const TOTAL_EXPECTED = 12;

const ReinspectionPhotosPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const scrollRef = useRef(null);
    const [vehiclePhotos, setVehiclePhotos] = useState([]);

    // Load vehicle photos from localStorage
    useEffect(() => {
        const storedPhotos = JSON.parse(localStorage.getItem('damage_photos') || '{}');
        // Show only photos actually captured (base64 data URLs) — never the
        // guide-outline placeholders.
        const photoArray = Object.values(storedPhotos).filter(
            (p) => typeof p === 'string' && p.startsWith('data:')
        );
        setVehiclePhotos(photoArray);
        // After Submit Survey the photos are in the DMS: show those.
        if (!photoArray.length && getSurveyToken()) {
            fetchSurveyClaim()
                .then((c) => setVehiclePhotos((c?.photos ?? []).map((p) => surveyFileUrl(p.url))))
                .catch(() => {});
        }
    }, []);

    const [reinspectionPhoto, setReinspectionPhoto] = useState(null); // base64 or null
    const [reinspectionStatus, setReinspectionStatus] = useState('required'); // 'required' | 'submitted'
    const [billFile, setBillFile] = useState(null);
    const [billStatus, setBillStatus] = useState('pending'); // 'required' | 'submitted' | 'pending'
    const [sending, setSending] = useState('');
    const [sendError, setSendError] = useState('');
    const [extraPhotos, setExtraPhotos] = useState([]);
    const [camTarget, setCamTarget] = useState(null); // 'reinspection' | 'bill' | 'more' | null

    const uploadedCount = (reinspectionPhoto ? 1 : 0) + extraPhotos.length + (billFile ? 1 : 0);

    const progress = Math.min((uploadedCount / TOTAL_EXPECTED) * 100, 100);

    const scrollPhotos = (dir) => {
        const el = scrollRef.current;
        if (el) el.scrollBy({ left: dir * 110, behavior: 'smooth' });
    };

    // ── Simulate camera capture (open native camera via file input) ────────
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
        input.accept = 'image/*,application/pdf';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (ev) => onCapture(ev.target.result);
                reader.readAsDataURL(file);
            } else {
                onCapture(file); // PDF: the file itself (uploaded on Submit)
            }
        };
        input.click();
    };

    const triggerFile = (onCapture) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.pdf,image/jpeg,image/png';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (ev) => onCapture(ev.target.result);
                reader.readAsDataURL(file);
            } else {
                onCapture(file);
            }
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
            else if (camTarget === 'bill') { setBillFile(data); setBillStatus('submitted'); }
            else if (camTarget === 'more') { setExtraPhotos((prev) => [...prev, data]); }
        };
        reader.readAsDataURL(file);
    };

    const handleReinspectionCamera = () => setCamTarget('reinspection');

    const handleReinspectionGallery = () => {
        triggerGallery((data) => { setReinspectionPhoto(data); setReinspectionStatus('submitted'); });
    };

    const handleTakeMore = () => setCamTarget('more');

    const handleBillCamera = () => setCamTarget('bill');

    const handleBillGallery = () => {
        triggerGallery((data) => { setBillFile(data); setBillStatus('submitted'); });
    };

    const handleBillFile = () => {
        triggerFile((data) => { setBillFile(data); setBillStatus('submitted'); });
    };

    /** Photos + bill -> the claim's DMS (repair-photos / repair-bill), then handed in. */
    const handleSubmit = async () => {
        if (sending) return;
        if (!reinspectionPhoto && !extraPhotos.length) {
            setSendError('Add the under repair / reinspection photo first.');
            return;
        }
        setSendError('');
        try {
            if (getSurveyToken()) await uploadRepair({ photos: [reinspectionPhoto, ...extraPhotos], bills: [billFile] }, setSending);
        } catch (e) {
            setSending('');
            setSendError(e.message || 'Could not submit. Please try again.');
            return;
        }
        setSending('');
        // Next: the repair bill page (the last page of the link).
        navigate(ROUTES.REPAIR_SUBMISSION, { replace: true });
    };

    // ── Status badge ──────────────────────────────────────────────────────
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

    return (
        <div className="min-h-screen flex flex-col" style={{ background: FX.pageGradient }}>
            {/* Header */}
            <FlutterHeader src={hdrDamage} onBack={() => navigate(-1)} />

            {/* Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 14px 12px', maxWidth: 480, width: '100%', margin: '0 auto', background: 'transparent' }}>

                {/* ── Progress card ─── */}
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

                {/* ── Under repair / Reinspection photo ─── */}
                <div style={{
                    ...fxCard, padding: '14px 14px',
                    marginBottom: 12,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{
                                width: 30, height: 30, borderRadius: 99, flexShrink: 0,
                                background: 'linear-gradient(90deg,#16A34A,#22C55E)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                boxShadow: '0 0 10px rgba(34,197,94,0.7)',
                            }}>
                                <FaCheck style={{ color: '#fff', fontSize: 14 }} />
                            </div>
                            <span style={{ fontWeight: 600, fontSize: 14, color: COLORS.textPrimary }}>
                                Under repair/Reinspection photo
                            </span>
                        </div>
                        <Badge status={reinspectionStatus} />
                    </div>

                    {/* Preview */}
                    {reinspectionPhoto && (
                        <div style={{ marginBottom: 10 }}>
                            <img
                                src={reinspectionPhoto}
                                alt="reinspection"
                                style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 8 }}
                            />
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: 10 }}>
                        <button
                            onClick={handleReinspectionCamera}
                            style={{
                                flex: 1, padding: '12px 0',
                                background: FX.btnGradient, color: '#fff',
                                border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                                boxShadow: `0 0 12px ${FX.glow}`,
                            }}
                        >
                            <FaCamera /> Camera
                        </button>
                        <button
                            onClick={handleReinspectionGallery}
                            style={{
                                flex: 1, padding: '12px 0',
                                background: 'rgba(255,255,255,0.06)', color: FX.glow,
                                border: `1.5px solid ${FX.border}`, borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                            }}
                        >
                            <FaImages /> Gallery
                        </button>
                    </div>
                </div>

                {/* ── Take More Photos ─── */}
                <button
                    onClick={handleTakeMore}
                    style={{
                        width: '100%', padding: '14px 0',
                        background: FX.btnGradient, color: '#fff',
                        border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: 'pointer',
                        marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        boxShadow: `0 0 14px ${FX.glow}`,
                    }}
                >
                    <FaPlus /> Take More Photos
                </button>

                {/* Extra photos grid */}
                {extraPhotos.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                        {extraPhotos.map((src, i) => (
                            <div key={i} style={{ position: 'relative', width: 80, height: 80 }}>
                                <img src={src} alt={`extra-${i}`}
                                    style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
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

                {/* ── Vehicle Photos ─── */}
                <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: COLORS.textPrimary }}>Vehicle Photos</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <button onClick={() => scrollPhotos(-1)} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: COLORS.textSecondary, padding: '2px 4px' }}>‹</button>
                            <button onClick={() => scrollPhotos(1)} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: COLORS.textSecondary, padding: '2px 4px' }}>›</button>
                            <span style={{ fontSize: 13, color: COLORS.textSecondary }}>Swipe</span>
                        </div>
                    </div>
                    <div
                        ref={scrollRef}
                        style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 4 }}
                    >
                        {vehiclePhotos.map((src, i) => (
                            <div key={i} style={{ minWidth: 100, height: 88, borderRadius: 10, overflow: 'hidden', background: '#0A2550', flexShrink: 0 }}>
                                <img src={src} alt={`v-${i}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── Upload repair bill / invoice ─── */}
                <p style={{ fontWeight: 700, fontSize: 15, color: COLORS.textPrimary, marginBottom: 10 }}>
                    Upload repair bill / invoice
                </p>
                <div style={{
                    ...fxCard, padding: '14px 14px',
                    marginBottom: 16,
                }}>
                    {/* Status row */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
                        <Badge status={billStatus} />
                    </div>

                    {/* File preview */}
                    {billFile instanceof File && (
                        <div style={{ marginBottom: 10, padding: '8px 12px', background: 'rgba(255,255,255,0.06)', borderRadius: 8, fontSize: 13, color: COLORS.textSecondary, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <FaFileAlt /> {billFile.name}
                        </div>
                    )}
                    {billFile && typeof billFile === 'string' && billFile.startsWith('data:image') && (
                        <img src={billFile} alt="bill"
                            style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8, marginBottom: 10 }} />
                    )}

                    {/* Gallery / File / Camera options */}
                    <div style={{
                        background: 'rgba(255,255,255,0.06)', borderRadius: 10,
                        display: 'flex', alignItems: 'stretch',
                        overflow: 'hidden',
                        border: '1px solid rgba(255,255,255,0.12)',
                    }}>
                        {/* Gallery */}
                        <button
                            onClick={handleBillGallery}
                            style={{
                                flex: 1, padding: '14px 8px', background: 'none', border: 'none',
                                cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                                borderRight: '1px solid rgba(255,255,255,0.12)',
                            }}
                        >
                            <span style={{ fontSize: 26 }}>
                                <img src={galleryIcon} alt="GALLERY" className="" />
                            </span>
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#F97316' }}>GALLERY</span>
                            <span style={{ fontSize: 10, color: COLORS.textSecondary }}>Photos & Images</span>
                        </button>

                        {/* File */}
                        <button
                            onClick={handleBillFile}
                            style={{
                                flex: 1, padding: '14px 8px', background: 'none', border: 'none',
                                cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                                borderRight: '1px solid rgba(255,255,255,0.12)',
                            }}
                        >
                            <span style={{ fontSize: 26 }}>
                                <img src={fileIcon} alt="FILE" className="" />
                            </span>
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#3B82F6' }}>FILE</span>
                            <span style={{ fontSize: 10, color: COLORS.textSecondary, textAlign: 'center' }}>Documents{'\n'}(PDF, JPG, PNG)</span>
                        </button>

                        {/* Camera */}
                        <button
                            onClick={handleBillCamera}
                            style={{
                                flex: 1, padding: '14px 8px', background: 'none', border: 'none',
                                cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                            }}
                        >
                            <span style={{ fontSize: 26 }}>
                                <img src={cameraIcon} alt="CAMERA" className="" />
                            </span>
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#16A34A' }}>CAMERA</span>
                            <span style={{ fontSize: 10, color: COLORS.textSecondary }}>Scan Invoice Now</span>
                        </button>
                    </div>
                </div>

                {/* ── Photo Tips ─── */}
                <div style={{ ...fxCard, padding: '14px 14px', marginBottom: 16 }}>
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

            {/* ── Submit ─── */}
            <div style={{
                background: 'rgba(255,255,255,0.06)', padding: '12px 16px',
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
                        width: '100%', padding: '15px 0',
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

export default ReinspectionPhotosPage;
