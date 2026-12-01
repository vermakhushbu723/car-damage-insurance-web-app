import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaCheck } from 'react-icons/fa';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { getCachedSurveyClaim } from '../../../../services/surveyLinkApi';
import { ROUTES } from './routes';

/**
 * After Submit Survey, and whenever a submitted survey link is opened again:
 * the survey is in; Continue -> the under repair / reinspection photos and the
 * repair bill (the second page once they were sent before).
 */
const SubmittedPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const repairDone = !!useLocation().state?.repairDone;

    const handleContinue = () => {
        const sentBefore = !!getCachedSurveyClaim()?.repairSubmittedAt;
        navigate(sentBefore ? ROUTES.REPAIR_SUBMISSION : ROUTES.REINSPECTION_PHOTOS);
    };

    return (
        <div style={{ minHeight: '100vh', background: '#00A0FE', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 324, padding: '50px 12px 32px', textAlign: 'center' }}>
                <div style={{ width: 72, height: 72, borderRadius: '50%', background: '#0F9548', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 22px' }}>
                    <FaCheck style={{ color: '#fff', fontSize: 34 }} />
                </div>
                <h2 style={{ margin: '0 0 22px', fontWeight: 700, fontSize: 30, color: '#000', letterSpacing: 0.5 }}>SUBMITTED</h2>
                {repairDone ? (
                    <p style={{ margin: '0 14px 16px', fontSize: 14, lineHeight: 1.6, color: '#15803D', fontWeight: 600 }}>
                        Your repair / reinspection photos and repair bill are submitted. Thank you!
                    </p>
                ) : null}
                <p style={{ margin: '0 14px 46px', fontSize: 15, lineHeight: 1.85, color: '#111827' }}>
                    This survey has already been submitted. Do you want to submit during repair &amp; reinspection photos &amp; repair bills?
                </p>
                <button
                    type="button"
                    onClick={handleContinue}
                    style={{ width: '100%', height: 52, border: 'none', borderRadius: 7, background: '#01A0FE', color: '#fff', fontSize: 20, fontWeight: 700, cursor: 'pointer' }}
                >
                    Continue
                </button>
            </div>
        </div>
    );
};

export default SubmittedPage;
