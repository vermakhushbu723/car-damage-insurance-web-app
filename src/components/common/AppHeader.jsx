import React from 'react';
import { useLocation } from 'react-router-dom';
import { COLORS } from '../../constants/theme';
import Logo from '../../assets/logo.png';
import IbimaBox from '../../assets/ibima-box.png';
import { INSURER_BRAND, getCachedSurveyClaim } from '../../services/surveyLinkApi';

/** Insurers with their own artwork in the header (else their name is shown in the same box). */
const HAS_LOGO = [/united\s*india/i];

const AppHeader = ({ dark = false }) => {
    const location = useLocation();

    // Hide header on declaration pages
    if (
        location?.pathname?.includes('customer-declaration') ||
        location?.pathname?.includes('inspector-declaration')
    ) {
        return null;
    }

    // The insurer picked on the call center's Intimation for this claim.
    const insurer = getCachedSurveyClaim()?.insurer?.name || INSURER_BRAND;
    const withLogo = HAS_LOGO.some((re) => re.test(insurer));

    return (
        <div
            className="w-full flex items-center justify-center px-4 py-6"
            style={{ background: dark ? 'linear-gradient(180deg, #123E86 0%, #0C2C60 100%)' : COLORS.bgApp }}
        >
            {withLogo ? (
                // United India Insurance + IBima Assist
                <img src={Logo} alt={`${insurer} and IBima Assist`} className="h-18 w-auto object-contain mt-4" />
            ) : (
                // Any other insurer: its name in the same box, next to IBima Assist
                <div className="flex items-stretch gap-[6px] mt-4" style={{ height: 72, maxWidth: '100%' }}>
                    <div
                        className="flex items-center justify-center bg-white px-3 text-center"
                        style={{ border: '2px solid #1f3a8a', minWidth: 150, maxWidth: 260 }}
                    >
                        <span style={{ color: '#0b3d91', fontWeight: 800, fontSize: 15, lineHeight: 1.15, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                            {insurer}
                        </span>
                    </div>
                    <img src={IbimaBox} alt="IBima Assist" style={{ height: 72, width: 'auto' }} />
                </div>
            )}
        </div>
    );
};

export default AppHeader;
