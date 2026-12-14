// =============================================================================
// FLUTTER-LOOK THEME
// Dark glowing-blue palette ported 1:1 from the Flutter app
// (cliamAppAsForServiceProvider) so the web pages match it visually while the
// underlying data/flow stays exactly as the web app already wires it.
// =============================================================================

export const FX = {
    // Page background gradient (top -> bottom)
    pageGradient: 'linear-gradient(180deg, #123E86 0%, #0C2C60 55%, #071A3C 100%)',
    pageSolid: '#071A3C',

    // Cards
    cardGradient: 'linear-gradient(160deg, #103A72 0%, #0A2550 100%)',
    cardTop: '#103A72',
    cardBottom: '#0A2550',

    // Borders & glow
    border: '#2E8BF0',
    borderSoft: 'rgba(46,139,240,0.35)',
    glow: '#2CB7FF',
    glowSoft: 'rgba(44,183,255,0.45)',

    // Accent / status
    green1: '#16A34A',
    green2: '#22C55E',
    greenGlow: 'rgba(34,197,94,0.55)',

    // Primary blue button gradient
    btnGradient: 'linear-gradient(90deg, #0057FF 0%, #0095FF 50%, #00C2FF 100%)',
    btnGlow: 'rgba(0,149,255,0.55)',

    // Text
    textWhite: '#FFFFFF',
    textMuted: 'rgba(255,255,255,0.72)',
    textFaint: 'rgba(255,255,255,0.55)',
};

// Reusable inline-style snippets --------------------------------------------
export const fxPage = {
    minHeight: '100vh',
    background: FX.pageGradient,
    display: 'flex',
    flexDirection: 'column',
};

export const fxCard = {
    background: FX.cardGradient,
    border: `1px solid ${FX.borderSoft}`,
    borderRadius: 16,
    boxShadow: `0 0 18px -6px ${FX.glowSoft}, inset 0 1px 0 rgba(255,255,255,0.05)`,
};

export const fxGradientButton = {
    width: '100%',
    border: 'none',
    borderRadius: 12,
    padding: '14px 0',
    background: FX.btnGradient,
    color: '#fff',
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: `0 8px 20px -6px ${FX.btnGlow}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
};

export default FX;
