import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FlutterHeader from '../../../../components/common/FlutterHeader';
import hdrInspection from '../../../../assets/hero/hdr_inspection.png';
import { FX, fxCard } from '../../../../constants/flutterTheme';
import RotateDeviceModal from '../../../../components/modals/RotateDeviceModal';
import LocationModal from '../../../../components/modals/LocationModal';
import { ROUTES } from './routes';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { getCachedSurveyClaim } from '../../../../services/surveyLinkApi';
import { lockToLandscape } from '../../../../utils/orientation';
import insuranceCompanyIcon from '../../../../assets/icons/InsuranceCompany.svg';
import greenInsuredNameIcon from '../../../../assets/icons/GreenInsuredName.svg';
import vehicleNumberIcon from '../../../../assets/icons/VehicleNumber.svg';
import purpleClaimNumberIcon from '../../../../assets/icons/PurpleClaimNumber.svg';
import policyNumberIcon from '../../../../assets/icons/PolicyNumber.svg';
import emailAddressIcon from '../../../../assets/icons/EmailAddress.svg';
import phoneNumberIcon from '../../../../assets/icons/PhoneNumber.svg';
import autorateIcon from '../../../../assets/icons/autorate.svg';
import gpsLocationIcon from '../../../../assets/icons/gpslocation.svg';
import photos360Icon from '../../../../assets/icons/photos360.svg';
import documentClarityIcon from '../../../../assets/icons/documentclarity.svg';
import finalReviewIcon from '../../../../assets/icons/finalreview.svg';

/** This claim's details (survey link); '-' when the call center did not enter them. */
const readOwner = () => {
    try {
        return JSON.parse(sessionStorage.getItem('ownerVehicleDetails') || '{}');
    } catch {
        return {};
    }
};
const claimData = () => {
    const c = getCachedSurveyClaim() ?? {};
    const o = readOwner();
    return [
        { icon: insuranceCompanyIcon, label: 'Insurance Company', value: c.insurer?.name || '-', iconBg: '#3B82F6' },
        { icon: greenInsuredNameIcon, label: 'Insured Name', value: o.ownerName || c.insured?.name || '-', iconBg: '#22C55E' },
        { icon: vehicleNumberIcon, label: 'Vehicle Number', value: o.registrationNumber || c.vehicle?.registrationNumber || '-', iconBg: '#EF4444' },
        { icon: purpleClaimNumberIcon, label: 'Claim Number', value: c.insurer?.claimNumber || c.claimNo || '-', iconBg: '#7C3AED' },
        { icon: policyNumberIcon, label: 'Policy Number', value: c.insurer?.policyNumber || '-', iconBg: '#16A34A' },
    ];
};


const instructions = [
    {
        emoji: autorateIcon,
        title: 'Enable Auto-Rotate',
        desc: 'Switch on auto-rotate and hold your phone horizontally to capture the full vehicle frame.',
        color: '#00E4DF',
        bg: '#00E4DF40',
    },
    {
        emoji: gpsLocationIcon,
        title: 'Turn On GPS Location',
        desc: 'Ensure location services are enabled to verify inspection time and location.',
        color: '#7532FC',
        bg: '#7532FC40',
    },
    {
        emoji: photos360Icon,
        title: 'Capture 360° Photos',
        desc: 'Take clear photos of the front, rear, and both sides of the vehicle.',
        color: '#01A0FE',
        bg: '#00A7F840',
    },
    {
        emoji: documentClarityIcon,
        title: 'Ensure Document Clarity',
        desc: 'Place documents on a flat surface with good lighting. Avoid shadows and glare.',
        color: '#FF8427',
        bg: '#FF842740',
    },
    {
        emoji: finalReviewIcon,
        title: 'Final Review Before Submission',
        desc: 'Double-check that all images are clear and the vehicle is fully visible.',
        color: '#FF1578',
        bg: '#FF157840',
    },
];

const InspectionDetailsPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const [showRotate, setShowRotate] = useState(false);
    const [showLocation, setShowLocation] = useState(false);

    const handleStartPhotos = () => {
        setShowLocation(true);
    };

    const handleLocationAllow = () => {
        setShowLocation(false);
        setShowRotate(true);
    };

    const handleRotateAllow = () => {
        // A tap: the browser lets us go full screen and turn to landscape now
        // (Android); elsewhere the customer rotates by hand as before.
        lockToLandscape();
        setShowRotate(false);
        navigate(ROUTES.PHOTO_CAPTURE_SELECTION);
    };

    return (
        <div style={{ minHeight: '100vh', background: FX.pageGradient, display: 'flex', flexDirection: 'column' }}>
            <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', flex: 1 }}>
                {/* Baked Flutter header */}
                <FlutterHeader src={hdrInspection} onBack={() => navigate(-1)} />

                {/* Content */}
                <div style={{ flex: 1, padding: '10px 14px 24px', overflowY: 'auto' }}>

                    {/* Inspection Info Card */}
                    <div style={{ ...fxCard, padding: '2px 14px', marginBottom: 16 }}>
                        {claimData().map((row, i) => (
                            <div
                                key={i}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0',
                                    borderBottom: i < 4 ? '1px solid rgba(255,255,255,0.08)' : 'none',
                                }}
                            >
                                <div
                                    style={{
                                        width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        background: row.iconBg + '22', border: `1.5px solid ${row.iconBg}`,
                                        boxShadow: `0 0 10px -3px ${row.iconBg}`,
                                    }}
                                >
                                    <img src={row.icon} alt={row.label} style={{ width: 18, height: 18 }} />
                                </div>
                                <span style={{ fontSize: 13, width: 128, fontWeight: 600, flexShrink: 0, color: FX.textMuted }}>
                                    {row.label}
                                </span>
                                <span style={{ fontSize: 13, fontWeight: 600, flex: 1, wordBreak: 'break-word', color: FX.textWhite }}>
                                    {row.value}
                                </span>
                            </div>
                        ))}
                    </div>

                    {/* Instructions Heading */}
                    <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: FX.glow }}>
                        Important Instructions
                    </p>

                    {/* Instructions List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                        {instructions.map((ins, i) => (
                            <div key={i} style={{ ...fxCard, display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 12px' }}>
                                <div
                                    style={{
                                        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        background: ins.bg, border: `1.5px solid ${ins.color}`,
                                        boxShadow: `0 0 10px -3px ${ins.color}`,
                                    }}
                                >
                                    <img src={ins.emoji} alt={ins.title} style={{ width: 18, height: 18 }} />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <p style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.2, color: ins.color }}>
                                        {ins.title}
                                    </p>
                                    <p style={{ fontSize: 12, lineHeight: 1.45, marginTop: 3, color: FX.textMuted }}>
                                        {ins.desc}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Start Button */}
                    <button
                        onClick={handleStartPhotos}
                        style={{
                            width: '100%', padding: '15px 0', background: FX.btnGradient, color: '#fff',
                            border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: 'pointer',
                            boxShadow: `0 8px 20px -6px ${FX.btnGlow}`,
                        }}
                    >
                        Continue
                    </button>
                </div>

                {/* Modals */}
                <LocationModal visible={showLocation} onAllow={handleLocationAllow} />
                <RotateDeviceModal visible={showRotate} onAllow={handleRotateAllow} />
            </div>
        </div>
    );
};

export default InspectionDetailsPage;
