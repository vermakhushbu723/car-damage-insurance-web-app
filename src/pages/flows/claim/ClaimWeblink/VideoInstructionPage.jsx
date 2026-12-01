import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { ROUTES } from './routes';

/** Camera with a 360° arrow round it (the design's "360° Video" mark). */
const Video360Mark = () => (
    <svg width="150" height="140" viewBox="0 0 150 140" aria-hidden="true" style={{ display: 'block', margin: '0 auto' }}>
        {/* camera */}
        <rect x="56" y="8" width="38" height="12" rx="3" fill="#5BAFCB" />
        <rect x="44" y="16" width="62" height="44" rx="7" fill="#6CBCD6" />
        <circle cx="75" cy="38" r="15" fill="#A8DDEF" />
        <circle cx="75" cy="38" r="8" fill="#5BAFCB" />
        {/* 360 arrow */}
        <path d="M118 50 C 150 58, 140 72, 75 74 C 15 74, 2 62, 30 50" fill="none" stroke="#B5403F" strokeWidth="3" />
        <path d="M80 67 L 68 74 L 80 81 Z" fill="#B5403F" />
        <text x="75" y="102" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="24" fill="#3C8C7E">360°</text>
        <text x="75" y="134" textAnchor="middle" fontFamily="Inter, Arial, sans-serif" fontSize="31" fontWeight="700" fill="#5BAFCB">Video</text>
    </svg>
);

/**
 * Before the walk-around video: "capture a 360° video of the vehicle slowly".
 * Continue -> the video camera (then Vehicle Information); a video already
 * recorded on the photo board goes straight on to Vehicle Information.
 */
const VideoInstructionPage = () => {
    usePageLoading();
    const navigate = useNavigate();

    const handleContinue = () => {
        let recorded = '';
        try {
            recorded = localStorage.getItem('walk_around_video_url') || '';
        } catch { /* ignore */ }
        if (recorded) navigate(ROUTES.VEHICLE_INFORMATION);
        else navigate(ROUTES.WALK_AROUND_VIDEO, { state: { nextTo: ROUTES.VEHICLE_INFORMATION } });
    };

    return (
        <div style={{ minHeight: '100vh', background: '#00A0FE', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <div style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 324, padding: '48px 12px 32px', textAlign: 'center' }}>
                <Video360Mark />
                <p style={{ margin: '34px 18px 62px', fontSize: 15, lineHeight: 1.75, color: '#111827' }}>
                    Please capture 360 Degree Video of insured vehicle in Slow Speed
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

export default VideoInstructionPage;
