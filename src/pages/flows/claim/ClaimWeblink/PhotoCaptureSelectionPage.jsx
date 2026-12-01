import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CAMERA_ACCESS_KEY } from '../../../../routes/ProtectedCameraRoute';
import { ROUTES } from './routes';
import { selectVehicleCategory } from '../../../../store/vehicleSlice';
import {
    setOption,
    WORKFLOW_TYPES,
    selectWorkflowOption,
    selectSubmitRoute,
} from '../../../../store/workflowSlice';
import { getCenterImage, isAngleSupported } from '../../../../constants/vehicleAssets';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { FaMobileAlt, FaSyncAlt } from 'react-icons/fa';
import { getSurveyLocation } from '../../../../utils/surveyLocation';

// Material icons (camera_alt / videocam / check), the ones the IBima Assist app (Flutter) shows.
const MaterialIcon = ({ d, size, color }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true" style={{ display: 'block' }}>
        {d.map((path) => <path key={path} d={path} />)}
    </svg>
);
const ICON_CAMERA = ['M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z', 'M9 2 7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z'];
const ICON_CHECK = ['M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z'];
const ROBOTO = "Roboto, 'Segoe UI', system-ui, -apple-system, Arial, sans-serif";

// ===== Photo-guide board: same as the IBima Assist pre-inspection app =====
// (preinspectionAgentAppAsForServiceProvider/.../photo_capture_selection_page.dart)

// The eight walk-around angles, numbered in the order an agent walks round the
// vehicle, placed (fractions of the diagram box) at the part they photograph.
const RING_POINTS = [
    { id: 'front-side', label: 'Front', number: 1, top: 0.5, left: 0.05 },
    { id: 'front-rh-side', label: 'Front RH', number: 2, top: 0.2, left: 0.18 },
    { id: 'rh-side', label: 'RH Side', number: 3, top: 0.06, left: 0.5 },
    { id: 'rear-rh-side', label: 'Rear RH', number: 4, top: 0.2, left: 0.82 },
    { id: 'rear-side', label: 'Rear', number: 5, top: 0.5, left: 0.95 },
    { id: 'lh-side', label: 'LH Side', number: 6, top: 0.94, left: 0.5 },
    { id: 'front-lh', label: 'Front LH', number: 7, top: 0.8, left: 0.18 },
    { id: 'rear-lh-side', label: 'Rear LH', number: 8, top: 0.8, left: 0.82 },
];

// Close-ups + walk-around video: cards in the strip under the diagram.
const EXTRA_SHOTS = [
    { id: 'odometer', label: 'Odometer', caption: 'Clear photo of reading' },
    { id: 'chassis-number', label: 'Chassis Number', caption: 'Clear photo of the plate' },
    { id: 'video', label: 'Video', caption: 'Walk around the vehicle' },
];

const BLUE = '#1D4ED8';
const GREEN = '#16A34A';
const CAPTION_W = 74;
const CAPTION_H = 16;
const ellipsis = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };

