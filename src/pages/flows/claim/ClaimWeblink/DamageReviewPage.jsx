import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FaCar,
    FaBullseye,
    FaPalette,
    FaBox,
    FaIndustry,
    FaIdCard,
    FaStopwatch,
    FaMapMarkerAlt,
    FaCalendarAlt,
} from 'react-icons/fa';
import FlutterHeader from '../../../../components/common/FlutterHeader';
import hdrVehicle from '../../../../assets/hero/hdr_vehicle.png';
import { FX, fxCard } from '../../../../constants/flutterTheme';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { getCachedSurveyClaim, getSurveyToken } from '../../../../services/surveyLinkApi';
import { ROUTES } from './routes';
import carRearLeft from '../../../../assets/png/car/RearLeft.png';
import carLeft from '../../../../assets/png/car/Left.png';
import carRight from '../../../../assets/png/car/Right.png';
import carFrontRight from '../../../../assets/png/car/FrontRight.png';
import carFront from '../../../../assets/png/car/Front.png';
import carRear from '../../../../assets/png/car/Rear.png';
import greenInsuredNameIcon from '../../../../assets/icons/GreenInsuredName.svg';
import phoneNumberIcon from '../../../../assets/icons/PhoneNumber.svg';
import emailAddressIcon from '../../../../assets/icons/EmailAddress.svg';
import purpleClaimNumberIcon from '../../../../assets/icons/PurpleClaimNumber.svg';
import policyNumberIcon from '../../../../assets/icons/PolicyNumber.svg';
import insuranceCompanyIcon from '../../../../assets/icons/InsuranceCompany.svg';

// ── Default fallback photos ─────────────────────────
const DEFAULT_VEHICLE_PHOTOS = [
    carRearLeft,
    carLeft,
    carRight,
    carFrontRight,
    carFront,
    carRear,
];

const VEHICLE_DETAILS = [
    { icon: <FaCar />, color: '#2563EB', label: 'Make', value: 'Volkswagen Polo' },
    { icon: <FaBullseye />, color: '#DB2777', label: 'Model', value: 'GT Tsi' },
    { icon: <FaPalette />, color: '#7C3AED', label: 'Variant', value: 'DSG Automatic' },
    { icon: <FaBox />, color: '#EA580C', label: 'Body Type', value: 'Hatch Back', muted: true },
    { icon: <FaIndustry />, color: '#0891B2', label: 'Mfg Year', value: '2017' },
    { icon: <FaIdCard />, color: '#16A34A', label: 'Registration number', value: 'MH 49 DS 2345' },
    { icon: <FaStopwatch />, color: '#DC2626', label: 'Odometer', value: '141470 KMS' },
    { icon: <FaMapMarkerAlt />, color: '#0D9488', label: 'State', value: 'MH' },
    { icon: <FaCalendarAlt />, color: '#4F46E5', label: 'Registration Date', value: '17/03/2017' },
];

const INSURED_DETAILS = [
    { icon: greenInsuredNameIcon, label: 'Insured Name', value: 'User Full Name', color: '#22C55E' },
    { icon: phoneNumberIcon, label: 'Mobile Number', value: '+91 1234567890', color: '#EC4899' },
    { icon: emailAddressIcon, label: 'Email Address', value: 'Username@gmail.com', color: '#F97316' },
    { icon: purpleClaimNumberIcon, label: 'Claim number', value: '123456789CAR20', color: '#7C3AED', muted: true },
    { icon: policyNumberIcon, label: 'Policy Number', value: '123456789CAR20', color: '#22C55E', muted: true },
    { icon: insuranceCompanyIcon, label: 'Insurance Co', value: 'XYZ insurance comapny ltd', color: '#3B82F6' },
];

/** Survey link: this claim's details (owner form of this survey, else the intimation). */
const readOwner = () => {
    try {
        return JSON.parse(sessionStorage.getItem('ownerVehicleDetails') || '{}');
    } catch {
        return {};
    }
};
function claimDetails() {
    const c = getCachedSurveyClaim();
    if (!c) return { vehicle: VEHICLE_DETAILS, insured: INSURED_DETAILS };
    const o = readOwner();
    const v = c.vehicle ?? {};
    const val = (...xs) => xs.find((x) => x) || '-';
    const pick = (rows, values) => rows.map((r, i) => ({ ...r, value: values[i], muted: false }));
    return {
        vehicle: pick(VEHICLE_DETAILS, [
            val(o.make, v.make), val(o.model, v.model), val(o.variant, v.variant), val(o.product, c.insurer?.product), val(o.manufacturingYear, v.manufacturingYear),
            val(o.registrationNumber, v.registrationNumber), o.odometer ? `${o.odometer} KMS` : '-', val(o.state, v.state), val(o.registrationDate, v.registrationDate),
        ]),
        insured: pick(INSURED_DETAILS, [
            val(o.ownerName, c.insured?.name), val(o.mobile && `+91 ${o.mobile}`, c.insured?.mobile && `+91 ${c.insured.mobile}`), val(o.email, c.insured?.email),
            val(c.insurer?.claimNumber, c.claimNo), val(c.insurer?.policyNumber), val(c.insurer?.name),
        ]),
    };
}

