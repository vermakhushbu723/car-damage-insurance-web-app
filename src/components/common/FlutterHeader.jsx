import React from 'react';

/**
 * Page header rendered from a baked design image (dual logos + title + icon),
 * ported 1:1 from the Flutter app's ImageHeader. A transparent tap target sits
 * over the baked back arrow (bottom-left) so navigation keeps working.
 */
const FlutterHeader = ({ src, onBack }) => (
    <div style={{
        position: 'relative', width: '100%',
        background: '#010D27',
        paddingTop: 'max(env(safe-area-inset-top, 0px), 18px)',
    }}>
        <img src={src} alt="" style={{ display: 'block', width: '100%', height: 'auto' }} />
        {onBack && (
            <button
                type="button"
                aria-label="Back"
                onClick={onBack}
                style={{
                    position: 'absolute',
                    left: 0,
                    bottom: 0,
                    width: '22%',
                    height: '42%',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                }}
            />
        )}
    </div>
);

export default FlutterHeader;
