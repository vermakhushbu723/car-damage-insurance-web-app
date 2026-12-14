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
import LandscapeStage, { useViewport } from '../../../../components/common/LandscapeStage';
import { getSurveyLocation } from '../../../../utils/surveyLocation';
import captureFull from '../../../../assets/hero/capture_full.png';

// Node centres as fractions of the baked design image (capture_full.png,
// 1536 x 1024) — identical to the Flutter app's photo_capture_selection_page.
const BAKED_NODES = [
    ['front-side', 0.120, 0.405],
    ['front-rh-side', 0.228, 0.249],
    ['rh-side', 0.501, 0.200],
    ['rear-rh-side', 0.775, 0.249],
    ['rear-side', 0.875, 0.405],
    ['rear-lh-side', 0.820, 0.547],
    ['lh-side', 0.501, 0.633],
    ['front-lh', 0.182, 0.549],
    ['odometer', 0.221, 0.786],
    ['chassis-number', 0.495, 0.786],
];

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

const BLUE = '#3BA0FF';
const GREEN = '#22C55E';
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
                background: 'linear-gradient(160deg, #103A72 0%, #0A2550 100%)', borderRadius: 10, border: `1px solid ${done ? 'rgba(34,197,94,0.6)' : 'rgba(46,139,240,0.4)'}`, cursor: 'pointer',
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
                <span style={{ ...ellipsis, marginTop: 2, fontSize: 10.5, color: done ? GREEN : 'rgba(255,255,255,0.6)' }}>{done ? 'Captured' : `(${shot.caption})`}</span>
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
    // Landscape board; phone upright -> the screen turns by itself (no rotate prompt).
    const view = useViewport();
    const isLandscape = !view.portrait;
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

    const centerImage = getCenterImage(vehicleCategory);

    const handleNext = () => {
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

    // Baked design image rendered full-bleed (exactly like the Flutter app),
    // with transparent tap targets + a green "done" tick overlaid on each node.
    // All navigation / capture / submit-after flow and the DMS API stay intact.
    const shotDone = (id) => (id === 'video' ? hasVideo : !!capturedPhotos[id]);
    const open = (id) => handlePhotoPointClick({ id });

    const Target = ({ id, cx, cy, fw, fh, onClick, showCheck = true }) => {
        const done = showCheck && shotDone(id);
        return (
            <button
                type="button"
                onClick={onClick}
                aria-label={id}
                style={{
                    position: 'absolute',
                    left: `${(cx - fw / 2) * 100}%`,
                    top: `${(cy - fh / 2) * 100}%`,
                    width: `${fw * 100}%`,
                    height: `${fh * 100}%`,
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                }}
            >
                {done ? (
                    <span
                        style={{
                            position: 'absolute', top: '8%', right: '14%', width: 22, height: 22, borderRadius: '50%',
                            background: '#22C55E', boxShadow: '0 0 10px rgba(34,197,94,0.8)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                    >
                        <MaterialIcon d={ICON_CHECK} size={14} color="#fff" />
                    </span>
                ) : null}
            </button>
        );
    };

    return (
        <>
            <LandscapeStage rotate={!isLandscape} w={view.w} h={view.h} top={view.top} left={view.left}>
                <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#07122B' }}>
                    {/* Baked top-view capture design (same image as the Flutter app) */}
                    <img src={captureFull} alt="Capture guide" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill', display: 'block' }} />

                    {/* Back arrow (top-left of design) */}
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        aria-label="Back"
                        style={{ position: 'absolute', left: 0, top: 0, width: '12%', height: '16%', background: 'transparent', border: 'none', cursor: 'pointer' }}
                    />

                    {/* Walk-around angle nodes */}
                    {BAKED_NODES.map(([id, cx, cy]) => (
                        <Target key={id} id={id} cx={cx} cy={cy} fw={0.15} fh={0.11} onClick={() => open(id)} />
                    ))}

                    {/* Video card */}
                    <Target id="video" cx={0.644} cy={0.786} fw={0.15} fh={0.13} onClick={() => open('video')} />

                    {/* Next button (always enabled — nothing is required) */}
                    <Target id="next" cx={0.892} cy={0.789} fw={0.12} fh={0.13} onClick={handleNext} showCheck={false} />
                </div>
            </LandscapeStage>
        </>
    );
};

export default PhotoCaptureSelectionPage;
