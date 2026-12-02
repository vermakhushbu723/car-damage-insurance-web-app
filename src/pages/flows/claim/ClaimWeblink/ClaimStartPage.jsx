import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AppHeader from '../../../../components/common/AppHeader';
import BottomButton from '../../../../components/common/BottomButton';
import { COLORS } from '../../../../constants/theme';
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

    return (
        <div
            className="min-h-dvh flex flex-col"
            style={{ background: COLORS.bgApp }}
        >
            {/* Header */}
            <div className="shrink-0">
                <AppHeader />
            </div>

            {/* Title Section */}
            <div className="px-4 py-1 text-center shrink-0">
                <h2
                    className="text-sm font-semibold leading-snug"
                    style={{ color: COLORS.primaryDark }}
                >
                    Thank You For Reporting Motor Claim With{' '}
                    <span className="text-sm leading-snug underline" style={{ color: COLORS.primaryDark }}>
                        {claim?.insurer?.name || 'United India Insurance Co. Ltd.'}
                    </span>
                </h2>
            </div>

            {/* Main content card — fills remaining height, no scroll */}
            <div className="flex-1 flex flex-col main-bg">
                {/* Info Card (not after the form is submitted) */}
                {submitted ? null : (
                <div
                    className="mx-3 mt-3 mb-2 rounded-md px-4 py-2 text-center bg-white border border-[#C5C5C5] shrink-0"
                >
                    <p
                        className="text-sm leading-snug"
                        style={{ color: COLORS.textPrimary }}
                    >
                        Before you click the "Start" button, please keep following documents handy; as essential to proceed further in survey
                    </p>
                </div>
                )}

                {/* Claim details entered at intimation (survey link) */}
                {claim ? (
                    <div className={`mx-3 mb-2 rounded-md bg-white border border-[#C5C5C5] px-4 py-2 shrink-0${submitted ? " mt-3" : ""}`}>
                        <p className="text-sm font-semibold mb-1" style={{ color: COLORS.primary }}>Claim Details</p>
                        <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                            {detailRows(claim).map(([label, value]) => (
                                <React.Fragment key={label}>
                                    <span className="text-xs" style={{ color: COLORS.textSecondary }}>{label}</span>
                                    <span className="text-xs font-medium break-words" style={{ color: COLORS.textPrimary }}>{value}</span>
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                ) : null}
                {submitted ? (
                    <div className="mx-3 mb-2 rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-4 py-5 text-center">
                        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#22C55E] text-2xl font-bold text-white">✓</div>
                        <p className="text-base font-bold" style={{ color: '#15803D' }}>Form Already Submitted</p>
                        <p className="mt-1 text-sm" style={{ color: COLORS.textPrimary }}>
                            The survey for this claim{claim?.claimNo ? ` (${claim.claimNo})` : ''} was already submitted
                            {submittedOn ? ` on ${submittedOn}` : ''}. You do not need to fill it again.
                        </p>
                        {claim?.repairCompletedAt ? (
                            <p className="mt-1 text-sm" style={{ color: COLORS.textPrimary }}>
                                Your repair / reinspection photos and repair bill are also received.
                            </p>
                        ) : null}
                        <p className="mt-2 text-xs" style={{ color: COLORS.textSecondary }}>
                            Thank you! Our team will contact you if anything more is needed.
                        </p>
                    </div>
                ) : null}

                {/* Link opened again after the survey: the repair / reinspection photos and the repair bill. */}
                {submitted && !justSubmitted && !claim?.repairCompletedAt && claim?.status !== 'Closed' ? (
                    <div className="mx-3 mb-2 rounded-lg border border-[#C5C5C5] bg-white px-4 py-4">
                        <p className="text-sm font-semibold" style={{ color: COLORS.primary }}>Repair / Reinspection</p>
                        <p className="mt-1 text-sm" style={{ color: COLORS.textPrimary }}>
                            When the vehicle is repaired, send the repair / reinspection photos and the repair bill (invoice) here.
                        </p>
                        <div className="mt-3">
                            <BottomButton
                                label={claim?.repairSubmittedAt ? 'Upload Repair Bill' : 'Upload Repair Photos & Bill'}
                                onClick={() => navigate(claim?.repairSubmittedAt ? ROUTES.REPAIR_SUBMISSION : ROUTES.REINSPECTION_PHOTOS)}
                            />
                        </div>
                    </div>
                ) : null}
                {submitted ? null : error ? (
                    <p className="mx-3 mb-2 rounded-md px-3 py-2 text-sm text-center" style={{ background: '#FEE2E2', color: '#B91C1C' }}>{error}</p>
                ) : null}

                {/* Documents List — flex-1 so it shares remaining space */}
                {submitted ? null : (
                <div className="px-4 py-1 flex flex-col gap-5">
                    {documents.map((doc, i) => (
                        <div key={i} className="flex items-center gap-3">
                            {/* Icon Box */}
                            <div
                                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                                style={{ background: doc.iconBg + '22', border: `1.5px solid ${doc.iconBg}` }}
                            >
                                <img src={doc.icon} alt={doc.label} className="w-5 h-5" />
                            </div>
                            {/* Label */}
                            <div className="flex-1 flex items-center">
                                <p
                                    className="text-sm font-medium leading-snug"
                                    style={{ color: COLORS.textPrimary }}
                                >
                                    {doc.label}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
                )}

                {/* Bottom Button (not when the form is already submitted) */}
                {submitted ? null : (
                <div className="px-4 py-3 shrink-0">
                    <BottomButton
                        label="Start"
                        disabled={!!error}
                        onClick={() => navigate(ROUTES.OWNER_VEHICLE_DETAILS)}
                    />
                </div>
                )}
            </div>
        </div>
    );
};

export default ClaimStartPage;