/** Reference thumbnails (what a good shot looks like), drawn like the app's painters. */
function GuideThumbnail({ id }) {
    const W = 74;
    const H = 44;
    if (id === 'odometer') {
        const r = H * 0.3;
        const cy = H * 0.44;
        const arc = (cx) => {
            const a0 = 3.6;
            const a1 = 3.6 + 4.4;
            const p = (a) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
            return `M ${p(a0)} A ${r} ${r} 0 1 1 ${p(a1)}`;
        };
        return (
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
                <rect width={W} height={H} fill="#1F2430" />
                {[W * 0.26, W * 0.74].map((cx) => (
                    <g key={cx}>
                        <path d={arc(cx)} fill="none" stroke="#5B6472" strokeWidth={H * 0.055} strokeLinecap="round" />
                        <line x1={cx} y1={cy} x2={cx - r * 0.55} y2={cy + r * 0.45} stroke="#EF4444" strokeWidth={H * 0.035} strokeLinecap="round" />
                    </g>
                ))}
                <text x={W / 2} y={H * 0.8} textAnchor="middle" dominantBaseline="central" fill="#7DD3FC" fontSize={H * 0.2} fontWeight="700" letterSpacing="0.5" fontFamily="Roboto, Arial, sans-serif">
                    25876 km
                </text>
            </svg>
        );
    }
    if (id === 'chassis-number') {
        const streaks = [];
        for (let y = H * 0.12; y < H; y += H * 0.16) streaks.push(y);
        return (
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
                <defs>
                    <linearGradient id="chassisMetal" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#9AA1A9" />
                        <stop offset="0.5" stopColor="#6B727A" />
                        <stop offset="1" stopColor="#8B929A" />
                    </linearGradient>
                </defs>
                <rect width={W} height={H} fill="url(#chassisMetal)" />
                {streaks.map((y) => <line key={y} x1="0" y1={y} x2={W} y2={y} stroke="rgba(255,255,255,0.13)" strokeWidth="1" />)}
                <rect x={W * 0.08} y={H * 0.32} width={W * 0.84} height={H * 0.36} rx="2" fill="#4B5158" />
                <text x={W / 2} y={H * 0.5} textAnchor="middle" dominantBaseline="central" fill="#E5E7EB" fontSize={H * 0.17} fontWeight="700" letterSpacing="0.2" textLength={W * 0.8} lengthAdjust="spacingAndGlyphs" fontFamily="Roboto, Arial, sans-serif">
                    MA3WB1251L1234567
                </text>
            </svg>
        );
    }
    const c = { x: W * 0.5, y: H * 0.48 };
    const r = H * 0.22;
    return (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }}>
            <defs>
                <linearGradient id="videoSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#6EA8DC" />
                    <stop offset="0.45" stopColor="#BFD4E6" />
                    <stop offset="0.46" stopColor="#4B5563" />
                    <stop offset="1" stopColor="#4B5563" />
                </linearGradient>
            </defs>
            <rect width={W} height={H} fill="url(#videoSky)" />
            {[0, 1, 2].map((i) => {
                const y = H * (0.6 + i * 0.15);
                const half = W * (0.06 + i * 0.05);
                return <line key={i} x1={W / 2 - half} y1={y} x2={W / 2 + half} y2={y} stroke="#E5E7EB" strokeWidth={H * 0.05} strokeLinecap="round" />;
            })}
            <circle cx={c.x} cy={c.y} r={r} fill="rgba(255,255,255,0.9)" />
            <path d={`M ${c.x - r * 0.32} ${c.y - r * 0.45} L ${c.x + r * 0.5} ${c.y} L ${c.x - r * 0.32} ${c.y + r * 0.45} Z`} fill={BLUE} />
        </svg>
    );
}

