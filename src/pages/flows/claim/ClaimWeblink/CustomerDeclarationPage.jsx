import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FX, fxCard } from '../../../../constants/flutterTheme';
import { usePageLoading } from '../../../../hooks/usePageLoading';
import { ROUTES } from './routes';

const CustomerDeclarationPage = () => {
    usePageLoading();
    const navigate = useNavigate();
    const [agreed, setAgreed] = useState(false);

    return (
        <div className="min-h-screen flex flex-col" style={{ background: FX.pageGradient }}>
            <div style={{ width: '100%', maxWidth: 480, margin: '0 auto', padding: '40px 20px' }}>
                <h1 style={{ margin: '0 0 32px', fontSize: 18, fontWeight: 800, color: FX.glow, textAlign: 'center', letterSpacing: '0.06em' }}>
                    CUSTOMER DECLARATION
                </h1>
                <div style={{ ...fxCard, padding: '18px 16px' }}>
                    <p style={{ fontSize: 14.5, lineHeight: 1.8, color: FX.textWhite, textAlign: 'left', margin: 0 }}>
                        I confirm that the photos/videos submitted are genuine and captured today. The vehicle is in my possession, and its condition is fully and accurately shown. No undisclosed damages exist, and no any lapsed insurance period. I understand that any false declaration may lead to policy cancellation or claim rejection.
                    </p>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 24, cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={agreed}
                        onChange={(e) => setAgreed(e.target.checked)}
                        style={{ width: 18, height: 18, cursor: 'pointer', accentColor: FX.glow }}
                    />
                    <span style={{ fontSize: 14, color: FX.textWhite }}>I Agree</span>
                </label>
                <button
                    type="button"
                    onClick={() => { try { sessionStorage.setItem('decl_customer', '1'); } catch { /* ignore */ } if ((window.history.state?.idx ?? 0) > 0) navigate(-1); else navigate(ROUTES.VEHICLE_INFORMATION, { replace: true }); }}
                    disabled={!agreed}
                    style={{
                        marginTop: 28, width: '100%', padding: '14px 0',
                        background: FX.btnGradient, color: '#FFFFFF', border: 'none', borderRadius: 12,
                        fontSize: 15, fontWeight: 700, cursor: agreed ? 'pointer' : 'not-allowed',
                        opacity: agreed ? 1 : 0.5, boxShadow: `0 8px 20px -6px ${FX.btnGlow}`,
                    }}
                >
                    Continue
                </button>
            </div>
        </div>
    );
};

export default CustomerDeclarationPage;
