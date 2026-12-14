import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { getCachedSurveyClaim } from '../../../../services/surveyLinkApi';
import { ROUTES } from './routes';
import submittedFull from '../../../../assets/hero/submitted_full.png';

/**
 * UI baked to match the Flutter app's Submitted screen pixel-for-pixel
 * (submitted_full.png). Flow is unchanged: the single bottom tap target keeps
 * the existing behaviour — Continue -> under-repair / reinspection photos and
 * the repair bill (the second page once they were sent before).
 */
const SubmittedPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    // kept for parity with prior logic (repairDone banner collapsed into baked UI)
    useLocation();

    const handleContinue = () => {
        const sentBefore = !!getCachedSurveyClaim()?.repairSubmittedAt;
        navigate(sentBefore ? ROUTES.REPAIR_SUBMISSION : ROUTES.REINSPECTION_PHOTOS);
    };

    return (
        <div style={{ minHeight: '100vh', background: '#0C63D6', display: 'flex', justifyContent: 'center' }}>
            <div style={{ position: 'relative', width: '100%', maxWidth: 480 }}>
                <img src={submittedFull} alt="Survey submitted" style={{ display: 'block', width: '100%', height: 'auto' }} />
                {/* "Go to Home" tap target -> existing continue handler (flow unchanged) */}
                <button
                    type="button"
                    aria-label="Continue"
                    onClick={handleContinue}
                    style={{
                        position: 'absolute',
                        left: '5%',
                        top: '76%',
                        width: '90%',
                        height: '6.5%',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                />
            </div>
        </div>
    );
};

export default SubmittedPage;
