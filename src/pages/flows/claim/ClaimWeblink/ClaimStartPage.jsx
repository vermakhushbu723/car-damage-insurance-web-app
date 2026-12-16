import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import FlutterHeader from '../../../../components/common/FlutterHeader';
import hdrClaimStart from '../../../../assets/hero/hdr_claim_start.png';
import { FX, fxCard } from '../../../../constants/flutterTheme';
import { ROUTES } from './routes';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import claimFormIcon from '../../../../assets/icons/claim-form.svg';
import drivingLicenseIcon from '../../../../assets/icons/driving-license.svg';
import registrationCertificateIcon from '../../../../assets/icons/registration-certificate.svg';
import repairEstimateIcon from '../../../../assets/icons/repair-estimate.svg';
import kycIcon from '../../../../assets/icons/kyc.svg';
import phoneIcon from '../../../../assets/icons/phone.svg';
import { captureSurveyToken, fetchSurveyClaim, getCachedSurveyClaim, getSurveyToken } from '../../../../services/surveyLinkApi';

const documents = [
    {
        icon: claimFormIcon,
        label: 'Claim Form',
        iconBg: '#7C3AED',
    },
    {
        icon: drivingLicenseIcon,
        label: 'Driving License',
        iconBg: '#EF4444',
    },
    {
        icon: registrationCertificateIcon,
        label: 'Registration Certificate',
        iconBg: '#16A34A',
    },
    {
        icon: repairEstimateIcon,
        label: 'Repair Estimate',
        iconBg: '#EA580C',
    },
    {
        icon: kycIcon,
        label: 'KYC ( Aadhar & PAN Card )',
        iconBg: '#0EA5E9',
    },
    {
        icon: phoneIcon,
        label: 'If You Need Any Help Please Contact Number @ +91 9201325367',
        iconBg: '#0EA5E9',
        isHelp: true,
    },
];

/** Intimation details from the call center, shown before the survey starts. */
const detailRows = (c) => [
    ['Assist Claim ID', c.assistClaimId],
    ['Claim No', c.claimNo],
    ['Insurer', c.insurer?.name],
    ['Insurer Claim No', c.insurer?.claimNumber],
    ['Policy No', c.insurer?.policyNumber],
    ['Insured Name', c.insured?.name],
    ['Vehicle No', c.vehicle?.registrationNumber],
    ['Make / Model', [c.vehicle?.make, c.vehicle?.model, c.vehicle?.variant].filter(Boolean).join(' ')],
    ['Date Of Incident', [c.incident?.date, c.incident?.time].filter(Boolean).join(' ')],
    ['Place Of Incident', c.incident?.place],
    ['Nature Of Loss', c.incident?.natureOfLoss],
    ['Workshop', c.workshop?.name],
].filter(([, v]) => v);

/** A new survey link starts clean: drop photos / answers of an earlier survey. */
function resetSurveyDrafts() {
    try {
        ['damage_photos', 'walk_around_video_url'].forEach((k) => localStorage.removeItem(k));
        ['ownerVehicleDetails', 'decl_customer', 'decl_inspector', 'sign_customer', 'sign_inspector', 'survey_docs_uploaded'].forEach((k) => sessionStorage.removeItem(k));
    } catch {
        /* ignore */
    }
}

const ClaimStartPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    // Right after Submit Survey: only "Form Already Submitted" (repair part comes when the link is opened again).
    const justSubmitted = !!useLocation().state?.justSubmitted;
    const [claim, setClaim] = useState(getCachedSurveyClaim);
    const [error, setError] = useState('');

    useEffect(() => {
        const before = getSurveyToken();
        const token = captureSurveyToken();
        if (!token) return;
        if (before !== token) resetSurveyDrafts();
        fetchSurveyClaim(token)
            .then((c) => {
                setClaim(c);
                setError(c?.submittedAt ? 'This survey is already submitted. Thank you!' : c?.status === 'Closed' ? 'This claim is closed.' : '');
            })
            .catch((e) => setError(e.message || 'This survey link is not valid.'));
    }, []);

    const submitted = !!claim?.submittedAt;
    const submittedOn = (() => {
        const d = claim?.submittedAt ? new Date(claim.submittedAt) : null;
        return d && !Number.isNaN(d.getTime())
            ? d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })
            : '';
    })();

    const btnStyle = (disabled) => ({
        width: '100%', padding: '14px 0', border: 'none', borderRadius: 12,
        background: FX.btnGradient, color: '#fff', fontSize: 15, fontWeight: 700,
        cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
        boxShadow: `0 8px 20px -6px ${FX.btnGlow}`,
    });

    return (
        <div style={{ minHeight: '100dvh', background: FX.pageGradient, display: 'flex', flexDirection: 'column' }}>
            <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', flex: 1 }}>
                {/* Header (real insurer branding) */}
                <FlutterHeader src={hdrClaimStart} />

                {/* Title Section */}
                <div style={{ padding: '6px 16px', textAlign: 'center' }}>
                    <h2 style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.4, color: FX.textWhite }}>
                        Thank You For Reporting Motor Claim With{' '}
                        <span style={{ textDecoration: 'underline', color: FX.glow }}>
                            {claim?.insurer?.name || 'United India Insurance Co. Ltd.'}
                        </span>
                    </h2>
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '0 12px 12px' }}>
                    {/* Info Card (not after the form is submitted) */}
                    {submitted ? null : (
                        <div style={{ ...fxCard, padding: '10px 14px', margin: '6px 0', textAlign: 'center' }}>
                            <p style={{ fontSize: 13, lineHeight: 1.4, color: FX.textMuted }}>
                                Before you click the "Start" button, please keep following documents handy; as essential to proceed further in survey
                            </p>
                        </div>
                    )}

                    {/* Claim details entered at intimation (survey link) */}
                    {claim ? (
                        <div style={{ ...fxCard, padding: '10px 14px', marginBottom: 8 }}>
                            <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 6, color: FX.glow }}>Claim Details</p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 12, rowGap: 3 }}>
                                {detailRows(claim).map(([label, value]) => (
                                    <React.Fragment key={label}>
                                        <span style={{ fontSize: 12, color: FX.textFaint }}>{label}</span>
                                        <span style={{ fontSize: 12, fontWeight: 600, wordBreak: 'break-word', color: FX.textWhite }}>{value}</span>
                                    </React.Fragment>
                                ))}
                            </div>
                        </div>
                    ) : null}

                    {submitted ? (
                        <div style={{ ...fxCard, padding: '20px 16px', marginBottom: 8, textAlign: 'center', border: `1px solid ${FX.green2}` }}>
                            <div style={{ margin: '0 auto 8px', width: 48, height: 48, borderRadius: '50%', background: FX.green2, color: '#fff', fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 16px ${FX.greenGlow}` }}>✓</div>
                            <p style={{ fontSize: 16, fontWeight: 700, color: FX.green2 }}>Form Already Submitted</p>
                            <p style={{ marginTop: 4, fontSize: 13, color: FX.textMuted }}>
                                The survey for this claim{claim?.claimNo ? ` (${claim.claimNo})` : ''} was already submitted
                                {submittedOn ? ` on ${submittedOn}` : ''}. You do not need to fill it again.
                            </p>
                            {claim?.repairCompletedAt ? (
                                <p style={{ marginTop: 4, fontSize: 13, color: FX.textMuted }}>
                                    Your repair / reinspection photos and repair bill are also received.
                                </p>
                            ) : null}
                            <p style={{ marginTop: 8, fontSize: 12, color: FX.textFaint }}>
                                Thank you! Our team will contact you if anything more is needed.
                            </p>
                        </div>
                    ) : null}

                    {/* Link opened again after the survey: the repair / reinspection photos and the repair bill. */}
                    {submitted && !justSubmitted && !claim?.repairCompletedAt && claim?.status !== 'Closed' ? (
                        <div style={{ ...fxCard, padding: '16px', marginBottom: 8 }}>
                            <p style={{ fontSize: 14, fontWeight: 700, color: FX.glow }}>Repair / Reinspection</p>
                            <p style={{ marginTop: 4, fontSize: 13, color: FX.textMuted }}>
                                When the vehicle is repaired, send the repair / reinspection photos and the repair bill (invoice) here.
                            </p>
                            <div style={{ marginTop: 12 }}>
                                <button
                                    style={btnStyle(false)}
                                    onClick={() => navigate(claim?.repairSubmittedAt ? ROUTES.REPAIR_SUBMISSION : ROUTES.REINSPECTION_PHOTOS)}
                                >
                                    {claim?.repairSubmittedAt ? 'Upload Repair Bill' : 'Upload Repair Photos & Bill'}
                                </button>
                            </div>
                        </div>
                    ) : null}

                    {submitted ? null : error ? (
                        <p style={{ margin: '0 0 8px', borderRadius: 8, padding: '8px 12px', fontSize: 13, textAlign: 'center', background: 'rgba(239,68,68,0.18)', color: '#FCA5A5' }}>{error}</p>
                    ) : null}

                    {/* Documents List */}
                    {submitted ? null : (
                        <div style={{ padding: '6px 2px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {documents.map((doc, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <div
                                        style={{
                                            width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            background: doc.iconBg + '22', border: `1.5px solid ${doc.iconBg}`,
                                            boxShadow: `0 0 10px -3px ${doc.iconBg}`,
                                        }}
                                    >
                                        <img src={doc.icon} alt={doc.label} style={{ width: 20, height: 20 }} />
                                    </div>
                                    <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                                        <p style={{ fontSize: 13.5, fontWeight: 500, lineHeight: 1.4, color: FX.textWhite }}>
                                            {doc.label}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Bottom Button */}
                    {submitted ? null : (
                        <div style={{ padding: '14px 2px 2px', marginTop: 'auto' }}>
                            <button
                                style={btnStyle(!!error)}
                                disabled={!!error}
                                onClick={() => navigate(ROUTES.OWNER_VEHICLE_DETAILS)}
                            >
                                Start
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ClaimStartPage;
