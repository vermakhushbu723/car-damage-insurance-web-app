import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaCheck, FaTimes, FaCamera, FaCar, FaCheckCircle } from 'react-icons/fa';
import FlutterHeader from '../../../../components/common/FlutterHeader';
import hdrDamage from '../../../../assets/hero/hdr_damage.png';
import { FX, fxCard } from '../../../../constants/flutterTheme';
import { ROUTES } from './routes';
import { useSelector, useDispatch } from 'react-redux';
import { useCameraContext } from '../../../../contexts/CameraContext';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import {
    selectWorkflowOption,
    WORKFLOW_SUBMIT_ROUTES,
    setOption,
    WORKFLOW_TYPES,
} from '../../../../store/workflowSlice';
import { CAMERA_ACCESS_KEY } from '../../../../routes/ProtectedCameraRoute';
import guideFront from '../../../../assets/png/car/guide_front.png';
import guideLeft from '../../../../assets/png/car/guide_left.png';
import guideRight from '../../../../assets/png/car/guide_right.png';
import guideRear from '../../../../assets/png/car/guide_rear.png';

// ── Sections matching the Flutter app (real reference car strip per side) ──
const PHOTO_SECTIONS = [
    { id: 'front', label: 'Front side', captureAngle: 'front-side', guide: guideFront },
    { id: 'left', label: 'Left side', captureAngle: 'lh-side', guide: guideLeft },
    { id: 'right', label: 'Right side', captureAngle: 'rh-side', guide: guideRight },
    { id: 'rear', label: 'Rear side', captureAngle: 'rear-side', guide: guideRear },
];

// Required angles to consider "all done"
export const REQUIRED_ANGLES = ['front-side', 'lh-side', 'rh-side', 'rear-side'];

const AddDamagePhotosPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const location = useLocation();
    const { enableCamera } = useCameraContext();
    const workflowOption = useSelector(selectWorkflowOption);
    const dispatch = useDispatch();
    const [capturedPhotos, setCapturedPhotos] = useState({});

    useEffect(() => {
        const stored = JSON.parse(localStorage.getItem('damage_photos') || '{}');
        setCapturedPhotos(stored);
    }, []);

    const completedCount = PHOTO_SECTIONS.filter(s => capturedPhotos[s.captureAngle]).length;
    const totalCount = PHOTO_SECTIONS.length + 1; // +1 for additional damage section
    const progress = Math.round((completedCount / totalCount) * 100);

    // Group every captured photo by the angle's primary direction, so all
    // "front" angles (front-side, front-rh-side, front-lh) show in the Front
    // section, all "rear" in Rear, "rh-side" in Right, "lh-side" in Left.
    const sideImagesFor = (captureAngle) => {
        const side = captureAngle.split('-')[0];
        return Object.keys(capturedPhotos)
            .filter((k) => capturedPhotos[k] && k.split('-')[0] === side)
            .sort((a, b) => a.localeCompare(b));
    };

    // Next free capture slot for a side: base angle first, then -1, -2, ...
    const nextSideSlot = (captureAngle) => {
        if (!capturedPhotos[captureAngle]) return captureAngle;
        let n = 1;
        while (capturedPhotos[captureAngle + '-' + n]) n++;
        return captureAngle + '-' + n;
    };

    // Additional damage photos — capture as many as needed. Each capture lands
    // in a fresh additional-damage-N slot so they never overwrite each other.
    const additionalKeys = Object.keys(capturedPhotos)
        .filter((k) => k.startsWith('additional-damage-') && capturedPhotos[k])
        .sort((a, b) => Number(a.slice('additional-damage-'.length)) - Number(b.slice('additional-damage-'.length)));
    let nextAdditionalIndex = 0;
    while (capturedPhotos['additional-damage-' + nextAdditionalIndex]) nextAdditionalIndex++;

    const removeAdditional = (key) => {
        setCapturedPhotos((prev) => {
            const next = { ...prev };
            delete next[key];
            try {
                const stored = JSON.parse(localStorage.getItem('damage_photos') || '{}');
                delete stored[key];
                localStorage.setItem('damage_photos', JSON.stringify(stored));
            } catch { /* ignore */ }
            return next;
        });
    };

    const handleCapture = (captureAngle) => {
        // Hand the camera route a durable access ticket — survives
        // StrictMode remounts and any re-render that would drop location.state.
        window.sessionStorage.setItem(CAMERA_ACCESS_KEY, 'true');
        navigate(`/claim-weblink/camera-capture/${captureAngle}`, {
            state: {
                returnTo: '/claim-weblink/add-damage-photos',
                cameraEnabled: true,
            },
        });
    };

    const handleSubmit = () => {
        // Workflow is picked on the landing page (stored in Redux), so jump
        // straight to its destination. If the current workflow option is
        // missing, assume the Damage Review flow because this page belongs to
        // that route and persist the fallback so protected routing works.
        const selectedOption = workflowOption || WORKFLOW_TYPES.OPTION_GROUP_1;
        if (!workflowOption) {
            dispatch(setOption(selectedOption));
        }

        const next = ROUTES.DAMAGE_REVIEW;
        navigate(next);
    };

    return (
        <div style={{ minHeight: '100vh', background: FX.pageGradient, display: 'flex', flexDirection: 'column' }}>
            <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', flex: 1 }}>
                {/* Baked Flutter header (logos + title + back arrow) */}
                <FlutterHeader src={hdrDamage} onBack={() => navigate(-1)} />

                {/* Scrollable Content */}
                <div style={{ flex: 1, padding: '14px 14px 24px', overflowY: 'auto' }}>

                    {/* ── Progress Card ─────────────────────────────────── */}
                    <div style={{ ...fxCard, padding: '14px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div
                            style={{
                                width: 46, height: 46, borderRadius: 12, flexShrink: 0,
                                background: FX.btnGradient, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                boxShadow: `0 6px 16px -4px ${FX.btnGlow}`,
                            }}
                        >
                            <FaCamera style={{ color: '#fff', fontSize: 20 }} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <span style={{ fontSize: 14, color: FX.textWhite, fontWeight: 700 }}>Upload Progress</span>
                                <span style={{ fontSize: 14, fontWeight: 800, color: FX.glow }}>{progress}%</span>
                            </div>
                            <div style={{ height: 8, background: 'rgba(255,255,255,0.12)', borderRadius: 99, overflow: 'hidden' }}>
                                <div
                                    style={{
                                        height: '100%', width: `${progress}%`,
                                        background: FX.btnGradient, borderRadius: 99,
                                        boxShadow: `0 0 10px ${FX.glowSoft}`,
                                        transition: 'width 0.4s ease',
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* ── Photo Sections ─────────────────────────────────── */}
                    {PHOTO_SECTIONS.map((section) => {
                        const sideKeys = sideImagesFor(section.captureAngle);
                        return (
                            <div key={section.id} style={{ ...fxCard, padding: '12px 12px 14px', marginBottom: 14 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                                    <span style={{ width: 30, height: 30, borderRadius: 8, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(44,183,255,0.14)', border: `1px solid ${FX.borderSoft}`, boxShadow: `0 0 10px -3px ${FX.glowSoft}` }}>
                                        <FaCar style={{ color: FX.glow, fontSize: 15 }} />
                                    </span>
                                    <span style={{ color: FX.textWhite, fontSize: 15, fontWeight: 700 }}>{section.label}</span>
                                    <span style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${FX.borderSoft}, transparent)` }} />
                                </div>

                                {/* Real reference car strip for this side */}
                                <div
                                    style={{
                                        background: FX.cardBottom, borderRadius: 12,
                                        border: `1px solid ${FX.borderSoft}`, padding: 8, marginBottom: 10,
                                    }}
                                >
                                    <img src={section.guide} alt={`${section.label} reference`} style={{ display: 'block', width: '100%', borderRadius: 8 }} />
                                </div>

                                {/* Captured photos for this side */}
                                {sideKeys.length > 0 && (
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                                        {sideKeys.map((key) => (
                                            <div
                                                key={key}
                                                style={{
                                                    width: 'calc((100% - 18px) / 4)', aspectRatio: '1',
                                                    background: FX.cardBottom, borderRadius: 8, overflow: 'hidden', position: 'relative',
                                                }}
                                            >
                                                <img src={capturedPhotos[key]} alt={section.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                <div style={{ position: 'absolute', top: 4, right: 4, background: FX.green2, borderRadius: '50%', width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, color: '#fff' }}>
                                                    <FaCheck />
                                                </div>
                                                <button
                                                    onClick={() => removeAdditional(key)}
                                                    aria-label="Remove"
                                                    style={{ position: 'absolute', top: 4, left: 4, background: '#EF4444', borderRadius: '50%', width: 16, height: 16, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: '#fff' }}
                                                >
                                                    <FaTimes />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Capture button */}
                                <button
                                    onClick={() => handleCapture(nextSideSlot(section.captureAngle))}
                                    style={{
                                        width: '100%', padding: '13px 0', background: FX.btnGradient, color: '#fff',
                                        border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer',
                                        boxShadow: `0 8px 20px -6px ${FX.btnGlow}`,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                                    }}
                                >
                                    <FaCamera style={{ fontSize: 14 }} /> Capture
                                </button>
                            </div>
                        );
                    })}

                    {/* ── Additional Photos Of Damage ─────────────────────── */}
                    <div style={{ ...fxCard, padding: '12px 12px 14px', marginBottom: 14 }}>
                        <p style={{ color: FX.textWhite, fontSize: 14, fontWeight: 700, marginBottom: 10 }}>
                            Additional Photos Of Damage
                        </p>

                        {additionalKeys.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                                {additionalKeys.map((key) => (
                                    <div
                                        key={key}
                                        style={{ width: 'calc((100% - 12px) / 3)', aspectRatio: '1', background: FX.cardBottom, borderRadius: 8, overflow: 'hidden', position: 'relative' }}
                                    >
                                        <img src={capturedPhotos[key]} alt="Damage" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        <button
                                            onClick={() => removeAdditional(key)}
                                            aria-label="Remove"
                                            style={{ position: 'absolute', top: 4, right: 4, width: 18, height: 18, borderRadius: '50%', background: '#EF4444', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                        >
                                            <FaTimes />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <button
                            onClick={() => handleCapture('additional-damage-' + nextAdditionalIndex)}
                            style={{
                                width: '100%', padding: '13px 0', background: FX.btnGradient, color: '#fff',
                                border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer',
                                boxShadow: `0 8px 20px -6px ${FX.btnGlow}`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                            }}
                        >
                            <FaCamera style={{ fontSize: 14 }} /> Capture
                        </button>
                    </div>

                    {/* ── Submit button (shown when all 4 main sides done) ── */}
                    {completedCount >= PHOTO_SECTIONS.length && (
                        <button
                            onClick={handleSubmit}
                            style={{
                                width: '100%', padding: '15px 0',
                                background: `linear-gradient(90deg, ${FX.green1}, ${FX.green2})`,
                                color: '#fff', border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 700,
                                cursor: 'pointer', boxShadow: `0 8px 20px -6px ${FX.greenGlow}`,
                            }}
                        >
                            Save &amp; Submit
                        </button>
                    )}

                    {/* ── Photo Tips footer ── */}
                    <div style={{ ...fxCard, padding: '14px 16px', marginTop: 16, display: 'flex', gap: 12 }}>
                        <span style={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(250,204,21,0.15)', border: '1px solid rgba(250,204,21,0.5)' }}>
                            <span style={{ fontSize: 15 }}>💡</span>
                        </span>
                        <div>
                            <p style={{ color: '#FACC15', fontWeight: 700, fontSize: 14, margin: '2px 0 8px' }}>Photo Tips:</p>
                            {['Capture clear and well-lit photos', 'Include all sides of the vehicle', 'Avoid blurry images'].map((tip) => (
                                <div key={tip} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                    <FaCheckCircle style={{ color: FX.green2, fontSize: 14, flexShrink: 0 }} />
                                    <span style={{ color: FX.textMuted, fontSize: 13 }}>{tip}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AddDamagePhotosPage;
