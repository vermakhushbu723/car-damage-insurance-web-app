import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ROUTES } from './routes';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import PageTitleBar from '../../../../components/common/PageTitleBar';
import { setOption, WORKFLOW_TYPES } from '../../../../store/workflowSlice';
import AppHeader from '../../../../components/common/AppHeader';
import BottomButton from '../../../../components/common/BottomButton';
import bgDashboard from '../../../../assets/instruction-bg/Dashboard.jpg';
import bgFrontDoors from '../../../../assets/instruction-bg/Front-side-after-opening-all-doors.png';
import bgRearDoors from '../../../../assets/instruction-bg/Rear-side-after-opening-all-doors.png';
import bgFrontUnderBody from '../../../../assets/instruction-bg/Front-under-body.png';
import bgWindshield from '../../../../assets/instruction-bg/WINDSHIELD1.png';
import bgWindshield2 from '../../../../assets/instruction-bg/WINDSHIELD2.png';
import bgSelfie from '../../../../assets/instruction-bg/Selfie-along-with-the-veichle.jpg';
import bgOpenHood from '../../../../assets/instruction-bg/Open-hood.png';
import bgTyre from '../../../../assets/instruction-bg/tyre.png';
import { FaCamera } from 'react-icons/fa';
import { COLORS } from '../../../../constants/theme';

const AddOthersPhotosPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [capturedPhotos, setCapturedPhotos] = useState({});

    // Load captured photos from localStorage
    const loadCapturedPhotos = () => {
        const stored = JSON.parse(localStorage.getItem('damage_photos') || '{}');
        setCapturedPhotos(stored);
    };

    useEffect(() => {
        loadCapturedPhotos();

        const onFocus = () => loadCapturedPhotos();
        const onVisible = () => {
            if (!document.hidden) loadCapturedPhotos();
        };

        window.addEventListener('focus', onFocus);
        document.addEventListener('visibilitychange', onVisible);

        return () => {
            window.removeEventListener('focus', onFocus);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, []);

    const handlePhotoCapture = (photoType) => {
        sessionStorage.setItem('currentPhotoType', photoType);

        window.sessionStorage.setItem('CAMERA_ACCESS_KEY', 'true');

        navigate(`/claim-weblink/camera-capture/${photoType}`, {
            state: {
                returnTo: '/claim-weblink/add-others-photos',
                cameraEnabled: true,
            },
        });
    };

    const handleNext = () => {
        dispatch(setOption(WORKFLOW_TYPES.OPTION_GROUP_2));
        navigate(ROUTES.VEHICLE_INFORMATION);
    };


    // Next empty sub-slot for a card (windshield has 2, tyre has 4).
    const nextSlotKey = (card) => {
        const empty = card.slots.find((s) => !capturedPhotos[s.key]);
        return (empty || card.slots[card.slots.length - 1]).key;
    };

    // ALL PHOTO CARDS
    const photoCards = [
        { key: 'dashboard', title: 'Dashboard', slots: [{ key: 'dashboard', bg: bgDashboard }] },
        { key: 'front-side', title: 'Front side after opening all doors', slots: [{ key: 'others-front-side', bg: bgFrontDoors }] },
        { key: 'rear-side', title: 'Rear side after opening all doors', slots: [{ key: 'others-rear-side', bg: bgRearDoors }] },
        { key: 'front-under-body', title: 'Front under body', slots: [{ key: 'front-under-body', bg: bgFrontUnderBody }] },
        { key: 'windshield-front-rear', title: 'Front / Windshield / Rear', slots: [{ key: 'windshield-front', bg: bgWindshield }, { key: 'windshield-rear', bg: bgWindshield2 }] },
        { key: 'selfie-with-vehicle', title: 'Selfie along with the vehicle', slots: [{ key: 'selfie-with-vehicle', bg: bgSelfie }] },
        { key: 'open-hood', title: 'Open hood: Engine compartment view', slots: [{ key: 'open-hood', bg: bgOpenHood }] },
        { key: 'tyre-number', title: 'Take a close-up of the tyre numbers', slots: [{ key: 'tyre-1', bg: bgTyre }, { key: 'tyre-2', bg: bgTyre }, { key: 'tyre-3', bg: bgTyre }, { key: 'tyre-4', bg: bgTyre }] },
    ];

    // Progress: cards with every photo taken.
    const cardsDone = photoCards.filter((card) => card.slots.every((s) => capturedPhotos[s.key])).length;
    const progressPercentage = Math.round((cardsDone / photoCards.length) * 100);

    return (
        <div className="min-h-screen flex flex-col bg-white">
            {/* Header */}
            <AppHeader />

            {/* Page Title */}
            <PageTitleBar
                title="Add Others Photos"
                onBack={() => navigate(ROUTES.PHOTO_CAPTURE_SELECTION)}
            />

            {/* Main Content */}
            <div className="flex-1 px-4 py-4 overflow-y-auto">
                {/* Progress */}
                <div className="mb-6">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">
                            {cardsDone} Of {photoCards.length} Completed
                        </span>

                        <span className="text-sm font-medium">
                            {progressPercentage}%
                        </span>
                    </div>

                    <div className="w-full bg-blue-200 bg-opacity-30 rounded-full h-2">
                        <div
                            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${progressPercentage}%` }}
                        />
                    </div>
                </div>

                {/* Photo Cards */}
                <div className="space-y-4">
                    {photoCards.map((card) => {
                        const multi = card.slots.length > 1;
                        return (
                            <div
                                key={card.key}
                                className="flex flex-col rounded-xl overflow-hidden p-3 gap-2.5"
                                style={{ background: '#DBEAFE' }}
                            >
                                <p className="text-sm font-semibold" style={{ color: COLORS.textPrimary }}>
                                    {card.title}
                                </p>

                                {/* One row per photo: the sample shot | your photo (tap to capture). */}
                                {card.slots.map((slot, i) => {
                                    const shot = capturedPhotos[slot.key];
                                    return (
                                        <div key={slot.key} style={{ display: 'flex', gap: 10 }}>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ aspectRatio: '4 / 3', borderRadius: 6, overflow: 'hidden', background: '#E5E7EB' }}>
                                                    <img src={slot.bg} alt="Sample" className="w-full h-full object-cover" />
                                                </div>
                                                <p className="text-center" style={{ margin: '4px 0 0', fontSize: 11, color: COLORS.textSecondary }}>
                                                    {multi ? `Sample ${i + 1}` : 'Sample'}
                                                </p>
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => handlePhotoCapture(slot.key)}>
                                                <div
                                                    style={{
                                                        aspectRatio: '4 / 3', borderRadius: 6, overflow: 'hidden', background: '#fff',
                                                        border: shot ? 'none' : '1px solid #93C5FD',
                                                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
                                                    }}
                                                >
                                                    {shot ? (
                                                        <img src={shot} alt="Your photo" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <>
                                                            <FaCamera style={{ fontSize: 22, color: COLORS.primary }} />
                                                            <span style={{ fontSize: 12, color: COLORS.primary }}>Tap to capture</span>
                                                        </>
                                                    )}
                                                </div>
                                                <p
                                                    className="text-center"
                                                    style={{ margin: '4px 0 0', fontSize: 11, color: shot ? COLORS.statusCompleted : COLORS.textSecondary, fontWeight: shot ? 600 : 400 }}
                                                >
                                                    {shot ? 'Your photo' : 'Not captured yet'}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}

                                <BottomButton
                                    label="Capture"
                                    onClick={() => handlePhotoCapture(nextSlotKey(card))}
                                    className="w-full py-3 font-semibold text-white transition-all rounded-md"
                                >
                                    Capture
                                </BottomButton>
                            </div>
                        );
                    })}
                </div>

                {/* Bottom Spacer */}
                <div className="h-20"></div>
            </div>

            {/* Sticky Bottom Button */}
            <div className="sticky bottom-0 left-0 right-0 px-4 py-4 bg-white bg-opacity-95">
                <BottomButton
                    label="Next"
                    onClick={handleNext}
                    disabled={false}
                />
            </div>
        </div>
    );
};

export default AddOthersPhotosPage;