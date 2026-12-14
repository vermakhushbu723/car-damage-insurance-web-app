import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaTimes } from 'react-icons/fa';
import FlutterHeader from '../../../../components/common/FlutterHeader';
import hdrDamage from '../../../../assets/hero/hdr_damage.png';
import { FX, fxCard } from '../../../../constants/flutterTheme';
import { CAMERA_ACCESS_KEY } from '../../../../routes/ProtectedCameraRoute';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { ROUTES } from './routes';
import front1 from '../../../../assets/png/car/samples/front-1.jpg';
import front2 from '../../../../assets/png/car/samples/front-2.jpg';
import front3 from '../../../../assets/png/car/samples/front-3.jpg';
import front4 from '../../../../assets/png/car/samples/front-4.jpg';
import left1 from '../../../../assets/png/car/samples/left-1.jpg';
import left2 from '../../../../assets/png/car/samples/left-2.jpg';
import left3 from '../../../../assets/png/car/samples/left-3.jpg';
import left4 from '../../../../assets/png/car/samples/left-4.jpg';
import right1 from '../../../../assets/png/car/samples/right-1.jpg';
import right2 from '../../../../assets/png/car/samples/right-2.jpg';
import right3 from '../../../../assets/png/car/samples/right-3.jpg';
import right4 from '../../../../assets/png/car/samples/right-4.jpg';
import rear1 from '../../../../assets/png/car/samples/rear-1.jpg';
import rear2 from '../../../../assets/png/car/samples/rear-2.jpg';
import rear3 from '../../../../assets/png/car/samples/rear-3.jpg';
import rear4 from '../../../../assets/png/car/samples/rear-4.jpg';

// "Add Damage Photos" (web link, after the photo-guide board): the damaged parts
// side by side. Each side shows sample shots until the customer's own photos
// replace them; photos are kept in damage_photos (damage-<side>-N keys) and go to
// the claim's DMS with the rest of the survey.
const SIDES = [
    { id: 'front', label: 'Front side', samples: [front1, front2, front3, front4] },
    { id: 'left', label: 'Left side', samples: [left1, left2, left3, left4] },
    { id: 'right', label: 'Right side', samples: [right1, right2, right3, right4] },
    { id: 'rear', label: 'Rear side', samples: [rear1, rear2, rear3, rear4] },
    { id: 'additional', label: 'Additional Photos Of Damage', samples: [null, null, null] },
];

const BLUE = '#01A0FE';
const CARD = '#DAF0FE';
const keyPrefix = (side) => `damage-${side}-`;
const readPhotos = () => {
    try {
        return JSON.parse(localStorage.getItem('damage_photos') || '{}');
    } catch {
        return {};
    }
};

const AddOthersPhotosPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const [photos, setPhotos] = useState(readPhotos);

    useEffect(() => {
        const reload = () => setPhotos(readPhotos());
        const onVisible = () => !document.hidden && reload();
        window.addEventListener('focus', reload);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            window.removeEventListener('focus', reload);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, []);

    const shotsOf = (side) =>
        Object.keys(photos)
            .filter((k) => k.startsWith(keyPrefix(side)) && photos[k])
            .sort((a, b) => Number(a.slice(keyPrefix(side).length)) - Number(b.slice(keyPrefix(side).length)));

    const capture = (side) => {
        let n = 1;
        while (photos[`${keyPrefix(side)}${n}`]) n += 1;
        window.sessionStorage.setItem(CAMERA_ACCESS_KEY, 'true');
        navigate(`/claim-weblink/camera-capture/${keyPrefix(side)}${n}`, {
            state: { returnTo: ROUTES.ADD_OTHERS_PHOTOS, cameraEnabled: true },
        });
    };

    const remove = (key) => {
        const next = { ...readPhotos() };
        delete next[key];
        try {
            localStorage.setItem('damage_photos', JSON.stringify(next));
        } catch { /* ignore */ }
        setPhotos(next);
    };

    const done = SIDES.filter((s) => shotsOf(s.id).length > 0).length;
    const percent = Math.round((done / SIDES.length) * 100);
    // Nothing is required: Next always goes on (no video step -- straight to Vehicle Information).
    const ready = true;

    return (
        <div className="min-h-screen flex flex-col" style={{ background: FX.pageGradient }}>
          <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', flex: 1 }}>
            {/* Baked Flutter header */}
            <FlutterHeader src={hdrDamage} onBack={() => navigate(ROUTES.PHOTO_CAPTURE_SELECTION)} />

            <div style={{ flex: 1, padding: '16px 16px 24px' }}>
                {/* Progress */}
                <div style={{ padding: '0 2px', marginBottom: 22 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: FX.textWhite, marginBottom: 6 }}>
                        <span>{done} Of {SIDES.length} Completed</span>
                        <span style={{ color: FX.glow, fontWeight: 700 }}>{percent}%</span>
                    </div>
                    <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${percent}%`, background: FX.btnGradient, borderRadius: 99, boxShadow: `0 0 10px ${FX.glowSoft}`, transition: 'width .3s' }} />
                    </div>
                </div>

                {SIDES.map((side) => {
                    const shots = shotsOf(side.id);
                    const cols = side.samples.length;
                    const tiles = [
                        ...shots.map((key) => ({ key, src: photos[key], mine: true })),
                        ...side.samples.slice(shots.length).map((src, i) => ({ key: `sample-${i}`, src, mine: false })),
                    ];
                    return (
                        <div key={side.id} style={{ ...fxCard, padding: '14px 11px 12px', marginBottom: 20 }}>
                            <p style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700, color: FX.textWhite }}>{side.label}</p>
                            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 10, marginBottom: 10 }}>
                                {tiles.map((t) => (
                                    <div
                                        key={t.key}
                                        style={{
                                            position: 'relative', aspectRatio: cols === 3 ? '119 / 80' : '88 / 80', borderRadius: 8, overflow: 'hidden',
                                            background: t.src ? FX.cardBottom : 'rgba(255,255,255,0.08)', outline: t.mine ? '2px solid #22C55E' : `1px solid ${FX.borderSoft}`,
                                        }}
                                    >
                                        {t.src ? <img src={t.src} alt={t.mine ? 'Your photo' : 'Sample'} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : null}
                                        {t.mine ? (
                                            <button
                                                type="button"
                                                onClick={() => remove(t.key)}
                                                aria-label="Remove photo"
                                                style={{
                                                    position: 'absolute', top: 3, right: 3, width: 18, height: 18, borderRadius: '50%', border: 'none',
                                                    background: '#EF4444', color: '#fff', fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                                                }}
                                            >
                                                <FaTimes />
                                            </button>
                                        ) : null}
                                    </div>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => capture(side.id)}
                                style={{ width: '100%', height: 48, border: 'none', borderRadius: 12, background: FX.btnGradient, color: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer', boxShadow: `0 8px 20px -6px ${FX.btnGlow}` }}
                            >
                                {shots.length ? 'Capture More' : 'Capture'}
                            </button>
                        </div>
                    );
                })}

                <button
                    type="button"
                    onClick={() => navigate(ROUTES.VEHICLE_INFORMATION)}
                    disabled={!ready}
                    style={{
                        width: '100%', height: 52, border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 700, color: '#fff',
                        background: `linear-gradient(90deg, ${FX.green1}, ${FX.green2})`, cursor: ready ? 'pointer' : 'not-allowed',
                        boxShadow: `0 8px 20px -6px ${FX.greenGlow}`,
                    }}
                >
                    Next
                </button>
            </div>
          </div>
        </div>
    );
};

export default AddOthersPhotosPage;