// ── Row component ─────────────────────────────────────────────────────────
const DetailRow = ({ icon, label, value, muted, last, isImg, color }) => (
    <div
        style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            paddingTop: 8,
            paddingBottom: 8,
            borderBottom: last ? 'none' : '1px solid rgba(255,255,255,0.08)',
        }}
    >
        <div
            style={{
                width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'rgba(44,183,255,0.12)',
                border: `1px solid ${FX.borderSoft}`,
                boxShadow: `0 0 10px -3px ${FX.glowSoft}`,
            }}
        >
            {isImg
                ? <img src={icon} alt={label} style={{ width: 18, height: 18, objectFit: 'contain' }} />
                : <span style={{ fontSize: 16, lineHeight: 1, display: 'flex', color: color || FX.glow }}>{icon}</span>}
        </div>
        <span style={{ width: 118, fontSize: 12.5, color: FX.textMuted, fontWeight: 500 }}>{label}</span>
        <span style={{ flex: 1, fontSize: 12.5, fontWeight: 600, color: muted ? FX.textFaint : FX.textWhite }}>{value}</span>
    </div>
);

// ── Main Page ─────────────────────────────────────────────────────────────
const DamageReviewPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const scrollRef = useRef(null);
    const [photoIndex, setPhotoIndex] = useState(0);
    const [vehiclePhotos, setVehiclePhotos] = useState([]);

    // Load vehicle photos from localStorage
    useEffect(() => {
        const storedPhotos = JSON.parse(localStorage.getItem('damage_photos') || '{}');
        const photoArray = Object.values(storedPhotos).filter(photo => photo);

        // If we have photos from localStorage, use them; otherwise use default photos
        if (photoArray.length > 0) {
            setVehiclePhotos(photoArray);
        } else {
            setVehiclePhotos(DEFAULT_VEHICLE_PHOTOS);
        }
    }, []);

    const scrollPhotos = (dir) => {
        const el = scrollRef.current;
        if (!el) return;
        el.scrollBy({ left: dir * 110, behavior: 'smooth' });
    };

    const details = claimDetails();

    // Survey link: next are the declarations + signatures; that page uploads
    // every photo / the video to the claim's DMS and submits the survey.
    const handleSubmit = () => {
        navigate(getSurveyToken() ? ROUTES.VEHICLE_INFORMATION : '/claim-weblink/submitted');
    };

    const handleRestart = () => {
        localStorage.removeItem('damage_photos');
        navigate('/claim-weblink/inspection-details');
    };

    return (
        <div style={{ minHeight: '100vh', background: FX.pageGradient, display: 'flex', flexDirection: 'column' }}>
            <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', flex: 1 }}>
                {/* Baked Flutter header (logos + title + back arrow) */}
                <FlutterHeader src={hdrVehicle} onBack={() => navigate(-1)} />

                {/* Scrollable body */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '4px 12px 8px' }}>

                    {/* ── Vehicle Photos ─── */}
                    <div style={{ padding: '10px 2px 0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ fontSize: 14, fontWeight: 700, color: FX.textWhite }}>Vehicle Photos</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <button onClick={() => scrollPhotos(-1)} style={{ background: 'none', border: 'none', fontSize: 15, cursor: 'pointer', color: FX.glow, padding: '2px 4px' }}>‹</button>
                                <button onClick={() => scrollPhotos(1)} style={{ background: 'none', border: 'none', fontSize: 15, cursor: 'pointer', color: FX.glow, padding: '2px 4px' }}>›</button>
                                <span style={{ fontSize: 11, color: FX.textFaint }}>Swipe</span>
                            </div>
                        </div>
                        <div
                            ref={scrollRef}
                            style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 4 }}
                        >
                            {vehiclePhotos.map((src, i) => (
                                <div
                                    key={i}
                                    style={{
                                        minWidth: 82, height: 74, borderRadius: 10, overflow: 'hidden',
                                        background: FX.cardBottom, flexShrink: 0,
                                        border: i === photoIndex ? `2px solid ${FX.glow}` : `1px solid ${FX.borderSoft}`,
                                        boxShadow: i === photoIndex ? `0 0 12px -3px ${FX.glowSoft}` : 'none',
                                    }}
                                    onClick={() => setPhotoIndex(i)}
                                >
                                    <img src={src} alt={`vehicle-${i}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* ── Vehicle Details Card ─── */}
                    <div style={{ ...fxCard, margin: '12px 0 0', padding: '4px 12px 8px' }}>
                        <p style={{ fontWeight: 700, fontSize: 14, color: FX.glow, padding: '10px 0 4px' }}>Vehicle Details</p>
                        {details.vehicle.map((row, i) => (
                            <DetailRow key={i} {...row} last={i === details.vehicle.length - 1} isImg={false} />
                        ))}
                    </div>

                    {/* ── Insured Details Card ─── */}
                    <div style={{ ...fxCard, margin: '12px 0 0', padding: '4px 12px 8px' }}>
                        <p style={{ fontWeight: 700, fontSize: 14, color: FX.glow, padding: '10px 0 4px' }}>Insured Details</p>
                        {details.insured.map((row, i) => (
                            <DetailRow key={i} {...row} last={i === details.insured.length - 1} isImg={true} />
                        ))}
                    </div>
                </div>

                {/* ── Bottom Buttons ─── */}
                <div style={{ padding: '10px 12px', display: 'flex', gap: 10 }}>
                    <button
                        onClick={handleRestart}
                        style={{
                            flex: 1, padding: '13px 0',
                            background: 'transparent',
                            color: FX.textWhite,
                            border: `1.5px solid ${FX.border}`,
                            borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: 'pointer',
                        }}
                    >
                        Restart Survey
                    </button>
                    <button
                        onClick={handleSubmit}
                        style={{
                            flex: 1, padding: '13px 0',
                            background: FX.btnGradient,
                            color: '#fff',
                            border: 'none',
                            borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: 'pointer',
                            boxShadow: `0 8px 20px -6px ${FX.btnGlow}`,
                        }}
                    >
                        Submit Survey
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DamageReviewPage;