/** One odometer / chassis / video card of the bottom strip. */
function ExtraCard({ shot, captured, done, onClick }) {
    const color = done ? GREEN : BLUE;
    return (
        <button
            type="button"
            onClick={onClick}
            style={{
                display: 'flex', alignItems: 'center', gap: 8, width: '100%', height: '100%', padding: 6, textAlign: 'left',
                background: '#fff', borderRadius: 10, border: `1px solid ${done ? '#86EFAC' : '#DBEAFE'}`, cursor: 'pointer',
            }}
        >
            <span style={{ width: 74, height: 44, borderRadius: 6, overflow: 'hidden', flexShrink: 0, display: 'block' }}>
                {done && shot.id !== 'video' && captured ? (
                    <img src={captured} alt={shot.label} style={{ width: 74, height: 44, objectFit: 'cover', display: 'block' }} />
                ) : (
                    <GuideThumbnail id={shot.id} />
                )}
            </span>
            <span style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span style={{ width: 22, height: 22, borderRadius: 5, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <MaterialIcon d={done ? ICON_CHECK : ICON_CAMERA} size={13} color="#fff" />
                    </span>
                    <span style={{ ...ellipsis, fontWeight: 700, fontSize: 12.5, color }}>{shot.label}</span>
                </span>
                <span style={{ ...ellipsis, marginTop: 2, fontSize: 10.5, color: done ? GREEN : '#64748B' }}>{done ? 'Captured' : `(${shot.caption})`}</span>
            </span>
        </button>
    );
}


const PhotoCaptureSelectionPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();
    // Vehicle category (car / bike / truck) chosen on /owner-vehicle-details
    // — drives which silhouette + angle guides are shown.
    const vehicleCategory = useSelector(selectVehicleCategory);
    // Which workflow the user chose on the landing page — picks the
    // post-capture destination (damage-review vs vehicle-information).
    const workflowOption = useSelector(selectWorkflowOption);
    const submitRoute = null; // flow-local routing
    const [isLandscape, setIsLandscape] = useState(window.innerWidth > window.innerHeight);
    const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
    // Location (+ place name) ready before the first camera page opens.
    useEffect(() => { getSurveyLocation(); }, []);

    // Size of the diagram area above the strip (measured, like the app's LayoutBuilder).
    const diagramRef = useRef(null);
    const [diagram, setDiagram] = useState({ w: 0, h: 0 });
    useEffect(() => {
        const el = diagramRef.current;
        if (!el) return undefined;
        const measure = () => setDiagram({ w: el.clientWidth, h: el.clientHeight });
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, [isLandscape, view.w, view.h]);
    const [capturedPhotos, setCapturedPhotos] = useState({});
    const [videoUrl, setVideoUrl] = useState('');
    const [videoLoadError, setVideoLoadError] = useState(false);

    // Load captured photos + walk-around video status from localStorage
    const loadCapturedPhotos = () => {
        const stored = JSON.parse(localStorage.getItem('damage_photos') || '{}');
        setCapturedPhotos(stored);
        const url = localStorage.getItem('walk_around_video_url') || '';
        setVideoUrl(url);
        if (url) setVideoLoadError(false);
    };

    const hasVideo = !!videoUrl && !videoLoadError;

    // Check for landscape orientation on mount and orientation change
    useEffect(() => {
        const checkOrientation = () => {
            setIsLandscape(window.innerWidth > window.innerHeight);
            setView({ w: window.innerWidth, h: window.innerHeight });
        };

        // Listen for resize and orientation change events
        window.addEventListener('resize', checkOrientation);
        window.addEventListener('orientationchange', checkOrientation);

        return () => {
            window.removeEventListener('resize', checkOrientation);
            window.removeEventListener('orientationchange', checkOrientation);
        };
    }, []);

    // Load photos on mount and every time we come back to this page
    useEffect(() => {
        loadCapturedPhotos();
        const onFocus = () => loadCapturedPhotos();
        const onVisible = () => { if (!document.hidden) loadCapturedPhotos(); };
        window.addEventListener('focus', onFocus);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            window.removeEventListener('focus', onFocus);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [location]); // re-run when navigating back to this page

    // Capture points around the vehicle (fractions of the inset box), as in the IBima Assist app.
    const allPhotoPoints = [
        { id: 'rh-side', label: 'RH Side', top: '10%', left: '42%', labelPosition: 'top' },
        { id: 'rear-rh-side', label: 'Rear RH Side', top: '20%', left: '72%', labelPosition: 'top' },
        { id: 'rear-side', label: 'Rear Side', top: '46%', left: '80%', labelPosition: 'right' },
        { id: 'rear-lh-side', label: 'Rear LH Side', top: '72%', left: '80%', labelPosition: 'right' },
        { id: 'lh-side', label: 'LH Side', top: '90%', left: '63%', labelPosition: 'bottom' },
        { id: 'front-lh', label: 'Front LH', top: '92%', left: '46%', labelPosition: 'bottom' },
        { id: 'chassis-number', label: 'Chassis Number', top: '90%', left: '30%', labelPosition: 'bottom' },
        { id: 'front-side', label: 'Front Side', top: '74%', left: '18%', labelPosition: 'bottom' },
        { id: 'odometer', label: 'Odometer', top: '50%', left: '13%', labelPosition: 'left' },
        { id: 'front-rh-side', label: 'Front RH Side', top: '26%', left: '23%', labelPosition: 'left' },
        { id: 'video', label: 'Video', top: '90%', left: '3%', labelPosition: 'top' },
    ];
    const photoPoints = allPhotoPoints.filter(p => isAngleSupported(vehicleCategory, p.id));
    const centerImage = getCenterImage(vehicleCategory);

    // All capture points (including the walk-around video) must be done
    // before the Next button enables.
    const allDone = photoPoints.every((p) =>
        p.id === 'video' ? hasVideo : !!capturedPhotos[p.id]
    );

    const handleNext = () => {
        if (!allDone) return;
        // Respect the workflow the user picked on the landing page:
        //   OPTION_GROUP_1 (claim flows)        → /damage-review
        //   OPTION_GROUP_2 (preinspection flows) → /add-others-photos
        // If somehow no workflow is set (deep-link / refresh), default to
        // claim-flow so /damage-review stays accessible.
        const effectiveOption = workflowOption || WORKFLOW_TYPES.OPTION_GROUP_1;
        if (!workflowOption) dispatch(setOption(effectiveOption));
        // Same flow as the pre-inspection app: Add Others Photos -> Vehicle
        // Information (declarations + signatures) -> submit.
        const destination = submitRoute || ROUTES.ADD_OTHERS_PHOTOS;
        navigate(destination);
    };

    const handlePhotoPointClick = (point) => {
        // The "Video" point is a walk-around video flow, not a single-photo
        // capture — route it to the dedicated recording page instead of the
        // per-angle camera page.
        if (point.id === 'video') {
            navigate(ROUTES.WALK_AROUND_VIDEO, {
                state: { returnTo: '/claim-weblink/photo-capture-selection' },
            });
            return;
        }

        // Hand the camera route a durable access ticket — survives
        // StrictMode remounts and any re-render that would drop location.state.
        window.sessionStorage.setItem(CAMERA_ACCESS_KEY, 'true');
        navigate(`/claim-weblink/camera-capture/${point.id}`, {
            state: {
                returnTo: '/claim-weblink/photo-capture-selection',
                cameraEnabled: true,
            },
        });
    };

    return (
        <>
            {!isLandscape ? (
                // Portrait Mode - Show rotate message
                <div className="w-screen h-screen flex items-center justify-center" style={{ background: '#3B82F6' }}>
                    <div className="flex flex-col items-center justify-center text-center px-6">
                        <FaMobileAlt className="text-white mb-6" style={{ fontSize: 64 }} />
                        <h2 className="text-2xl font-bold text-white mb-4">Rotate Device</h2>
                        <p className="text-white text-lg mb-8">
                            Please rotate your device to landscape mode to capture vehicle photos
                        </p>
                        <FaSyncAlt className="text-white animate-spin" style={{ fontSize: 48 }} />
                    </div>
                </div>
            ) : (
                // Landscape Mode -- the photo-guide board of the IBima Assist
                // pre-inspection app: the vehicle with numbered markers wired to
                // it by leader lines, and the odometer / chassis / video shots
                // in a strip below.
                (() => {
                    const ring = RING_POINTS.filter((p) => isAngleSupported(vehicleCategory, p.id));
                    const shotDone = (id) => (id === 'video' ? hasVideo : !!capturedPhotos[id]);
                    // The walk-around video is optional here: the 360° video step after the damage photos asks for it.
                    const boardDone = ring.every((p) => shotDone(p.id)) && EXTRA_SHOTS.every((s) => s.id === 'video' || shotDone(s.id));
                    const w = diagram.w;
                    const h = diagram.h;
                    const markerSize = Math.min(Math.max(Math.min(w, h) * 0.13, 34), 52);
                    const marginX = CAPTION_W / 2 + 4;
                    // captions always sit under their marker (app layout)
                    const marginY = markerSize / 2 + 8;
                    const iw = Math.max(0, w - 2 * marginX);
                    const ih = Math.max(0, h - 2 * marginY - CAPTION_H);
                    const open = (id) => handlePhotoPointClick({ id });

                    return (
                        <div className="w-screen h-screen overflow-hidden" style={{ background: '#F8FAFC', display: 'flex', flexDirection: 'column', fontFamily: ROBOTO }}>
                            <div style={{ flex: 1, minHeight: 0, padding: '8px 12px 0' }}>
                                <div ref={diagramRef} style={{ position: 'relative', width: '100%', height: '100%' }}>
                                    {w > 0 ? (
                                        <div style={{ position: 'absolute', left: marginX, top: marginY, width: iw, height: ih }}>
                                            {/* Leader lines: under the vehicle and the markers */}
                                            <svg width={iw} height={ih} style={{ position: 'absolute', inset: 0, overflow: 'visible' }} aria-hidden="true">
                                                {ring.map((p) => {
                                                    const mx = p.left * iw;
                                                    const my = p.top * ih;
                                                    const dx = iw / 2 - mx;
                                                    const dy = ih / 2 - my;
                                                    const dist = Math.hypot(dx, dy);
                                                    if (!dist) return null;
                                                    const ux = dx / dist;
                                                    const uy = dy / dist;
                                                    const s = markerSize / 2 + 2;
                                                    const e = dist * 0.6;
                                                    const col = shotDone(p.id) ? 'rgba(34, 197, 94, 0.75)' : '#93C5FD';
                                                    return (
                                                        <g key={p.id}>
                                                            <line x1={mx + ux * s} y1={my + uy * s} x2={mx + ux * e} y2={my + uy * e} stroke={col} strokeWidth="1.4" strokeLinecap="round" />
                                                            <circle cx={mx + ux * e} cy={my + uy * e} r="2.5" fill={col} />
                                                        </g>
                                                    );
                                                })}
                                            </svg>
                                            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                                                <img src={centerImage} alt="Vehicle" style={{ height: ih * 0.82, width: iw * 0.6, objectFit: 'contain' }} />
                                            </div>
                                            {ring.map((p) => {
                                                const done = shotDone(p.id);
                                                const color = done ? GREEN : BLUE;
                                                return (
                                                    <div key={p.id} style={{ position: 'absolute', left: p.left * iw - markerSize / 2, top: p.top * ih - markerSize / 2, width: markerSize, height: markerSize }}>
                                                        <button
                                                            type="button"
                                                            onClick={() => open(p.id)}
                                                            aria-label={p.label}
                                                            style={{
                                                                width: markerSize, height: markerSize, borderRadius: '50%', border: 'none', background: color, cursor: 'pointer',
                                                                boxShadow: '0 2px 5px rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
                                                            }}
                                                        >
                                                            <MaterialIcon d={done ? ICON_CHECK : ICON_CAMERA} size={markerSize * 0.44} color="#fff" />
                                                        </button>
                                                        {/* order badge */}
                                                        <span
                                                            style={{
                                                                position: 'absolute', top: -5, left: -5, width: 19, height: 19, borderRadius: '50%', background: '#fff',
                                                                border: `1.5px solid ${color}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                                fontSize: 10.5, fontWeight: 800, color, pointerEvents: 'none',
                                                            }}
                                                        >
                                                            {p.number}
                                                        </span>
                                                        <span
                                                            style={{
                                                                ...ellipsis, position: 'absolute', left: '50%', transform: 'translateX(-50%)', width: CAPTION_W, height: CAPTION_H,
                                                                lineHeight: `${CAPTION_H}px`, textAlign: 'center', color, fontWeight: 700, fontSize: 11.5, pointerEvents: 'none',
                                                                top: markerSize + 2,
                                                            }}
                                                        >
                                                            {p.label}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : null}
                                </div>
                            </div>

                            {/* Odometer / chassis number / video cards + Next */}
                            <div style={{ margin: '6px 12px 10px', padding: 8, background: '#EFF6FF', borderRadius: 12, display: 'flex', alignItems: 'stretch' }}>
                                {EXTRA_SHOTS.map((s) => (
                                    <div key={s.id} style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                                        <ExtraCard shot={s} captured={capturedPhotos[s.id]} done={shotDone(s.id)} onClick={() => open(s.id)} />
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    disabled={!boardDone}
                                    style={{
                                        padding: '0 22px', borderRadius: 10, border: 'none', fontFamily: ROBOTO, fontWeight: 700, fontSize: 15, color: '#fff',
                                        background: boardDone ? '#01A0FE' : '#CBD5E1', boxShadow: boardDone ? '0 1px 3px rgba(0,0,0,0.3)' : 'none',
                                        cursor: boardDone ? 'pointer' : 'not-allowed', whiteSpace: 'pre',
                                    }}
                                >
                                    {'Next  →'}
                                </button>
                            </div>
                        </div>
                    );
                })()
            )}
        </>
    );
};

export default PhotoCaptureSelectionPage;
